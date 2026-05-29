import { z } from "@hono/zod-openapi";

export const EntrySchema = z.object({
  id: z.string().openapi({ example: "Abc1234567" }),
  filename: z.string().openapi({ example: "document.pdf" }),
  content_type: z.string().nullable().openapi({ example: "application/pdf" }),
  size: z.number().openapi({ example: 1024000 }),
  upload_time: z.string().openapi({ example: "2026-01-01T00:00:00.000Z" }),
  expiration_time: z.string().nullable().openapi({ example: null }),
  note: z.string().nullable().openapi({ example: "For Joe at ExampleCo" }),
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
}).openapi("GuestLink");

export const SettingsSchema = z.object({
  storeForever: z.boolean().openapi({ example: true }),
  defaultDays: z.number().openapi({ example: 30 }),
}).openapi("Settings");

export const SystemInfoSchema = z.object({
  upload_data_bytes: z.number().openapi({ example: 1024000 }),
  db_entry_count: z.number().openapi({ example: 42 }),
  db_guest_link_count: z.number().openapi({ example: 5 }),
  download_count: z.number().openapi({ example: 128 }),
}).openapi("SystemInfo");

export const ErrorSchema = z.object({
  error: z.string(),
}).openapi("Error");

export const OkSchema = z.object({
  ok: z.boolean(),
}).openapi("Ok");

export const IdSchema = z.object({
  id: z.string(),
}).openapi("Id");

export const CreateGuestLinkSchema = z.object({
  label: z.string().max(255).optional().nullable(),
  max_file_bytes: z.number().int().positive().optional().nullable(),
  max_file_lifetime_days: z.number().int().positive().max(365).optional().nullable(),
  max_file_uploads: z.number().int().positive().max(10000).optional().nullable(),
  url_expires: z.string().datetime().optional().nullable(),
});