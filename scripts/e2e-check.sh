#!/usr/bin/env bash
# End-to-end smoke test against a locally running `wrangler dev`.
#
#   npx wrangler dev --local --port 8799 --test-scheduled
#   BASE=http://127.0.0.1:8799 bash scripts/e2e-check.sh
#
# Files are staged in ./.e2e-tmp (a path Windows curl can read) and removed afterwards.
set -uo pipefail
BASE="${BASE:-http://127.0.0.1:8799}"
SECRET="$(grep '^PS_SHARED_SECRET=' .dev.vars | cut -d= -f2-)"
TMP="./.e2e-tmp"
mkdir -p "$TMP"
PASS=0; FAIL=0

status() { curl -s --max-time 20 -o /dev/null -w '%{http_code}' "$@"; }
body() { curl -s --max-time 20 "$@"; }
check() { # name expected actual
  if [ "$2" = "$3" ]; then echo "  PASS  $1 ($3)"; PASS=$((PASS+1));
  else echo "  FAIL  $1 (expected $2, got $3)"; FAIL=$((FAIL+1)); fi
}
contains() { # name haystack needle (header dumps are lower-cased first)
  case "$(printf '%s' "$2" | tr 'A-Z' 'a-z')" in
    *"$(printf '%s' "$3" | tr 'A-Z' 'a-z')"*) echo "  PASS  $1"; PASS=$((PASS+1));;
    *) echo "  FAIL  $1 (missing '$3')"; FAIL=$((FAIL+1));;
  esac
}
missing() { # name haystack needle_that_must_not_appear
  case "$(printf '%s' "$2" | tr 'A-Z' 'a-z')" in
    *"$(printf '%s' "$3" | tr 'A-Z' 'a-z')"*) echo "  FAIL  $1 (unexpected '$3')"; FAIL=$((FAIL+1));;
    *) echo "  PASS  $1"; PASS=$((PASS+1));;
  esac
}
# Whitespace-insensitive JSON extraction.
jget() { python -c "import sys,json;print(json.load(sys.stdin)$1)" 2>/dev/null; }
compact() { tr -d ' \n\r\t' <<< "$1"; }

# Login is limited to 10 attempts per minute per IP, so a previous run can leave the
# window hot. Retry once after the window rolls over instead of failing spuriously.
login_token() { # json_password_payload
  local out token
  out="$(curl -s --max-time 20 -X POST -H 'Content-Type: application/json' -d "$1" "$BASE/api/login")"
  token="$(printf '%s' "$out" | jget "['token']")"
  if [ -z "$token" ]; then
    echo "  note  login limited, waiting for the rate-limit window to roll" >&2
    sleep 61
    out="$(curl -s --max-time 20 -X POST -H 'Content-Type: application/json' -d "$1" "$BASE/api/login")"
    token="$(printf '%s' "$out" | jget "['token']")"
  fi
  printf '%s' "$token"
}

echo "== SPA and headers =="
HDR="$(curl -s --max-time 20 -D - -o "$TMP/index.html" "$BASE/")"
check "GET / status" 200 "$(printf '%s' "$HDR" | head -1 | awk '{print $2}')"
contains "CSP present" "$HDR" "script-src 'self' 'nonce-"
contains "nosniff" "$HDR" "x-content-type-options: nosniff"
contains "X-Frame-Options" "$HDR" "x-frame-options: DENY"
contains "Referrer-Policy" "$HDR" "referrer-policy: no-referrer"
contains "no cross-origin CORS by default" "$HDR" "content-type: text/html"
NONCE="$(printf '%s' "$HDR" | grep -o "nonce-[A-Za-z0-9+/=]*" | head -1 | cut -d- -f2)"
contains "script tag carries the nonce" "$(cat "$TMP/index.html")" "nonce=\"$NONCE\""
# The pages must render with locally available fonts only. Asserting a specific family
# name would just pin the current design, so check the system stack is declared and that
# no remote font is referenced.
contains "declares a system font stack" "$(cat "$TMP/index.html")" "ui-sans-serif, system-ui"
missing "no remote font import" "$(cat "$TMP/index.html")" "fonts.googleapis.com"
missing "no remote font stylesheet" "$(cat "$TMP/index.html")" "@import url(http"

