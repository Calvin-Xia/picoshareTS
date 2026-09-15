import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { htmlPage } from "../src/templates/admin";
import { guestUploadPage } from "../src/templates/guest";
import { ADMIN_I18N } from "../src/i18n/admin";
import { GUEST_I18N } from "../src/i18n/guest";
import type { GuestLinkRow } from "../src/types";

const guestLink: GuestLinkRow = {
  id: "abc1234567",
  label: "Client upload",
  created_time: "2026-01-01T00:00:00.000Z",
  max_file_bytes: null,
  max_file_lifetime_days: null,
  max_file_uploads: null,
  url_expires: null,
  upload_count: 0,
};

describe("admin template", () => {
  it("binds the inline script to the request nonce", () => {
    const html = htmlPage("test-nonce-value");
    expect(html).toContain('<script nonce="test-nonce-value">');
  });

  it("does not load third-party assets", () => {
    const html = htmlPage("n");
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("unpkg.com");
    expect(html).not.toContain("cdn.jsdelivr.net");
  });

  it("embeds the shared dictionary", () => {
    const html = htmlPage("n");
    expect(html).toContain("var I18N = {");
    expect(html).toContain("login_title");
    expect(html).toContain("audit_log");
  });

  it("exposes the users and audit views", () => {
    const html = htmlPage("n");
    expect(html).toContain('id="menu-users"');
    expect(html).toContain('id="menu-audit"');
    expect(html).toContain("createUsersView");
    expect(html).toContain("createAuditView");
  });

  it("has no unresolved template interpolation", () => {
    const html = htmlPage("n");
    expect(html).not.toContain("${");
  });

  it("emits usable escapes inside the inline script", () => {
    const html = htmlPage("n");
    // This code lives inside a template literal: a lone `\w` collapses to `w` there,
    // which silently breaks the translator's {placeholder} replacement.
    expect(html).toContain("/\\{(\\w+)\\}/g");
    expect(html).not.toContain("{w+}");
  });

  it("interpolates placeholders with the emitted regex", () => {
    const html = htmlPage("n");
    const replaceSource = /return template\.replace\((.+?), function/.exec(html)?.[1];
    expect(replaceSource).toBeTruthy();
    const regex = new Function(`return ${replaceSource}`)() as RegExp;
    expect("Showing {shown} of {total}".replace(regex, (_match, name: string) => (name === "shown" ? "1" : "2")))
      .toBe("Showing 1 of 2");
  });
});

describe("admin i18n", () => {
  it("keeps en and zh in sync", () => {
    const en = Object.keys(ADMIN_I18N.en).sort();
    const zh = Object.keys(ADMIN_I18N.zh).sort();
    expect(zh).toEqual(en);
  });

  it("defines every key the SPA asks for", () => {
    // Read as a plain path: the workers-types URL/URLSearchParams globals are not
    // interchangeable with node's, so `new URL(...)` would not type-check here.
    const source = readFileSync("src/templates/admin.ts", "utf8");
    const keys = new Set<string>();
    const pattern = /\bt\('([a-z0-9_]+)'/gi;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(source)) !== null) {
      keys.add(match[1]);
    }
    expect(keys.size).toBeGreaterThan(50);
    const missing = [...keys].filter((key) => !(key in ADMIN_I18N.en) || !(key in ADMIN_I18N.zh));
    expect(missing).toEqual([]);
  });

  it("has no empty translations", () => {
    for (const lang of ["en", "zh"] as const) {
      const empty = Object.entries(ADMIN_I18N[lang])
        .filter(([, value]) => !String(value).trim())
        .map(([key]) => key);
      expect(empty).toEqual([]);
    }
  });
});

describe("guest template", () => {
  it("keeps en and zh in sync", () => {
    expect(Object.keys(GUEST_I18N.zh).sort()).toEqual(Object.keys(GUEST_I18N.en).sort());
  });

  it("escapes a hostile link label", () => {
    const html = guestUploadPage(
      { ...guestLink, label: '<script>alert("x")</script>' },
      { lang: "en", nonce: "n" },
    );
    expect(html).not.toContain('<script>alert("x")</script>');
    expect(html).toContain("&lt;script&gt;");
  });

  it("escapes a hostile error message", () => {
    const html = guestUploadPage(guestLink, {
      lang: "en",
      nonce: "n",
      isError: true,
      message: 'File "<img src=x onerror=alert(1)>" is too large',
    });
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img");
  });

  it("binds the inline script to the nonce", () => {
    const html = guestUploadPage(guestLink, { lang: "en", nonce: "guest-nonce" });
    expect(html).toContain('<script nonce="guest-nonce">');
  });

  it("renders upload results as links without external dependencies", () => {
    const html = guestUploadPage(guestLink, {
      lang: "en",
      nonce: "n",
      result: {
        items: [
          { filename: "a.txt", url: "https://files.example/-aaa1112222" },
          { filename: "b.txt", url: "https://files.example/-bbb1112222" },
        ],
      },
    });
    expect(html).toContain('href="https://files.example/-aaa1112222"');
    expect(html).toContain("a.txt");
    expect(html).toContain("Uploaded 2 file(s)");
    expect(html).not.toContain("fonts.googleapis.com");
  });

  it("collapses long result lists", () => {
    const items = Array.from({ length: 12 }, (_, index) => ({
      filename: `f${index}.txt`,
      url: `https://files.example/-f${index}`,
    }));
    const html = guestUploadPage(guestLink, { lang: "en", nonce: "n", result: { items, maxUrls: 10 } });
    expect(html).toContain("+2");
    expect(html).not.toContain("f11.txt");
  });

  it("disables the submit button until input exists", () => {
    const html = guestUploadPage(guestLink, { lang: "en", nonce: "n" });
    expect(html).toContain('id="submit-btn" disabled');
    expect(html).toContain("syncState()");
  });

  it("sends each selected file exactly once", () => {
    const html = guestUploadPage(guestLink, { lang: "en", nonce: "n" });
    // `new FormData(form)` would include the file input's own selection on top of the
    // explicitly appended files, uploading everything twice.
    expect(html).not.toContain("new FormData(form)");
    expect(html).toContain("var fd = new FormData();");
  });

  it("localizes the page", () => {
    const html = guestUploadPage({ ...guestLink, label: null }, { lang: "zh", nonce: "n" });
    expect(html).toContain("访客链接");
    expect(html).toContain('lang="zh-CN"');
    expect(html).toContain("无需登录即可上传文件");
  });
});
