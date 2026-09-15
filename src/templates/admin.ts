import { ADMIN_I18N } from "../i18n/admin";

/**
 * Admin SPA shell. `nonce` is the per-request CSP nonce created by the security
 * headers middleware; the inline bootstrap script carries it so `script-src` stays
 * restricted to this page's own code.
 */
export function htmlPage(nonce: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>PicoShare TS</title>
  <style>
    :root {
      /* Colors - Improved contrast ratios */
      --bg: #eef1f8;
      --bg-2: #f7f9ff;
      --glass: rgba(255, 255, 255, 0.45);
      --glass-strong: rgba(255, 255, 255, 0.72);
      --text: #1e2d42;
      --muted: #4a5e78; /* Improved from #6f7d94 - now meets 4.5:1 contrast */
      --line: rgba(255, 255, 255, 0.68);
      --shadow-sm: 0 2px 8px rgba(66, 82, 130, 0.08);
      --shadow-md: 0 8px 24px rgba(66, 82, 130, 0.12);
      --shadow-lg: 0 24px 80px rgba(66, 82, 130, 0.24);
      --shadow: var(--shadow-lg);
      --primary: #101b72;
      --accent: #4ec7a7;
      --danger: #eb4b70;
      --blue: #328ecf;
      --success: #22c55e;
      --warning: #f59e0b;

      /* Spacing system (8px grid) */
      --space-1: 4px;
      --space-2: 8px;
      --space-3: 12px;
      --space-4: 16px;
      --space-5: 20px;
      --space-6: 24px;
      --space-8: 32px;
      --space-10: 40px;
      --space-12: 48px;

      /* Touch target minimum */
      --touch-min: 44px;

      /* Animation tokens */
      --duration-fast: 150ms;
      --duration-normal: 200ms;
      --duration-slow: 300ms;
      --easing-enter: cubic-bezier(0.16, 1, 0.3, 1);
      --easing-exit: cubic-bezier(0.5, 0, 0.5, 1);
    }

    /* Reduced motion support */
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
    }
    * { box-sizing: border-box; }

    .skip-link {
      position: absolute;
      top: -100%;
      left: 16px;
      z-index: 1000;
      padding: 12px 24px;
      background: var(--primary);
      color: #fff;
      border-radius: 0 0 8px 8px;
      font-weight: 600;
      text-decoration: none;
      transition: top var(--duration-fast) var(--easing-enter);
    }
    .skip-link:focus {
      top: 0;
    }

    button:focus-visible,
    input:focus-visible,
    select:focus-visible,
    textarea:focus-visible,
    a:focus-visible {
      outline: 2px solid var(--blue);
      outline-offset: 2px;
    }

    button:focus:not(:focus-visible),
    input:focus:not(:focus-visible),
    select:focus:not(:focus-visible),
    textarea:focus:not(:focus-visible) {
      outline: none;
    }

    body {
      margin: 0;
      font-family: "Avenir Next", "SF Pro Text", "Segoe UI", sans-serif;
      color: var(--text);
      background:
        radial-gradient(circle at 18% 86%, rgba(68, 95, 255, 0.5), transparent 30%),
        radial-gradient(circle at 80% 30%, rgba(243, 173, 233, 0.6), transparent 30%),
        radial-gradient(circle at 55% 50%, rgba(255, 255, 255, 0.7), transparent 42%),
        linear-gradient(145deg, var(--bg-2), var(--bg));
      min-height: 100vh;
      padding: var(--space-4);
    }
    .shell {
      max-width: 1240px;
      margin: 0 auto;
      background: transparent;
      border: 0;
      border-radius: 0;
      padding: 0 0 48px;
      min-height: calc(100vh - 36px);
      box-shadow: none;
      backdrop-filter: none;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 18px 52px;
    }
    .brand { font-size: 32px; font-weight: 600; letter-spacing: 0.5px; color: #42506a; }
    .nav { display: flex; gap: 10px; align-items: center; }
    .nav .nav-upload,
    .nav .btn.small {
      height: 40px;
      box-sizing: border-box;
    }
    .nav button:not(.btn):not(.nav-upload),
    .sys-toggle {
      border: 0;
      background: transparent;
      color: #58657d;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 24px;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .nav button:not(.btn):not(.nav-upload)[aria-current="page"],
    .sys-toggle.active {
      background: var(--accent);
      color: #fff;
    }
    .nav button:not(.btn):not(.nav-upload):hover,
    .sys-toggle:hover { background: rgba(78, 199, 167, 0.2); transform: translateY(-1px); }
    .nav button.nav-upload {
      cursor: pointer;
      font-weight: 700;
      transition: all 0.2s;
      padding: 0 18px;
      border-radius: 100px;
      background: #cfef00;
      border: 1px solid transparent;
      display: inline-flex;
      align-items: center;
      font-size: 15px;
      color: #111;
      gap: 4px;
      min-width: 138px;
    }
    .nav button.nav-upload:hover {
      background: #c4e201;
      transform: translateY(-1px);
    }
    .nav button.nav-upload > svg {
      width: 24px;
      height: 24px;
      margin-left: 6px;
      transition: transform 0.3s ease-in-out;
      flex-shrink: 0;
    }
    .nav button.nav-upload:hover svg {
      transform: translateX(5px);
    }
    .nav button.nav-upload:active {
      transform: scale(0.95);
    }
    .nav button.nav-upload[aria-current="page"] {
      background: #cfef00;
      color: #111;
    }
    .top-right { position: relative; }
    .system-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 8px);
      min-width: 220px;
      background: var(--glass-strong);
      border: 1px solid rgba(255, 255, 255, 0.75);
      border-radius: 12px;
      box-shadow: 0 12px 28px rgba(59, 77, 115, 0.24);
      backdrop-filter: blur(14px);
      display: none;
      overflow: hidden;
      z-index: 20;
    }
    .system-menu button {
      width: 100%;
      border: 0;
      background: transparent;
      text-align: left;
      padding: 12px 14px;
      font-size: 15px;
      color: #42506a;
      cursor: pointer;
    }
    .system-menu button:hover { background: rgba(255, 255, 255, 0.68); }
    main { padding: 10px 52px; }
    main:focus { outline: none; }
    h1 { font-size: 50px; margin: 18px 0 24px; letter-spacing: 0.2px; }
    h2 { font-size: 38px; margin: 0 0 16px; }
    h3 { font-size: 24px; margin: 14px 0; }
    .muted { color: var(--muted); }
    .small { font-size: 13px; color: var(--muted); }
    .stack { display: grid; gap: 16px; max-width: 920px; }
    .stack-wide { max-width: 1140px; }
    .row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
    label { font-size: 15px; font-weight: 600; display: inline-block; margin-bottom: 6px; color: #4e5d77; }
    input, select, textarea {
      width: 100%;
      border: 1px solid rgba(255, 255, 255, 0.7);
      border-radius: 12px;
      padding: 12px 14px;
      background: rgba(255, 255, 255, 0.36);
      color: #40506a;
      font-size: 16px;
      outline: none;
      backdrop-filter: blur(10px);
    }
    input:focus, select:focus, textarea:focus {
      border-color: rgba(16, 27, 114, 0.42);
      box-shadow: 0 0 0 3px rgba(16, 27, 114, 0.12);
    }
    textarea { min-height: 100px; resize: vertical; }
    .btn {
      --btn-color: rgb(40, 144, 241);
      background: transparent;
      position: relative;
      padding: 5px 15px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 17px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid var(--btn-color);
      border-radius: 25px;
      outline: none;
      overflow: hidden;
      color: var(--btn-color);
      transition: color var(--duration-normal) var(--easing-enter), transform var(--duration-fast) var(--easing-enter), box-shadow var(--duration-normal) var(--easing-enter);
      text-align: center;
      gap: 6px;
      min-width: 96px;
      z-index: 1;
    }
    .btn:hover {
      color: #fff;
      border: 1px solid var(--btn-color);
      transform: translateY(-1px);
      box-shadow: var(--shadow-sm);
    }
    .btn:active {
      transform: scale(0.98);
    }
    .btn::before {
      position: absolute;
      inset: 0;
      content: '';
      border-radius: inherit;
      background: var(--btn-color);
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform 0.3s ease-out;
      z-index: -1;
    }
    .btn:hover::before {
      transform: scaleX(1);
    }
    .btn span {
      margin: 10px;
    }
    .btn.small {
      font-size: 14px;
      padding: 0 12px;
      border-radius: 12px;
      min-width: 84px;
      min-height: var(--touch-min);
    }
    .btn.secondary.small {
      min-width: var(--touch-min);
      padding: 0 8px;
    }
    .btn.blue.small {
      min-width: var(--touch-min);
      padding: 0 8px;
    }
    .btn.blue {
      --btn-color: rgb(40, 144, 241);
    }
    .btn.danger {
      --btn-color: #eb4b70;
    }
    .btn.form-submit {
      min-width: 140px;
      padding: 8px 18px;
      font-size: 15px;
    }
    .btn.form-submit.tight {
      min-width: 92px;
      padding: 6px 14px;
      font-size: 14px;
    }
    .submit-row {
      width: 100%;
      display: flex;
      justify-content: flex-end;
    }
    .drop {
      border: 2px dashed rgba(148, 166, 196, 0.55);
      background: rgba(255, 255, 255, 0.24);
      border-radius: 16px;
      padding: 24px;
      width: 100%;
      min-height: 170px;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 8px;
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
    }
    .drop:hover {
      border-color: rgba(77, 143, 233, 0.72);
      background: rgba(255, 255, 255, 0.38);
    }
    .drop.dragover {
      border-color: rgba(34, 130, 255, 0.95);
      background: rgba(207, 231, 255, 0.38);
      box-shadow: inset 0 0 0 2px rgba(53, 143, 255, 0.15);
    }
    .drop-primary {
      font-size: 18px;
      font-weight: 700;
      color: #3d4f70;
    }
    .drop-secondary {
      font-size: 13px;
      color: #6f7d94;
    }
    .drop-file {
      margin-top: 2px;
      font-size: 13px;
      color: #385cc8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .upload-grid {
      display: grid;
      gap: 16px;
      max-width: 920px;
      width: 100%;
    }
    .note-box {
      border-left: 4px solid #5b72cf;
      background: rgba(190, 201, 239, 0.45);
      color: #4058b5;
      border-radius: 10px;
      padding: 18px 24px;
      max-width: 940px;
      font-size: 18px;
      line-height: 1.55;
    }
    .panel {
      border: 1px solid rgba(255, 255, 255, 0.7);
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.32);
      padding: 18px 22px;
      backdrop-filter: blur(14px);
    }
    .settings-form {
      max-width: 620px;
      display: grid;
      gap: 14px;
      padding: 20px 22px;
    }
    .settings-form h3 {
      margin: 0 0 6px;
    }
    .check-row,
    .toggle-row {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      width: fit-content;
    }
    .check-row input[type="checkbox"],
    .toggle-row input[type="checkbox"] {
      width: 16px;
      height: 16px;
      margin: 0;
      border-radius: 4px;
    }
    .check-row label,
    .toggle-row label {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #46597c;
      cursor: pointer;
    }
    .days-row {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      width: fit-content;
    }
    .days-row input {
      width: 120px;
      text-align: center;
    }
    .days-row span {
      color: #60728f;
      font-size: 15px;
      font-weight: 600;
    }
    .days-row.disabled {
      opacity: 0.55;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 15px;
      background: rgba(255, 255, 255, 0.2);
    }
    .table-wrap {
      width: 100%;
      overflow-x: auto;
      border-radius: 14px;
      border: 1px solid rgba(255, 255, 255, 0.5);
      background: rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(10px);
    }
    table.files-table { min-width: 860px; }
    th, td {
      text-align: left;
      border-bottom: 1px solid rgba(145, 158, 185, 0.25);
      padding: 12px 10px;
      vertical-align: middle;
    }
    th { color: #43536f; font-weight: 700; font-size: 14px; }
    td.actions { white-space: nowrap; text-align: right; }
    .actions .btn { margin-left: 8px; }
    .file-cell {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .file-name {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 280px;
      display: inline-block;
    }
    .file-icon {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      color: #fff;
      letter-spacing: 0.2px;
      flex-shrink: 0;
      box-shadow: 0 4px 14px rgba(36, 58, 92, 0.18);
    }
    .file-icon.type-image { background: linear-gradient(145deg, #4b9eff, #2e7bd8); }
    .file-icon.type-pdf { background: linear-gradient(145deg, #ff6b6b, #d74444); }
    .file-icon.type-text { background: linear-gradient(145deg, #5cc8a3, #34a37f); }
    .file-icon.type-video { background: linear-gradient(145deg, #7b7dff, #5f63d9); }
    .file-icon.type-audio { background: linear-gradient(145deg, #9d79ff, #7656d8); }
    .file-icon.type-archive { background: linear-gradient(145deg, #f7b059, #d08a35); }
    .file-icon.type-code { background: linear-gradient(145deg, #6070f0, #4c5ace); }
    .file-icon.type-other { background: linear-gradient(145deg, #92a1b8, #71839f); }
    .file-preview {
      position: fixed;
      top: 0;
      left: 0;
      width: 300px;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.78);
      background: rgba(255, 255, 255, 0.9);
      box-shadow: 0 18px 36px rgba(20, 30, 53, 0.28);
      backdrop-filter: blur(14px);
      pointer-events: none;
      z-index: 80;
    }
    .file-preview-title {
      padding: 8px 10px;
      font-size: 12px;
      color: #516079;
      border-bottom: 1px solid rgba(141, 157, 185, 0.25);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      background: rgba(255, 255, 255, 0.72);
    }
    .file-preview img {
      width: 100%;
      height: 190px;
      display: block;
      object-fit: contain;
      background: rgba(255, 255, 255, 0.85);
    }
    .flash {
      margin: 0 52px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid;
      font-size: 14px;
      position: sticky;
      top: 10px;
      z-index: 30;
      backdrop-filter: blur(10px);
    }
    .flash.ok { background: #e7f8f2; border-color: #82d9be; color: #236a53; }
    .flash.err { background: #fdeef2; border-color: #f3a9bc; color: #8d2a45; }
    .busy-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(17, 24, 39, 0.42);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 95;
      backdrop-filter: blur(2px);
    }
    .busy-card {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      background: rgba(255, 255, 255, 0.92);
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
    @keyframes busy-spin {
      to { transform: rotate(360deg); }
    }

    .field-error {
      color: var(--danger);
      font-size: 13px;
      margin-top: var(--space-1);
      display: flex;
      align-items: center;
      gap: var(--space-1);
    }

    .field-error::before {
      content: '!';
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--danger);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    input[aria-invalid="true"],
    select[aria-invalid="true"],
    textarea[aria-invalid="true"] {
      border-color: var(--danger);
      box-shadow: 0 0 0 3px rgba(235, 75, 112, 0.15);
    }

    @keyframes success-flash {
      0% { background-color: rgba(34, 197, 94, 0); }
      50% { background-color: rgba(34, 197, 94, 0.15); }
      100% { background-color: rgba(34, 197, 94, 0); }
    }

    .success-flash {
      animation: success-flash 0.6s ease;
    }

    @keyframes fade-in-up {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .view-enter {
      animation: fade-in-up var(--duration-normal) var(--easing-enter);
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(19, 21, 26, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 40;
      padding: 16px;
    }
    .modal {
      width: min(560px, 100%);
      background: rgba(255, 255, 255, 0.85);
      border-radius: 14px;
      border: 1px solid rgba(255, 255, 255, 0.75);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.16);
      padding: 18px;
      backdrop-filter: blur(12px);
    }
    .modal h2 {
      margin: 0 0 8px;
      font-size: 32px;
    }
    .modal p {
      margin: 0 0 16px;
      font-size: 16px;
      color: #525f70;
    }
    .modal .row { justify-content: flex-end; }
    .bar {
      width: min(860px, 100%);
      border-radius: 999px;
      overflow: hidden;
      height: 16px;
      background: #ddd;
    }
    .bar > span { display: block; height: 100%; background: linear-gradient(90deg, #37c1a1, #4ac7c5); }
    #login {
      max-width: 420px;
      margin: 17vh auto 0;
      background: linear-gradient(175deg, rgba(244, 220, 249, 0.55), rgba(213, 226, 255, 0.5));
      border: 1px solid rgba(255, 255, 255, 0.7);
      border-radius: 18px;
      padding: 26px;
      box-shadow: var(--shadow);
      backdrop-filter: blur(22px) saturate(130%);
    }
    #login h1 { font-size: 46px; margin: 0 0 8px; text-align: center; }
    #login .auth-sub { margin: 0 0 18px; text-align: center; color: #75829a; font-size: 14px; }
    #login .btn { justify-content: center; border-radius: 12px; min-width: 180px; }
    .hidden { display: none !important; }
    @media (max-width: 980px) {
      body { padding: var(--space-3); }
      .shell { min-height: calc(100vh - 20px); }
      .topbar, main { padding-left: var(--space-4); padding-right: var(--space-4); }
      .flash { margin-left: var(--space-4); margin-right: var(--space-4); }
      .brand { font-size: 28px; }
      .nav button, .sys-toggle { font-size: 15px; padding: 7px 10px; }
      h1 { font-size: 40px; }
      h2 { font-size: 34px; }
      h3 { font-size: 24px; }
      label, input, select, textarea, .btn, table { font-size: 14px; }
      .row { gap: var(--space-2); }
      .drop { width: 100%; }
      .actions .btn { margin-left: 0; }
      .drop-primary { font-size: 16px; }
      td.actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      table.files-table { min-width: 700px; }
      .file-name { max-width: 180px; }
    }

    @media (max-width: 640px) {
      .topbar {
        flex-wrap: wrap;
        padding: var(--space-3) var(--space-4);
        gap: var(--space-3);
      }

      .nav {
        order: 3;
        width: 100%;
        justify-content: center;
        padding-top: var(--space-3);
        border-top: 1px solid var(--line);
      }

      .table-wrap {
        border: none;
        background: transparent;
        backdrop-filter: none;
      }

      table.files-table,
      table.files-table thead {
        display: none;
      }

      table.files-table tbody {
        display: flex;
        flex-direction: column;
        gap: var(--space-3);
      }

      table.files-table tr {
        display: flex;
        flex-direction: column;
        padding: var(--space-4);
        background: var(--glass);
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.5);
        backdrop-filter: blur(10px);
      }

      table.files-table td {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: var(--space-1) 0;
        border: none;
      }

      table.files-table td::before {
        content: attr(data-label);
        font-weight: 600;
        font-size: 13px;
        color: var(--muted);
        flex-shrink: 0;
        margin-right: var(--space-2);
      }

      table.files-table td.actions {
        justify-content: flex-start;
        padding-top: var(--space-3);
        border-top: 1px solid var(--line);
        margin-top: var(--space-2);
      }

      table.files-table td.actions::before {
        display: none;
      }
    }

    /* Toolbars, badges, pagination and the users/audit views */
    .view-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }
    .toolbar {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      margin-bottom: var(--space-2);
    }
    .toolbar .grow { flex: 1 1 260px; min-width: 200px; }
    .toolbar input[type="search"],
    .toolbar select {
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid rgba(16, 27, 114, 0.18);
      background: rgba(255, 255, 255, 0.72);
      color: var(--text);
      font-size: 15px;
    }
    .bulk-bar {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      padding: 8px 12px;
      border-radius: 12px;
      background: rgba(50, 142, 207, 0.12);
      border: 1px solid rgba(50, 142, 207, 0.35);
      font-weight: 600;
    }
    .pagination {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: var(--space-3);
      margin-top: var(--space-4);
      flex-wrap: wrap;
    }
    .badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.02em;
      border: 1px solid transparent;
      white-space: nowrap;
    }
    .badge-active { background: #e8f7f1; color: #1f6b53; border-color: #8dd8bf; }
    .badge-expired { background: #fdeef2; color: #942946; border-color: #f3a9bc; }
    .badge-admin { background: #eef1fb; color: #2a3a8f; border-color: #b9c3ee; }
    .badge-user { background: #f2f4f8; color: #4a5e78; border-color: #cfd8e5; }
    .badge-disabled { background: #f4f4f5; color: #6b7280; border-color: #d4d4d8; }
    .empty-state {
      padding: var(--space-8);
      text-align: center;
      color: var(--muted);
      font-size: 16px;
    }
    .select-cell { width: 40px; text-align: center; }
    .select-cell input { width: 18px; height: 18px; }
    .file-link {
      color: var(--primary);
      text-decoration: none;
      font-weight: 600;
      border-bottom: 1px solid rgba(16, 27, 114, 0.25);
    }
    .file-link:hover { border-bottom-color: var(--primary); }
    .mono { font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace; font-size: 13px; }
    .inline-actions { display: flex; gap: 6px; flex-wrap: wrap; }
    .inline-actions .btn { padding: 6px 10px; }
    .field-hint { font-size: 12px; color: var(--muted); margin-top: 4px; }
    .modal input[type="password"],
    .modal input[type="text"] { width: 100%; }
    .stack.tight { gap: var(--space-2); }
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--space-4);
    }
    @media (max-width: 700px) {
      .select-cell { display: none; }
      .toolbar .grow { flex: 1 1 100%; }
    }
  </style>
</head>
<body>
  <a href="#main" class="skip-link">Skip to main content</a>

  <section id="login" aria-labelledby="login-title">
    <h1 id="login-title">Welcome Back</h1>
    <p id="login-subtitle" class="auth-sub">Sign in to your account to continue</p>
    <form id="login-form" class="stack">
      <div>
        <label id="pw-label" for="pw">Passphrase</label>
        <input id="pw" type="password" autocomplete="current-password" placeholder="Enter your passphrase" autofocus />
      </div>
      <button class="btn form-submit" id="login-btn" type="submit">Sign In</button>
    </form>
    <p id="login-help" class="small">Authentication uses the shared secret configured on the worker.</p>
  </section>

  <div id="app" class="shell hidden">
    <header class="topbar">
      <div class="row" style="gap: 26px;">
        <div class="brand">PicoShare</div>
        <nav class="nav" aria-label="Primary">
          <button type="button" class="nav-upload" data-view="upload" aria-current="page">
            <span id="nav-upload-text">Upload</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 74 74"
              height="34"
              width="34"
              aria-hidden="true"
            >
              <circle stroke-width="3" stroke="black" r="35.5" cy="37" cx="37"></circle>
              <path
                fill="black"
                d="M25 35.5C24.1716 35.5 23.5 36.1716 23.5 37C23.5 37.8284 24.1716 38.5 25 38.5V35.5ZM49.0607 38.0607C49.6464 37.4749 49.6464 36.5251 49.0607 35.9393L39.5147 26.3934C38.9289 25.8076 37.9792 25.8076 37.3934 26.3934C36.8076 26.9792 36.8076 27.9289 37.3934 28.5147L45.8787 37L37.3934 45.4853C36.8076 46.0711 36.8076 47.0208 37.3934 47.6066C37.9792 48.1924 38.9289 48.1924 39.5147 47.6066L49.0607 38.0607ZM25 38.5L48 38.5V35.5L25 35.5V38.5Z"
              ></path>
            </svg>
          </button>
          <button id="nav-files-btn" type="button" class="btn blue small" data-view="files">Files</button>
          <button id="nav-guest-btn" type="button" class="btn blue small" data-view="guestLinks">Guest Links</button>
        </nav>
      </div>
      <div class="top-right">
        <div class="row" style="gap:8px;">
          <button id="lang-toggle" type="button" class="btn blue small">中文</button>
          <button id="system-toggle" class="sys-toggle" type="button" aria-haspopup="menu" aria-expanded="false">
            System ▸          </button>
        </div>
        <div id="system-menu" class="system-menu" role="menu" aria-label="System pages">
          <button id="menu-system-info" type="button" data-view="systemInfo" role="menuitem">System Information</button>
          <button id="menu-settings" type="button" data-view="settings" role="menuitem">Settings</button>
          <button id="menu-users" type="button" data-view="users" role="menuitem">Users</button>
          <button id="menu-audit" type="button" data-view="audit" role="menuitem">Audit Log</button>
          <button type="button" id="logout-btn" role="menuitem">Logout</button>
        </div>
      </div>
    </header>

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
        <div class="row">
          <button id="pw-modal-cancel" type="button" class="btn secondary">Cancel</button>
          <button id="pw-modal-save" type="button" class="btn">Save</button>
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

      var pwEl = document.getElementById('pw');
      var loginBtn = document.getElementById('login-btn');
      var loginEl = document.getElementById('login');
      var appEl = document.getElementById('app');
      var mainEl = document.getElementById('main');
      var flashEl = document.getElementById('flash');
      var langToggle = document.getElementById('lang-toggle');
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
        // unrecognised escape such as \w would silently collapse to 'w'.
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
        var w = 300;
        var h = 230;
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

      function updateActiveNav() {
        document.querySelectorAll('.nav [data-view]').forEach(function(btn) {
          if (btn.getAttribute('data-view') === state.view) btn.setAttribute('aria-current', 'page');
          else btn.removeAttribute('aria-current');
        });
      }

      function closeSystemMenu() {
        systemMenu.style.display = 'none';
        systemToggle.classList.remove('active');
        systemToggle.setAttribute('aria-expanded', 'false');
      }

      function openSystemMenu() {
        systemMenu.style.display = 'block';
        systemToggle.classList.add('active');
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
        var dropFileName = el('div', { class: 'drop-file', text: t('no_file_selected') });
        var drop = el('button', { type: 'button', class: 'drop', onclick: function() { fileInput.click(); } }, [
          el('div', { class: 'drop-primary', text: t('drop_choose') }),
          el('div', { class: 'drop-secondary', text: t('supports_drag') }),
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
        var hint = el('div', { class: 'small', text: t('note_only_you') });

        form.appendChild(el('h1', { text: t('upload') }));
        form.appendChild(drop);
        form.appendChild(fileInput);
        form.appendChild(el('div', {}, [pasteLabel, paste]));
        form.appendChild(el('div', {}, [expLabel, expSelect]));
        form.appendChild(el('div', {}, [noteLabel, note, hint]));
        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { class: 'btn neon form-submit', type: 'submit', text: t('upload') }),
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
          class: 'grow',
          placeholder: t('search_placeholder'),
          'aria-label': t('search_placeholder'),
          value: state.filesSearch,
        });
        var searchTimer = null;
        searchInput.addEventListener('input', function() {
          if (searchTimer) clearTimeout(searchTimer);
          searchTimer = setTimeout(function() {
            state.filesSearch = searchInput.value.trim();
            state.filesOffset = 0;
            refreshFiles().then(render).catch(showError);
          }, 250);
        });
        toolbar.appendChild(searchInput);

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
                class: 'file-name file-link',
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
          tr.appendChild(el('td', { text: formatSize(file.size), 'data-label': t('size') }));
          tr.appendChild(el('td', { text: formatDate(file.upload_time), 'data-label': t('uploaded') }));
          tr.appendChild(el('td', { text: formatDate(file.expiration_time), 'data-label': t('expires') }));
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
          var empty = el('tr');
          var cell = el('td', {
            colspan: '8',
            class: 'empty-state',
            text: state.filesSearch || state.filesStatus !== 'all' ? t('no_files_match') : t('no_files_yet'),
          });
          empty.appendChild(cell);
          tbody.appendChild(empty);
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
            el('span', { class: 'small', text: pageStart + '–' + pageEnd + ' / ' + state.filesTotal }),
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
          var block = el('div');
          block.appendChild(el('strong', { text: label }));
          block.appendChild(el('br'));
          block.appendChild(document.createTextNode(value));
          return block;
        }

        var fullLink = location.origin + '/-' + data.id + '/' + data.filename;
        var shortLink = location.origin + '/-' + data.id;

        var linksPanel = el('div', { class: 'panel stack' }, [
          el('h3', { text: t('links') }),
          el('div', { class: 'row' }, [
            el('a', { href: fullLink, target: '_blank', rel: 'noreferrer', text: fullLink }),
            el('button', { type: 'button', class: 'btn blue small', text: t('copy'), onclick: function() { navigator.clipboard.writeText(fullLink); setFlash(t('full_link_copied'), false); } })
          ]),
          el('div', { class: 'small', text: t('full_link') }),
          el('div', { class: 'row' }, [
            el('a', { href: shortLink, target: '_blank', rel: 'noreferrer', text: shortLink }),
            el('button', { type: 'button', class: 'btn blue small', text: t('copy'), onclick: function() { navigator.clipboard.writeText(shortLink); setFlash(t('short_link_copied'), false); } })
          ]),
          el('div', { class: 'small', text: t('short_link') }),
        ]);

        root.appendChild(linksPanel);

        var info = el('div', { class: 'stack' });
        info.appendChild(kv(t('filename'), data.filename));
        info.appendChild(kv(t('size'), formatSize(data.size)));
        info.appendChild(kv(t('expires'), formatDate(data.expiration_time)));
        var downloadsWrap = el('div');
        downloadsWrap.appendChild(el('strong', { text: t('downloads') }));
        downloadsWrap.appendChild(el('br'));
        var dlRow = el('span', { class: 'row' }, [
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
        ]);
        downloadsWrap.appendChild(dlRow);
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
        root.appendChild(el('h1', { text: t('downloads_title') }));
        root.appendChild(el('h3', { text: file.filename || t('unknown_file') }));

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
          tr.appendChild(el('td', { text: String(Math.max(1, total - idx)), 'data-label': t('download') }));
          tr.appendChild(el('td', { text: formatDateTime(r.downloaded_at), 'data-label': t('time') }));
          tr.appendChild(el('td', { text: r.ip || '-', 'data-label': t('downloader_ip') }));
          tr.appendChild(el('td', { text: ua.browser || '-', 'data-label': t('browser') }));
          tr.appendChild(el('td', { text: ua.platform || '', 'data-label': t('platform') }));
          tbody.appendChild(tr);
        });
        if (rows.length === 0) {
          var empty = el('tr');
          empty.appendChild(el('td', { text: t('no_downloads_yet'), colspan: '5' }));
          tbody.appendChild(empty);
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

        var form = el('form', { class: 'stack' });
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
        form.appendChild(el('div', {}, [el('label', { for: 'edit-note', text: t('note') }), note, el('div', { class: 'small', text: t('note_only_you') })]));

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
        right.appendChild(el('button', { type: 'submit', class: 'btn form-submit', text: t('save') }));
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
        var root = el('section', { class: 'stack' });
        root.appendChild(el('h1', { text: t('guest_links') }));
        root.appendChild(el('div', { class: 'note-box' }, [
          t('guest_desc_1'),
          el('br'),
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
          form.appendChild(wrap);
        });

        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { type: 'submit', class: 'btn form-submit', text: t('create_new') }),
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

        var table = el('table');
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
          tr.appendChild(el('td', { text: formatDate(gl.created_time), 'data-label': t('created') }));
          tr.appendChild(el('td', { text: formatDate(gl.url_expires), 'data-label': t('url_expiration') }));
          tr.appendChild(el('td', { text: gl.max_file_lifetime_days ? (gl.max_file_lifetime_days + ' ' + t('days_unit')) : t('default_value'), 'data-label': t('file_exp_days') }));
          tr.appendChild(el('td', { text: gl.max_file_bytes ? formatSize(gl.max_file_bytes) : t('unlimited'), 'data-label': t('max_upload_size') }));
          tr.appendChild(el('td', { text: String(gl.upload_count || 0) + (gl.max_file_uploads ? (' / ' + gl.max_file_uploads) : ''), 'data-label': t('max_uploads') }));
          var actions = el('td', { class: 'actions' });
          actions.appendChild(el('button', {
            type: 'button',
            class: 'btn blue small',
            text: t('copy'),
            'aria-label': t('copy_guest_link'),
            onclick: function() {
              navigator.clipboard.writeText(location.origin + '/guest/' + gl.id);
              setFlash(t('guest_link_copied'), false);
            }
          }));
          actions.appendChild(el('button', {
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
          tr.appendChild(actions);
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        root.appendChild(table);

        return root;
      }

      async function createSystemInfoView() {
        var info = await api('/api/system-info');
        function liStrong(label, value, indent) {
          var li = el('li');
          if (indent) li.style.paddingLeft = '20px';
          li.appendChild(el('strong', { text: label + ': ' }));
          li.appendChild(document.createTextNode(value));
          return li;
        }
        var root = el('section', { class: 'stack' });
        root.appendChild(el('h1', { text: t('system_information') }));
        root.appendChild(el('h2', { text: t('picoshare_usage') }));

        var list = el('ul', { style: 'font-size: 30px; line-height: 1.7;' });
        list.appendChild(liStrong(t('upload_data'), formatSize(info.upload_data_bytes || 0)));
        list.appendChild(liStrong(t('files'), String(info.db_entry_count || 0)));
        list.appendChild(liStrong(t('guest_links_count'), String(info.db_guest_link_count || 0)));
        list.appendChild(liStrong(t('total_downloads'), String(info.download_count || 0)));
        root.appendChild(list);

        root.appendChild(el('h2', { text: 'PicoShare ' + t('version') }));
        var vList = el('ul', { style: 'font-size: 30px; line-height: 1.7;' });
        vList.appendChild(liStrong(t('version'), String(info.version || t('not_available'))));
        vList.appendChild(liStrong(t('schema_version'), String(info.schema_version || t('not_available'))));
        vList.appendChild(liStrong(t('max_upload_size'), formatSize(info.max_upload_bytes || 0)));
        root.appendChild(vList);

        return root;
      }

      function createSettingsView() {
        var root = el('section', { class: 'stack stack-wide' });
        root.appendChild(el('h1', { text: t('settings') }));

        var form = el('form', { class: 'panel settings-form' });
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
        form.appendChild(el('h3', { text: t('expired_retention') }));
        form.appendChild(retentionRow);
        form.appendChild(retentionHelp);

        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { type: 'submit', class: 'btn form-submit', text: t('save') }),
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
          el('div', { class: 'note-box' }, [t('users_desc_1'), el('br'), el('br'), t('users_desc_2')]),
        );

        var form = el('form', { class: 'panel stack' });
        form.appendChild(el('h3', { text: t('add_user') }));
        var username = el('input', { id: 'user-name', type: 'text', autocomplete: 'off', minlength: '3', maxlength: '64', required: 'required' });
        var password = el('input', { id: 'user-pass', type: 'password', autocomplete: 'new-password', minlength: '8', required: 'required' });
        var role = el('select', { id: 'user-role' }, [
          el('option', { value: 'user', text: t('role_user') }),
          el('option', { value: 'admin', text: t('role_admin') }),
        ]);

        form.appendChild(formField(t('username'), username, null, 'user-name'));
        form.appendChild(formField(t('password'), password, t('password_hint'), 'user-pass'));
        form.appendChild(formField(t('role'), role, null, 'user-role'));
        form.appendChild(
          el('div', { class: 'submit-row' }, [
            el('button', { type: 'submit', class: 'btn form-submit', text: t('add_user') }),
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
          tr.appendChild(el('td', { text: formatDate(user.created_at), 'data-label': t('created_at') }));
          tr.appendChild(el('td', { text: user.last_login ? formatDate(user.last_login) : t('never_logged_in'), 'data-label': t('last_login') }));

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
          var emptyRow = el('tr');
          emptyRow.appendChild(el('td', { colspan: '6', class: 'empty-state', text: t('no_users_yet') }));
          tbody.appendChild(emptyRow);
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
          tr.appendChild(el('td', { text: formatDateTime(entry.created_at), 'data-label': t('time') }));
          tr.appendChild(el('td', {}, [el('span', { class: 'badge badge-user mono', text: entry.action })]));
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
          var emptyRow = el('tr');
          emptyRow.appendChild(el('td', { colspan: '5', class: 'empty-state', text: t('audit_empty') }));
          tbody.appendChild(emptyRow);
        }

        table.appendChild(tbody);
        tableWrap.appendChild(table);
        root.appendChild(tableWrap);

        var pageEnd = state.audit.offset + state.audit.items.length;
        root.appendChild(
          el('div', { class: 'pagination' }, [
            el('span', { class: 'small', text: (state.audit.total === 0 ? 0 : state.audit.offset + 1) + '–' + pageEnd + ' / ' + state.audit.total }),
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
          mainEl.focus();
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
        setText('menu-system-info', t('system_info'));
        setText('menu-settings', t('settings'));
        setText('menu-users', t('users'));
        setText('menu-audit', t('audit_log'));
        setText('logout-btn', t('logout'));
        setText('busy-text', t('uploading_wait'));
        setText('file-preview-title', '');

        var pwInput = byId('pw');
        if (pwInput) pwInput.placeholder = t('passphrase_placeholder');

        var systemToggle = byId('system-toggle');
        if (systemToggle && systemToggle.childNodes.length) {
          systemToggle.childNodes[0].textContent = t('system') + ' \u25B8';
        }
        var systemMenu = byId('system-menu');
        if (systemMenu) systemMenu.setAttribute('aria-label', t('system_menu'));
        var skipLink = document.querySelector('.skip-link');
        if (skipLink) skipLink.textContent = t('skip_to_content');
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
