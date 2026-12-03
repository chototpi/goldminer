# Gold Miner – Daily Play Limits

## Included behavior

- Each authenticated Pi UID receives 6 free game starts per Vietnam calendar day (Asia/Ho_Chi_Minh).
- Unused free plays expire at midnight and do not roll over.
- A play is charged when the backend accepts `/api/goldminer/plays/start`, before the game screen opens. Exiting or losing does not refund it.
- Each completed 0.1 Pi payment grants one additional play credit. Extra Pi-purchased plays do not expire.
- The backend atomically reserves free plays/credits and makes `runId` idempotent to prevent double charging from retries.
- The homepage shows the free-play counter and any available extra play credits.

## 1. Database

Back up the database, then run `database/003_goldminer_play_limits.sql` once in `h6c7d2f7b2_account` using phpMyAdmin. It creates four new tables and does not alter existing score, ad, booster, or reward-claim tables.

## 2. Backend

Deploy `backend/server.js` to the existing DirectAdmin Node.js backend. Keep the existing startup configuration and environment variables. The implementation reuses the existing `votelyDb` pool and `GOLDMINER_API_KEY` Pi Platform verification.

New endpoints:

- `POST /register-backend/api/goldminer/plays/status`
- `POST /register-backend/api/goldminer/plays/start`
- `POST /register-backend/api/goldminer/plays/approve`
- `POST /register-backend/api/goldminer/plays/complete`

The Pi purchase is a user-to-app payment for exactly 0.1 Pi. Backend approval and completion verify the payment with the Pi Platform API before creating the extra play credit. `payment_id` and transaction hash are unique to prevent duplicate credit grants.

## 3. Frontend

Deploy the complete frontend to Vercel. The Play button requests a play reservation from the backend before starting. The Play Again action uses the same reservation path, so it cannot bypass the daily limit. Pi payment recovery is also wired into the existing incomplete-payment handler.

## 4. Rewarded-ad play credits – intentionally not enabled yet

The current Pi Ads integration exposes `AD_REWARDED` to the client. The existing backend can enforce quotas and idempotency, but cannot independently prove that the ad was genuinely completed. Because extra plays affect leaderboard fairness, this release does **not** grant a play credit from a client-only ad signal. Enable this reward only after a server-verifiable Pi Ads callback/receipt is available. The existing shared six-ad daily quota for Boosters is unchanged.

## 5. Deployment order

1. Back up the current database and backend/frontend files.
2. Run `database/003_goldminer_play_limits.sql`.
3. Deploy `backend/server.js` and confirm the Node.js process starts.
4. Deploy the frontend to Vercel.
5. Test with a non-production/test account: 6 free starts, 7th start rejected, 0.1 Pi payment adds one credit, credit consumed once, and free quota resets at Vietnam midnight.

Do not test by repeatedly paying real Pi on a production account. Verify the Pi payment flow in the appropriate test environment first.

## Update: faster Play feedback + rewarded-ad extra plays

This update adds an immediate `Preparing your mine…` screen as soon as Play is pressed, while the server securely reserves the play. The game itself still starts only after the backend confirms the reservation; do not bypass this request because it enforces the daily limit and prevents duplicate run reservations.

When a player has no free or purchased plays, pressing **Play again** now opens the play-limit modal immediately. The modal offers:
- **Watch Ad · +1 Play**, using the same Pi Browser rewarded-ad flow and shared six-ad daily quota as Boosters.
- **Pay 0.1 Pi · +1 Play**, using the existing verified Pi payment flow.

Before deploying this update, run `database/004_goldminer_play_rewarded_ads.sql` once. It creates the audit table for extra-play rewarded ads. Deploy the backend before or together with the frontend.

Security note: as with the existing Booster rewarded-ad implementation, the current Pi SDK `AD_REWARDED` completion signal is reported by the client and is not independently verifiable by the server. The backend enforces authentication, idempotency, audit logging, and the shared daily quota, but a client-side signal is not equivalent to a provider-signed server callback. If Pi Ads adds a server-verifiable callback/receipt, the reward endpoint should be upgraded to verify it before granting a play.
