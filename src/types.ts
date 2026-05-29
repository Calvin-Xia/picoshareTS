export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  PS_SHARED_SECRET: string;
}

export type EntryRow = {
  id: string;
  filename: string;
  content_type: string | null;
  size: number;
  upload_time: string;
  expiration_time: string | null;
  note: string | null;
  guest_link_id: string | null;
};

export type GuestLinkRow = {
  id: string;
  label: string | null;
  created_time: string | null;
  max_file_bytes: number | null;
  max_file_lifetime_days: number | null;
  max_file_uploads: number | null;
  url_expires: string | null;
  upload_count: number | null;
};

export type GuestLang = "en" | "zh";