/**
 * Shared design tokens and primitives for the generated pages.
 *
 * The admin SPA and the guest upload page are served from the same origin under a
 * strict CSP (`style-src 'self' 'unsafe-inline'`, `font-src 'self' data:`), so no
 * framework, webfont or third-party stylesheet is available. Everything here is
 * native CSS with custom properties; both pages inline this block so the two surfaces
 * cannot drift apart.
 *
 * Shape lock (one documented radius system, used everywhere):
 *   - control  : buttons, inputs, selects, chips, file badges
 *   - surface  : cards, panels, tables, modals, drop zones
 *   - pill     : status badges and segmented navigation
 *
 * Theme: light and dark are both first-class. Dark is the default when the visitor's
 * system asks for it; `data-theme` on <html> pins an explicit choice.
 */

/** Dark token values. Emitted twice, once for the media query and once for the attribute. */
const DARK_TOKENS = `
  color-scheme: dark;
  --canvas: #0f1216;
  --canvas-translucent: rgba(15, 18, 22, 0.86);
  --surface: #171b21;
  --surface-2: #1d2229;
  --surface-3: #232931;
  --surface-sunken: #12161b;
  --text: #e9ecf1;
  --text-2: #adb6c2;
  --text-3: #8b95a3;
  --line: #2a313a;
  --line-2: #3a424d;
  --accent: #2dd4bf;
  --accent-hover: #5ee0cf;
  --accent-soft: rgba(45, 212, 191, 0.12);
  --accent-line: rgba(45, 212, 191, 0.34);
  --on-accent: #06231f;
  --ok: #3ddc97;
  --ok-soft: rgba(61, 220, 151, 0.12);
  --ok-line: rgba(61, 220, 151, 0.3);
  --warn: #f0c04a;
  --warn-soft: rgba(240, 192, 74, 0.12);
  --warn-line: rgba(240, 192, 74, 0.3);
  --danger: #f8739a;
  --danger-soft: rgba(248, 115, 154, 0.12);
  --danger-line: rgba(248, 115, 154, 0.3);
  --scrim: rgba(6, 8, 11, 0.66);
  --shadow-1: 0 1px 2px rgba(6, 8, 11, 0.5);
  --shadow-2: 0 4px 14px rgba(6, 8, 11, 0.45), 0 1px 3px rgba(6, 8, 11, 0.4);
  --shadow-3: 0 20px 48px rgba(6, 8, 11, 0.58), 0 2px 10px rgba(6, 8, 11, 0.45);
  --select-caret: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238b95a3' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
`;

/** Chevron drawn inside native `<select>` controls, recoloured per theme. */
const LIGHT_SELECT_CARET =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2368707c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`;

export const BASE_CSS = `
/* ---------------------------------------------------------------- tokens */
:root {
  color-scheme: light;

  /* Type: system stacks only. A self-hosted tool should not phone home for a font. */
  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, "Noto Sans", sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas,
    "Liberation Mono", monospace;

  /* Neutrals: one cool graphite family, no warm/cool mixing. */
  --canvas: #f4f5f7;
  --canvas-translucent: rgba(244, 245, 247, 0.86);
  --surface: #ffffff;
  --surface-2: #fafbfc;
  --surface-3: #f0f2f5;
  --surface-sunken: #eceef2;
  --text: #15181e;
  --text-2: #4a525e;
  --text-3: #68707c;
  --line: #e4e7ec;
  --line-2: #d3d8e0;

  /* One accent, locked across both pages. */
  --accent: #0f766e;
  --accent-hover: #0b5f59;
  --accent-soft: #e7f4f2;
  --accent-line: #a9d9d3;
  --on-accent: #ffffff;

  --ok: #15784f;
  --ok-soft: #e7f5ee;
  --ok-line: #a9dcc6;
  --warn: #8a5a09;
  --warn-soft: #fdf4e3;
  --warn-line: #eed6a6;
  --danger: #b3274a;
  --danger-soft: #fdeef1;
  --danger-line: #f0b7c6;

  --scrim: rgba(15, 18, 22, 0.42);
  --shadow-1: 0 1px 2px rgba(19, 26, 38, 0.06), 0 1px 1px rgba(19, 26, 38, 0.04);
  --shadow-2: 0 4px 12px rgba(19, 26, 38, 0.08), 0 1px 3px rgba(19, 26, 38, 0.05);
  --shadow-3: 0 18px 44px rgba(19, 26, 38, 0.16), 0 2px 8px rgba(19, 26, 38, 0.07);
  --select-caret: ${LIGHT_SELECT_CARET};

  /* Shape lock */
  --radius-control: 10px;
  --radius-surface: 14px;
  --radius-pill: 999px;

  /* 4px spacing grid */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  --touch-min: 44px;
  --header-h: 64px;

  --duration-fast: 120ms;
  --duration-normal: 180ms;
  --easing: cubic-bezier(0.16, 1, 0.3, 1);

  /* Layering scale. Do not invent z-index values outside this list. */
  --z-sticky: 30;
  --z-header: 40;
  --z-menu: 60;
  --z-preview: 70;
  --z-modal: 80;
  --z-busy: 90;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {${DARK_TOKENS}}
}
:root[data-theme="dark"] {${DARK_TOKENS}}

