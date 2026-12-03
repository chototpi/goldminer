# Gold Miner Leaderboard & Reward Claims

## What is included
- Pi-authenticated score submission. The server verifies the Pi access token against Pi Platform `/v2/me`; UID and username are never accepted from the browser.
- Daily, weekly and monthly leaderboards, with periods calculated in UTC+7.
- Reward claim requests for the previous completed period. The server derives the player's rank and prize; client-supplied rank/amount are not accepted.
- Claim requests are stored as `pending`. No Pi transfer or admin approval workflow is included in this phase.
- Existing Booster endpoints and shared Votely/backend routes are retained.

## Prize schedule
| Period | Rank 1 | Rank 2 | Rank 3 |
|---|---:|---:|---:|
| Daily | 4 Pi | 2 Pi | 1 Pi |
| Weekly | 20 Pi | 10 Pi | 5 Pi |
| Monthly | 40 Pi | 20 Pi | 10 Pi |

Daily: 00:00 to next 00:00 UTC+7. Weekly: Monday 00:00 to next Monday 00:00 UTC+7. Monthly: first day 00:00 to first day of next month UTC+7.

## Deployment order
1. Back up the currently deployed `register-backend` server file and database.
2. In phpMyAdmin, select `h6c7d2f7b2_account` and run `database/goldminer_leaderboard.sql`.
3. Deploy `backend/server.js` as the updated `register-backend` server file. Keep the existing `.env` values. No new environment variable is required.
4. Deploy the frontend project to the existing Vercel project `goldminer-kappa`. API base remains `https://chototpi.site/register-backend` (do not append `/api/goldminer`; frontend appends endpoint paths itself).
5. Restart the Node.js application on DirectAdmin.
6. Test in Pi Browser: sign in, complete a run, verify the score appears in the selected period leaderboard. For a completed previous period, test a qualifying account: only eligible accounts should see the Claim button; clicking it opens the wallet-address modal.

## API endpoints
- `POST /register-backend/api/goldminer/scores` — Pi Bearer token; JSON `{ runId, score, level, durationSeconds? }`.
- `GET /register-backend/api/goldminer/leaderboard?period=daily|weekly|monthly&limit=20` — public read.
- `GET /register-backend/api/goldminer/me` — Pi Bearer token; server-side stats and recent claims.
- `GET /register-backend/api/goldminer/rewards/eligibility?period=daily|weekly|monthly` — Pi Bearer token; returns eligibility for the previous completed period and the server-calculated prize.
- `POST /register-backend/api/goldminer/rewards/claim` — Pi Bearer token; JSON `{ period, walletAddress }`. Server calculates the previous completed period, checks final rank and prize, and inserts a pending claim.

## Important security limitation
The browser still runs the game simulation and submits the score. Pi authentication proves which Pi account submitted a run; the unique `runId`, rate limits and basic input bounds reduce accidental/repeated submissions, but do not prove that the score was earned honestly. A determined player can modify client code or fabricate a score. Strong anti-cheat requires server-authoritative gameplay or replay validation.

## Database constraints
- `run_id` is unique, preventing the same run ID from being inserted twice.
- A unique `(period_type, period_key, prize_rank)` prevents two accounts claiming the same prize slot.
- A unique `(period_type, period_key, uid)` prevents one account submitting multiple claims for the same period.
