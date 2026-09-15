import { z } from "@hono/zod-openapi";
import { DEFAULTS } from "./config";

export const EntrySchema = z.object({
  id: z.string().openapi({ example: "Abc1234567" }),
  filename: z.string().openapi({ example: "document.pdf" }),
  content_type: z.string().nullable().openapi({ example: "application/pdf" }),
  size: z.number().openapi({ example: 1024000 }),
  upload_time: z.string().openapi({ example: "2026-01-01T00:00:00.000Z" }),
  expiration_time: z.string().nullable().openapi({ example: null }),
  note: z.string().nullable().openapi({ example: "For Joe at ExampleCo" }),
  guest_link_id: z.string().nullable().optional(),
  delete_after_expiration: z.number().nullable().optional(),
  download_count: z.number().openapi({ example: 42 }),
}).openapi("Entry");

export const GuestLinkSchema = z.object({
  id: z.string().openapi({ example: "Xyz9876543" }),
  label: z.string().nullable().openapi({ example: "Client upload" }),
  created_time: z.string().nullable(),
  max_file_bytes: z.number().nullable(),
  max_file_lifetime_days: z.number().nullable(),
  max_file_uploads: z.number().nullable(),
  url_expires: z.string().nullable(),
  upload_count: z.number().nullable(),
  entry_count: z.number().optional(),
}).openapi("GuestLink");

export const SettingsSchema = z.object({
  storeForever: z.boolean().openapi({ example: true }),
  defaultDays: z.number().openapi({ example: 30 }),
  retentionDays: z.number().openapi({ example: 30 }).optional(),
}).openapi("Settings");

export const SystemInfoSchema = z.object({
  upload_data_bytes: z.number().openapi({ example: 1024000 }),
  db_entry_count: z.number().openapi({ example: 42 }),
  db_guest_link_count: z.number().openapi({ example: 5 }),
  download_count: z.number().openapi({ example: 128 }),
  expired_entry_count: z.number().optional(),
  active_session_count: z.number().optional(),
  version: z.string().optional(),
  schema_version: z.number().optional(),
}).openapi("SystemInfo");

export const UserSchema = z.object({
  id: z.string(),
  username: z.string(),
  role: z.enum(["admin", "user"]),
  created_at: z.string(),
  last_login: z.string().nullable().optional(),
  disabled: z.union([z.number(), z.boolean()]).nullable().optional(),
}).openapi("User");

export const AuditLogSchema = z.object({
  id: z.number(),
  user_id: z.string().nullable(),
  action: z.string(),
  resource_type: z.string().nullable(),
  resource_id: z.string().nullable(),
  details: z.string().nullable(),
  ip: z.string().nullable(),
  created_at: z.string(),
}).openapi("AuditLog");

export const ErrorSchema = z.object({
  error: z.string(),
}).openapi("Error");

export const OkSchema = z.object({
  ok: z.boolean(),
}).openapi("Ok");

export const IdSchema = z.object({
  id: z.string(),
}).openapi("Id");

const optionalPositiveInt = (max: number) =>
  z.number().int().positive().max(max).optional().nullable();

export const CreateGuestLinkSchema = z.object({
  label: z.string().max(255).optional().nullable(),
  max_file_bytes: optionalPositiveInt(DEFAULTS.maxUploadBytes),
  max_file_lifetime_days: optionalPositiveInt(365),
  max_file_uploads: optionalPositiveInt(10000),
  url_expires: z.string().datetime().optional().nullable(),
});

export const UpdateGuestLinkSchema = CreateGuestLinkSchema;

/** `expirationDays: 0` clears the expiration; omitted fields stay untouched. */
export const UpdateEntrySchema = z.object({
  filename: z.string().min(1).max(DEFAULTS.maxFilenameLength).optional(),
  note: z.string().max(DEFAULTS.maxNoteLength).nullable().optional(),
  deleteAfterExpiration: z.boolean().optional(),
  expirationDays: z.number().int().min(0).max(DEFAULTS.maxExpirationDays).nullable().optional(),
});

export const DeleteEntriesSchema = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1).max(200),
});

export const UpdateSettingsSchema = z.object({
  storeForever: z.boolean().optional(),
  defaultDays: z.number().int().min(1).max(DEFAULTS.maxExpirationDays).optional(),
  retentionDays: z.number().int().min(1).max(DEFAULTS.maxExpirationDays).optional(),
});

export const UsernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(64)
  .regex(/^[a-zA-Z0-9._@-]+$/, "username may only contain letters, digits, and . _ @ -");

export const PasswordSchema = z
  .string()
  .min(8, "password must be at least 8 characters")
  .max(200, "password must be at most 200 characters");

export const CreateUserSchema = z.object({
  username: UsernameSchema,
  password: PasswordSchema,
  role: z.enum(["admin", "user"]).optional(),
});

export const UpdateUserSchema = z
  .object({
    role: z.enum(["admin", "user"]).optional(),
    disabled: z.boolean().optional(),
    password: PasswordSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "no fields to update" });

export const LoginSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(200),
  /** Session lifetime in hours; clamped server-side. */
  ttlHours: z.number().int().min(1).max(24 * 365).optional(),
});

/**
 * First validation problem, prefixed with its field path so API clients can act on it
 * (Zod's bare message does not name the offending field).
 */
export function zodErrorMessage(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid request body";
  const path = issue.path.length > 0 ? issue.path.join(".") : "";
  return path ? `${path}: ${issue.message}` : issue.message;
}