echo "== API auth =="
check "no credential -> 401" 401 "$(status "$BASE/api/entries")"
check "raw secret -> 200" 200 "$(status -H "Authorization: $SECRET" "$BASE/api/entries")"
check "bearer secret -> 200" 200 "$(status -H "Authorization: Bearer $SECRET" "$BASE/api/entries")"
check "x-api-key -> 200" 200 "$(status -H "X-API-Key: $SECRET" "$BASE/api/entries")"
check "wrong secret -> 401" 401 "$(status -H "Authorization: nope" "$BASE/api/entries")"
check "unknown api path -> 404" 404 "$(status -H "Authorization: $SECRET" "$BASE/api/nope")"
contains "unknown api path is json" "$(body -H "Authorization: $SECRET" "$BASE/api/nope")" "Not Found"

echo "== upload and download =="
printf 'hello picoshare\n' > "$TMP/note.txt"
UP="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -F "file=@$TMP/note.txt;type=text/plain" -F "note=from e2e" -F "expirationDays=0" "$BASE/api/entry")"
ID="$(printf '%s' "$UP" | jget "['id']")"
check "upload returns a 10 char id" "True" "$(python -c "import re;print(bool(re.fullmatch(r'[A-Za-z0-9]{10}', '$ID')))")"
check "upload reports the filename" "note.txt" "$(printf '%s' "$UP" | jget "['filename']")"
check "upload reports the size" "16" "$(printf '%s' "$UP" | jget "['size']")"

DH="$(curl -s --max-time 20 -D - -o "$TMP/dl.txt" "$BASE/-$ID")"
check "download status" 200 "$(printf '%s' "$DH" | head -1 | awk '{print $2}')"
check "download body" "hello picoshare" "$(head -1 "$TMP/dl.txt")"
contains "inline disposition for text" "$DH" "content-disposition: inline"
contains "sandbox CSP on files" "$DH" "default-src 'none'; sandbox"
contains "accept-ranges" "$DH" "accept-ranges: bytes"
contains "cache-control" "$DH" "cache-control: private, max-age=0, must-revalidate"
ETAG="$(printf '%s' "$DH" | grep -i '^etag:' | tr -d '\r' | cut -d' ' -f2)"
check "304 on matching etag" 304 "$(status -H "If-None-Match: $ETAG" "$BASE/-$ID")"
check "range request -> 206" 206 "$(curl -s -o "$TMP/range.txt" -w '%{http_code}' -H 'Range: bytes=0-4' "$BASE/-$ID")"
check "range body" "hello" "$(cat "$TMP/range.txt")"
RH="$(curl -s --max-time 20 -D - -o /dev/null -H 'Range: bytes=0-4' "$BASE/-$ID")"
contains "content-range header" "$RH" "content-range: bytes 0-4/16"
check "unsatisfiable range -> 416" 416 "$(status -H 'Range: bytes=99-' "$BASE/-$ID")"
HEADOUT="$(curl -sI --max-time 20 -w 'body=%{size_download}' "$BASE/-$ID")"
check "HEAD -> 200" 200 "$(printf '%s' "$HEADOUT" | head -1 | awk '{print $2}')"
contains "HEAD reports the length" "$HEADOUT" "content-length: 16"
check "HEAD body is empty" "body=0" "$(printf '%s' "$HEADOUT" | tail -1)"
check "pretty link -> 200" 200 "$(status "$BASE/-$ID/note.txt")"
check "missing file -> 404" 404 "$(status "$BASE/-missing123")"
check "preview of text/plain -> 200" 200 "$(status "$BASE/_preview/$ID")"

