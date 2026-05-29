import { Hono } from "hono";
import type { Env } from "../types";
import { getGuestLinkById } from "../db/guest-links";
import { createEntry } from "../db/entries";
import { generateID, expirationToISO, isExpired, escapeHtml } from "../utils";
import { normalizeGuestLang, guestText } from "../i18n/guest";
import { guestUploadPage } from "../templates/guest";

const app = new Hono<{ Bindings: Env }>();

app.get("/:id", async (c) => {
  const guestId = c.req.param("id") || "";
  const guestLang = normalizeGuestLang(c.req.query("lang") || null);
  const link = await getGuestLinkById(c.env, guestId);
  if (!link) return c.text("Guest link not found", 404);
  if (isExpired(link.url_expires)) {
    return c.text("Guest link expired", 410);
  }

  return c.html(guestUploadPage(link, null, false, guestLang));
});

app.post("/:id", async (c) => {
  const guestId = c.req.param("id") || "";
  const guestLang = normalizeGuestLang(c.req.query("lang") || null);
  const link = await getGuestLinkById(c.env, guestId);
  if (!link) return c.text("Guest link not found", 404);
  if (isExpired(link.url_expires)) {
    return c.text("Guest link expired", 410);
  }

  if (link.max_file_uploads && (link.upload_count || 0) >= link.max_file_uploads) {
    return c.html(guestUploadPage(link, guestText(guestLang, "upload_limit_reached"), true, guestLang), 429);
  }

  const fd = await c.req.formData();
  const postLang = normalizeGuestLang((fd.get("lang") as string | null) || guestLang);
  const isFileLike = (v: unknown): v is File =>
    typeof v === "object" &&
    v !== null &&
    "arrayBuffer" in v &&
    "size" in v &&
    "name" in v;
  const filesFromAll = (fd.getAll("files") as unknown[]).filter(isFileLike);
  const fallbackFile = fd.get("file");
  const files: File[] = filesFromAll.length
    ? filesFromAll
    : (isFileLike(fallbackFile) ? [fallbackFile] : []);
  const pastedText = (fd.get("pastedText") as string | null)?.trim() || "";
  const note = ((fd.get("note") as string | null) || "").trim().slice(0, 1000) || null;
  if (files.length === 0 && !pastedText) {
    return c.html(guestUploadPage(link, guestText(postLang, "select_or_paste_first"), true, postLang), 400);
  }

  const candidates: Array<{
    id: string;
    filename: string;
    contentType: string;
    bytes: ArrayBuffer | Uint8Array;
    size: number;
  }> = [];

  for (const file of files) {
    const id = generateID();
    candidates.push({
      id,
      filename: file.name || `guest-file-${id}`,
      contentType: file.type || "application/octet-stream",
      bytes: await file.arrayBuffer(),
      size: file.size,
    });
  }

  if (pastedText) {
    const id = generateID();
    const bytes = new TextEncoder().encode(pastedText);
    candidates.push({
      id,
      filename: `guest-paste-${id}.txt`,
      contentType: "text/plain",
      bytes,
      size: bytes.byteLength,
    });
  }

  if (link.max_file_uploads) {
    const left = Math.max(0, link.max_file_uploads - (link.upload_count || 0));
    if (candidates.length > left) {
      return c.html(
        guestUploadPage(link, guestText(postLang, "upload_limit_exceeded", { left }), true, postLang),
        429,
      );
    }
  }

  for (const item of candidates) {
    if (link.max_file_bytes && item.size > link.max_file_bytes) {
      return c.html(
        guestUploadPage(
          link,
          guestText(postLang, "file_too_large", {
            name: item.filename,
            max: Math.round(link.max_file_bytes / (1024 * 1024)),
          }),
          true,
          postLang,
        ),
        413,
      );
    }
  }

  const expiration = link.max_file_lifetime_days
    ? expirationToISO(link.max_file_lifetime_days)
    : null;

  for (const item of candidates) {
    await c.env.BUCKET.put(item.id, item.bytes, { httpMetadata: { contentType: item.contentType } });
    await createEntry(c.env, {
      id: item.id,
      filename: item.filename,
      content_type: item.contentType,
      size: item.size,
      expiration_time: expiration,
      note: note,
      guest_link_id: guestId,
    });
  }
  await c.env.DB.prepare(
    "UPDATE guest_links SET upload_count = COALESCE(upload_count, 0) + ? WHERE id = ?",
  )
    .bind(candidates.length, guestId)
    .run();

  const refreshed = await getGuestLinkById(c.env, guestId);
  const uploadedUrls = candidates
    .slice(0, 3)
    .map((item) => new URL(`/-${item.id}`, c.req.url).toString());
  const suffix = candidates.length > 3
    ? (postLang === "zh" ? `（另 ${candidates.length - 3} 个）` : ` (+${candidates.length - 3} more)`)
    : "";
  return c.html(
    guestUploadPage(
      refreshed || link,
      guestText(postLang, "uploaded_files", {
        count: candidates.length,
        urls: uploadedUrls.join(", "),
        suffix,
      }),
      false,
      postLang,
    ),
  );
});

export default app;