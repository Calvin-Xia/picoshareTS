export type GuestLang = "en" | "zh";

export const GUEST_I18N: Record<
  GuestLang,
  {
    page_title: string;
    back_home: string;
    switch_lang: string;
    guest_link: string;
    hint_prefix: string;
    max_mb: string;
    unlimited_size: string;
    uploads: string;
    unlimited_uploads: string;
    file_exp_days: string;
    default_exp: string;
    url_expires: string;
    url_never: string;
    files: string;
    drop_choose: string;
    drop_support: string;
    no_files: string;
    or_paste: string;
    paste_placeholder: string;
    note_optional: string;
    upload: string;
    upload_limit_reached: string;
    select_or_paste_first: string;
    upload_limit_exceeded: string;
    file_too_large: string;
    uploaded_files: string;
    upload_wait: string;
  }
> = {
  en: {
    page_title: "Guest Upload - PicoShare",
    back_home: "← Back to PicoShare",
    switch_lang: "中文",
    guest_link: "Guest link",
    hint_prefix: "Upload a file without signing in. Limits:",
    max_mb: "max {size} MB",
    unlimited_size: "unlimited size",
    uploads: "uploads {used}/{max}",
    unlimited_uploads: "unlimited uploads",
    file_exp_days: "file expiration {days} days",
    default_exp: "default expiration",
    url_expires: "URL expires {date}",
    url_never: "URL never expires",
    files: "Files",
    drop_choose: "Drop files here or click to choose",
    drop_support: "Supports drag and drop and batch upload",
    no_files: "No files selected",
    or_paste: "Or paste text",
    paste_placeholder: "Paste plain text and it will be uploaded as a .txt file",
    note_optional: "Note (optional)",
    upload: "Upload",
    upload_limit_reached: "Upload limit reached for this guest link.",
    select_or_paste_first: "Select a file or paste text first.",
    upload_limit_exceeded: "Upload limit exceeded. You can upload {left} more file(s).",
    file_too_large: "File \"{name}\" is too large. Max allowed is {max} MB.",
    uploaded_files: "Uploaded {count} file(s). URL(s): {urls}{suffix}",
    upload_wait: "Uploading, please wait...",
  },
  zh: {
    page_title: "访客上传 - PicoShare",
    back_home: "← 返回 PicoShare",
    switch_lang: "EN",
    guest_link: "访客链接",
    hint_prefix: "无需登录即可上传文件。限制：",
    max_mb: "最大 {size} MB",
    unlimited_size: "大小不限",
    uploads: "上传次数 {used}/{max}",
    unlimited_uploads: "上传次数不限",
    file_exp_days: "文件保留 {days} 天",
    default_exp: "默认过期策略",
    url_expires: "链接过期 {date}",
    url_never: "链接永不过期",
    files: "文件",
    drop_choose: "拖拽文件到这里，或点击选择",
    drop_support: "支持拖拽和批量上传",
    no_files: "未选择文件",
    or_paste: "或粘贴文本",
    paste_placeholder: "粘贴纯文本后将上传为 .txt 文件",
    note_optional: "备注（可选）",
    upload: "上传",
    upload_limit_reached: "该访客链接已达到上传次数上限。",
    select_or_paste_first: "请先选择文件或粘贴文本。",
    upload_limit_exceeded: "超出上传限制，你还可以上传 {left} 个文件。",
    file_too_large: "文件\"{name}\"过大，最大允许 {max} MB。",
    uploaded_files: "成功上传 {count} 个文件。URL：{urls}{suffix}",
    upload_wait: "正在上传，请稍候...",
  },
};

export function normalizeGuestLang(value: string | null): GuestLang {
  return value === "zh" ? "zh" : "en";
}

export function guestText(lang: GuestLang, key: keyof (typeof GUEST_I18N)["en"], vars: Record<string, string | number> = {}): string {
  const template = GUEST_I18N[lang][key];
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}