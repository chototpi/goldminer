# Gold Miner Rewarded Ads – Deployment

## 1. Database

In phpMyAdmin, select `h6c7d2f7b2_account` and run `database/goldminer_ad_logs.sql`.
This creates only the new `goldminer_ad_logs` table. It does not modify existing score, reward-claim, or Booster-payment tables.

## 2. Backend

Deploy the updated `backend/server.js` to the existing DirectAdmin Node.js backend, replacing the current Gold Miner backend file while preserving the existing environment variables and startup configuration.

New endpoints:

- `POST /register-backend/api/goldminer/ads/status` – returns today's shared quota and counts by Booster type.
- `POST /register-backend/api/goldminer/ads/log` – records a completed Pi rewarded-ad result after verifying the Pi access token.

No new environment variable is required. The implementation reuses the existing MySQL pool and `GOLDMINER_API_KEY`-based Pi token verification flow. No CORS changes are required.

## 3. Frontend

Deploy the updated frontend to Vercel. The Booster modal now displays `Watch Ad X/6` and disables the ad button when the shared daily limit is reached. The `Pay with Pi` option remains available.

## 4. Daily quota behavior

- Six approved rewarded ads per Pi UID per Vietnam calendar day.
- Shared across `time_15s`, `gold_x2`, and `bomb_1`.
- Resets at 00:00 Asia/Ho_Chi_Minh (UTC+7).
- Only the Pi SDK `AD_REWARDED` result is submitted as a completed view.
- `ad_id` is optional and may be NULL when Pi Ads does not return one.

## 5. Important trust limitation

As agreed, this first implementation trusts the client-side Pi SDK `AD_REWARDED` result. The backend verifies the user's Pi access token, enforces the six-view daily quota atomically per UID, and records the request idempotently, but it cannot independently prove that an ad was genuinely completed. A modified client could forge the completion request. Do not treat these logs as provider-verified proof until Pi Ads exposes a server-verifiable callback or identifier.
