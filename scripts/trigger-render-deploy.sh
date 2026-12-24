#!/usr/bin/env bash
# Triggers a Render deploy through the service's deploy hook.
# Usage: RENDER_DEPLOY_HOOK_URL=<hook url> bash scripts/trigger-render-deploy.sh
# The hook URL is a secret: never echo it. Never retries the POST blindly to avoid duplicate deploys.
set -euo pipefail

if [ -z "${RENDER_DEPLOY_HOOK_URL:-}" ]; then
  echo "Missing RENDER_DEPLOY_HOOK_URL repository secret." >&2
  exit 1
fi

curl_exit=0
curl -fs --max-time 30 -o /dev/null -X POST "$RENDER_DEPLOY_HOOK_URL" || curl_exit=$?
if [ "$curl_exit" -ne 0 ]; then
  echo "Render deploy hook request failed (curl exit ${curl_exit})." >&2
  exit "$curl_exit"
fi

echo "Render deploy triggered."

# Đặt biến SITE_URL để chờ đến khi website phục vụ đúng commit vừa đẩy.
if [ -z "${SITE_URL:-}" ] || [ -z "${EXPECTED_COMMIT_SHA:-}" ]; then
  echo "Skipping post-deploy verification (SITE_URL or EXPECTED_COMMIT_SHA not set)."
  exit 0
fi

for attempt in $(seq 1 40); do
  body=$(curl -fs --max-time 10 "${SITE_URL%/}/version.json" || true)
  if echo "$body" | grep -q "\"${EXPECTED_COMMIT_SHA}\""; then
    echo "Verified live commit ${EXPECTED_COMMIT_SHA} on attempt ${attempt}/40."
    exit 0
  fi
  echo "Attempt ${attempt}/40: waiting for commit ${EXPECTED_COMMIT_SHA} to go live..."
  sleep 15
done

echo "Timed out waiting for the website to report commit ${EXPECTED_COMMIT_SHA}." >&2
exit 1
