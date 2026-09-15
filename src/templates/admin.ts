import { ADMIN_I18N } from "../i18n/admin";
import { THEME_BOOTSTRAP_JS, baseCss } from "./theme";

/** Brand mark shared with the guest page: a stack of sheets. Drawn from primitives. */
const BRAND_MARK =
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h5l2 2.5h6A1.5 1.5 0 0 1 20 10v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z" />' +
  '<path d="M9 13.5h6M12 11v5.5" />' +
  "</svg>";

const CHEVRON_DOWN =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>';

const SUN_ICON =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4' +
  'M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" /></svg>';

const MOON_ICON =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" /></svg>';

const INFO_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.8h.01" /></svg>';

const SETTINGS_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="3" /><path d="M12 3v2.2M12 18.8V21M4.2 7.5l1.9 1.1M17.9 15.4l1.9 1.1' +
  'M4.2 16.5l1.9-1.1M17.9 8.6l1.9-1.1" /></svg>';

const USERS_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="9.5" cy="8" r="3.2" /><path d="M3.5 19.5a6 6 0 0 1 12 0" /><path d="M16.5 5.4a3.2 3.2 0 0 1 0 6.2' +
  'M17.5 14.6a6 6 0 0 1 3 4.9" /></svg>';

const AUDIT_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M4 19V5M4 19h16" /><path d="M8 15.5v-3M12 15.5v-7M16 15.5v-4.5" /></svg>';

const LOGOUT_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M15 5.5V4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.5" />' +
  '<path d="M11 12h9M17 8.5l3.5 3.5L17 15.5" /></svg>';

/**
 * Styles specific to the admin shell. Tokens and the shared primitives come from
 * `baseCss()`; this block only lays out the console.
 */
const ADMIN_CSS = `
.shell { min-height: 100dvh; padding-bottom: var(--space-12); }

/* ---------------------------------------------------------------- top bar */
.topbar {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  border-bottom: 1px solid var(--line);
  background: var(--canvas);
}
@supports (backdrop-filter: blur(4px)) {
  .topbar {
    background: var(--canvas-translucent);
    backdrop-filter: blur(14px) saturate(150%);
  }
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  height: var(--header-h);
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 var(--space-6);
}
.topbar-left { display: flex; align-items: center; gap: var(--space-5); min-width: 0; }
.topbar-right { display: flex; align-items: center; gap: var(--space-2); }

.nav {
  display: flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: var(--shadow-1);
}
.nav-item {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-2);
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background var(--duration-fast) var(--easing), color var(--duration-fast) var(--easing);
}
.nav-item:hover { background: var(--surface-3); color: var(--text); }
.nav-item[aria-current="page"] { background: var(--accent); color: var(--on-accent); }
.nav-item[aria-current="page"]:hover { background: var(--accent-hover); color: var(--on-accent); }

.top-right { position: relative; }
.sys-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--text-2);
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--shadow-1);
  transition: background var(--duration-fast) var(--easing), color var(--duration-fast) var(--easing);
}
.sys-toggle:hover { background: var(--surface-3); color: var(--text); }
.sys-toggle[aria-expanded="true"] { color: var(--accent); border-color: var(--accent-line); background: var(--accent-soft); }
.sys-toggle .chev { transition: transform var(--duration-fast) var(--easing); }
.sys-toggle[aria-expanded="true"] .chev { transform: rotate(180deg); }

.system-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  display: none;
  min-width: 232px;
  padding: 6px;
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-3);
  z-index: var(--z-menu);
}
.system-menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--text-2);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}
.system-menu button:hover { background: var(--surface-3); color: var(--text); }
.system-menu button .icon { color: var(--text-3); }
.system-menu button:hover .icon { color: var(--accent); }
.system-menu .menu-sep { height: 1px; margin: 5px 6px; background: var(--line); }
.menu-icon { color: currentColor; }

/* The toggle shows the theme it will switch TO, driven purely by CSS. */
.theme-icon-sun { display: none; }
.theme-icon-moon { display: inline-flex; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .theme-icon-sun { display: inline-flex; }
  :root:not([data-theme="light"]) .theme-icon-moon { display: none; }
}
:root[data-theme="dark"] .theme-icon-sun { display: inline-flex; }
:root[data-theme="dark"] .theme-icon-moon { display: none; }

/* ------------------------------------------------------------------ login */
#login { max-width: 400px; margin: 11vh auto 0; }
.login-card {
  padding: var(--space-8);
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-3);
}
.login-brand { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: var(--space-6); }
.login-title { text-align: center; font-size: 25px; }
.login-sub { margin: 6px 0 var(--space-6); text-align: center; color: var(--text-3); font-size: 14px; }
.login-help { margin-top: var(--space-5); text-align: center; }
#login .btn.form-submit { width: 100%; }

/* --------------------------------------------------------------- page body */
.page {
  max-width: 1240px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-6) 0;
}
.page > #flash { margin-bottom: var(--space-5); }
main:focus { outline: none; }

.view-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
  margin-bottom: var(--space-5);
}
.view-head h1 { font-size: 24px; }
.stack-wide { max-width: 100%; }

/* --------------------------------------------------------------- uploader */
.upload-grid { display: grid; gap: var(--space-5); max-width: 900px; width: 100%; }
.upload-grid > h1 { margin-bottom: var(--space-1); }
.form-pair {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: var(--space-5);
  align-items: start;
}
@media (max-width: 700px) {
  .form-pair { grid-template-columns: minmax(0, 1fr); }
}
#upload-file { display: none; }

/* -------------------------------------------------------------- files list */
/* The compact timestamp format used in list tables keeps the 8 columns inside a
   1280px viewport; narrower screens get the wrapper's horizontal scroll. */
.files-table { min-width: 1080px; }
.file-cell { display: inline-flex; align-items: center; gap: 10px; min-width: 0; }
.file-name {
  display: inline-block;
  max-width: 300px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--text);
  font-weight: 600;
  text-decoration: none;
}
.file-name:hover { color: var(--accent); text-decoration: underline; }
/* A letter chip instead of an icon: legible at 26px and needs no icon font. The tint
   is decorative; the type is carried by the text, so contrast never depends on it. */
.file-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 24px;
  flex: none;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--surface-3);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.file-icon.type-image { background: rgba(59, 130, 246, 0.14); }
.file-icon.type-pdf { background: rgba(239, 68, 68, 0.14); }
.file-icon.type-text { background: rgba(16, 185, 129, 0.14); }
.file-icon.type-video { background: rgba(139, 92, 246, 0.14); }
.file-icon.type-audio { background: rgba(217, 70, 239, 0.14); }
.file-icon.type-archive { background: rgba(245, 158, 11, 0.16); }
.file-icon.type-code { background: rgba(99, 102, 241, 0.14); }
.file-icon.type-other { background: var(--surface-3); }

.select-cell { width: 44px; text-align: center; }
.select-cell input { width: 16px; height: 16px; margin: 0; accent-color: var(--accent); cursor: pointer; }
td.select-cell { padding-right: 0; }
/* Timestamps, sizes and counters must not wrap mid-token. */
.num {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
/* Shrink the action cluster to its content so the text columns take the slack. The
   cell must not wrap, otherwise 1% resolves to the widest single button instead of
   the whole row and the buttons stack vertically. */
td.actions { width: 1%; }
td.actions .inline-actions { flex-wrap: nowrap; }
td.actions .btn { vertical-align: middle; }

.toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: var(--space-4);
}
.search-field { position: relative; flex: 0 1 440px; min-width: 190px; }
.search-field .icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-3);
  pointer-events: none;
}
/* Out-specifies the shared input padding rule in the base stylesheet. */
.toolbar .search-field input[type="search"] { padding-left: 36px; }
.toolbar select { width: auto; min-width: 130px; }

.bulk-bar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
  padding: 7px 8px 7px 14px;
  border: 1px solid var(--accent-line);
  border-radius: var(--radius-control);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 13.5px;
  font-weight: 650;
}
.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-top: var(--space-4);
}
.pagination .small { font-variant-numeric: tabular-nums; }

/* ------------------------------------------------------- file preview card */
.file-preview {
  position: fixed;
  top: 0;
  left: 0;
  z-index: var(--z-preview);
  width: 288px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-3);
  pointer-events: none;
}
.file-preview-title {
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.file-preview img {
  display: block;
  width: 100%;
  height: 176px;
  object-fit: contain;
  background: var(--surface-3);
}

/* ------------------------------------------------------------------- views */
.settings-form { max-width: 640px; }
.settings-form h3 {
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--line);
  color: var(--text-3);
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(196px, 1fr));
  gap: var(--space-4);
}
/* Keep card widths identical between rows: auto-fit alone makes a 3-item row wider
   than a 4-item row, so the columns stop lining up. */
@media (min-width: 1000px) {
  .stat-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
/* Same responsive behaviour as .stat-grid, but for grouped form controls. */
.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(196px, 1fr));
  gap: var(--space-4);
  align-items: start;
}
.stat {
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-1);
}
.stat-label {
  display: block;
  color: var(--text-3);
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.stat-value {
  display: block;
  margin-top: 6px;
  color: var(--text);
  font-size: 23px;
  font-weight: 650;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.stat-note { display: block; margin-top: 3px; color: var(--text-3); font-size: 12.5px; }

.links-panel .link-row { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
.links-panel a { word-break: break-all; font-weight: 600; }
.links-panel .field-hint { margin-top: 2px; }
.kv { display: grid; gap: 3px; }
.kv dt { color: var(--text-3); font-size: 12.5px; font-weight: 650; }
.kv dd { margin: 0; color: var(--text); word-break: break-word; }

/* ------------------------------------------------------------ responsive */
@media (max-width: 1024px) {
  .topbar-inner { padding: 0 var(--space-4); gap: var(--space-3); }
  .page { padding: var(--space-5) var(--space-4) 0; }
  .topbar-left { gap: var(--space-3); }
}
@media (max-width: 860px) {
  .brand-name { display: none; }
  .nav-item { padding: 0 11px; font-size: 13px; }
}
@media (max-width: 640px) {
  .topbar-inner {
    height: auto;
    min-height: var(--header-h);
    flex-wrap: wrap;
    padding: var(--space-3) var(--space-4);
    gap: var(--space-3);
  }
  .topbar-left { flex: 1 1 100%; justify-content: space-between; }
  .topbar-right { flex: 1 1 100%; justify-content: flex-end; }
  .brand-name { display: inline; }
  .nav { flex: 1 1 auto; justify-content: space-between; }
  .nav-item { flex: 1 1 auto; justify-content: center; padding: 0 6px; }

  /* Table becomes a stack of labelled cards. */
  .table-wrap { border: 0; background: transparent; box-shadow: none; border-radius: 0; }
  table.files-table { min-width: 0; }
  table.files-table thead { display: none; }
  table.files-table tbody { display: flex; flex-direction: column; gap: var(--space-3); }
  table.files-table tr {
    display: flex;
    flex-direction: column;
    padding: var(--space-4);
    border: 1px solid var(--line);
    border-radius: var(--radius-surface);
    background: var(--surface);
    box-shadow: var(--shadow-1);
  }
  table.files-table td {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: 3px 0;
    border: 0;
  }
  /* Only labelled cells get a leading label; an always-on pseudo element would count
     as a flex item and push the filename cell to the right. */
  table.files-table td[data-label]::before {
    content: attr(data-label);
    flex: none;
    color: var(--text-3);
    font-size: 12px;
    font-weight: 650;
  }
  table.files-table td.select-cell { display: none; }
  table.files-table td.actions {
    /* Undo the desktop content-width hack: as a flex item, width 1% would collapse
       the cell and let the buttons blow out of the card. */
    width: auto;
    justify-content: flex-end;
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--line);
  }
  table.files-table td.actions .inline-actions { flex-wrap: wrap; }
  table.files-table td.actions::before { display: none; }
  .file-name { max-width: 100%; }
  .toolbar .search-field { flex: 1 1 100%; }
  .toolbar select { flex: 1 1 auto; }
  .pagination { justify-content: space-between; }
}
`;

