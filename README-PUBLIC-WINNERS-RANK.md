# Gold Miner – Compact Previous Winners + Existing Claim Flow

## Frontend
- Previous Winners is a compact list styled like the live Leaderboard.
- Displays all three completed periods (Yesterday, Last week, Last month), each with rank, username, and Pi prize.
- Live Leaderboard remains a separate current-period Top 100 list with vertical scrolling.
- Restores the existing completed-period reward claim UI and submission flow: wallet address input, Submit reward claim button, POST `/api/goldminer/rewards/claim`, and pending-admin-review confirmation.
- Claim eligibility, rank and amount remain validated by the backend. The frontend does not determine or award prizes.

## Backend
Includes the `pi_uid` score-table fix and public-winners/current-rank endpoints:
- `GET /register-backend/api/goldminer/rewards/public-winners`
- `GET /register-backend/api/goldminer/my-rank?period=daily|weekly|monthly`
- Existing `POST /register-backend/api/goldminer/rewards/claim` is preserved unchanged.

## Deploy
1. Deploy `frontend/` to Vercel.
2. Replace DirectAdmin backend `server.js` with `backend/server.js` and restart the Node.js app.
3. No database migration is required.

The winners display is public. Claim submission still uses the existing backend validation and admin-review process. This package does not make Pi payouts.