echo "== active content is never inline =="
printf '<script>alert(1)</script>' > "$TMP/evil.html"
EVIL="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -F "file=@$TMP/evil.html;type=text/html" "$BASE/api/entry" | jget "['id']")"
EH="$(curl -s --max-time 20 -D - -o /dev/null "$BASE/-$EVIL")"
contains "html forced to attachment" "$EH" "content-disposition: attachment"
check "html preview refused" 415 "$(status "$BASE/_preview/$EVIL")"
printf '<svg xmlns="http://www.w3.org/2000/svg"/>' > "$TMP/evil.svg"
SVG="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -F "file=@$TMP/evil.svg;type=image/svg+xml" "$BASE/api/entry" | jget "['id']")"
contains "svg forced to attachment" "$(curl -s --max-time 20 -D - -o /dev/null "$BASE/-$SVG")" "content-disposition: attachment"
printf 'PNGDATA' > "$TMP/pic.png"
PNG="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -F "file=@$TMP/pic.png;type=image/png" "$BASE/api/entry" | jget "['id']")"
contains "png stays inline" "$(curl -s --max-time 20 -D - -o /dev/null "$BASE/-$PNG")" "content-disposition: inline"

echo "== listing, search, validation =="
LIST="$(body -H "Authorization: $SECRET" "$BASE/api/entries?limit=5&status=all")"
contains "list returns items" "$LIST" '"items"'
contains "list returns total" "$LIST" '"total"'
check "search matches filenames" "note.txt" "$(body -H "Authorization: $SECRET" "$BASE/api/entries?search=note" | jget "['items'][0]['filename']")"
check "status filter works" "True" "$(body -H "Authorization: $SECRET" "$BASE/api/entries?status=expired" | python -c "import sys,json;print(json.load(sys.stdin)['total']==0)")"
check "bad guest link -> 400" 400 "$(status -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"max_file_bytes":-5}' "$BASE/api/guest-links")"
contains "validation names the field" "$(body -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"max_file_bytes":-5}' "$BASE/api/guest-links")" "max_file_bytes"
check "past url_expires -> 400" 400 "$(status -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"url_expires":"2020-01-01T00:00:00.000Z"}' "$BASE/api/guest-links")"
check "clearing the expiration works" 200 "$(status -X PUT -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"expirationDays":0,"deleteAfterExpiration":false}' "$BASE/api/entry/$ID")"
check "update rejects an unknown entry" 404 "$(status -X PUT -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"filename":"x.txt"}' "$BASE/api/entry/doesnotexist")"