/* ------------------------------------------------------------- primitives */
*,
*::before,
*::after { box-sizing: border-box; }

html { -webkit-text-size-adjust: 100%; }

body {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.55;
  color: var(--text);
  background: var(--canvas);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

h1, h2, h3 {
  margin: 0;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.2;
  color: var(--text);
}
h1 { font-size: 26px; }
h2 { font-size: 19px; }
h3 { font-size: 15px; }
p { margin: 0; }
a { color: var(--accent); text-decoration-color: var(--accent-line); text-underline-offset: 2px; }
a:hover { color: var(--accent-hover); }

.muted { color: var(--text-2); }
.small { font-size: 13px; color: var(--text-3); }
.mono {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
.hidden { display: none !important; }

.stack { display: grid; gap: var(--space-4); align-content: start; }
.stack.tight { gap: var(--space-2); }
.row { display: flex; gap: var(--space-3); flex-wrap: wrap; align-items: center; }
.grow { flex: 1 1 auto; min-width: 0; }

.icon { display: inline-flex; flex: none; }
.icon svg { display: block; }

/* Focus: one visible ring for every interactive element, keyboard only. */
:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-control);
}
:where(button, input, select, textarea):focus:not(:focus-visible) { outline: none; }

.skip-link {
  position: absolute;
  left: var(--space-4);
  top: -100px;
  z-index: calc(var(--z-modal) + 5);
  padding: 10px 18px;
  border-radius: var(--radius-control);
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 650;
  font-size: 14px;
  text-decoration: none;
  transition: top var(--duration-fast) var(--easing);
}
.skip-link:focus { top: var(--space-3); }

/* ------------------------------------------------------------------- brand */
.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--text);
  font-size: 15px;
  font-weight: 680;
  letter-spacing: -0.01em;
  text-decoration: none;
}
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: var(--radius-control);
  background: var(--accent);
  color: var(--on-accent);
}

/* ---------------------------------------------------------------- buttons */
.btn {
  --btn-bg: var(--surface);
  --btn-fg: var(--text);
  --btn-line: var(--line-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 16px;
  border: 1px solid var(--btn-line);
  border-radius: var(--radius-control);
  background: var(--btn-bg);
  color: var(--btn-fg);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  box-shadow: var(--shadow-1);
  transition: background var(--duration-fast) var(--easing),
    border-color var(--duration-fast) var(--easing),
    color var(--duration-fast) var(--easing),
    transform var(--duration-fast) var(--easing),
    box-shadow var(--duration-fast) var(--easing);
}
.btn:hover { background: var(--surface-3); border-color: var(--line-2); }
.btn:active { transform: translateY(1px); box-shadow: none; }
.btn:disabled,
.btn[disabled] {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

.btn.primary,
.btn:not(.secondary):not(.danger):not(.ghost):not(.blue) {
  --btn-bg: var(--accent);
  --btn-fg: var(--on-accent);
  --btn-line: transparent;
}
.btn.primary:hover,
.btn:not(.secondary):not(.danger):not(.ghost):not(.blue):hover { background: var(--accent-hover); }

/* Kept as an alias: the SPA has called its neutral variant "blue" historically. */
.btn.blue {
  --btn-bg: var(--surface);
  --btn-fg: var(--accent);
  --btn-line: var(--accent-line);
}
.btn.blue:hover { background: var(--accent-soft); }

.btn.secondary {
  --btn-bg: var(--surface);
  --btn-fg: var(--text-2);
  --btn-line: var(--line-2);
}
.btn.secondary:hover { background: var(--surface-3); color: var(--text); }

.btn.danger {
  --btn-bg: var(--surface);
  --btn-fg: var(--danger);
  --btn-line: var(--danger-line);
}
.btn.danger:hover { background: var(--danger-soft); }

.btn.ghost {
  --btn-bg: transparent;
  --btn-fg: var(--text-2);
  --btn-line: transparent;
  box-shadow: none;
}
.btn.ghost:hover { background: var(--surface-3); color: var(--text); }

.btn.small {
  min-height: 32px;
  padding: 0 11px;
  font-size: 13px;
  gap: 5px;
}
.btn.form-submit {
  min-height: var(--touch-min);
  padding: 0 22px;
  font-size: 14.5px;
}
.btn.form-submit.tight { min-height: 38px; padding: 0 16px; font-size: 14px; }

/* Square icon-only control used for the header utilities. */
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--text-2);
  cursor: pointer;
  box-shadow: var(--shadow-1);
  transition: background var(--duration-fast) var(--easing),
    color var(--duration-fast) var(--easing),
    border-color var(--duration-fast) var(--easing);
}
.icon-btn:hover { background: var(--surface-3); color: var(--text); }
.icon-btn[aria-pressed="true"] { color: var(--accent); border-color: var(--accent-line); background: var(--accent-soft); }
.lang-btn { width: auto; min-width: 36px; padding: 0 10px; font: inherit; font-size: 13px; font-weight: 650; }

