import { Hono } from "hono";
import type { AppBindings } from "../types";
import { getGuestLinkById, releaseUploadSlots, reserveUploadSlots } from "../db/guest-links";
import { createEntry } from "../db/entries";
import { writeAudit } from "../db/audit";
import { DEFAULTS, maxUploadBytes } from "../config";
import { normalizeGuestLang, guestText } from "../i18n/guest";
import { guestUploadPage, type GuestUploadResult } from "../templates/guest";
import {
  clientIp,
  expirationToISO,
  generateID,
  isExpired,
  isFileLike,
  isValidNonce,
  requestOrigin,
  sanitizeContentType,
  sanitizeFilename,
  truncate,
} from "../utils";

const app = new Hono<AppBindings>();

app.get("/:id", async (c) => {
  const guestId = c.req.param("id") || "";
  const guestLang = normalizeGuestLang(c.req.query("lang") || null);
  const link = await getGuestLinkById(c.env, guestId);
  if (!link) return c.text("Guest link not found", 404);
  if (isExpired(link.url_expires)) {
    return c.text("Guest link expired", 410);
  }

  return c.html(guestUploadPage(link, { lang: guestLang, nonce: c.get("cspNonce") ?? "" }));
});

app.post("/:id", async (c) => {
  const guestId = c.req.param("id") || "";
  const guestLang = normalizeGuestLang(c.req.query("lang") || null);
  const link = await getGuestLinkById(c.env, guestId);
  if (!link) return c.text("Guest link not found", 404);
  if (isExpired(link.url_expires)) {
    return c.text("Guest link expired", 410);
  }

  // The response replaces the document that submitted it (document.write, or a plain
  // form navigation). Reusing the nonce that document's CSP already trusts keeps the
  // re-rendered inline script executable; the value is server-minted and only echoed
  // back, so it cannot be chosen by a client.
  const echoedNonce = c.req.header("x-page-nonce");
  const nonce = isValidNonce(echoedNonce) ? echoedNonce : c.get("cspNonce") ?? "";

  const perFileLimit = Math.min(
    link.max_file_bytes ?? DEFAULTS.maxGuestUploadBytes,
    maxUploadBytes(c.env),
  );

  // Reject oversized bodies before the multipart parser buffers them.
  const contentLength = Number.parseInt(c.req.header("content-length") || "", 10);
  if (Number.isFinite(contentLength) && contentLength > perFileLimit * DEFAULTS.maxGuestFilesPerRequest + 1024 * 1024) {
    return c.html(
      guestUploadPage(link, {
        lang: guestLang,
        nonce,
        isError: true,
        message: guestText(guestLang, "file_too_large", {
          name: "-",
          max: Math.round(perFileLimit / (1024 * 1024)),
        }),
      }),
      413,
    );
  }

  let fd: FormData;
  try {
    fd = await c.req.formData();
  } catch {
    return c.html(
      guestUploadPage(link, {
        lang: guestLang,
        nonce,
        isError: true,
        message: guestText(guestLang, "select_or_paste_first"),
      }),
      400,
    );
  }

  const postLang = normalizeGuestLang((fd.get("lang") as string | null) || guestLang);
  const allFiles = (fd.getAll("files") as unknown[]).filter(isFileLike);
  const fallback = fd.get("file");
  const files: File[] = (allFiles.length > 0 ? allFiles : isFileLike(fallback) ? [fallback] : []).filter(
    (file) => file.size > 0,
  );
  const pastedText = ((fd.get("pastedText") as string | null) || "").trim();
  const note = truncate(((fd.get("note") as string | null) || "").trim(), DEFAULTS.maxNoteLength) || null;

  if (files.length === 0 && !pastedText) {
    return c.html(
      guestUploadPage(link, {
        lang: postLang,
        nonce,
        isError: true,
        message: guestText(postLang, "select_or_paste_first"),
      }),
      400,
    );
  }

  const errorPage = (message: string, status: 400 | 413 | 429 | 500) =>
    c.html(
      guestUploadPage(link, { lang: postLang, nonce, isError: true, message }),
      status,
    );

  if (files.length > DEFAULTS.maxGuestFilesPerRequest) {
    return errorPage(
      guestText(postLang, "too_many_files", { max: DEFAULTS.maxGuestFilesPerRequest }),
      413,
    );
  }

  // Validate against metadata only — nothing is buffered or stored yet.
  const remaining = link.max_file_uploads
    ? Math.max(0, link.max_file_uploads - (link.upload_count || 0))
    : Number.POSITIVE_INFINITY;

  if (Number.isFinite(remaining) && remaining <= 0) {
    return errorPage(guestText(postLang, "upload_limit_reached"), 429);
  }

  const plannedCount = files.length + (pastedText ? 1 : 0);
  if (Number.isFinite(remaining) && plannedCount > remaining) {
    return errorPage(guestText(postLang, "upload_limit_exceeded", { left: remaining }), 429);
  }

  for (const file of files) {
    if (file.size > perFileLimit) {
      return errorPage(
        guestText(postLang, "file_too_large", {
          name: sanitizeFilename(file.name, "file"),
          max: Math.round(perFileLimit / (1024 * 1024)),
        }),
        413,
      );
    }
  }

  const pasteBytes = pastedText ? new TextEncoder().encode(pastedText) : null;
  if (pasteBytes && pasteBytes.byteLength > perFileLimit) {
    return errorPage(
      guestText(postLang, "file_too_large", {
        name: "paste.txt",
        max: Math.round(perFileLimit / (1024 * 1024)),
      }),
      413,
    );
  }

  const candidates: Array<{ id: string; filename: string; contentType: string; body: Blob | Uint8Array; size: number }> = [];
  for (const file of files) {
    const id = generateID();
    candidates.push({
      id,
      filename: sanitizeFilename(file.name, `guest-file-${id}`),
      contentType: sanitizeContentType(file.type),
      body: file,
      size: file.size,
    });
  }
  if (pasteBytes) {
    const id = generateID();
    candidates.push({
      id,
      filename: `guest-paste-${id}.txt`,
      contentType: "text/plain",
      body: pasteBytes,
      size: pasteBytes.byteLength,
    });
  }

  // Claim the slots before writing anything: the check and the increment happen in a
  // single UPDATE, so two concurrent guests cannot share the last slot.
  const claimed = await reserveUploadSlots(c.env, guestId, candidates.length);
  if (!claimed) {
    const refreshedLink = await getGuestLinkById(c.env, guestId);
    const left = refreshedLink?.max_file_uploads
      ? Math.max(0, refreshedLink.max_file_uploads - (refreshedLink.upload_count || 0))
      : 0;
    return errorPage(guestText(postLang, "upload_limit_exceeded", { left }), 429);
  }

  const expiration = link.max_file_lifetime_days
    ? expirationToISO(link.max_file_lifetime_days)
    : null;

  const uploaded: Array<{ filename: string; url: string }> = [];
  try {
    for (const item of candidates) {
      const body = item.body instanceof Uint8Array ? item.body : item.body.stream();
      await c.env.BUCKET.put(item.id, body, {
        httpMetadata: { contentType: item.contentType },
      });
      await createEntry(c.env, {
        id: item.id,
        filename: item.filename,
        content_type: item.contentType,
        size: item.size,
        expiration_time: expiration,
        note,
        guest_link_id: guestId,
        delete_after_expiration: expiration !== null,
      });
      uploaded.push({
        filename: item.filename,
        url: `${requestOrigin((name) => c.req.header(name), c.req.url)}/-${item.id}`,
      });
    }
  } catch (error) {
    await releaseUploadSlots(c.env, guestId, candidates.length - uploaded.length);
    console.error("[guest-upload] failed to store upload", error);
    return errorPage(guestText(postLang, "upload_failed"), 500);
  }

  await writeAudit(c.env, {
    action: "guest.upload",
    resourceType: "guest_link",
    resourceId: guestId,
    details: `${uploaded.length} file(s) via ${link.label || guestId}`,
    ip: clientIp((name) => c.req.header(name)),
  });

  const refreshed = (await getGuestLinkById(c.env, guestId)) || link;
  const result: GuestUploadResult = { items: uploaded, maxUrls: 10 };

  return c.html(
    guestUploadPage(refreshed, { lang: postLang, nonce, result }),
  );
});

export default app;
