import type { GuestLinkRow } from "../types";
import { escapeHtml } from "../utils";
import { GUEST_I18N, guestText, type GuestLang } from "../i18n/guest";
import { THEME_BOOTSTRAP_JS, baseCss } from "./theme";

export type GuestUploadResult = {
  items: Array<{ filename: string; url: string }>;
  /** How many links to show before collapsing the list. */
  maxUrls?: number;
};

export type GuestUploadPageOptions = {
  lang: GuestLang;
  /** CSP nonce for the inline script tags. */
  nonce: string;
  message?: string | null;
  isError?: boolean;
  result?: GuestUploadResult;
};

/** Brand mark shared with the admin SPA: a stack of sheets, drawn from primitives. */
const BRAND_MARK =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h5l2 2.5h6A1.5 1.5 0 0 1 20 10v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z" />' +
  '<path d="M9 13.5h6M12 11v5.5" />' +
  "</svg>";

/** Upload badge shown inside the drop zone. */
const UPLOAD_GLYPH =
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 16V4" /><path d="m7.5 8.5 4.5-4.5 4.5 4.5" /><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />' +
  "</svg>";

const GUEST_CSS = `
.guest-shell { max-width: 1080px; margin: 0 auto; padding: var(--space-6) var(--space-6) var(--space-12); }

.guest-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.guest-card {
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-2);
  padding: var(--space-8);
}

.guest-title { font-size: clamp(24px, 3.4vw, 32px); }
.guest-lede { margin-top: var(--space-3); max-width: 62ch; color: var(--text-2); }

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}
.chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface-3);
  color: var(--text-2);
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.guest-flash { margin-top: var(--space-5); }

.result-heading { margin: var(--space-6) 0 var(--space-3); }
.result-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.result-list li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
  padding: 10px var(--space-3) 10px var(--space-4);
  border: 1px solid var(--line);
  border-radius: var(--radius-control);
  background: var(--surface-2);
}
.result-list li.more { justify-content: center; color: var(--text-3); font-weight: 600; }
.result-link {
  flex: 1 1 320px;
  min-width: 0;
  color: var(--accent);
  font-weight: 600;
  word-break: break-all;
}
.copy-btn {
  min-height: 32px;
  padding: 0 13px;
  border: 1px solid var(--accent-line);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--accent);
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  white-space: nowrap;
  transition: background var(--duration-fast) var(--easing);
}
.copy-btn:hover { background: var(--accent-soft); }

.guest-form { margin-top: var(--space-6); }
.form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: var(--space-5);
  align-items: start;
}
.form-col { display: grid; gap: var(--space-5); align-content: start; }
.form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-4);
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: 1px solid var(--line);
}
.form-actions .field-hint { margin: 0; text-align: right; }

.drop-zone { min-height: 224px; padding: var(--space-5); }

@media (max-width: 900px) {
  .form-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 640px) {
  .guest-shell { padding: var(--space-4) var(--space-3) var(--space-10); }
  .guest-card { padding: var(--space-5); border-radius: var(--radius-control); }
  .drop-zone { min-height: 172px; }
  .form-actions { flex-direction: column; align-items: stretch; }
  .form-actions .field-hint { text-align: center; }
  .form-actions .btn { width: 100%; }
}
`;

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
  // Rendered as discrete chips rather than one dot-separated line: four limits in a
  // single sentence is unreadable on a phone.
  const limitChips = [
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
  <script nonce="${nonce}">${THEME_BOOTSTRAP_JS}</script>
  <style>${baseCss()}${GUEST_CSS}</style>
</head>
<body>
  <main class="guest-shell">
    <header class="guest-header">
      <a class="brand" href="/" title="${escapeHtml(tr.back_home)}">
        <span class="brand-mark">${BRAND_MARK}</span>
        <span>PicoShare</span>
      </a>
      <a class="btn ghost small" href="?lang=${nextLang}">${escapeHtml(tr.switch_lang)}</a>
    </header>

    <section class="guest-card">
      <h1 class="guest-title">${escapeHtml(title)}</h1>
      <p class="guest-lede">${escapeHtml(tr.hint_prefix)}</p>
      <ul class="chips">${limitChips.map((chip) => `<li class="chip">${escapeHtml(chip)}</li>`).join("")}</ul>
      ${flash ? `<div class="guest-flash">${flash}</div>` : ""}
      ${resultBlock}
      <form id="guest-form" class="guest-form" method="post" enctype="multipart/form-data">
        <input type="hidden" name="lang" value="${lang}" />
        <div class="form-grid">
          <div class="form-col">
            <div>
              <label for="files">${escapeHtml(tr.files)}</label>
              <input id="files" name="files" type="file" multiple class="hidden" />
            </div>
            <div id="drop-zone" class="drop-zone" role="button" tabindex="0" aria-label="${escapeHtml(tr.drop_choose)}">
              <span class="drop-badge">${UPLOAD_GLYPH}</span>
              <span class="dz-primary">${escapeHtml(tr.drop_choose)}</span>
              <span class="dz-secondary">${escapeHtml(tr.drop_support)}</span>
              <span id="file-list" class="dz-list">${escapeHtml(tr.no_files)}</span>
            </div>
          </div>
          <div class="form-col">
            <div>
              <label for="pastedText">${escapeHtml(tr.or_paste)}</label>
              <textarea id="pastedText" name="pastedText" placeholder="${escapeHtml(tr.paste_placeholder)}"></textarea>
            </div>
            <div>
              <label for="note">${escapeHtml(tr.note_optional)}</label>
              <input id="note" name="note" type="text" maxlength="1000" />
            </div>
          </div>
        </div>
        <div class="form-actions">
          <span id="submit-hint" class="field-hint">${escapeHtml(tr.choose_first)}</span>
          <button type="submit" id="submit-btn" disabled class="btn primary form-submit">${escapeHtml(tr.upload)}</button>
        </div>
      </form>
    </section>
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