echo "== guest upload flow =="
GL="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"label":"e2e guest","max_file_uploads":3,"max_file_bytes":1048576}' "$BASE/api/guest-links")"
GID="$(printf '%s' "$GL" | jget "['id']")"
contains "guest link created" "$GID" "$(printf '%s' "$GID" | head -c 1)"
GP="$(body "$BASE/guest/$GID")"
contains "guest page has a nonce script" "$GP" "<script nonce="
contains "guest page shows the label" "$GP" "e2e guest"
contains "guest page states the limits" "$GP" "3"
check "unknown guest link -> 404" 404 "$(status "$BASE/guest/doesnotexist")"
printf 'guest upload payload' > "$TMP/guest.txt"
GR="$(curl -s --max-time 20 -X POST -F "files=@$TMP/guest.txt;type=text/plain" -F "note=hello from guest" "$BASE/guest/$GID")"
contains "guest upload succeeded" "$GR" "Uploaded 1 file(s)"
contains "guest result has a link" "$GR" 'class="result-link"'
GU="$(printf '%s' "$GR" | grep -o 'href="[^"]*/-[A-Za-z0-9]*"' | head -1 | cut -d'"' -f2)"
contains "guest result link is a share link" "$GU" "/-"
# `wrangler dev` rewrites Host to the configured route, so the absolute host in the
# generated link is the production one; exercise the path against the dev server.
GU_PATH="$(printf '%s' "$GU" | sed 's|^[a-z]*://[^/]*||')"
check "guest upload link works" 200 "$(status "$BASE$GU_PATH")"
check "guest counter incremented" "1" "$(body -H "Authorization: $SECRET" "$BASE/api/guest-links" | jget "[0]['upload_count']")"
check "guest entry recorded" "1" "$(body -H "Authorization: $SECRET" "$BASE/api/guest-links" | jget "[0]['entry_count']")"
GL2="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"label":"tiny","max_file_bytes":4}' "$BASE/api/guest-links")"
GID2="$(printf '%s' "$GL2" | jget "['id']")"
printf 'way too big' > "$TMP/too-big.txt"
check "oversized guest upload -> 413" 413 "$(status -X POST -F "files=@$TMP/too-big.txt;type=text/plain" "$BASE/guest/$GID2")"

echo "== users, sessions, audit =="
RUN="$(date +%s)"
ADMIN_NAME="e2e-admin-$RUN"
USER_NAME="e2e-user-$RUN"
ADMIN_JSON="{\"username\":\"$ADMIN_NAME\",\"password\":\"e2e-password-1\",\"role\":\"admin\"}"
USER_JSON="{\"username\":\"$USER_NAME\",\"password\":\"e2e-password-2\",\"role\":\"user\"}"
DUP_JSON="{\"username\":\"$ADMIN_NAME\",\"password\":\"e2e-password-3\"}"
ADMIN_LOGIN="{\"username\":\"$ADMIN_NAME\",\"password\":\"e2e-password-1\"}"
BAD_LOGIN="{\"username\":\"$ADMIN_NAME\",\"password\":\"wrong-password\"}"
U1="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d "$ADMIN_JSON" "$BASE/api/users")"
U2="$(curl -s --max-time 20 -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d "$USER_JSON" "$BASE/api/users")"
contains "admin user created" "$U1" "$ADMIN_NAME"
contains "normal user created" "$U2" "$USER_NAME"
check "duplicate username -> 409" 409 "$(status -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d "$DUP_JSON" "$BASE/api/users")"
check "short password -> 400" 400 "$(status -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"username":"someone-else","password":"short"}' "$BASE/api/users")"
check "invalid role -> 400" 400 "$(status -X POST -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"username":"someone-else","password":"long-enough-1","role":"root"}' "$BASE/api/users")"

TOKEN="$(login_token "$ADMIN_LOGIN")"
check "login returns a 64 char token" 64 "${#TOKEN}"
check "session token can list entries" 200 "$(status -H "Authorization: Bearer $TOKEN" "$BASE/api/entries")"
check "me reports a session" "session" "$(body -H "Authorization: Bearer $TOKEN" "$BASE/api/me" | jget "['kind']")"
check "me reports admin rights" "True" "$(body -H "Authorization: Bearer $TOKEN" "$BASE/api/me" | jget "['is_admin']")"
check "wrong password -> 401" 401 "$(status -X POST -H 'Content-Type: application/json' -d "$BAD_LOGIN" "$BASE/api/login")"

U2TOKEN="$(login_token "$USER_JSON")"
check "non-admin blocked on /api/users" 403 "$(status -H "Authorization: Bearer $U2TOKEN" "$BASE/api/users")"
check "non-admin blocked on /api/settings" 403 "$(status -H "Authorization: Bearer $U2TOKEN" "$BASE/api/settings")"
check "non-admin allowed on entries" 200 "$(status -H "Authorization: Bearer $U2TOKEN" "$BASE/api/entries")"
ADMIN_ID="$(printf '%s' "$U1" | jget "['id']")"
# With at least one other admin around, demotion is allowed; the "last admin" guard
# itself is unit-tested (tests/routes.test.ts).
check "admin demotion with peers is allowed" 200 "$(status -X PATCH -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"role":"user"}' "$BASE/api/users/$ADMIN_ID")"
check "demoted user lost admin rights" "user" "$(body -H "Authorization: $SECRET" "$BASE/api/users" | python -c "import sys,json;print([u['role'] for u in json.load(sys.stdin) if u['id']=='$ADMIN_ID'][0])")"
check "password reset requires 8+ chars" 400 "$(status -X PATCH -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"password":"short"}' "$BASE/api/users/$ADMIN_ID")"
check "logout succeeds" 200 "$(status -X POST -H "Authorization: Bearer $TOKEN" "$BASE/api/logout")"
check "revoked token -> 401" 401 "$(status -H "Authorization: Bearer $TOKEN" "$BASE/api/entries")"

AUDIT="$(compact "$(body -H "Authorization: $SECRET" "$BASE/api/audit-log?limit=50")")"
contains "audit has uploads" "$AUDIT" '"action":"entry.upload"'
contains "audit has logins" "$AUDIT" '"action":"auth.login"'
contains "audit has guest uploads" "$AUDIT" '"action":"guest.upload"'
contains "audit has failed logins" "$AUDIT" '"action":"auth.login_failed"'
contains "audit has user creation" "$AUDIT" '"action":"user.create"'
contains "audit actions endpoint" "$(compact "$(body -H "Authorization: $SECRET" "$BASE/api/audit-log/actions")")" '"action":"entry.upload"'

echo "== settings and system info =="
check "settings update" 200 "$(status -X PUT -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"defaultDays":21,"retentionDays":45}' "$BASE/api/settings")"
check "settings persisted" "21" "$(body -H "Authorization: $SECRET" "$BASE/api/settings" | jget "['defaultDays']")"
check "retention persisted" "45" "$(body -H "Authorization: $SECRET" "$BASE/api/settings" | jget "['retentionDays']")"
check "settings validation" 400 "$(status -X PUT -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d '{"defaultDays":0}' "$BASE/api/settings")"
SYS="$(compact "$(body -H "Authorization: $SECRET" "$BASE/api/system-info")")"
contains "system info version" "$SYS" '"version"'
contains "system info schema version" "$SYS" '"schema_version":7'
contains "system info session count" "$SYS" '"active_session_count"'
contains "system info expired count" "$SYS" '"expired_entry_count"'

echo "== download history and bulk delete =="
DL="$(compact "$(body -H "Authorization: $SECRET" "$BASE/api/entry/$ID/downloads")")"
contains "download history recorded" "$DL" '"events"'
check "download count is at least 1" "True" "$(body -H "Authorization: $SECRET" "$BASE/api/entry/$ID" | python -c "import sys,json;print(json.load(sys.stdin)['download_count']>=1)")"
BATCH="$(compact "$(curl -s --max-time 20 -X DELETE -H "Authorization: $SECRET" -H 'Content-Type: application/json' -d "{\"ids\":[\"$EVIL\",\"$SVG\"]}" "$BASE/api/entries")")"
contains "bulk delete counted" "$BATCH" '"deleted":2'
check "deleted file is gone" 404 "$(status "$BASE/-$EVIL")"
contains "audit filter finds deletes" "$(compact "$(body -H "Authorization: $SECRET" "$BASE/api/audit-log?action=entry.bulk_delete")")" '"action":"entry.bulk_delete"'
check "user cleanup" 200 "$(status -X DELETE -H "Authorization: $SECRET" "$BASE/api/users/$(printf '%s' "$U1" | jget "['id']")")"
check "second user cleanup" 200 "$(status -X DELETE -H "Authorization: $SECRET" "$BASE/api/users/$(printf '%s' "$U2" | jget "['id']")")"

echo "== scheduled maintenance =="
contains "cron endpoint ran" "$(body "$BASE/__scheduled?cron=0+*+*+*+*")" "Ran scheduled event"

echo "== rate limits =="
last=0
for _ in $(seq 1 14); do
  last="$(status -X POST -H 'Content-Type: application/json' -d '{"username":"nobody","password":"nope-nope-nope"}' "$BASE/api/login")"
done
check "login rate limit engages" 429 "$last"

echo
echo "RESULT: $PASS passed, $FAIL failed"
rm -rf "$TMP"
[ "$FAIL" -eq 0 ]
