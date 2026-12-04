Gold Miner - Public Winners TxID update

Frontend:
- components/gm/start-screen.tsx
- Previous Winners displays a clickable TxID only when the API returns a non-empty txid.
- The link opens the Pi BlockExplorer transaction page in a new tab.

Backend:
- server(20261204-030456).js
- GET /register-backend/api/goldminer/rewards/public-winners now looks up matching
  goldminer_reward_claims rows and returns txid only when:
    status = 'paid'
    payout_state = 'success'
    payout_txid is not NULL/empty
    uid, period_type, period_key and prize_rank match the public winner.

Deployment:
1. Deploy the frontend project as usual.
2. Replace the existing backend server file with server(20261204-030456).js,
   then restart the Node.js backend.
3. No database schema migration is required; the existing goldminer_reward_claims
   fields are used.

Security:
- Does not expose wallet_address, uid, or send_withdraw_id in the public winners API.
- Does not display pending/unknown/failed claims as paid.
