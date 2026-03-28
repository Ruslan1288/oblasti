#!/bin/bash
set -e

CREDS_FILE="/Users/ruslan/Downloads/kyiv-oblast-safety-firebase-adminsdk-fbsvc-28c4bb1aed.json"
PG_URL="postgres://oblasti@localhost:5432/oblasti?sslmode=disable"
FCM_PLACEHOLDER='{"type":"service_account","project_id":"placeholder"}'
GO=/opt/homebrew/bin/go

# Stop existing
pkill -f "cmd/alarm|cmd/shelters|cmd/curfew|outage-service/dist" 2>/dev/null || true
sleep 1

# alarm-service
export GOOGLE_APPLICATION_CREDENTIALS="$CREDS_FILE"
export REDIS_ADDR=localhost:6379
export REDIS_PASSWORD=""
export ALERTS_API_TOKEN="${ALERTS_API_TOKEN:-placeholder_set_real_token}"
export ALERTS_API_BASE_URL=https://api.alerts.in.ua
export FIREBASE_CREDENTIALS_JSON="$FCM_PLACEHOLDER"
export HTTP_PORT=8081
export LOG_LEVEL=info
(cd /Users/ruslan/Desktop/Oblasti/alarm-service && $GO run ./cmd/alarm > /tmp/alarm.log 2>&1) &
echo "alarm-service starting..."

# shelters-service
(cd /Users/ruslan/Desktop/Oblasti/shelters-service && DATABASE_URL="$PG_URL" HTTP_PORT=8082 LOG_LEVEL=info GEOJSON_CACHE_TTL_SECONDS=3600 $GO run ./cmd/shelters > /tmp/shelters.log 2>&1) &
echo "shelters-service starting..."

# outage-service
(cd /Users/ruslan/Desktop/Oblasti/outage-service && GOOGLE_APPLICATION_CREDENTIALS="$CREDS_FILE" DATABASE_URL="$PG_URL" FIREBASE_CREDENTIALS_JSON="$FCM_PLACEHOLDER" HTTP_PORT=8083 DTEK_SCRAPE_MOCK=true NODE_ENV=development TZ=Europe/Kyiv node dist/index.js > /tmp/outage.log 2>&1) &
echo "outage-service starting..."

# curfew-service
(cd /Users/ruslan/Desktop/Oblasti/curfew-service && GOOGLE_APPLICATION_CREDENTIALS="$CREDS_FILE" DATABASE_URL="$PG_URL" FIREBASE_CREDENTIALS_JSON="$FCM_PLACEHOLDER" ADMIN_API_KEY=dev_admin_key_change_in_production_min32 HTTP_PORT=8084 LOG_LEVEL=info $GO run ./cmd/curfew > /tmp/curfew.log 2>&1) &
echo "curfew-service starting..."

echo "Waiting for services..."
sleep 10

echo ""
echo "=== Health checks ==="
curl -sf http://localhost:8081/health && echo " alarm OK" || echo " alarm FAIL"
curl -sf http://localhost:8082/health && echo " shelters OK" || echo " shelters FAIL"
curl -sf http://localhost:8083/health && echo " outage OK" || echo " outage FAIL"
curl -sf http://localhost:8084/health && echo " curfew OK" || echo " curfew FAIL"

echo ""
echo "=== FCM status ==="
grep -h "fcm\|FCM\|firebase\|Firebase\|mock\|Mock" /tmp/alarm.log /tmp/outage.log /tmp/curfew.log 2>/dev/null || echo "(no fcm logs yet)"
