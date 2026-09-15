import { describe, expect, it, beforeEach } from "vitest";
import app from "../src/index";
import { resetSchemaCache } from "../src/db/schema";
import { createMockEnv, createMockBucket, authHeaders } from "./support/mock-env";

beforeEach(() => {
  resetSchemaCache();
});

function envWithFile(entry: Record<string, unknown>, body = "0123456789", contentType = "application/octet-stream") {
  const env = createMockEnv((sql) => {
    if (sql.includes("FROM entries WHERE id")) return { first: entry };
    return undefined;
  });
  const bucket = createMockBucket({ [String(entry.id)]: { body, contentType } });
  (env as unknown as { BUCKET: unknown }).BUCKET = bucket;
  return env;
}

describe("file downloads", () => {
  it("serves a short link with download headers", async () => {
    const env = envWithFile(
      { id: "abc", filename: "report.pdf", content_type: "application/pdf", size: 10, expiration_time: null },
      "0123456789",
      "application/pdf",
    );
    const res = await app.request("/-abc", undefined, env);

    expect(res.status).toBe(200);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Security-Policy")).toBe("default-src 'none'; sandbox");
    expect(res.headers.get("Accept-Ranges")).toBe("bytes");
    expect(res.headers.get("Content-Length")).toBe("10");
    expect(res.headers.get("Content-Disposition")).toContain("inline");
    expect(await res.text()).toBe("0123456789");
  });

  it("supports the pretty link with a filename suffix", async () => {
    const env = envWithFile({
      id: "abc",
      filename: "report.pdf",
      content_type: "application/pdf",
      size: 10,
      expiration_time: null,
    });
    const res = await app.request("/-abc/report.pdf", undefined, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain("report.pdf");
  });

  it("forces an attachment for HTML uploads", async () => {
    const env = envWithFile(
      { id: "evil", filename: "page.html", content_type: "text/html", size: 3, expiration_time: null },
      "<b>",
      "text/html",
    );
    const res = await app.request("/-evil", undefined, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")?.startsWith("attachment")).toBe(true);
  });

  it("forces an attachment for SVG uploads", async () => {
    const env = envWithFile(
      { id: "svg", filename: "logo.svg", content_type: "image/svg+xml", size: 3, expiration_time: null },
      "<svg",
      "image/svg+xml",
    );
    const res = await app.request("/-svg", undefined, env);
    expect(res.headers.get("Content-Disposition")?.startsWith("attachment")).toBe(true);
  });

  it("neutralizes a content type that carries header injection", async () => {
    const env = envWithFile(
      {
        id: "inj",
        filename: "x.bin",
        content_type: "text/html\r\nX-Injected: 1",
        size: 1,
        expiration_time: null,
      },
      "a",
      "application/octet-stream",
    );
    const res = await app.request("/-inj", undefined, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(res.headers.get("X-Injected")).toBeNull();
  });

  it("answers range requests with 206", async () => {
    const env = envWithFile({
      id: "rng",
      filename: "video.mp4",
      content_type: "video/mp4",
      size: 10,
      expiration_time: null,
    });
    const res = await app.request("/-rng", { headers: { Range: "bytes=2-5" } }, env);
    expect(res.status).toBe(206);
    expect(res.headers.get("Content-Range")).toBe("bytes 2-5/10");
    expect(res.headers.get("Content-Length")).toBe("4");
    expect(await res.text()).toBe("2345");
  });

  it("rejects an unsatisfiable range", async () => {
    const env = envWithFile({
      id: "rng",
      filename: "video.mp4",
      content_type: "video/mp4",
      size: 10,
      expiration_time: null,
    });
    const res = await app.request("/-rng", { headers: { Range: "bytes=99-200" } }, env);
    expect(res.status).toBe(416);
    expect(res.headers.get("Content-Range")).toBe("bytes */10");
  });

  it("supports HEAD without a body", async () => {
    const env = envWithFile({
      id: "head",
      filename: "f.bin",
      content_type: "application/octet-stream",
      size: 10,
      expiration_time: null,
    });
    const res = await app.request("/-head", { method: "HEAD" }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Length")).toBe("10");
    expect(await res.text()).toBe("");
  });

  it("answers 304 for a matching If-None-Match", async () => {
    const env = envWithFile({
      id: "etag",
      filename: "f.bin",
      content_type: "application/octet-stream",
      size: 10,
      expiration_time: null,
    });
    const res = await app.request("/-etag", { headers: { "If-None-Match": '"etag-etag"' } }, env);
    expect(res.status).toBe(304);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await app.request("/-missing", undefined, createMockEnv());
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not Found" });
  });

  it("returns 404 when the object is missing from storage", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("FROM entries WHERE id")
        ? { first: { id: "ghost", filename: "f", content_type: null, size: 1, expiration_time: null } }
        : undefined,
    );
    const res = await app.request("/-ghost", undefined, env);
    expect(res.status).toBe(404);
  });

  it("records a download event", async () => {
    const env = envWithFile({
      id: "dl",
      filename: "f.bin",
      content_type: "application/octet-stream",
      size: 10,
      expiration_time: null,
    });
    await app.request("/-dl", { headers: { "cf-connecting-ip": "203.0.113.5", "user-agent": "curl/8" } }, env);
    const insert = env.statementsMatching("INSERT INTO download_events")[0];
    expect(insert.args[0]).toBe("dl");
    expect(insert.args[1]).toBe("203.0.113.5");
    expect(insert.args[2]).toBe("curl/8");
  });
});

describe("expiration handling", () => {
  const expired = {
    id: "old",
    filename: "old.pdf",
    content_type: "application/pdf",
    size: 3,
    expiration_time: "2000-01-01T00:00:00.000Z",
  };

  it("returns 410 and keeps the row when the entry is not marked for deletion", async () => {
    const env = envWithFile({ ...expired, delete_after_expiration: 0 });
    const res = await app.request("/-old", undefined, env);
    expect(res.status).toBe(410);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(0);
  });

  it("purges the entry when it is marked for deletion", async () => {
    const env = envWithFile({ ...expired, delete_after_expiration: 1 });
    const res = await app.request("/-old", undefined, env);
    expect(res.status).toBe(410);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(1);
  });
});

describe("file preview", () => {
  it("serves images inline", async () => {
    const env = envWithFile(
      { id: "img", filename: "photo.jpg", content_type: "image/jpeg", size: 4, expiration_time: null },
      "jpeg",
      "image/jpeg",
    );
    const res = await app.request("/_preview/img", undefined, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain("inline");
  });

  it("serves PDFs inline", async () => {
    const env = envWithFile({
      id: "pdf",
      filename: "doc.pdf",
      content_type: "application/pdf",
      size: 4,
      expiration_time: null,
    });
    const res = await app.request("/_preview/pdf", undefined, env);
    expect(res.status).toBe(200);
  });

  it("refuses to preview active content", async () => {
    const env = envWithFile({
      id: "bad",
      filename: "page.html",
      content_type: "text/html",
      size: 4,
      expiration_time: null,
    });
    const res = await app.request("/_preview/bad", undefined, env);
    expect(res.status).toBe(415);
  });

  it("returns 410 for an expired preview", async () => {
    const env = envWithFile({
      id: "old",
      filename: "x.pdf",
      content_type: "application/pdf",
      size: 4,
      expiration_time: "2000-01-01T00:00:00.000Z",
    });
    const res = await app.request("/_preview/old", undefined, env);
    expect(res.status).toBe(410);
  });

  it("does not record a download event", async () => {
    const env = envWithFile(
      { id: "img2", filename: "p.png", content_type: "image/png", size: 2, expiration_time: null },
      "png",
      "image/png",
    );
    await app.request("/_preview/img2", undefined, env);
    expect(env.statementsMatching("INSERT INTO download_events")).toHaveLength(0);
  });
});

describe("guest upload flow", () => {
  const guestLink = {
    id: "g1",
    label: "Client upload",
    created_time: "2026-01-01T00:00:00.000Z",
    max_file_bytes: null,
    max_file_lifetime_days: null,
    max_file_uploads: null,
    url_expires: null,
    upload_count: 0,
  };

  function guestEnv(link: Record<string, unknown> = guestLink) {
    return createMockEnv((sql) => {
      if (sql.includes("FROM guest_links WHERE id")) return { first: link };
      return undefined;
    });
  }

  it("returns 404 for an unknown link", async () => {
    const env = createMockEnv();
    const res = await app.request("/guest/nope", undefined, env);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Guest link not found");
  });

  it("returns 410 for an expired link", async () => {
    const res = await app.request(
      "/guest/g1",
      undefined,
      guestEnv({ ...guestLink, url_expires: "2000-01-01T00:00:00.000Z" }),
    );
    expect(res.status).toBe(410);
  });

  it("renders the upload page with a nonce-bound script", async () => {
    const res = await app.request("/guest/g1?lang=zh", undefined, guestEnv());
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("访客");
    expect(html).toContain("<script nonce=");
    expect(res.headers.get("Content-Security-Policy")).toContain("script-src 'self' 'nonce-");
  });

  it("rejects an upload with neither file nor text", async () => {
    const res = await app.request("/guest/g1", { method: "POST", body: new FormData() }, guestEnv());
    expect(res.status).toBe(400);
  });

  it("rejects a file above the link limit before storing anything", async () => {
    const env = guestEnv({ ...guestLink, max_file_bytes: 4 });
    const form = new FormData();
    form.append("files", new File(["0123456789"], "big.txt", { type: "text/plain" }));

    const res = await app.request("/guest/g1", { method: "POST", body: form }, env);
    expect(res.status).toBe(413);
    expect(env.statementsMatching("INSERT INTO entries")).toHaveLength(0);
    expect(env.statementsMatching("UPDATE guest_links")).toHaveLength(0);
    expect((env as unknown as { BUCKET: { store: Map<string, unknown> } }).BUCKET.store.size).toBe(0);
  });

  it("rejects an upload once the link limit is reached", async () => {
    const env = guestEnv({ ...guestLink, max_file_uploads: 2, upload_count: 2 });
    const form = new FormData();
    form.append("pastedText", "hello");

    const res = await app.request("/guest/g1", { method: "POST", body: form }, env);
    expect(res.status).toBe(429);
    expect(env.statementsMatching("INSERT INTO entries")).toHaveLength(0);
  });

  it("rejects an upload that would exceed the remaining slots", async () => {
    const env = guestEnv({ ...guestLink, max_file_uploads: 2, upload_count: 1 });
    const form = new FormData();
    form.append("files", new File(["a"], "a.txt"));
    form.append("files", new File(["b"], "b.txt"));

    const res = await app.request("/guest/g1", { method: "POST", body: form }, env);
    expect(res.status).toBe(429);
    expect(await res.text()).toContain("1");
  });

  it("fails when the atomic slot claim is denied", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM guest_links WHERE id")) return { first: { ...guestLink, max_file_uploads: 5, upload_count: 4 } };
      if (sql.includes("UPDATE guest_links")) return { changes: 0 };
      return undefined;
    });
    const form = new FormData();
    form.append("pastedText", "hello");

    const res = await app.request("/guest/g1", { method: "POST", body: form }, env);
    expect(res.status).toBe(429);
    expect(env.statementsMatching("INSERT INTO entries")).toHaveLength(0);
  });

  it("stores uploads, returns links and increments the counter", async () => {
    const env = guestEnv();
    const form = new FormData();
    form.append("files", new File(["one"], "one.txt", { type: "text/plain" }));
    form.append("files", new File(["two"], "two.txt", { type: "text/plain" }));
    form.append("note", "from a guest");

    const res = await app.request("/guest/g1", { method: "POST", body: form }, env);
    expect(res.status).toBe(200);

    const html = await res.text();
    expect(html).toContain("Uploaded 2 file(s)");
    expect(html).toContain('class="result-link"');
    expect(html).toContain("one.txt");
    expect((env as unknown as { BUCKET: { store: Map<string, unknown> } }).BUCKET.store.size).toBe(2);

    const inserts = env.statementsMatching("INSERT INTO entries");
    expect(inserts).toHaveLength(2);
    expect(inserts[0].args[6]).toBe("g1"); // guest_link_id

    const counter = env.statementsMatching("UPDATE guest_links")[0];
    expect(counter.sql).toContain("upload_count");
    expect(counter.args[0]).toBe(2);

    expect(env.statementsMatching("INSERT INTO audit_logs")[0].args[1]).toBe("guest.upload");
  });

  it("reuses the nonce echoed by the submitting document", async () => {
    const env = guestEnv();
    const form = new FormData();
    form.append("pastedText", "nonce echo");
    const echoed = "AAAAAAAAAAAAAAAAAAAAAA==";

    const res = await app.request(
      "/guest/g1",
      { method: "POST", headers: { "X-Page-Nonce": echoed }, body: form },
      env,
    );
    expect(res.status).toBe(200);
    // Without this the re-rendered inline script would be blocked by the CSP that the
    // browser is still enforcing for the loaded document.
    expect(await res.text()).toContain(`<script nonce="${echoed}">`);
  });

  it("ignores a nonce that was not minted here", async () => {
    const env = guestEnv();
    const form = new FormData();
    form.append("pastedText", "junk nonce");

    const res = await app.request(
      "/guest/g1",
      { method: "POST", headers: { "X-Page-Nonce": "<script>" }, body: form },
      env,
    );
    const html = await res.text();
    expect(html).not.toContain('nonce="<script>"');
    const nonce = /<script nonce="([^"]+)"/.exec(html)?.[1];
    expect(nonce).toBeTruthy();
    expect(nonce).not.toBe("<script>");
  });

  it("applies the link's file lifetime to uploads", async () => {
    const env = guestEnv({ ...guestLink, max_file_lifetime_days: 3 });
    const form = new FormData();
    form.append("pastedText", "hello");

    await app.request("/guest/g1", { method: "POST", body: form }, env);
    const insert = env.statementsMatching("INSERT INTO entries")[0];
    expect(insert.args[4]).toBeTruthy();
    expect(insert.args[7]).toBe(1);
  });

  it("releases claimed slots when storage fails", async () => {
    const env = guestEnv({ ...guestLink, max_file_uploads: 5, upload_count: 0 });
    const bucket = (env as unknown as { BUCKET: { put: (key: string, ...rest: unknown[]) => Promise<unknown> } }).BUCKET;
    let calls = 0;
    const originalPut = bucket.put.bind(bucket);
    bucket.put = async (key: string, ...rest: unknown[]) => {
      calls += 1;
      if (calls > 1) throw new Error("r2 down");
      return originalPut(key, ...rest);
    };

    const form = new FormData();
    form.append("files", new File(["one"], "one.txt"));
    form.append("files", new File(["two"], "two.txt"));

    const res = await app.request("/guest/g1", { method: "POST", body: form }, env);
    expect(res.status).toBe(500);
    const refund = env.statementsMatching("MAX(0, COALESCE(upload_count, 0) - ?)")[0];
    expect(refund).toBeTruthy();
    expect(refund.args[0]).toBe(1);
  });
});

describe("guest links are separate from the admin API", () => {
  it("does not require the shared secret for guest uploads", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM guest_links WHERE id")) {
        return {
          first: {
            id: "g1",
            label: null,
            created_time: null,
            max_file_bytes: null,
            max_file_lifetime_days: null,
            max_file_uploads: null,
            url_expires: null,
            upload_count: 0,
          },
        };
      }
      return undefined;
    });
    const res = await app.request("/guest/g1", undefined, env);
    expect(res.status).toBe(200);
  });

  it("still requires auth for the guest-links admin API", async () => {
    const res = await app.request("/api/guest-links", undefined, createMockEnv());
    expect(res.status).toBe(401);
    const authed = await app.request("/api/guest-links", { headers: authHeaders() }, createMockEnv());
    expect(authed.status).toBe(200);
  });
});
