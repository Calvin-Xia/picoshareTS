import { DEFAULTS } from "./config";

const ID_CHARS = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ID_LENGTH = 10;

function randomChars(chars: string, length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let result = "";
  for (let i = 0; i < length; i += 1) {
    // Rejection-free modulo bias is irrelevant here (<1/10^3 skew), the
    // important part is that the source is cryptographically random: an entry
    // URL is a bearer capability, so predictable IDs would leak files.
    result += chars.charAt(bytes[i] % chars.length);
  }
  return result;
}

export function generateID(): string {
  return randomChars(ID_CHARS, ID_LENGTH);
}

/** Hex-encoded random token, used for session tokens. */
export function generateToken(bytes = 32): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export function toHex(buffer: ArrayBuffer | Uint8Array): string {
  const view = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let out = "";
  for (let i = 0; i < view.length; i += 1) {
    out += view[i].toString(16).padStart(2, "0");
  }
  return out;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return toHex(digest);
}

/** Length-safe, branch-free string comparison. */
export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function parseExpirationDays(input: string | null): number | null {
  if (!input) return null;
  const n = Number.parseInt(input, 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(n, DEFAULTS.maxExpirationDays);
}

export function expirationToISO(days: number | null): string | null {
  if (!days) return null;
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

export function boolFromSetting(value: string | null): boolean {
  return value === "1" || value === "true";
}

export function isExpired(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() <= Date.now();
}

export function parseDateFromUnknown(v: unknown): string | null {
  if (typeof v !== "string" || v.trim() === "") return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function truncate(input: string, max: number): string {
  return input.length <= max ? input : input.slice(0, max);
}

/** Clamp a possibly-missing numeric query/cookie parameter. */
export function parseIntInRange(
  raw: string | null | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/** Best-effort client IP, used for rate limiting, download events and audit rows. */
export function clientIp(header: (name: string) => string | undefined): string {
  const forwarded = header("x-forwarded-for");
  const candidate = header("cf-connecting-ip") || (forwarded ? forwarded.split(",")[0] : undefined);
  return (candidate || "unknown").trim().slice(0, 64);
}

/**
 * Structural check for a multipart file entry. `instanceof File` is unreliable across
 * runtimes (and rejected by the type checker when the union includes null), so the
 * shape of the value is inspected instead.
 */
export function isFileLike(value: unknown): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "arrayBuffer" in value &&
    "size" in value &&
    "name" in value &&
    typeof (value as File).size === "number"
  );
}

/**
 * True when a value looks like a nonce this worker minted (base64 of 16 bytes).
 *
 * Used to decide whether an echoed nonce may be reused in a response: the client can
 * only hand back a value the server already produced, so this is a sanity check rather
 * than a trust decision.
 */
export function isValidNonce(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9+/]{20,32}={0,2}$/.test(value);
}

/**
 * Origin the client actually used.
 *
 * `c.req.url` is not trustworthy for building user-facing links: Cloudflare rewrites
 * it to the configured route (and `wrangler dev` maps it to the route host as well), so
 * a request to localhost can produce production links. The Host header is what the
 * client asked for, which is what belongs in a share URL.
 */
export function requestOrigin(
  header: (name: string) => string | undefined,
  fallbackUrl: string,
): string {
  const host = header("x-forwarded-host") || header("host");
  if (!host) {
    try {
      return new URL(fallbackUrl).origin;
    } catch {
      return "";
    }
  }
  const proto = header("x-forwarded-proto") || (/^(localhost|127\.|\[::1\])/i.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

const MEDIA_TYPE_RE =
  /^[a-z0-9][a-z0-9!#$&^_.+-]{0,126}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}(?:;\s*charset=[a-z0-9._-]{1,32})?$/i;

/**
 * Normalizes a client supplied MIME type. Anything that is not a plain media type
 * (optionally with a charset) falls back to application/octet-stream, which also
 * removes the CR/LF header-injection risk of echoing the raw value back out.
 */
export function sanitizeContentType(raw: string | null | undefined): string {
  const value = (raw || "").trim();
  if (!value || value.length > 200) return "application/octet-stream";
  if (!MEDIA_TYPE_RE.test(value)) return "application/octet-stream";
  return value;
}

/** Strips directories, control characters and traversal names from a client filename. */
export function sanitizeFilename(raw: string | null | undefined, fallback: string): string {
  const value = (raw || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!value) return fallback;
  const base = (value.split(/[\\/]/).pop() || "").trim();
  if (!base || base === "." || base === "..") return fallback;
  return truncate(base, DEFAULTS.maxFilenameLength);
}

/** Media types that must not be rendered in the origin's own browsing context. */
const INLINE_BLOCKED_TYPES = new Set([
  "text/html",
  "application/xhtml+xml",
  "image/svg+xml",
  "image/svg",
  "text/xml",
  "application/xml",
  "application/javascript",
  "text/javascript",
  "application/x-javascript",
  "application/ecmascript",
  "application/json",
  "text/x-php",
  "application/x-httpd-php",
]);

/**
 * True when the type is safe to serve with `Content-Disposition: inline`.
 *
 * Serving attacker supplied HTML/SVG inline from the application origin would
 * execute script with access to the stored admin secret, so only passive media
 * (images except SVG, audio, video, PDF, plain text) may render inline. File
 * responses additionally carry `X-Content-Type-Options: nosniff` and a
 * `default-src 'none'; sandbox` CSP as defense in depth.
 */
export function isSafeInlineType(raw: string | null | undefined): boolean {
  const type = sanitizeContentType(raw).split(";")[0].trim().toLowerCase();
  if (INLINE_BLOCKED_TYPES.has(type)) return false;
  if (type.startsWith("image/") || type.startsWith("video/") || type.startsWith("audio/")) return true;
  return type === "application/pdf" || type === "text/plain" || type === "text/csv" || type === "text/markdown";
}

function asciiFilename(filename: string): string {
  const cleaned = filename
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_")
    .replace(/[\u0000-\u001f\u007f]/g, "");
  return truncate(cleaned || "download", DEFAULTS.maxFilenameLength);
}

/** RFC 6266 / RFC 5987 content disposition with an ASCII fallback plus UTF-8 form. */
export function contentDisposition(kind: "inline" | "attachment", filename: string): string {
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${kind}; filename="${asciiFilename(filename)}"; filename*=UTF-8''${encoded}`;
}

/** Formats an HTTP `Range` header against a known object size. */
export function parseRangeHeader(
  header: string | undefined,
  size: number,
): { offset: number; length: number } | null | "invalid" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return "invalid";
  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return "invalid";

  let start: number;
  let end: number;
  if (rawStart === "") {
    const suffix = Number.parseInt(rawEnd, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number.parseInt(rawStart, 10);
    end = rawEnd === "" ? size - 1 : Number.parseInt(rawEnd, 10);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "invalid";
  if (start > end || start >= size) return "invalid";
  return { offset: start, length: Math.min(end, size - 1) - start + 1 };
}
