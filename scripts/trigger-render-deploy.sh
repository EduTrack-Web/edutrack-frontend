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
