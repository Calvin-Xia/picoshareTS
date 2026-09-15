#!/usr/bin/env bash
# Production smoke test: upload -> download headers -> range -> active-content policy
# -> guest link flow -> cleanup. Every artifact it creates is deleted again.
set -uo pipefail
BASE="${BASE:-https://file.calvin-xia.cn}"
SECRET="$(grep '^PS_SHARED_SECRET=' .dev.vars | cut -d= -f2-)"
TMP="./.e2e-prod-tmp"
mkdir -p "$TMP"
PASS=0; FAIL=0
ok()   { echo "  PASS  $1"; PASS=$((PASS+1)); }
bad()  { echo "  FAIL  $1"; FAIL=$((FAIL+1)); }
check(){ [ "$2" = "$3" ] && ok "$1 ($3)" || bad "$1 (expected $2, got $3)"; }
has()  { case "$(printf '%s' "$2" | tr 'A-Z' 'a-z')" in *"$(printf '%s' "$3" | tr 'A-Z' 'a-z')"*) ok "$1";; *) bad "$1 (missing $3)";; esac; }
absent(){ case "$(printf '%s' "$2" | tr 'A-Z' 'a-z')" in *"$(printf '%s' "$3" | tr 'A-Z' 'a-z')"*) bad "$1 (unexpected $3)";; *) ok "$1";; esac; }
code() { curl -s --max-time 40 -o /dev/null -w '%{http_code}' "$@"; }

echo "== 上传与下载 =="
printf 'production smoke test\n' > "$TMP/prod.txt"
UP="$(curl -s --max-time 40 -X POST -H "Authorization: $SECRET" -F "file=@$TMP/prod.txt;type=text/plain" -F "note=prod smoke" "$BASE/api/entry")"
ID="$(printf '%s' "$UP" | python -c "import sys,json;print(json.load(sys.stdin).get('id',''))" 2>/dev/null)"
[ -n "$ID" ] && ok "upload -> id $ID" || bad "upload failed: $UP"
DH="$(curl -s --max-time 40 -D - -o "$TMP/dl.txt" "$BASE/-$ID")"
check "download status" 200 "$(printf '%s' "$DH" | head -1 | awk '{print $2}')"
check "download body" "production smoke test" "$(cat "$TMP/dl.txt")"
has "inline for text/plain" "$DH" "content-disposition: inline"
has "nosniff" "$DH" "x-content-type-options: nosniff"
has "sandbox CSP" "$DH" "default-src 'none'; sandbox"
has "accept-ranges" "$DH" "accept-ranges: bytes"
check "range request" 206 "$(curl -s --max-time 40 -o "$TMP/r.txt" -w '%{http_code}' -H 'Range: bytes=0-9' "$BASE/-$ID")"
check "range body" "production" "$(cat "$TMP/r.txt")"
check "pretty link" 200 "$(code "$BASE/-$ID/prod.txt")"
check "head" 200 "$(code -I "$BASE/-$ID")"

echo "== 主动内容策略 =="
printf '<script>alert(1)</script>' > "$TMP/prod.html"
EVIL="$(curl -s --max-time 40 -X POST -H "Authorization: $SECRET" -F "file=@$TMP/prod.html;type=text/html" "$BASE/api/entry" | python -c "import sys,json;print(json.load(sys.stdin).get('id',''))" 2>/dev/null)"
has "html -> attachment" "$(curl -s --max-time 40 -D - -o /dev/null "$BASE/-$EVIL")" "content-disposition: attachment"
check "html preview refused" 415 "$(code "$BASE/_preview/$EVIL")"

echo "== 列表与检索 =="
LIST="$(curl -s --max-time 40 -H "Authorization: $SECRET" "$BASE/api/entries?search=prod")"
has "search finds the upload" "$(printf '%s' "$LIST" | tr -d ' \n')" '"filename":"prod.txt"'
has "pagination metadata" "$(printf '%s' "$LIST" | tr -d ' \n')" '"total":2'

echo "== 访客链接流程 =="
GL="$(curl -s --max-time 40 -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' \
      -d '{"label":"prod smoke guest","max_file_uploads":3,"max_file_bytes":1048576}' "$BASE/api/guest-links")"
GID="$(printf '%s' "$GL" | python -c "import sys,json;print(json.load(sys.stdin).get('id',''))" 2>/dev/null)"
[ -n "$GID" ] && ok "guest link created ($GID)" || bad "guest link failed: $GL"
GP="$(curl -s --max-time 40 "$BASE/guest/$GID")"
has "guest page has nonce script" "$GP" "<script nonce="
has "guest page declares a system font stack" "$GP" "ui-sans-serif, system-ui"
absent "guest page has no third-party font" "$GP" "fonts.googleapis.com"
printf 'guest payload' > "$TMP/g.txt"
GR="$(curl -s --max-time 40 -X POST -F "files=@$TMP/g.txt;type=text/plain" "$BASE/guest/$GID")"
has "guest upload accepted" "$GR" "Uploaded 1 file(s)"
GU_PATH="$(printf '%s' "$GR" | grep -o 'href="[^"]*/-[A-Za-z0-9]*"' | head -1 | cut -d'"' -f2 | sed 's|^[a-z]*://[^/]*||')"
check "guest share link works" 200 "$(code "$BASE$GU_PATH")"
GUEST_ENTRY="$(printf '%s' "$GU_PATH" | sed 's|/-||')"
check "guest counter" 1 "$(curl -s --max-time 40 -H "Authorization: $SECRET" "$BASE/api/guest-links" | python -c "import sys,json;print([g['upload_count'] for g in json.load(sys.stdin) if g['id']=='$GID'][0])")"

echo "== 审计日志 =="
AUDIT="$(curl -s --max-time 40 -H "Authorization: $SECRET" "$BASE/api/audit-log?limit=20" | tr -d ' \n')"
has "audit records the upload" "$AUDIT" '"action":"entry.upload"'
has "audit records the guest upload" "$AUDIT" '"action":"guest.upload"'
has "audit records the guest link" "$AUDIT" '"action":"guest_link.create"'

echo "== 清理 =="
check "bulk delete" 200 "$(code -X DELETE -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d "{\"ids\":[\"$ID\",\"$EVIL\",\"$GUEST_ENTRY\"]}" "$BASE/api/entries")"
check "guest link deleted" 200 "$(code -X DELETE -H "Authorization: $SECRET" "$BASE/api/guest-links/$GID")"
check "share link gone" 404 "$(code "$BASE/-$ID")"
FINAL="$(curl -s --max-time 40 -H "Authorization: $SECRET" "$BASE/api/system-info")"
check "entries back to zero" 0 "$(printf '%s' "$FINAL" | python -c "import sys,json;print(json.load(sys.stdin)['db_entry_count'])")"
check "guest links back to zero" 0 "$(printf '%s' "$FINAL" | python -c "import sys,json;print(json.load(sys.stdin)['db_guest_link_count'])")"

echo
echo "RESULT: $PASS passed, $FAIL failed"
rm -rf "$TMP"
[ "$FAIL" -eq 0 ]
