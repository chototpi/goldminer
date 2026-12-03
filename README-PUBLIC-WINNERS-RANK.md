# Gold Miner – Public Winners & Live Rank Update

## Included
- Public Previous Winners panel above the live leaderboard, with Daily / Weekly / Monthly tabs.
- Shows the top three usernames, rank and Pi prize for the previous completed period.
- Live leaderboard remains a separate current-period Top 10 list with vertical scrolling.
- Adds a `Your rank` stat tile beside Personal High Score; it reflects the authenticated user's current-period position for the selected period.
- Backend public winners endpoint does not require authentication; personal-rank endpoint verifies the Pi access token.
- Uses `pi_uid` for all score-table queries and preserves the separate reward-claims / booster logic.

## Backend deployment
Replace the existing DirectAdmin `server.js` with the included `server.js`, then restart the Node.js application.

New endpoints:
- `GET /register-backend/api/goldminer/rewards/public-winners`
- `GET /register-backend/api/goldminer/my-rank?period=daily|weekly|monthly`

The existing leaderboard endpoint remains:
- `GET /register-backend/api/goldminer/leaderboard?period=daily|weekly|monthly&limit=10`

## Frontend deployment
Use the included frontend project files. Commit/push to GitHub and let Vercel deploy as usual.

## Important behavior
- Previous Winners are calculated from completed periods: yesterday, previous Monday–Sunday week, and previous calendar month (UTC+7).
- Live Leaderboard shows current-period rankings and can change until the period ends.
- `Your rank` is current-period rank, not a final prize confirmation.
- Prize amounts are read from the existing backend constants: Daily 4/2/1 Pi, Weekly 20/10/5 Pi, Monthly 40/20/10 Pi.
- No DB migration is required. The existing `goldminer_scores` schema must use `pi_uid` as in the provided export.