.submit-row { display: flex; justify-content: flex-end; gap: var(--space-3); }

/* ----------------------------------------------------------------- fields */
label,
.field-label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}

input:not([type="checkbox"]):not([type="radio"]),
select,
textarea {
  width: 100%;
  min-height: 40px;
  padding: 9px 12px;
  border: 1px solid var(--line-2);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 14.5px;
  outline: none;
  transition: border-color var(--duration-fast) var(--easing),
    box-shadow var(--duration-fast) var(--easing);
}
input::placeholder,
textarea::placeholder { color: var(--text-3); }
input:not([type="checkbox"]):not([type="radio"]):hover,
select:hover,
textarea:hover { border-color: var(--text-3); }
input:not([type="checkbox"]):not([type="radio"]):focus,
select:focus,
textarea:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
textarea { min-height: 104px; resize: vertical; line-height: 1.55; }
select {
  appearance: none;
  padding-right: 34px;
  background-image: var(--select-caret);
  background-repeat: no-repeat;
  background-position: right 11px center;
  background-size: 15px;
}
input[type="search"] { -webkit-appearance: none; appearance: none; }
input[type="search"]::-webkit-search-cancel-button { -webkit-appearance: none; }

.field-hint { margin-top: 5px; font-size: 12.5px; color: var(--text-3); }

.field-error {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--danger);
}
.field-error::before {
  content: "!";
  flex: none;
  width: 15px;
  height: 15px;
  border-radius: var(--radius-pill);
  background: var(--danger);
  color: var(--canvas);
  font-size: 10px;
  font-weight: 800;
  line-height: 15px;
  text-align: center;
}
input[aria-invalid="true"],
select[aria-invalid="true"],
textarea[aria-invalid="true"] {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px var(--danger-soft);
}

.check-row,
.toggle-row {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}
.check-row input[type="checkbox"],
.toggle-row input[type="checkbox"] {
  width: 17px;
  height: 17px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}
.check-row label,
.toggle-row label { margin: 0; font-size: 14px; font-weight: 600; color: var(--text); cursor: pointer; }

.days-row { display: inline-flex; align-items: center; gap: 10px; }
.days-row input { width: 110px; text-align: center; font-variant-numeric: tabular-nums; }
.days-row span { font-size: 13.5px; font-weight: 600; color: var(--text-2); }
.days-row.disabled { opacity: 0.5; }

/* --------------------------------------------------------------- surfaces */
.panel {
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-1);
  padding: var(--space-5);
}
.note-box {
  border: 1px solid var(--accent-line);
  border-left-width: 3px;
  border-radius: var(--radius-control);
  background: var(--accent-soft);
  color: var(--text-2);
  padding: var(--space-4) var(--space-5);
  font-size: 14px;
  line-height: 1.6;
}
.note-box strong { color: var(--text); }

.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border: 1px solid var(--line-2);
  border-radius: var(--radius-pill);
  background: var(--surface-3);
  color: var(--text-2);
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.01em;
  white-space: nowrap;
}
.badge-active { background: var(--ok-soft); color: var(--ok); border-color: var(--ok-line); }
.badge-expired { background: var(--danger-soft); color: var(--danger); border-color: var(--danger-line); }
.badge-admin { background: var(--accent-soft); color: var(--accent); border-color: var(--accent-line); }
.badge-user { background: var(--surface-3); color: var(--text-2); border-color: var(--line-2); }
.badge-disabled { background: var(--surface-sunken); color: var(--text-3); border-color: var(--line); }

