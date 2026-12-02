#!/bin/sh

# Deploy command for Cloudflare Workers Builds. No `set -e` on purpose: `OUTPUT=$(cmd)` would abort before the echo/case
# and lose the diagnostic message; each step checks the exit code manually.
#
# Only `BACKEND_DATABASE_URL` needs to be in Build variables (the only one read at build time; `npm ci` runs the postinstall of
# the whole tree, so do not expose more secrets than necessary). The rest is validated only by `GET /health`.
OUTPUT=$(npx drizzle-kit migrate 2>&1)
STATUS=$?
echo "$OUTPUT"

if [ "$STATUS" -ne 0 ]; then
  echo "--- drizzle-kit migrate exited with code $STATUS. Aborting before wrangler deploy. ---"
  exit 1
fi

# `--var` passes `WORKERS_CI_COMMIT_SHA`/`WORKERS_CI_BUILD_UUID` to the runtime; `GET /health` returns them to confirm which commit is live.
npx wrangler deploy \
  --var WORKERS_CI_COMMIT_SHA:"$WORKERS_CI_COMMIT_SHA" \
  --var WORKERS_CI_BUILD_UUID:"$WORKERS_CI_BUILD_UUID"
DEPLOY_STATUS=$?

if [ "$DEPLOY_STATUS" -ne 0 ]; then
  echo "--- wrangler deploy exited with code $DEPLOY_STATUS. ---"
  exit 1
fi

# Wait for propagation across the edges: without it the first curl may hit the previous version (200) and hide a broken deploy.
HEALTH_URL="https://${BACKEND_SYS_ADMIN_HOST}/api/health"
ATTEMPTS=5
INITIAL_WAIT=6
WAIT_BETWEEN_ATTEMPTS=4

echo "--- waiting ${INITIAL_WAIT}s before the first health check (deploy propagation) ---"
sleep "$INITIAL_WAIT"

i=1
while [ "$i" -le "$ATTEMPTS" ]; do
  echo "--- health check, attempt $i/$ATTEMPTS: $HEALTH_URL ---"
  BODY=$(curl -fsS --max-time 10 "$HEALTH_URL" 2>&1)
  CURL_STATUS=$?

  if [ "$CURL_STATUS" -eq 0 ]; then
    LIVE_COMMIT=$(printf '%s' "$BODY" | grep -o '"commit":"[^"]*"' | head -1 | cut -d'"' -f4)

    # Without WORKERS_CI_COMMIT_SHA (outside Workers Builds) there is nothing to compare: HTTP 200 is enough.
    if [ -z "$WORKERS_CI_COMMIT_SHA" ] || [ "$LIVE_COMMIT" = "$WORKERS_CI_COMMIT_SHA" ]; then
      echo "--- health ok. Live commit: ${LIVE_COMMIT:-unknown} ---"
      exit 0
    fi

    echo "--- health answered 200, but the live commit ($LIVE_COMMIT) is not yet the one that was just deployed ($WORKERS_CI_COMMIT_SHA) -- propagation is probably still in progress ---"
  else
    echo "--- health check failed (curl exit $CURL_STATUS): $BODY ---"
  fi

  i=$((i + 1))
  if [ "$i" -le "$ATTEMPTS" ]; then
    sleep "$WAIT_BETWEEN_ATTEMPTS"
  fi
done

echo "--- after $ATTEMPTS attempts, /health did not confirm the new commit is live. Build marked as failed -- wrangler deploy already ran, this only warns, it does not roll back. Check /api/health and the Worker Logs in the dashboard. ---"
exit 1
