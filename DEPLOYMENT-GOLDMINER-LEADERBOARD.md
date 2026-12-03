# Gold Miner leaderboard deployment

## Included changes
- Pi access token is kept only in React memory and sent as a Bearer token. It is not written to localStorage/sessionStorage.
- The backend verifies the token with Pi Platform `/v2/me`; UID and username are never accepted from the browser.
- Scores are stored in `goldminer_scores` in the existing `h6c7d2f7b2_account` MySQL database.
- Leaderboard periods use UTC+7: daily 00:00–next 00:00, weekly Monday 00:00–next Monday 00:00, monthly first day 00:00–first day of next month.
- Gold Miner origin `https://goldminer-kappa.vercel.app` is added to the existing exact CORS allowlist. Existing routes and Votely logic are retained.

## Deployment order
1. Back up the currently deployed `register-backend` server file.
2. Run `database/goldminer_scores.sql` in phpMyAdmin against `h6c7d2f7b2_account`. This creates only the new Gold Miner table.
3. Deploy `backend/server.js` as the updated `register-backend` server file. Keep the existing `.env` values, especially `DBPASS`, `VOTELY_API_KEY`, and `VOTELY_SERVICE_SECRET`; no new secret is required. Restart the Node.js application.
4. Deploy the frontend project root to the existing Vercel project `goldminer-kappa`. The API base URL is configured in `lib/system-config.ts` as `https://chototpi.site/register-backend/api/goldminer`.
5. Test in Pi Browser: sign in, complete one game, then check Daily leaderboard.

## Endpoints
- `POST /register-backend/api/goldminer/scores` — Bearer Pi access token; body `{ runId, score, level, durationSeconds? }`.
- `GET /register-backend/api/goldminer/leaderboard?period=daily|weekly|monthly&limit=100` — public read.
- `GET /register-backend/api/goldminer/me` — Bearer Pi access token; personal server-side stats.

## Security note
The backend authenticates the Pi account and prevents duplicate submission of the same `runId`, but the current game simulation still runs in the browser. This is not proof that a submitted score was achieved honestly; a determined client can modify game code or submit fabricated scores. Strong anti-cheat requires moving gameplay validation/server-authoritative scoring to a trusted environment.
