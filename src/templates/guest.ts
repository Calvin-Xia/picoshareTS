import type { GuestLinkRow } from "../types";
import { escapeHtml } from "../utils";
import { GUEST_I18N, guestText, type GuestLang } from "../i18n/guest";

export type GuestUploadResult = {
  items: Array<{ filename: string; url: string }>;
  /** How many links to show before collapsing the list. */
  maxUrls?: number;
};

export type GuestUploadPageOptions = {
  lang: GuestLang;
  /** CSP nonce for the inline script tag. */
  nonce: string;
  message?: string | null;
  isError?: boolean;
  result?: GuestUploadResult;
};

/**
 * Guest upload page.
 *
 * Everything interpolated from user data (link label, filenames, messages) is passed
 * through `escapeHtml`, and the upload result is rendered as anchors built from
 * validated URLs rather than injected markup.
 */
export function guestUploadPage(link: GuestLinkRow, options: GuestUploadPageOptions): string {
  const { lang, nonce, message, isError = false, result } = options;
  const tr = GUEST_I18N[lang];
  const title = link.label || `${tr.guest_link} ${link.id}`;
  const infoParts = [
    link.max_file_bytes
      ? guestText(lang, "max_mb", { size: Math.round(link.max_file_bytes / (1024 * 1024)) })
      : tr.unlimited_size,
    link.max_file_uploads
      ? guestText(lang, "uploads", { used: link.upload_count || 0, max: link.max_file_uploads })
      : tr.unlimited_uploads,
    link.max_file_lifetime_days
      ? guestText(lang, "file_exp_days", { days: link.max_file_lifetime_days })
      : tr.default_exp,
    link.url_expires
      ? guestText(lang, "url_expires", { date: link.url_expires.slice(0, 10) })
      : tr.url_never,
  ];
  const nextLang = lang === "en" ? "zh" : "en";

  const flash = message
    ? `<div class="flash ${isError ? "err" : "ok"}" role="status">${escapeHtml(message)}</div>`
    : "";

  let resultBlock = "";
  if (result && result.items.length > 0) {
    const maxUrls = result.maxUrls ?? 10;
    const shown = result.items.slice(0, maxUrls);
    const hidden = result.items.length - shown.length;
    const rows = shown
      .map(
        (item) =>
          `<li><a class="result-link" href="${escapeHtml(item.url)}">${escapeHtml(item.filename)}</a>` +
          `<button type="button" class="copy-btn" data-url="${escapeHtml(item.url)}">${escapeHtml(tr.copy)}</button></li>`,
      )
      .join("");
    const more = hidden > 0 ? `<li class="more">+${hidden}</li>` : "";
    resultBlock =
      `<div class="flash ok" role="status">${escapeHtml(
        guestText(lang, "uploaded_files", { count: result.items.length }),
      )}</div>` +
      `<h2 class="result-heading">${escapeHtml(tr.links_ready)}</h2>` +
      `<ul class="result-list">${rows}${more}</ul>`;
  }

  return `<!doctype html>
<html lang="${lang === "zh" ? "zh-CN" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>${escapeHtml(tr.page_title)}</title>
  <style>
    :root {
      --bg: #eef1f8;
      --bg-2: #f7f9ff;
      --text: #26354d;
      --muted: #5c6a80;
      --primary: #101b72;
      --accent: #4ec7a7;
      --danger: #eb4b70;
      --blue: #328ecf;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Avenir Next", "SF Pro Text", "Segoe UI", system-ui, sans-serif;
      color: var(--text);
      background:
        radial-gradient(circle at 18% 86%, rgba(68, 95, 255, 0.45), transparent 30%),
        radial-gradient(circle at 80% 30%, rgba(243, 173, 233, 0.5), transparent 30%),
        radial-gradient(circle at 55% 50%, rgba(255, 255, 255, 0.7), transparent 42%),
        linear-gradient(145deg, var(--bg-2), var(--bg));
      min-height: 100vh;
      padding: 22px;
    }
    .wrap { max-width: 1140px; margin: 0 auto; padding: 16px 36px 28px; }
    .top-nav {
      margin: 0 0 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--primary);
      text-decoration: none;
      border: 1px solid rgba(16, 27, 114, 0.2);
      border-radius: 999px;
      padding: 8px 16px;
      font-size: 14px;
      font-weight: 600;
      background: rgba(255, 255, 255, 0.45);
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .back-link:hover { transform: translateY(-1px); background: rgba(255, 255, 255, 0.7); }
    h1 { margin: 0 0 8px; font-size: 46px; letter-spacing: 0.2px; }
    h2.result-heading { font-size: 20px; margin: 18px 0 8px; }
    .hint { color: var(--muted); margin: 0 0 18px; line-height: 1.5; max-width: 880px; }
    .flash {
      margin: 0 0 14px;
      border: 1px solid;
      border-radius: 12px;
      padding: 10px 12px;
      font-size: 15px;
      background: #fff;
    }
    .ok { background: #e8f7f1; color: #1f6b53; border-color: #8dd8bf; }
    .err { background: #fdeef2; color: #942946; border-color: #f3a9bc; }
    .result-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .result-list li {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      background: rgba(255, 255, 255, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.75);
      border-radius: 12px;
      padding: 10px 12px;
    }
    .result-list li.more { justify-content: center; color: var(--muted); }
    .result-link {
      color: var(--primary);
      font-weight: 600;
      text-decoration: none;
      word-break: break-all;
      flex: 1 1 320px;
    }
    .result-link:hover { text-decoration: underline; }
    .copy-btn {
      border: 1px solid var(--blue);
      color: var(--blue);
      background: transparent;
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .copy-btn:hover { background: rgba(50, 142, 207, 0.12); }
    label { display: block; margin: 10px 0 6px; font-weight: 600; color: #4e5d77; }
    input, textarea {
      width: 100%;
      border: 1px solid rgba(150, 165, 195, 0.5);
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 16px;
      background: rgba(255, 255, 255, 0.6);
      color: #40506a;
      outline: none;
    }
    input:focus, textarea:focus {
      border-color: rgba(16, 27, 114, 0.42);
      box-shadow: 0 0 0 3px rgba(16, 27, 114, 0.12);
    }
    textarea { min-height: 150px; resize: vertical; }
    .drop-zone {
      margin-top: 6px;
      min-height: 200px;
      border: 2px dashed rgba(148, 166, 196, 0.6);
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.4);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
      padding: 18px;
      color: #4d6081;
    }
    .drop-zone:focus-visible { outline: 2px solid var(--blue); outline-offset: 3px; }
    .drop-zone.dragover {
      border-color: rgba(34, 130, 255, 0.95);
      background: rgba(207, 231, 255, 0.5);
      box-shadow: inset 0 0 0 2px rgba(53, 143, 255, 0.15);
    }
    .dz-primary { font-size: 18px; font-weight: 700; }
    .dz-secondary { font-size: 13px; color: var(--muted); }
    .dz-list {
      margin-top: 6px;
      width: 100%;
      max-width: 760px;
      font-size: 13px;
      color: #3f5a9b;
      max-height: 96px;
      overflow: auto;
      text-align: left;
      border: 1px solid rgba(150, 165, 195, 0.4);
      border-radius: 10px;
      padding: 8px 10px;
      background: rgba(255, 255, 255, 0.55);
      white-space: pre-line;
    }
    .actions { margin-top: 16px; display: flex; justify-content: flex-end; gap: 12px; align-items: center; }
    .actions .hint { margin: 0; font-size: 13px; }
    .busy-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(17, 24, 39, 0.42);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 95;
    }
    .busy-card {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      background: rgba(255, 255, 255, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.8);
      border-radius: 14px;
      padding: 12px 18px;
      color: #334766;
      font-weight: 700;
      box-shadow: 0 10px 34px rgba(28, 45, 78, 0.25);
    }
    .busy-spinner {
      width: 20px;
      height: 20px;
      border-radius: 999px;
      border: 3px solid rgba(50, 142, 207, 0.25);
      border-top-color: #328ecf;
      animation: busy-spin 0.85s linear infinite;
    }
    @keyframes busy-spin { to { transform: rotate(360deg); } }
    button[type="submit"] {
      background: transparent;
      padding: 10px 22px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid var(--blue);
      border-radius: 25px;
      color: var(--blue);
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
      min-width: 140px;
    }
    button[type="submit"]:hover:not(:disabled) {
      background: var(--blue);
      color: #fff;
      transform: translateY(-1px);
    }
    button[type="submit"]:disabled { opacity: 0.5; cursor: not-allowed; }
    .hidden { display: none !important; }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
    }
    @media (max-width: 980px) {
      .wrap { padding: 8px 12px 24px; }
      h1 { font-size: 34px; }
      .drop-zone { min-height: 170px; }
    }
    @media (max-width: 640px) {
      .wrap { padding: 6px 8px 18px; }
      h1 { font-size: 28px; }
      .hint { font-size: 14px; }
      .back-link { font-size: 12px; padding: 6px 10px; }
      .drop-zone { min-height: 140px; padding: 12px; }
      .dz-primary { font-size: 16px; }
      textarea { min-height: 100px; }
      .actions { flex-direction: column; align-items: stretch; }
      .actions button { width: 100%; }
    }
  </style>
</head>
<body>
  <main class="wrap">
    <div class="top-nav">
      <a class="back-link" href="/">${escapeHtml(tr.back_home)}</a>
      <a class="back-link" href="?lang=${nextLang}">${escapeHtml(tr.switch_lang)}</a>
    </div>
    <h1>${escapeHtml(title)}</h1>
    <p class="hint">${escapeHtml(tr.hint_prefix)} ${escapeHtml(infoParts.join(" · "))}.</p>
    ${flash}
    ${resultBlock}
    <form id="guest-form" method="post" enctype="multipart/form-data">
      <input type="hidden" name="lang" value="${lang}" />
      <label for="files">${escapeHtml(tr.files)}</label>
      <input id="files" name="files" type="file" multiple class="hidden" />
      <div id="drop-zone" class="drop-zone" role="button" tabindex="0" aria-label="${escapeHtml(tr.drop_choose)}">
        <div class="dz-primary">${escapeHtml(tr.drop_choose)}</div>
        <div class="dz-secondary">${escapeHtml(tr.drop_support)}</div>
        <div id="file-list" class="dz-list">${escapeHtml(tr.no_files)}</div>
      </div>
      <label for="pastedText">${escapeHtml(tr.or_paste)}</label>
      <textarea id="pastedText" name="pastedText" placeholder="${escapeHtml(tr.paste_placeholder)}"></textarea>
      <label for="note">${escapeHtml(tr.note_optional)}</label>
      <input id="note" name="note" type="text" maxlength="1000" />
      <div class="actions">
        <span id="submit-hint" class="hint">${escapeHtml(tr.choose_first)}</span>
        <button type="submit" id="submit-btn" disabled>${escapeHtml(tr.upload)}</button>
      </div>
    </form>
  </main>
  <div id="guest-busy" class="busy-backdrop hidden" aria-live="polite" aria-busy="true">
    <div class="busy-card">
      <span class="busy-spinner" aria-hidden="true"></span>
      <span>${escapeHtml(tr.upload_wait)}</span>
    </div>
  </div>
  <script nonce="${nonce}">
    (function() {
      // The upload replaces this document, and the CSP that is still in force trusts only
      // THIS script tag's nonce - so send it along for the replacement to reuse.
      var pageNonce = (document.currentScript && document.currentScript.nonce) || '';
      var form = document.getElementById('guest-form');
      var filesInput = document.getElementById('files');
      var dropZone = document.getElementById('drop-zone');
      var fileList = document.getElementById('file-list');
      var guestBusy = document.getElementById('guest-busy');
      var submitBtn = document.getElementById('submit-btn');
      var submitHint = document.getElementById('submit-hint');
      var pasteArea = document.getElementById('pastedText');
      var noteInput = document.getElementById('note');
      var selectedFiles = [];
      var uploading = false;

      function syncState() {
        if (!selectedFiles.length) {
          fileList.textContent = ${JSON.stringify(tr.no_files)};
        } else {
          fileList.textContent = selectedFiles.map(function(f, idx) {
            return (idx + 1) + '. ' + f.name;
          }).join('\\n');
        }
        var hasInput = selectedFiles.length > 0 || (pasteArea.value || '').trim().length > 0;
        submitBtn.disabled = !hasInput || uploading;
        submitHint.classList.toggle('hidden', hasInput);
      }

      filesInput.addEventListener('change', function() {
        selectedFiles = Array.prototype.slice.call(filesInput.files || []);
        syncState();
      });

      dropZone.addEventListener('click', function() { filesInput.click(); });
      dropZone.addEventListener('keydown', function(evt) {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          filesInput.click();
        }
      });

      ['dragenter', 'dragover'].forEach(function(type) {
        dropZone.addEventListener(type, function(evt) {
          evt.preventDefault();
          dropZone.classList.add('dragover');
        });
      });
      ['dragleave', 'dragend'].forEach(function(type) {
        dropZone.addEventListener(type, function(evt) {
          evt.preventDefault();
          dropZone.classList.remove('dragover');
        });
      });
      dropZone.addEventListener('drop', function(evt) {
        evt.preventDefault();
        dropZone.classList.remove('dragover');
        var files = Array.prototype.slice.call((evt.dataTransfer && evt.dataTransfer.files) || []);
        if (files.length) {
          selectedFiles = files;
          syncState();
        }
      });

      pasteArea.addEventListener('input', syncState);

      Array.prototype.forEach.call(document.querySelectorAll('.copy-btn'), function(btn) {
        btn.addEventListener('click', function() {
          var url = btn.getAttribute('data-url') || '';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function() {
              btn.textContent = ${JSON.stringify(tr.copied)};
            }).catch(function() {
              btn.textContent = url;
            });
          } else {
            btn.textContent = url;
          }
        });
      });

      form.addEventListener('submit', function(evt) {
        evt.preventDefault();
        if (uploading) return;
        var pastedText = (pasteArea.value || '').trim();
        var files = selectedFiles.length
          ? selectedFiles
          : Array.prototype.slice.call(filesInput.files || []);
        if (!files.length && !pastedText) {
          syncState();
          return;
        }
        uploading = true;
        syncState();
        guestBusy.classList.remove('hidden');
        // Built field by field on purpose: FormData(form) would also carry the file
        // input's own selection, sending every selected file twice.
        var fd = new FormData();
        var langField = form.querySelector('input[name="lang"]');
        if (langField) fd.append('lang', langField.value);
        files.forEach(function(f) { fd.append('files', f); });
        if (pastedText) fd.append('pastedText', pastedText);
        if ((noteInput.value || '').trim()) fd.append('note', noteInput.value.trim());
        fetch(location.href, {
          method: 'POST',
          body: fd,
          headers: pageNonce ? { 'X-Page-Nonce': pageNonce } : {},
        })
          .then(function(r) { return r.text(); })
          .then(function(html) {
            document.open();
            document.write(html);
            document.close();
          })
          .catch(function() {
            uploading = false;
            syncState();
            guestBusy.classList.add('hidden');
          });
      });

      syncState();
    })();
  </script>
</body>
</html>`;
}