/* ----------------------------------------------------------------- alerts */
.flash {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 14px;
  border: 1px solid var(--ok-line);
  border-radius: var(--radius-control);
  background: var(--ok-soft);
  color: var(--ok);
  font-size: 14px;
  font-weight: 600;
  animation: flash-in var(--duration-normal) var(--easing);
}
.flash::before {
  content: "";
  flex: none;
  width: 7px;
  height: 7px;
  margin-top: 6px;
  border-radius: var(--radius-pill);
  background: currentColor;
}
.flash.err { border-color: var(--danger-line); background: var(--danger-soft); color: var(--danger); }
@keyframes flash-in {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: none; }
}

/* --------------------------------------------------------------- drop zone */
.drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 200px;
  padding: var(--space-6);
  border: 1.5px dashed var(--line-2);
  border-radius: var(--radius-surface);
  background: var(--surface-2);
  color: inherit;
  font: inherit;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: border-color var(--duration-fast) var(--easing),
    background var(--duration-fast) var(--easing);
}
.drop-zone:hover { border-color: var(--accent); background: var(--surface-3); }
.drop-zone.dragover {
  border-color: var(--accent);
  border-style: solid;
  background: var(--accent-soft);
}
.drop-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  color: var(--accent);
}
.dz-primary { display: block; font-size: 15px; font-weight: 650; color: var(--text); }
.dz-secondary { display: block; font-size: 13px; color: var(--text-3); }
.dz-list {
  display: block;
  width: 100%;
  max-width: 520px;
  max-height: 108px;
  overflow: auto;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 12px;
  text-align: center;
  white-space: pre-line;
}

/* ----------------------------------------------------------------- tables */
.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-1);
}
table { width: 100%; border-collapse: collapse; font-size: 14px; }
thead th {
  padding: 10px var(--space-4);
  background: var(--surface-2);
  border-bottom: 1px solid var(--line);
  color: var(--text-3);
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  text-align: left;
  white-space: nowrap;
}
tbody td {
  padding: 11px var(--space-4);
  border-bottom: 1px solid var(--line);
  color: var(--text-2);
  vertical-align: middle;
}
tbody tr:last-child td { border-bottom: 0; }
tbody tr { transition: background var(--duration-fast) var(--easing); }
tbody tr:hover td { background: var(--surface-2); }
td.actions { text-align: right; white-space: nowrap; }
.inline-actions { display: inline-flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }

.empty-state {
  padding: var(--space-10) var(--space-6);
  text-align: center;
  color: var(--text-3);
}
.empty-state .empty-icon {
  display: block;
  margin: 0 auto var(--space-3);
  color: var(--line-2);
}
.empty-state .empty-title { display: block; font-size: 15px; font-weight: 650; color: var(--text-2); }
.empty-state .empty-hint { display: block; margin-top: 4px; font-size: 13px; color: var(--text-3); }

/* ----------------------------------------------------------------- modals */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: var(--scrim);
  animation: fade-in var(--duration-fast) var(--easing);
}
.modal {
  width: min(460px, 100%);
  max-height: calc(100dvh - 2 * var(--space-4));
  overflow: auto;
  padding: var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  box-shadow: var(--shadow-3);
  animation: modal-in var(--duration-normal) var(--easing);
}
.modal h2 { margin-bottom: 6px; }
.modal p { margin-bottom: var(--space-4); color: var(--text-2); font-size: 14px; }
.modal .row { justify-content: flex-end; }
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes modal-in {
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to { opacity: 1; transform: none; }
}

/* ------------------------------------------------------------------- busy */
.busy-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-busy);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--scrim);
}
.busy-card {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  padding: 14px 20px;
  border: 1px solid var(--line);
  border-radius: var(--radius-surface);
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  box-shadow: var(--shadow-3);
}
.busy-spinner {
  width: 18px;
  height: 18px;
  flex: none;
  border: 2px solid var(--accent-line);
  border-top-color: var(--accent);
  border-radius: var(--radius-pill);
  animation: busy-spin 0.7s linear infinite;
}
@keyframes busy-spin { to { transform: rotate(360deg); } }

@keyframes view-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
.view-enter { animation: view-in var(--duration-normal) var(--easing); }

/* ------------------------------------------------------------- a11y modes */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .modal-backdrop, .busy-backdrop, .scrim-solid { background: var(--canvas); }
}
`;

/**
 * Bootstrap snippet that applies the stored theme before first paint. Both pages inline
 * it in `<head>` with the request nonce so the CSP stays script-nonce-only.
 */
export const THEME_BOOTSTRAP_JS = `(function(){try{var t=localStorage.getItem('ps_theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

/** Returns the token + primitive stylesheet, ready to inline in a `<style>` block. */
export function baseCss(): string {
  return BASE_CSS;
}