/**
 * Admin SPA shell. `nonce` is the per-request CSP nonce created by the security
 * headers middleware; the inline scripts carry it so `script-src` stays restricted to
 * this page's own code.
 */
export function htmlPage(nonce: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>PicoShare TS</title>
  <script nonce="${nonce}">${THEME_BOOTSTRAP_JS}</script>
  <style>${baseCss()}${ADMIN_CSS}</style>
</head>
<body>
  <a href="#main" class="skip-link">Skip to main content</a>

  <section id="login" aria-labelledby="login-title">
    <div class="login-card">
      <div class="login-brand">
        <span class="brand-mark">${BRAND_MARK}</span>
        <span class="brand">PicoShare</span>
      </div>
      <h1 id="login-title" class="login-title">Welcome Back</h1>
      <p id="login-subtitle" class="login-sub">Sign in to your account to continue</p>
      <form id="login-form" class="stack">
        <div>
          <label id="pw-label" for="pw">Passphrase</label>
          <input id="pw" type="password" autocomplete="current-password" placeholder="Enter your passphrase" autofocus />
        </div>
        <button class="btn primary form-submit" id="login-btn" type="submit">Sign In</button>
      </form>
      <p id="login-help" class="small login-help">Authentication uses the shared secret configured on the worker.</p>
    </div>
  </section>

  <div id="app" class="shell hidden">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="topbar-left">
          <span class="brand">
            <span class="brand-mark">${BRAND_MARK}</span>
            <span class="brand-name">PicoShare</span>
          </span>
          <nav class="nav" aria-label="Primary">
            <button type="button" class="nav-item" data-view="upload" aria-current="page"><span id="nav-upload-text">Upload</span></button>
            <button type="button" class="nav-item" data-view="files"><span id="nav-files-btn">Files</span></button>
            <button type="button" class="nav-item" data-view="guestLinks"><span id="nav-guest-btn">Guest Links</span></button>
          </nav>
        </div>
        <div class="topbar-right">
          <button id="lang-toggle" type="button" class="icon-btn lang-btn" aria-label="Switch language">中文</button>
          <button id="theme-toggle" type="button" class="icon-btn" aria-pressed="false">
            <span class="theme-icon theme-icon-sun">${SUN_ICON}</span>
            <span class="theme-icon theme-icon-moon">${MOON_ICON}</span>
          </button>
          <div class="top-right">
            <button id="system-toggle" class="sys-toggle" type="button" aria-haspopup="menu" aria-expanded="false">
              <span id="system-toggle-text">System</span>
              <span class="icon chev">${CHEVRON_DOWN}</span>
            </button>
            <div id="system-menu" class="system-menu" role="menu" aria-label="System pages">
              <button id="menu-system-info" type="button" data-view="systemInfo" role="menuitem">
                <span class="icon menu-icon">${INFO_ICON}</span><span id="label-system-info">System Information</span>
              </button>
              <button id="menu-settings" type="button" data-view="settings" role="menuitem">
                <span class="icon menu-icon">${SETTINGS_ICON}</span><span id="label-settings">Settings</span>
              </button>
              <button id="menu-users" type="button" data-view="users" role="menuitem">
                <span class="icon menu-icon">${USERS_ICON}</span><span id="label-users">Users</span>
              </button>
              <button id="menu-audit" type="button" data-view="audit" role="menuitem">
                <span class="icon menu-icon">${AUDIT_ICON}</span><span id="label-audit">Audit Log</span>
              </button>
              <div class="menu-sep"></div>
              <button type="button" id="logout-btn" role="menuitem">
                <span class="icon menu-icon">${LOGOUT_ICON}</span><span id="label-logout">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>

    <div class="page">
      <div id="flash" class="flash hidden" role="status" aria-live="polite"></div>

      <div id="confirm-backdrop" class="modal-backdrop hidden" role="presentation">
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <h2 id="confirm-title">Confirm action</h2>
          <p id="confirm-text">Are you sure?</p>
          <div class="row">
            <button id="confirm-cancel" type="button" class="btn secondary">Cancel</button>
            <button id="confirm-ok" type="button" class="btn danger">Delete</button>
          </div>
        </section>
      </div>
      <div id="pw-backdrop" class="modal-backdrop hidden" role="presentation">
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="pw-modal-title">
          <h2 id="pw-modal-title">Set new password</h2>
          <p id="pw-modal-target" class="small"></p>
          <label for="pw-modal-input" id="pw-modal-label">New password</label>
          <input id="pw-modal-input" type="password" autocomplete="new-password" minlength="8" />
          <div class="row" style="margin-top: 16px;">
            <button id="pw-modal-cancel" type="button" class="btn secondary">Cancel</button>
            <button id="pw-modal-save" type="button" class="btn primary">Save</button>
          </div>
        </section>
      </div>
      <div id="file-preview" class="file-preview hidden" aria-hidden="true">
        <div id="file-preview-title" class="file-preview-title"></div>
        <img id="file-preview-image" alt="Image preview" />
      </div>
      <div id="busy-backdrop" class="busy-backdrop hidden" aria-live="polite" aria-busy="true">
        <div class="busy-card">
          <span class="busy-spinner" aria-hidden="true"></span>
          <span id="busy-text">Uploading, please wait...</span>
        </div>
      </div>

      <main id="main" tabindex="-1"></main>
    </div>
  </div>

  <script nonce="${nonce}">
    (function() {
      var state = {
        pw: localStorage.getItem('ps_pw') || '',
        view: 'upload',
        selectedId: null,
        files: [],
        filesTotal: 0,
        filesLimit: 100,
        filesOffset: 0,
        filesSearch: '',
        filesStatus: 'all',
        selectedIds: [],
        guestLinks: [],
        users: [],
        audit: { items: [], total: 0, limit: 100, offset: 0, action: '', actions: [] },
        settings: { storeForever: true, defaultDays: 30, retentionDays: 30 },
        systemInfo: null,
        downloadsUniqueOnly: false,
        lang: localStorage.getItem('ps_lang') === 'zh' ? 'zh' : 'en',
      };

      var I18N = ${JSON.stringify(ADMIN_I18N)};

      // Static markup only: these are never built from user data, so the html attribute
      // is safe for them.
      var ICONS = {
        search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
        upload: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16"/></svg>',
        empty: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h5l2 2.5h6A1.5 1.5 0 0 1 20 10v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17z"/></svg>',
        emptySearch: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
        emptyUsers: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"/></svg>',
        emptyAudit: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M8 15.5v-3M12 15.5v-7M16 15.5v-4.5"/></svg>',
        sun: ${JSON.stringify(SUN_ICON)},
        moon: ${JSON.stringify(MOON_ICON)},
      };

      var pwEl = document.getElementById('pw');
      var loginBtn = document.getElementById('login-btn');
      var loginEl = document.getElementById('login');
      var appEl = document.getElementById('app');
      var mainEl = document.getElementById('main');
      var flashEl = document.getElementById('flash');
      var langToggle = document.getElementById('lang-toggle');
      var themeToggle = document.getElementById('theme-toggle');
      var systemToggle = document.getElementById('system-toggle');
      var systemMenu = document.getElementById('system-menu');
      var confirmBackdrop = document.getElementById('confirm-backdrop');
      var confirmCancel = document.getElementById('confirm-cancel');
      var confirmOk = document.getElementById('confirm-ok');
      var confirmTitle = document.getElementById('confirm-title');
      var confirmText = document.getElementById('confirm-text');
      var filePreview = document.getElementById('file-preview');
      var filePreviewTitle = document.getElementById('file-preview-title');
      var filePreviewImage = document.getElementById('file-preview-image');
      var busyBackdrop = document.getElementById('busy-backdrop');
      var busyText = document.getElementById('busy-text');

      function p(n) {
        return n < 10 ? '0' + n : String(n);
      }

      function t(key, vars) {
        var template = (I18N[state.lang] && I18N[state.lang][key]) || (I18N.en && I18N.en[key]) || key;
        if (!vars) return template;
        // Backslashes are doubled: this code lives inside a template literal, where an
        // unrecognised escape such as \\w would silently collapse to 'w'.
        return template.replace(/\\{(\\w+)\\}/g, function(match, name) {
          var value = vars[name];
          return value === undefined || value === null ? match : String(value);
        });
      }

      function showError(err) {
        setFlash(String((err && err.message) || err), true);
      }

      function setFlash(msg, isError) {
        flashEl.textContent = msg;
        flashEl.className = msg ? ('flash ' + (isError ? 'err' : 'ok')) : 'flash hidden';
      }

      function setBusy(on, msg) {
        if (msg) busyText.textContent = msg;
        if (on) busyBackdrop.classList.remove('hidden');
        else busyBackdrop.classList.add('hidden');
      }

      /* ------------------------------------------------------------- theme */
      var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

      function resolvedTheme() {
        var pinned = document.documentElement.getAttribute('data-theme');
        if (pinned === 'light' || pinned === 'dark') return pinned;
        return darkQuery && darkQuery.matches ? 'dark' : 'light';
      }

      function syncThemeButton() {
        var next = resolvedTheme() === 'dark' ? 'light' : 'dark';
        themeToggle.setAttribute('aria-pressed', resolvedTheme() === 'dark' ? 'true' : 'false');
        // Literal keys so the template test can see which dictionary entries are needed.
        var label = next === 'dark' ? t('theme_to_dark') : t('theme_to_light');
        themeToggle.setAttribute('aria-label', label);
        themeToggle.setAttribute('title', label);
      }

      function toggleTheme() {
        var next = resolvedTheme() === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('ps_theme', next); } catch (err) { /* private mode */ }
        syncThemeButton();
      }

      if (darkQuery && darkQuery.addEventListener) {
        darkQuery.addEventListener('change', syncThemeButton);
      }

      /* ---------------------------------------------------------- feedback */
      function showFieldError(fieldId, message) {
        var field = document.getElementById(fieldId);
        if (!field) return;
        field.setAttribute('aria-invalid', 'true');
        var errorEl = field.parentNode.querySelector('.field-error');
        if (!errorEl) {
          errorEl = document.createElement('div');
          errorEl.className = 'field-error';
          errorEl.setAttribute('role', 'alert');
          field.parentNode.appendChild(errorEl);
        }
        errorEl.textContent = message;
      }

      function clearFieldError(fieldId) {
        var field = document.getElementById(fieldId);
        if (!field) return;
        field.removeAttribute('aria-invalid');
        var errorEl = field.parentNode.querySelector('.field-error');
        if (errorEl) errorEl.remove();
      }

      function clearAllFieldErrors() {
        document.querySelectorAll('.field-error').forEach(function(el) { el.remove(); });
        document.querySelectorAll('[aria-invalid]').forEach(function(el) { el.removeAttribute('aria-invalid'); });
      }

      function confirmAction(message, okLabel) {
        return new Promise(function(resolve) {
          confirmTitle.textContent = t('confirm_action');
          confirmText.textContent = message;
          confirmOk.textContent = okLabel || t('delete');
          confirmBackdrop.classList.remove('hidden');
          function cleanup() {
            confirmBackdrop.classList.add('hidden');
            confirmOk.removeEventListener('click', onOk);
            confirmCancel.removeEventListener('click', onCancel);
          }
          function onOk() { cleanup(); resolve(true); }
          function onCancel() { cleanup(); resolve(false); }
          confirmOk.addEventListener('click', onOk);
          confirmCancel.addEventListener('click', onCancel);
        });
      }

      function formatSize(bytes) {
        if (bytes == null) return t('not_available');
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
        return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
      }

      function formatDateTime(dateStr) {
        if (!dateStr) return t('not_available');
        var d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return formatDate(d);
      }

      function formatDate(d) {
        if (!d) return t('not_available');
        if (typeof d === 'string') {
          d = new Date(d);
          if (isNaN(d.getTime())) return d;
        }
        var offset = -d.getTimezoneOffset();
        var sign = offset >= 0 ? '+' : '-';
        var oh = p(Math.floor(Math.abs(offset) / 60));
        var om = p(Math.abs(offset) % 60);
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
          ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) +
          ' ' + sign + oh + om;
      }

      // List tables repeat a timestamp on every row, so the seconds and the UTC offset
      // are pure noise there: they cost ~85px per column and never vary. The exact
      // value stays available as the cell's tooltip.
      function formatDateCompact(d) {
        if (!d) return t('not_available');
        if (typeof d === 'string') {
          d = new Date(d);
          if (isNaN(d.getTime())) return d;
        }
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
          ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
      }

      function dateCell(value, label) {
        return el('td', {
          class: 'num',
          text: formatDateCompact(value),
          title: formatDateTime(value),
          'data-label': label,
        });
      }

      function parseUa(uaRaw) {
        var ua = String(uaRaw || '').toLowerCase();
        var browser = 'Unknown';
        var platform = '';
        if (ua.includes('edg/')) browser = 'Edge';
        else if (ua.includes('chrome/') && !ua.includes('edg/')) browser = 'Chrome';
        else if (ua.includes('firefox/')) browser = 'Firefox';
        else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari';
        else if (ua.includes('wget/')) browser = 'Wget';
        else if (ua.includes('curl/')) browser = 'curl';

        if (ua.includes('android')) platform = 'Android';
        else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios')) platform = 'iOS';
        else if (ua.includes('windows')) platform = 'Windows';
        else if (ua.includes('mac os') || ua.includes('macintosh')) platform = 'macOS';
        else if (ua.includes('linux')) platform = 'Linux';

        return { browser: browser, platform: platform };
      }

      function fileExtension(filename) {
        var idx = filename.lastIndexOf('.');
        if (idx <= 0 || idx === filename.length - 1) return '';
        return filename.slice(idx + 1).toLowerCase();
      }

      function fileTypeInfo(file) {
        var ct = String(file.content_type || '').toLowerCase();
        var ext = fileExtension(String(file.filename || ''));

        if (ct.indexOf('image/') === 0 || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'].includes(ext)) {
          return { icon: 'IMG', typeClass: 'type-image', label: 'Image' };
        }
        if (ct === 'application/pdf' || ext === 'pdf') {
          return { icon: 'PDF', typeClass: 'type-pdf', label: 'PDF' };
        }
        if (ct.indexOf('text/') === 0 || ['txt', 'md', 'log', 'csv'].includes(ext)) {
          return { icon: 'TXT', typeClass: 'type-text', label: 'Text' };
        }
        if (ct.indexOf('video/') === 0 || ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) {
          return { icon: 'VID', typeClass: 'type-video', label: 'Video' };
        }
        if (ct.indexOf('audio/') === 0 || ['mp3', 'wav', 'aac', 'flac', 'm4a'].includes(ext)) {
          return { icon: 'AUD', typeClass: 'type-audio', label: 'Audio' };
        }
        if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
          return { icon: 'ZIP', typeClass: 'type-archive', label: 'Archive' };
        }
        if (['js', 'ts', 'tsx', 'jsx', 'json', 'yaml', 'yml', 'html', 'css', 'sh'].includes(ext)) {
          return { icon: 'CODE', typeClass: 'type-code', label: 'Code' };
        }
        return { icon: 'FILE', typeClass: 'type-other', label: 'File' };
      }

      function isImageFile(file) {
        return fileTypeInfo(file).typeClass === 'type-image';
      }

      function movePreview(evt) {
        var x = evt.clientX + 18;
        var y = evt.clientY + 18;
        var w = 288;
        var h = 220;
        if (x + w > window.innerWidth - 8) x = Math.max(8, evt.clientX - w - 18);
        if (y + h > window.innerHeight - 8) y = Math.max(8, evt.clientY - h - 18);
        filePreview.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      }

      function hidePreview() {
        filePreview.classList.add('hidden');
        filePreviewImage.removeAttribute('src');
      }

      function showPreview(file, evt) {
        if (!isImageFile(file)) return;
        filePreviewTitle.textContent = file.filename;
        filePreviewImage.src = '/_preview/' + encodeURIComponent(file.id);
        filePreview.classList.remove('hidden');
        movePreview(evt);
      }

      function authHeaders(extra) {
        var h = Object.assign({}, extra || {});
        h.Authorization = state.pw;
        return h;
      }

      async function api(path, options) {
        var res = await fetch(path, Object.assign({}, options || {}, {
          headers: authHeaders((options && options.headers) || {}),
        }));
        if (res.status === 401) {
          logout();
          throw new Error('Unauthorized');
        }
        if (!res.ok) {
          var txt = await res.text();
          throw new Error(txt || ('Request failed: ' + res.status));
        }
        var ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') >= 0) return res.json();
        return res.text();
      }

      function el(tag, attrs, children) {
        var node = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function(k) {
          var v = attrs[k];
          if (k === 'class') node.className = v;
          else if (k === 'text') node.textContent = v;
          else if (k === 'html') node.innerHTML = v;
          else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
          else if (v !== undefined && v !== null) node.setAttribute(k, String(v));
        });
        (children || []).forEach(function(child) {
          if (typeof child === 'string') node.appendChild(document.createTextNode(child));
          else if (child) node.appendChild(child);
        });
        return node;
      }

      function emptyBlock(icon, title, hint) {
        return el('div', { class: 'empty-state' }, [
          el('span', { class: 'icon empty-icon', html: ICONS[icon] || ICONS.empty }),
          el('span', { class: 'empty-title', text: title }),
          hint ? el('span', { class: 'empty-hint', text: hint }) : null,
        ]);
      }

      function emptyCell(colspan, block) {
        var cell = el('td', { colspan: String(colspan), style: 'padding: 0;' });
        cell.appendChild(block);
        return cell;
      }

      function statCard(label, value, note) {
        return el('div', { class: 'stat' }, [
          el('span', { class: 'stat-label', text: label }),
          el('span', { class: 'stat-value', text: value }),
          note ? el('span', { class: 'stat-note', text: note }) : null,
        ]);
      }

      function updateActiveNav() {
        document.querySelectorAll('.nav [data-view]').forEach(function(btn) {
          if (btn.getAttribute('data-view') === state.view) btn.setAttribute('aria-current', 'page');
          else btn.removeAttribute('aria-current');
        });
      }

      function closeSystemMenu() {
        systemMenu.style.display = 'none';
        systemToggle.setAttribute('aria-expanded', 'false');
      }

      function openSystemMenu() {
        systemMenu.style.display = 'block';
        systemToggle.setAttribute('aria-expanded', 'true');
      }

      async function login() {
        state.pw = (pwEl.value || state.pw || '').trim();
        if (!state.pw) {
          setFlash(t('please_enter_passphrase'), true);
          return;
        }
        try {
          await api('/api/entries');
          localStorage.setItem('ps_pw', state.pw);
          setFlash('', false);
          loginEl.classList.add('hidden');
          appEl.classList.remove('hidden');
          await loadInitialData();
          await render();
        } catch (err) {
          setFlash(t('auth_failed'), true);
        }
      }

      function logout() {
        localStorage.removeItem('ps_pw');
        state.pw = '';
        state.selectedId = null;
        state.view = 'upload';
        closeSystemMenu();
        appEl.classList.add('hidden');
        loginEl.classList.remove('hidden');
        setFlash(t('logged_out'), false);
      }

      function entriesQuery() {
        var params = '?limit=' + state.filesLimit + '&offset=' + state.filesOffset + '&status=' + state.filesStatus;
        if (state.filesSearch) params += '&search=' + encodeURIComponent(state.filesSearch);
        return '/api/entries' + params;
      }

      async function loadInitialData() {
        var loaded = await Promise.all([
          api(entriesQuery()),
          api('/api/guest-links'),
          api('/api/settings'),
        ]);
        state.files = loaded[0].items || [];
        state.filesTotal = Number(loaded[0].total || 0);
        state.guestLinks = loaded[1] || [];
        state.settings = {
          storeForever: !!loaded[2].storeForever,
          defaultDays: Number(loaded[2].defaultDays || 30),
          retentionDays: Number(loaded[2].retentionDays || 30),
        };
      }

      async function refreshFiles() {
        var res = await api(entriesQuery());
        state.files = res.items || [];
        state.filesTotal = Number(res.total || 0);
        var visible = {};
        state.files.forEach(function(file) { visible[file.id] = true; });
        state.selectedIds = state.selectedIds.filter(function(id) { return visible[id]; });
      }

      async function refreshGuestLinks() {
        state.guestLinks = await api('/api/guest-links');
      }

      function createUploadView() {
        var form = el('form', { class: 'upload-grid' });

        var fileInput = el('input', {
          type: 'file',
          id: 'upload-file',
          multiple: 'multiple',
          'aria-label': t('drop_choose'),
          class: 'hidden',
        });
        var dropFileName = el('span', { class: 'dz-list', text: t('no_file_selected') });
        var drop = el('button', { type: 'button', class: 'drop-zone', onclick: function() { fileInput.click(); } }, [
          el('span', { class: 'icon drop-badge', html: ICONS.upload }),
          el('span', { class: 'dz-primary', text: t('drop_choose') }),
          el('span', { class: 'dz-secondary', text: t('supports_drag') }),
          dropFileName,
        ]);
        var selectedFiles = [];

        function setSelectedFiles(files) {
          selectedFiles = Array.prototype.slice.call(files || []);
          dropFileName.textContent = selectedFiles.length
            ? t('files_selected', { count: selectedFiles.length })
            : t('no_file_selected');
        }

        fileInput.addEventListener('change', function() {
          setSelectedFiles(fileInput.files);
        });

        ['dragenter', 'dragover'].forEach(function(type) {
          drop.addEventListener(type, function(evt) {
            evt.preventDefault();
            drop.classList.add('dragover');
          });
        });
        ['dragleave', 'dragend'].forEach(function(type) {
          drop.addEventListener(type, function(evt) {
            evt.preventDefault();
            drop.classList.remove('dragover');
          });
        });
        drop.addEventListener('drop', function(evt) {
          evt.preventDefault();
          drop.classList.remove('dragover');
          var files = evt.dataTransfer && evt.dataTransfer.files;
          if (files && files.length > 0) setSelectedFiles(files);
        });

        var pasteLabel = el('label', { for: 'paste', text: t('or_paste_here') });
        var paste = el('textarea', { id: 'paste', placeholder: t('paste_placeholder') });

        var expLabel = el('label', { for: 'exp-select', text: t('expiration') });
        var expSelect = el('select', { id: 'exp-select' }, [
          el('option', { value: '0', text: t('never') }),
          el('option', { value: '1', text: t('day_1') }),
          el('option', { value: '7', text: t('day_7') }),
          el('option', { value: '30', text: t('day_30') }),
          el('option', { value: '90', text: t('day_90') }),
        ]);
        if (!state.settings.storeForever) {
          expSelect.value = String(Math.max(1, state.settings.defaultDays || 30));
        }

        var noteLabel = el('label', { for: 'note', text: t('note_optional') });
        var note = el('input', { id: 'note', type: 'text', placeholder: t('note_placeholder'), maxlength: '1000' });
        var hint = el('div', { class: 'field-hint', text: t('note_only_you') });

        form.appendChild(el('h1', { text: t('upload') }));
        form.appendChild(drop);
        form.appendChild(fileInput);
        form.appendChild(el('div', {}, [pasteLabel, paste]));
        form.appendChild(el('div', { class: 'form-pair' }, [
          el('div', {}, [expLabel, expSelect]),
          el('div', {}, [noteLabel, note, hint]),
        ]));
        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { class: 'btn primary form-submit', type: 'submit', text: t('upload') }),
          ]),
        );
        var isUploading = false;

        form.addEventListener('submit', async function(evt) {
          evt.preventDefault();
          if (isUploading) return;
          var files = selectedFiles.length
            ? selectedFiles
            : (fileInput.files ? Array.prototype.slice.call(fileInput.files) : []);
          var pastedText = paste.value.trim();
          if (files.length === 0 && !pastedText) {
            setFlash(t('select_or_paste_first'), true);
            return;
          }

          isUploading = true;
          setBusy(true, files.length > 1 ? t('uploading_count', { count: files.length }) : t('uploading_wait'));

          try {
            var uploaded = 0;
            for (var i = 0; i < files.length; i += 1) {
              var fd = new FormData();
              fd.append('file', files[i]);
              fd.append('note', note.value.trim());
              fd.append('expirationDays', expSelect.value);
              await api('/api/entry', { method: 'POST', body: fd });
              uploaded += 1;
            }
            if (pastedText) {
              var pasteFd = new FormData();
              pasteFd.append('pastedText', pastedText);
              pasteFd.append('note', note.value.trim());
              pasteFd.append('expirationDays', expSelect.value);
              await api('/api/entry', { method: 'POST', body: pasteFd });
              uploaded += 1;
            }
            setFlash(t('upload_success') + ' (' + uploaded + ')', false);
            setSelectedFiles([]);
            fileInput.value = '';
            paste.value = '';
            note.value = '';
            state.filesOffset = 0;
            await refreshFiles();
            state.view = 'files';
            await render();
          } catch (err) {
            showError(err);
          } finally {
            isUploading = false;
            setBusy(false);
          }
        });

        return form;
      }

      function createFilesView() {
        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(
          el('div', { class: 'view-head' }, [
            el('h1', { text: t('files') }),
            el('span', {
              class: 'small',
              text: t('showing_count', {
                shown: state.files.length,
                total: state.filesTotal,
              }),
            }),
          ]),
        );

        var toolbar = el('div', { class: 'toolbar' });
        var searchInput = el('input', {
          id: 'files-search',
          type: 'search',
          placeholder: t('search_placeholder'),
          'aria-label': t('search_placeholder'),
          value: state.filesSearch,
        });
        var searchField = el('div', { class: 'search-field' }, [
          el('span', { class: 'icon', html: ICONS.search }),
          searchInput,
        ]);
        var searchTimer = null;
        searchInput.addEventListener('input', function() {
          if (searchTimer) clearTimeout(searchTimer);
          searchTimer = setTimeout(function() {
            state.filesSearch = searchInput.value.trim();
            state.filesOffset = 0;
            refreshFiles().then(render).catch(showError);
          }, 250);
        });
        toolbar.appendChild(searchField);

        var statusSelect = el('select', { id: 'files-status', 'aria-label': t('status') }, [
          el('option', { value: 'all', text: t('filter_all') }),
          el('option', { value: 'active', text: t('filter_active') }),
          el('option', { value: 'expired', text: t('filter_expired') }),
        ]);
        statusSelect.value = state.filesStatus;
        statusSelect.addEventListener('change', function() {
          state.filesStatus = statusSelect.value;
          state.filesOffset = 0;
          refreshFiles().then(render).catch(showError);
        });
        toolbar.appendChild(statusSelect);

        if (state.selectedIds.length > 0) {
          toolbar.appendChild(
            el('div', { class: 'bulk-bar' }, [
              el('span', { text: t('selected_count', { count: state.selectedIds.length }) }),
              el('button', {
                type: 'button',
                class: 'btn danger small',
                text: t('delete_selected'),
                onclick: async function() {
                  var count = state.selectedIds.length;
                  if (!(await confirmAction(t('delete_selected_confirm', { count: count }), t('delete')))) return;
                  try {
                    await api('/api/entries', {
                      method: 'DELETE',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ ids: state.selectedIds.slice() }),
                    });
                    state.selectedIds = [];
                    await refreshFiles();
                    setFlash(t('files_deleted', { count: count }), false);
                    render();
                  } catch (err) {
                    showError(err);
                  }
                },
              }),
              el('button', {
                type: 'button',
                class: 'btn secondary small',
                text: t('cancel'),
                onclick: function() {
                  state.selectedIds = [];
                  render();
                },
              }),
            ]),
          );
        }
        root.appendChild(toolbar);

        var tableWrap = el('div', { class: 'table-wrap' });
        var table = el('table', { class: 'files-table' });
        var thead = el('thead');
        var headRow = el('tr');

        var selectAll = el('input', {
          type: 'checkbox',
          id: 'files-select-all',
          'aria-label': t('select_all'),
        });
        selectAll.checked = state.files.length > 0 && state.selectedIds.length === state.files.length;
        selectAll.addEventListener('change', function() {
          state.selectedIds = selectAll.checked
            ? state.files.map(function(file) { return file.id; })
            : [];
          render();
        });
        headRow.appendChild(el('th', { scope: 'col', class: 'select-cell' }, [selectAll]));
        [t('filename'), t('note'), t('size'), t('uploaded'), t('expires'), t('downloads'), t('actions')].forEach(function(title) {
          headRow.appendChild(el('th', { scope: 'col', text: title }));
        });
        thead.appendChild(headRow);
        table.appendChild(thead);

        var tbody = el('tbody');
        state.files.forEach(function(file) {
          var tr = el('tr');
          tr.addEventListener('mouseenter', function(evt) { showPreview(file, evt); });
          tr.addEventListener('mousemove', function(evt) { if (!filePreview.classList.contains('hidden')) movePreview(evt); });
          tr.addEventListener('mouseleave', hidePreview);

          var selectCell = el('td', { class: 'select-cell' });
          var checkbox = el('input', {
            type: 'checkbox',
            'aria-label': t('filename') + ': ' + file.filename,
          });
          checkbox.checked = state.selectedIds.indexOf(file.id) >= 0;
          checkbox.addEventListener('change', function() {
            if (checkbox.checked) {
              if (state.selectedIds.indexOf(file.id) < 0) state.selectedIds.push(file.id);
            } else {
              state.selectedIds = state.selectedIds.filter(function(id) { return id !== file.id; });
            }
            render();
          });
          selectCell.appendChild(checkbox);
          tr.appendChild(selectCell);

          var typeInfo = fileTypeInfo(file);
          var filenameCell = el('td');
          filenameCell.appendChild(
            el('span', { class: 'file-cell' }, [
              el('span', {
                class: 'file-icon ' + typeInfo.typeClass,
                text: typeInfo.icon,
                title: typeInfo.label,
                'aria-label': typeInfo.label + ' file',
              }),
              el('a', {
                class: 'file-name',
                href: '/-' + file.id + '/' + encodeURIComponent(file.filename),
                target: '_blank',
                rel: 'noreferrer',
                text: file.filename,
                title: t('open_file'),
              }),
            ]),
          );
          if (isExpiredIso(file.expiration_time)) {
            filenameCell.appendChild(el('span', { class: 'badge badge-expired', text: t('badge_expired') }));
          }
          tr.appendChild(filenameCell);

          tr.appendChild(el('td', { text: file.note || '', 'data-label': t('note') }));
          tr.appendChild(el('td', { class: 'num', text: formatSize(file.size), 'data-label': t('size') }));
          tr.appendChild(dateCell(file.upload_time, t('uploaded')));
          tr.appendChild(dateCell(file.expiration_time, t('expires')));
          tr.appendChild(
            el('td', { 'data-label': t('downloads') }, [
              el('button', {
                type: 'button',
                class: 'btn blue small',
                text: String(file.download_count || 0),
                'aria-label': t('history'),
                onclick: function() {
                  state.selectedId = file.id;
                  state.downloadsUniqueOnly = false;
                  state.view = 'downloads';
                  render();
                },
              }),
            ]),
          );

          var actions = el('td', { class: 'actions' });
          var actionRow = el('div', { class: 'inline-actions' });
          actionRow.appendChild(el('button', {
            type: 'button', class: 'btn blue small', text: t('view_info'), 'aria-label': t('view_file_info'), onclick: function() {
              state.selectedId = file.id;
              state.view = 'fileInfo';
              render();
            }
          }));
          actionRow.appendChild(el('button', {
            type: 'button', class: 'btn secondary small', text: t('edit'), 'aria-label': t('edit_file'), onclick: function() {
              state.selectedId = file.id;
              state.view = 'fileEdit';
              render();
            }
          }));
          actionRow.appendChild(el('button', {
            type: 'button', class: 'btn blue small', text: t('copy'), 'aria-label': t('copy_short_link'), onclick: async function() {
              try {
                await navigator.clipboard.writeText(location.origin + '/-' + file.id);
                setFlash(t('link_copied'), false);
              } catch (err) {
                setFlash(t('clipboard_denied'), true);
              }
            }
          }));
          actionRow.appendChild(el('button', {
            type: 'button', class: 'btn danger small', text: t('delete'), 'aria-label': t('delete_file'), onclick: async function() {
              if (!(await confirmAction(t('delete_file_confirm'), t('delete')))) return;
              try {
                await api('/api/entry/' + encodeURIComponent(file.id), { method: 'DELETE' });
                await refreshFiles();
                setFlash(t('file_deleted'), false);
                render();
              } catch (err) {
                showError(err);
              }
            }
          }));
          actions.appendChild(actionRow);
          tr.appendChild(actions);
          tbody.appendChild(tr);
        });

        if (state.files.length === 0) {
          var filtered = state.filesSearch || state.filesStatus !== 'all';
          tbody.appendChild(emptyCell(
            8,
            filtered
              ? emptyBlock('emptySearch', t('no_files_match'), t('search_placeholder'))
              : emptyBlock('empty', t('no_files_yet'), t('drop_choose')),
          ));
        }

        table.appendChild(tbody);
        tableWrap.appendChild(table);
        root.appendChild(tableWrap);

        var pageStart = state.filesTotal === 0 ? 0 : state.filesOffset + 1;
        var pageEnd = state.filesOffset + state.files.length;
        var prev = el('button', {
          type: 'button',
          class: 'btn secondary small',
          text: t('page_prev'),
          disabled: state.filesOffset <= 0 ? 'disabled' : undefined,
          onclick: function() {
            state.filesOffset = Math.max(0, state.filesOffset - state.filesLimit);
            refreshFiles().then(render).catch(showError);
          },
        });
        var next = el('button', {
          type: 'button',
          class: 'btn secondary small',
          text: t('page_next'),
          disabled: pageEnd >= state.filesTotal ? 'disabled' : undefined,
          onclick: function() {
            state.filesOffset = state.filesOffset + state.filesLimit;
            refreshFiles().then(render).catch(showError);
          },
        });
        root.appendChild(
          el('div', { class: 'pagination' }, [
            el('span', { class: 'small', text: pageStart + '-' + pageEnd + ' / ' + state.filesTotal }),
            prev,
            next,
          ]),
        );

        return root;
      }

      async function createFileInfoView() {
        var id = state.selectedId;
        var data = await api('/api/entry/' + encodeURIComponent(id));
        var root = el('section', { class: 'stack' });
        root.appendChild(el('h1', { text: t('file_information') }));
        function kv(label, value) {
          var block = el('div', { class: 'kv' });
          block.appendChild(el('dt', { text: label }));
          block.appendChild(el('dd', { text: value }));
          return block;
        }

        var fullLink = location.origin + '/-' + data.id + '/' + data.filename;
        var shortLink = location.origin + '/-' + data.id;

        var linksPanel = el('div', { class: 'panel stack links-panel' }, [
          el('h3', { text: t('links') }),
          el('div', {}, [
            el('div', { class: 'link-row' }, [
              el('a', { href: fullLink, target: '_blank', rel: 'noreferrer', text: fullLink }),
              el('button', { type: 'button', class: 'btn blue small', text: t('copy'), onclick: function() { navigator.clipboard.writeText(fullLink); setFlash(t('full_link_copied'), false); } })
            ]),
            el('div', { class: 'field-hint', text: t('full_link') }),
          ]),
          el('div', {}, [
            el('div', { class: 'link-row' }, [
              el('a', { href: shortLink, target: '_blank', rel: 'noreferrer', text: shortLink }),
              el('button', { type: 'button', class: 'btn blue small', text: t('copy'), onclick: function() { navigator.clipboard.writeText(shortLink); setFlash(t('short_link_copied'), false); } })
            ]),
            el('div', { class: 'field-hint', text: t('short_link') }),
          ]),
        ]);

        root.appendChild(linksPanel);

        var info = el('div', { class: 'stack tight' });
        info.appendChild(kv(t('filename'), data.filename));
        info.appendChild(kv(t('size'), formatSize(data.size)));
        info.appendChild(kv(t('expires'), formatDate(data.expiration_time)));
        var downloadsWrap = el('div', { class: 'kv' });
        downloadsWrap.appendChild(el('dt', { text: t('downloads') }));
        downloadsWrap.appendChild(el('dd', {}, [
          el('span', { class: 'row' }, [
            document.createTextNode(String(data.download_count || 0)),
            el('button', {
              type: 'button',
              class: 'btn blue small',
              text: t('history'),
              onclick: function() {
                state.selectedId = data.id;
                state.downloadsUniqueOnly = false;
                state.view = 'downloads';
                render();
              },
            }),
          ]),
        ]));
        info.appendChild(downloadsWrap);
        info.appendChild(kv(t('note'), data.note || t('none')));
        info.appendChild(kv(t('uploaded_by'), t('you')));
        root.appendChild(info);

        root.appendChild(el('div', { class: 'submit-row' }, [
          el('button', {
            type: 'button', class: 'btn form-submit tight', text: t('back_to_files'), onclick: function() {
              state.view = 'files';
              render();
            }
          }),
        ]));

        return root;
      }

      async function createDownloadsView() {
        var id = state.selectedId;
        var file = state.files.find(function(f) { return f.id === id; });
        if (!file) file = await api('/api/entry/' + encodeURIComponent(id));
        var res = await api('/api/entry/' + encodeURIComponent(id) + '/downloads?uniqueIps=' + (state.downloadsUniqueOnly ? '1' : '0'));
        var rows = res.events || [];

        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(
          el('div', { class: 'view-head' }, [
            el('h1', { text: t('downloads_title') }),
            el('span', { class: 'small', text: file.filename || t('unknown_file') }),
          ]),
        );

        var uniqueToggle = el('input', { id: 'downloads-unique', type: 'checkbox' });
        if (state.downloadsUniqueOnly) uniqueToggle.checked = true;
        uniqueToggle.addEventListener('change', function() {
          state.downloadsUniqueOnly = uniqueToggle.checked;
          render();
        });
        root.appendChild(el('div', { class: 'check-row' }, [
          uniqueToggle,
          el('label', { for: 'downloads-unique', text: t('unique_ips_only') }),
        ]));

        var tableWrap = el('div', { class: 'table-wrap' });
        var table = el('table', { class: 'files-table' });
        var thead = el('thead');
        var hr = el('tr');
        [t('download'), t('time'), t('downloader_ip'), t('browser'), t('platform')].forEach(function(h) {
          hr.appendChild(el('th', { scope: 'col', text: h }));
        });
        thead.appendChild(hr);
        table.appendChild(thead);
        var tbody = el('tbody');
        var total = Number(res.total || rows.length);
        rows.forEach(function(r, idx) {
          var ua = parseUa(r.user_agent);
          var tr = el('tr');
          tr.appendChild(el('td', { class: 'num', text: String(Math.max(1, total - idx)), 'data-label': t('download') }));
          tr.appendChild(el('td', { class: 'num', text: formatDateTime(r.downloaded_at), 'data-label': t('time') }));
          tr.appendChild(el('td', { class: 'mono', text: r.ip || '-', 'data-label': t('downloader_ip') }));
          tr.appendChild(el('td', { text: ua.browser || '-', 'data-label': t('browser') }));
          tr.appendChild(el('td', { text: ua.platform || '', 'data-label': t('platform') }));
          tbody.appendChild(tr);
        });
        if (rows.length === 0) {
          tbody.appendChild(emptyCell(5, emptyBlock('empty', t('no_downloads_yet'), null)));
        }
        table.appendChild(tbody);
        tableWrap.appendChild(table);
        root.appendChild(tableWrap);
        root.appendChild(el('div', { class: 'submit-row' }, [
          el('button', {
            type: 'button',
            class: 'btn form-submit tight',
            text: t('close'),
            onclick: function() {
              state.view = 'files';
              render();
            },
          }),
        ]));
        return root;
      }

      async function createFileEditView() {
        var id = state.selectedId;
        var data = await api('/api/entry/' + encodeURIComponent(id));
        var root = el('section', { class: 'stack' });
        root.appendChild(el('h1', { text: t('edit_file_title') }));

        var form = el('form', { class: 'panel stack' });
        var filename = el('input', { id: 'edit-filename', type: 'text', value: data.filename });
        var deleteAfter = el('input', { id: 'edit-delete-after', type: 'checkbox' });
        var exp = el('select', { id: 'edit-exp' }, [
          el('option', { value: '0', text: t('never') }),
          el('option', { value: '1', text: t('day_1') }),
          el('option', { value: '7', text: t('day_7') }),
          el('option', { value: '30', text: t('day_30') }),
          el('option', { value: '90', text: t('day_90') }),
        ]);
        if (data.expiration_time) {
          var daysLeft = Math.max(1, Math.ceil((new Date(data.expiration_time).getTime() - Date.now()) / (24 * 3600 * 1000)));
          exp.value = String(daysLeft > 90 ? 90 : daysLeft);
          deleteAfter.checked = true;
        }

        var note = el('input', { id: 'edit-note', type: 'text', value: data.note || '' });

        form.appendChild(el('div', {}, [el('label', { for: 'edit-filename', text: t('filename') }), filename]));
        form.appendChild(el('div', {}, [el('label', { for: 'edit-exp', text: t('expiration') })]));
        form.appendChild(el('div', { class: 'check-row' }, [
          deleteAfter,
          el('label', { for: 'edit-delete-after', text: t('delete_after_expiration') })
        ]));
        form.appendChild(exp);
        form.appendChild(el('div', {}, [el('label', { for: 'edit-note', text: t('note') }), note, el('div', { class: 'field-hint', text: t('note_only_you') })]));

        var actions = el('div', { class: 'row', style: 'justify-content: space-between;' });
        actions.appendChild(el('button', {
          type: 'button', class: 'btn danger', text: t('delete'), onclick: async function() {
            if (!(await confirmAction(t('delete_file_confirm'), t('delete')))) return;
            await api('/api/entry/' + encodeURIComponent(id), { method: 'DELETE' });
            await refreshFiles();
            setFlash(t('file_deleted'), false);
            state.view = 'files';
            render();
          }
        }));

        var right = el('div', { class: 'row' });
        right.appendChild(el('button', {
          type: 'button', class: 'btn form-submit', text: t('cancel'), onclick: function() {
            state.view = 'files';
            render();
          }
        }));
        right.appendChild(el('button', { type: 'submit', class: 'btn primary form-submit', text: t('save') }));
        actions.appendChild(right);

        form.appendChild(actions);
        form.addEventListener('submit', async function(evt) {
          evt.preventDefault();
          var payload = {
            filename: filename.value.trim(),
            note: note.value.trim(),
            deleteAfterExpiration: deleteAfter.checked,
            expirationDays: deleteAfter.checked ? Number(exp.value || 0) : 0,
          };
          await api('/api/entry/' + encodeURIComponent(id), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          await refreshFiles();
          setFlash(t('file_updated'), false);
          state.view = 'files';
          render();
        });

        root.appendChild(form);
        return root;
      }

      function createGuestLinksView() {
        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(el('h1', { text: t('guest_links') }));
        root.appendChild(el('div', { class: 'note-box' }, [
          t('guest_desc_1'),
          el('br'),
          t('guest_desc_2')
        ]));

        var form = el('form', { class: 'panel stack' });
        form.appendChild(el('h3', { text: t('create_new_guest_link') }));
        var label = el('input', { id: 'gl-label', type: 'text', placeholder: t('note_optional') });
        var urlExpires = el('input', { id: 'gl-url-exp', type: 'date' });
        var fileLife = el('input', { id: 'gl-file-life', type: 'number', min: '1', placeholder: t('file_exp_days') });
        var maxSizeMb = el('input', { id: 'gl-max-size', type: 'number', min: '1', placeholder: t('max_upload_size_mb') });
        var maxUploads = el('input', { id: 'gl-max-up', type: 'number', min: '1', placeholder: t('max_uploads') });

        var fields = el('div', { class: 'field-grid' });
        [
          [t('label'), label],
          [t('url_expiration'), urlExpires],
          [t('file_exp_days'), fileLife],
          [t('max_upload_size_mb'), maxSizeMb],
          [t('max_uploads'), maxUploads],
        ].forEach(function(tuple) {
          var wrap = el('div');
          wrap.appendChild(el('label', { text: tuple[0] }));
          wrap.appendChild(tuple[1]);
          fields.appendChild(wrap);
        });
        form.appendChild(fields);

        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { type: 'submit', class: 'btn primary form-submit', text: t('create_new') }),
          ]),
        );
        form.addEventListener('submit', async function(evt) {
          evt.preventDefault();
          var payload = {
            label: label.value.trim() || null,
            url_expires: urlExpires.value ? new Date(urlExpires.value + 'T00:00:00.000Z').toISOString() : null,
            max_file_lifetime_days: fileLife.value ? Number(fileLife.value) : null,
            max_file_bytes: maxSizeMb.value ? Number(maxSizeMb.value) * 1024 * 1024 : null,
            max_file_uploads: maxUploads.value ? Number(maxUploads.value) : null,
          };
          await api('/api/guest-links', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          await refreshGuestLinks();
          setFlash(t('guest_link_created'), false);
          render();
        });
        root.appendChild(form);

        var tableWrap = el('div', { class: 'table-wrap' });
        var table = el('table', { class: 'files-table' });
        var thead = el('thead');
        var hr = el('tr');
        [t('label'), t('created'), t('url_expiration'), t('file_exp_days'), t('max_upload_size'), t('max_uploads'), t('actions')].forEach(function(h) {
          hr.appendChild(el('th', { scope: 'col', text: h }));
        });
        thead.appendChild(hr);
        table.appendChild(thead);

        var tbody = el('tbody');
        state.guestLinks.forEach(function(gl) {
          var tr = el('tr');
          tr.appendChild(el('td', { text: gl.label || gl.id, 'data-label': t('label') }));
          tr.appendChild(dateCell(gl.created_time, t('created')));
          tr.appendChild(dateCell(gl.url_expires, t('url_expiration')));
          tr.appendChild(el('td', { text: gl.max_file_lifetime_days ? (gl.max_file_lifetime_days + ' ' + t('days_unit')) : t('default_value'), 'data-label': t('file_exp_days') }));
          tr.appendChild(el('td', { text: gl.max_file_bytes ? formatSize(gl.max_file_bytes) : t('unlimited'), 'data-label': t('max_upload_size') }));
          tr.appendChild(el('td', { class: 'num', text: String(gl.upload_count || 0) + (gl.max_file_uploads ? (' / ' + gl.max_file_uploads) : ''), 'data-label': t('max_uploads') }));
          var actions = el('td', { class: 'actions' });
          var row = el('div', { class: 'inline-actions' });
          row.appendChild(el('button', {
            type: 'button',
            class: 'btn blue small',
            text: t('copy'),
            'aria-label': t('copy_guest_link'),
            onclick: function() {
              navigator.clipboard.writeText(location.origin + '/guest/' + gl.id);
              setFlash(t('guest_link_copied'), false);
            }
          }));
          row.appendChild(el('button', {
            type: 'button',
            class: 'btn danger small',
            text: t('delete'),
            'aria-label': t('delete_guest_link'),
            onclick: async function() {
              if (!(await confirmAction(t('delete_guest_confirm'), t('delete')))) return;
              await api('/api/guest-links/' + encodeURIComponent(gl.id), { method: 'DELETE' });
              await refreshGuestLinks();
              setFlash(t('guest_link_deleted'), false);
              render();
            }
          }));
          actions.appendChild(row);
          tr.appendChild(actions);
          tbody.appendChild(tr);
        });
        if (state.guestLinks.length === 0) {
          tbody.appendChild(emptyCell(7, emptyBlock('empty', t('guest_links'), t('create_new_guest_link'))));
        }
        table.appendChild(tbody);
        tableWrap.appendChild(table);
        root.appendChild(tableWrap);

        return root;
      }

      async function createSystemInfoView() {
        var info = await api('/api/system-info');
        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(el('h1', { text: t('system_information') }));
        root.appendChild(el('h2', { text: t('picoshare_usage') }));

        root.appendChild(el('div', { class: 'stat-grid' }, [
          statCard(t('upload_data'), formatSize(info.upload_data_bytes || 0)),
          statCard(t('files'), String(info.db_entry_count || 0)),
          statCard(t('guest_links_count'), String(info.db_guest_link_count || 0)),
          statCard(t('total_downloads'), String(info.download_count || 0)),
        ]));

        root.appendChild(el('h2', { text: 'PicoShare ' + t('version'), style: 'margin-top: 8px;' }));
        root.appendChild(el('div', { class: 'stat-grid' }, [
          statCard(t('version'), String(info.version || t('not_available'))),
          statCard(t('schema_version'), String(info.schema_version || t('not_available'))),
          statCard(t('max_upload_size'), formatSize(info.max_upload_bytes || 0)),
        ]));

        return root;
      }

      function createSettingsView() {
        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(el('h1', { text: t('settings') }));

        var form = el('form', { class: 'panel settings-form stack' });
        form.appendChild(el('h3', { text: t('default_file_expiration') }));

        var storeForever = el('input', { id: 'set-store-forever', type: 'checkbox' });
        if (state.settings.storeForever) storeForever.checked = true;
        var days = el('input', { id: 'set-days', type: 'number', min: '1', value: String(state.settings.defaultDays || 30) });

        var retention = el('input', {
          id: 'set-retention',
          type: 'number',
          min: '1',
          max: '3650',
          value: String(state.settings.retentionDays || 30),
        });

        var toggleRow = el('div', { class: 'toggle-row' }, [
          storeForever,
          el('label', { for: 'set-store-forever', text: t('store_files_forever') }),
        ]);
        var daysRow = el('div', { class: 'days-row' }, [
          days,
          el('span', { text: t('days') }),
        ]);
        var retentionRow = el('div', { class: 'days-row' }, [
          retention,
          el('span', { text: t('days') }),
        ]);
        var retentionHelp = el('div', { class: 'field-hint', text: t('retention_hint') });

        function syncDaysState() {
          days.disabled = storeForever.checked;
          if (storeForever.checked) daysRow.classList.add('disabled');
          else daysRow.classList.remove('disabled');
        }

        storeForever.addEventListener('change', syncDaysState);
        syncDaysState();

        form.appendChild(toggleRow);
        form.appendChild(daysRow);
        form.appendChild(el('h3', { text: t('expired_retention'), style: 'margin-top: 8px;' }));
        form.appendChild(retentionRow);
        form.appendChild(retentionHelp);

        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { type: 'submit', class: 'btn primary form-submit', text: t('save') }),
          ]),
        );

        form.addEventListener('submit', async function(evt) {
          evt.preventDefault();
          await api('/api/settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              storeForever: storeForever.checked,
              defaultDays: Number(days.value || 30),
              retentionDays: Number(retention.value || 30),
            }),
          });
          state.settings = {
            storeForever: storeForever.checked,
            defaultDays: Number(days.value || 30),
            retentionDays: Number(retention.value || 30),
          };
          setFlash(t('settings_saved'), false);
        });

        root.appendChild(form);
        return root;
      }

      function isExpiredIso(iso) {
        if (!iso) return false;
        var when = new Date(iso);
        if (isNaN(when.getTime())) return false;
        return when.getTime() <= Date.now();
      }

      function formField(labelText, control, hintText, labelFor) {
        var wrap = el('div');
        wrap.appendChild(el('label', { for: labelFor || control.getAttribute('id') || undefined, text: labelText }));
        wrap.appendChild(control);
        if (hintText) wrap.appendChild(el('div', { class: 'field-hint', text: hintText }));
        return wrap;
      }

      function promptPassword(title, subtitle) {
        return new Promise(function(resolve) {
          var backdrop = document.getElementById('pw-backdrop');
          var titleEl = document.getElementById('pw-modal-title');
          var targetEl = document.getElementById('pw-modal-target');
          var labelEl = document.getElementById('pw-modal-label');
          var input = document.getElementById('pw-modal-input');
          var cancel = document.getElementById('pw-modal-cancel');
          var save = document.getElementById('pw-modal-save');

          titleEl.textContent = title || t('reset_password');
          targetEl.textContent = subtitle || '';
          labelEl.textContent = t('new_password');
          cancel.textContent = t('cancel');
          save.textContent = t('save');
          input.value = '';
          backdrop.classList.remove('hidden');
          input.focus();

          function cleanup() {
            backdrop.classList.add('hidden');
            save.removeEventListener('click', onSave);
            cancel.removeEventListener('click', onCancel);
            backdrop.removeEventListener('click', onBackdrop);
            input.removeEventListener('keydown', onKey);
          }
          function onSave() {
            var value = input.value;
            if (value.length < 8) {
              input.setAttribute('aria-invalid', 'true');
              setFlash(t('password_too_short'), true);
              return;
            }
            cleanup();
            resolve(value);
          }
          function onCancel() { cleanup(); resolve(null); }
          function onBackdrop(evt) { if (evt.target === backdrop) onCancel(); }
          function onKey(evt) { if (evt.key === 'Enter') onSave(); }
          save.addEventListener('click', onSave);
          cancel.addEventListener('click', onCancel);
          backdrop.addEventListener('click', onBackdrop);
          input.addEventListener('keydown', onKey);
        });
      }

      async function createUsersView() {
        state.users = await api('/api/users');
        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(el('h1', { text: t('users') }));
        root.appendChild(
          el('div', { class: 'note-box' }, [t('users_desc_1'), el('br'), t('users_desc_2')]),
        );

        var form = el('form', { class: 'panel stack' });
        form.appendChild(el('h3', { text: t('add_user') }));
        var username = el('input', { id: 'user-name', type: 'text', autocomplete: 'off', minlength: '3', maxlength: '64', required: 'required' });
        var password = el('input', { id: 'user-pass', type: 'password', autocomplete: 'new-password', minlength: '8', required: 'required' });
        var role = el('select', { id: 'user-role' }, [
          el('option', { value: 'user', text: t('role_user') }),
          el('option', { value: 'admin', text: t('role_admin') }),
        ]);

        form.appendChild(el('div', { class: 'field-grid' }, [
          formField(t('username'), username, null, 'user-name'),
          formField(t('password'), password, t('password_hint'), 'user-pass'),
          formField(t('role'), role, null, 'user-role'),
        ]));
        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { type: 'submit', class: 'btn primary form-submit', text: t('add_user') }),
          ]),
        );

        form.addEventListener('submit', async function(evt) {
          evt.preventDefault();
          clearAllFieldErrors();
          var name = username.value.trim();
          if (name.length < 3) {
            showFieldError('user-name', t('username_too_short'));
            return;
          }
          if (password.value.length < 8) {
            showFieldError('user-pass', t('password_too_short'));
            return;
          }
          try {
            await api('/api/users', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username: name, password: password.value, role: role.value }),
            });
            setFlash(t('user_created'), false);
            username.value = '';
            password.value = '';
            state.users = await api('/api/users');
            render();
          } catch (err) {
            showError(err);
          }
        });
        root.appendChild(form);

        var tableWrap = el('div', { class: 'table-wrap' });
        var table = el('table', { class: 'files-table' });
        var thead = el('thead');
        var hr = el('tr');
        [t('username'), t('role'), t('status'), t('created_at'), t('last_login'), t('actions')].forEach(function(h) {
          hr.appendChild(el('th', { scope: 'col', text: h }));
        });
        thead.appendChild(hr);
        table.appendChild(thead);

        var tbody = el('tbody');
        state.users.forEach(function(user) {
          var tr = el('tr');
          tr.appendChild(el('td', { text: user.username, 'data-label': t('username') }));
          tr.appendChild(
            el('td', { 'data-label': t('role') }, [
              el('span', {
                class: 'badge ' + (user.role === 'admin' ? 'badge-admin' : 'badge-user'),
                text: user.role === 'admin' ? t('role_admin') : t('role_user'),
              }),
            ]),
          );
          tr.appendChild(
            el('td', { 'data-label': t('status') }, [
              el('span', {
                class: 'badge ' + (user.disabled ? 'badge-disabled' : 'badge-active'),
                text: user.disabled ? t('status_disabled') : t('status_enabled'),
              }),
            ]),
          );
          tr.appendChild(dateCell(user.created_at, t('created_at')));
          tr.appendChild(user.last_login
            ? dateCell(user.last_login, t('last_login'))
            : el('td', { class: 'num', text: t('never_logged_in'), 'data-label': t('last_login') }));

          var actions = el('td', { class: 'actions' });
          var row = el('div', { class: 'inline-actions' });
          row.appendChild(el('button', {
            type: 'button',
            class: 'btn secondary small',
            text: user.disabled ? t('enable') : t('disable'),
            onclick: async function() {
              try {
                await api('/api/users/' + encodeURIComponent(user.id), {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ disabled: !user.disabled }),
                });
                state.users = await api('/api/users');
                setFlash(t('user_updated'), false);
                render();
              } catch (err) {
                showError(err);
              }
            },
          }));
          row.appendChild(el('button', {
            type: 'button',
            class: 'btn blue small',
            text: t('reset_password'),
            onclick: async function() {
              var next = await promptPassword(t('reset_password'), user.username);
              if (!next) return;
              try {
                await api('/api/users/' + encodeURIComponent(user.id), {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ password: next }),
                });
                setFlash(t('user_updated'), false);
              } catch (err) {
                showError(err);
              }
            },
          }));
          row.appendChild(el('button', {
            type: 'button',
            class: 'btn danger small',
            text: t('delete'),
            onclick: async function() {
              if (!(await confirmAction(t('delete_user_confirm', { name: user.username }), t('delete')))) return;
              try {
                await api('/api/users/' + encodeURIComponent(user.id), { method: 'DELETE' });
                state.users = await api('/api/users');
                setFlash(t('user_deleted'), false);
                render();
              } catch (err) {
                showError(err);
              }
            },
          }));
          actions.appendChild(row);
          tr.appendChild(actions);
          tbody.appendChild(tr);
        });

        if (state.users.length === 0) {
          tbody.appendChild(emptyCell(6, emptyBlock('emptyUsers', t('no_users_yet'), t('add_user'))));
        }

        table.appendChild(tbody);
        tableWrap.appendChild(table);
        root.appendChild(tableWrap);
        return root;
      }

      async function createAuditView() {
        var params = '?limit=' + state.audit.limit + '&offset=' + state.audit.offset;
        if (state.audit.action) params += '&action=' + encodeURIComponent(state.audit.action);
        var res = await api('/api/audit-log' + params);
        state.audit.items = res.items || [];
        state.audit.total = Number(res.total || 0);

        if (!state.audit.actions.length) {
          try {
            state.audit.actions = await api('/api/audit-log/actions');
          } catch (err) {
            state.audit.actions = [];
          }
        }

        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(
          el('div', { class: 'view-head' }, [
            el('h1', { text: t('audit_log') }),
            el('span', { class: 'small', text: t('showing_count', { shown: state.audit.items.length, total: state.audit.total }) }),
          ]),
        );
        root.appendChild(el('div', { class: 'note-box', text: t('audit_desc') }));

        var toolbar = el('div', { class: 'toolbar' });
        var actionSelect = el('select', { id: 'audit-action', 'aria-label': t('action') }, [
          el('option', { value: '', text: t('all_actions') }),
        ]);
        state.audit.actions.forEach(function(entry) {
          actionSelect.appendChild(el('option', {
            value: entry.action,
            text: entry.action + ' (' + entry.count + ')',
          }));
        });
        actionSelect.value = state.audit.action;
        actionSelect.addEventListener('change', function() {
          state.audit.action = actionSelect.value;
          state.audit.offset = 0;
          render();
        });
        toolbar.appendChild(actionSelect);
        root.appendChild(toolbar);

        var tableWrap = el('div', { class: 'table-wrap' });
        var table = el('table', { class: 'files-table' });
        var thead = el('thead');
        var hr = el('tr');
        [t('time'), t('action'), t('resource'), t('details'), t('ip_address')].forEach(function(h) {
          hr.appendChild(el('th', { scope: 'col', text: h }));
        });
        thead.appendChild(hr);
        table.appendChild(thead);

        var tbody = el('tbody');
        state.audit.items.forEach(function(entry) {
          var tr = el('tr');
          tr.appendChild(el('td', { class: 'num', text: formatDateTime(entry.created_at), 'data-label': t('time') }));
          tr.appendChild(el('td', {}, [el('span', { class: 'badge badge-admin mono', text: entry.action })]));
          tr.appendChild(el('td', {
            class: 'mono',
            text: entry.resource_type ? entry.resource_type + (entry.resource_id ? ':' + entry.resource_id : '') : '-',
            'data-label': t('resource'),
          }));
          tr.appendChild(el('td', { text: entry.details || '', 'data-label': t('details') }));
          tr.appendChild(el('td', { class: 'mono', text: entry.ip || '-', 'data-label': t('ip_address') }));
          tbody.appendChild(tr);
        });

        if (state.audit.items.length === 0) {
          tbody.appendChild(emptyCell(5, emptyBlock('emptyAudit', t('audit_empty'), null)));
        }

        table.appendChild(tbody);
        tableWrap.appendChild(table);
        root.appendChild(tableWrap);

        var pageEnd = state.audit.offset + state.audit.items.length;
        root.appendChild(
          el('div', { class: 'pagination' }, [
            el('span', { class: 'small', text: (state.audit.total === 0 ? 0 : state.audit.offset + 1) + '-' + pageEnd + ' / ' + state.audit.total }),
            el('button', {
              type: 'button',
              class: 'btn secondary small',
              text: t('page_prev'),
              disabled: state.audit.offset <= 0 ? 'disabled' : undefined,
              onclick: function() {
                state.audit.offset = Math.max(0, state.audit.offset - state.audit.limit);
                render();
              },
            }),
            el('button', {
              type: 'button',
              class: 'btn secondary small',
              text: t('page_next'),
              disabled: pageEnd >= state.audit.total ? 'disabled' : undefined,
              onclick: function() {
                state.audit.offset += state.audit.limit;
                render();
              },
            }),
          ]),
        );

        return root;
      }

      var lastRenderedView = null;

      async function render() {
        closeSystemMenu();
        hidePreview();
        updateActiveNav();
        mainEl.innerHTML = '';
        clearAllFieldErrors();

        try {
          var view = null;
          if (state.view === 'upload') view = createUploadView();
          else if (state.view === 'files') view = createFilesView();
          else if (state.view === 'guestLinks') view = createGuestLinksView();
          else if (state.view === 'systemInfo') view = await createSystemInfoView();
          else if (state.view === 'settings') view = createSettingsView();
          else if (state.view === 'users') view = await createUsersView();
          else if (state.view === 'audit') view = await createAuditView();
          else if (state.view === 'fileInfo') view = await createFileInfoView();
          else if (state.view === 'downloads') view = await createDownloadsView();
          else if (state.view === 'fileEdit') view = await createFileEditView();

          if (view) {
            view.classList.add('view-enter');
            mainEl.appendChild(view);
          }
          // Move focus for screen readers without letting the browser scroll the new
          // view's own heading off the top. Only a real view change resets the scroll,
          // so a re-render (checkbox, filter) never yanks the page.
          mainEl.focus({ preventScroll: true });
          if (lastRenderedView !== state.view) {
            lastRenderedView = state.view;
            window.scrollTo(0, 0);
          }
        } catch (err) {
          showError(err);
        }
      }

      function switchLang() {
        state.lang = state.lang === 'en' ? 'zh' : 'en';
        localStorage.setItem('ps_lang', state.lang);
        applyStaticTranslations();
        render();
      }

      function applyStaticTranslations() {
        document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';

        var byId = function(id) { return document.getElementById(id); };
        var setText = function(id, value) {
          var node = byId(id);
          if (node) node.textContent = value;
        };

        setText('login-title', t('login_title'));
        setText('login-subtitle', t('login_subtitle'));
        setText('pw-label', t('passphrase'));
        setText('login-btn', t('sign_in'));
        setText('login-help', t('login_help'));
        setText('lang-toggle', t('lang_switch'));
        setText('nav-upload-text', t('nav_upload'));
        setText('nav-files-btn', t('nav_files'));
        setText('nav-guest-btn', t('nav_guest_links'));
        setText('system-toggle-text', t('system'));
        setText('label-system-info', t('system_info'));
        setText('label-settings', t('settings'));
        setText('label-users', t('users'));
        setText('label-audit', t('audit_log'));
        setText('label-logout', t('logout'));
        setText('busy-text', t('uploading_wait'));
        setText('file-preview-title', '');

        var pwInput = byId('pw');
        if (pwInput) pwInput.placeholder = t('passphrase_placeholder');

        var langButton = byId('lang-toggle');
        if (langButton) langButton.setAttribute('aria-label', t('lang_switch'));

        var systemMenuEl = byId('system-menu');
        if (systemMenuEl) systemMenuEl.setAttribute('aria-label', t('system_menu'));
        var skipLink = document.querySelector('.skip-link');
        if (skipLink) skipLink.textContent = t('skip_to_content');
        syncThemeButton();
      }

      document.querySelectorAll('.nav [data-view]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          state.view = btn.getAttribute('data-view');
          state.selectedId = null;
          state.selectedIds = [];
          state.filesOffset = 0;
          setFlash('', false);
          render();
        });
      });

      systemToggle.addEventListener('click', function() {
        if (systemMenu.style.display === 'block') closeSystemMenu();
        else openSystemMenu();
      });

      document.addEventListener('click', function(evt) {
        if (!systemMenu.contains(evt.target) && !systemToggle.contains(evt.target)) closeSystemMenu();
      });
      confirmBackdrop.addEventListener('click', function(evt) {
        if (evt.target === confirmBackdrop) confirmCancel.click();
      });

      systemMenu.querySelectorAll('[data-view]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          state.view = btn.getAttribute('data-view');
          setFlash('', false);
          render();
        });
      });

      document.getElementById('logout-btn').addEventListener('click', logout);
      langToggle.addEventListener('click', switchLang);
      themeToggle.addEventListener('click', toggleTheme);
      // The passphrase lives in a real <form> so password managers and the Enter key work.
      document.getElementById('login-form').addEventListener('submit', function(evt) {
        evt.preventDefault();
        login();
      });
      window.addEventListener('blur', hidePreview);
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) hidePreview();
      });

      if (state.pw) {
        loginEl.classList.add('hidden');
        appEl.classList.remove('hidden');
        loadInitialData().then(render).catch(function() {
          logout();
          setFlash(t('session_expired'), true);
        });
      }
      applyStaticTranslations();
    })();
  </script>
</body>
</html>`;
}
