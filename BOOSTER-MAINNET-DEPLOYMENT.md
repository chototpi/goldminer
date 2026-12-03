# Gold Miner — Pi Mainnet Boosters

This update uses the official Pi Browser SDK directly. It does not use SDKLite or Pi App Studio purchase/ads APIs.

## Booster rules

| Booster | Price | Effect |
|---|---:|---|
| `time_15s` | 0.1 Pi | Adds 15 seconds to the current level |
| `gold_x2` | 0.1 Pi | Doubles gold points for the remainder of the current run, including later levels |
| `bomb_1` | 0.1 Pi | Adds one dynamite to the current run inventory; unused Booster bombs carry across levels in that run |

Rewarded Ads use the official Pi SDK flow (`isAdReady` → `requestAd` when needed → `showAd`). Per the current product decision, the frontend temporarily trusts `AD_REWARDED` and applies the selected Booster immediately, even when Pi does not return `adId`. This is a deliberate security trade-off: a modified client can spoof the result. Before Booster rewards have meaningful economic value, replace this temporary behavior with backend verification of `adId` and Pi's rewarded-ad status.

## Deployment order

### 1. Database

Run `database/goldminer-booster-schema.sql` once against database `h6c7d2f7b2_account` using phpMyAdmin. This creates only two new tables:

- `goldminer_booster_transactions`
- `goldminer_booster_inventory`

No Votely tables are altered.

### 2. Backend

Deploy `backend/server.js` as the updated version of the existing shared Node backend. Keep the current `.env` values and confirm `GOLDMINER_API_KEY` is configured on the backend before deploying. The Booster endpoints use this dedicated key to call Pi Platform API. Keep `VOTELY_API_KEY` unchanged for Votely. Do not put either server key in the frontend or create a public `NEXT_PUBLIC_` variable for them.

New routes:

- `POST /register-backend/api/goldminer/boosters/inventory`
- `POST /register-backend/api/goldminer/boosters/consume`
- `POST /register-backend/api/goldminer/boosters/approve`
- `POST /register-backend/api/goldminer/boosters/complete`

The backend CORS allowlist includes `https://goldminer-kappa.vercel.app` explicitly. Keep the other existing origins unchanged.

### 3. Frontend / Vercel

Deploy the contents of `frontend/` to the existing Gold Miner Vercel project. The API client defaults to:

`https://chototpi.site/register-backend`

If the backend base URL changes, configure `NEXT_PUBLIC_API_BASE_URL` in Vercel to the full base URL including `/register-backend`.

The app initializes Pi SDK with `sandbox: false` and authenticates with `username` and `payments` scopes. The Pi access token is kept in application memory and sent to the backend for `/me` verification; it is not stored in localStorage or sessionStorage.

## Payment safety

- Every Booster purchase is a user-to-app Pi payment for exactly `0.1` Pi.
- The backend verifies the Pi access token, UID, payment ID, amount, direction, app/purpose/booster metadata, and Pi payment status.
- The backend approves the payment with Pi Platform API and only credits inventory after Pi confirms developer completion and a verified transaction ID.
- Payment IDs are unique in the transaction table. Completion locks the purchase row and credits inventory in the same database transaction, preventing duplicate grants on callback retries.
- Booster consumption is also performed server-side in a database transaction, so the client cannot spend inventory it does not own.
- Incomplete Pi payments are passed through the same approve/complete verification path during authentication or when Pi SDK reports an incomplete payment.
- The three Booster buttons (+15s, Gold ×2, +1 Bomb) replace the old Drop Hook button in the bottom control row. Each opens a modal with exactly two options: Watch Ad or Pay 0.1 Pi. The selected Booster is applied immediately after a successful ad result or completed Pi payment. Opening the modal does not pause the game. Hook drop remains available by tapping the mine canvas (or Down/Space); the separate Drop Hook button has been removed. The existing dynamite throw control remains available.

## Validation performed for this source package

- `node --check backend/server.js`: passed.
- `node --check backend/server.js`: passed.
- TypeScript/TSX syntax transpilation for the changed Booster/auth files: passed.
- Rewarded ad flow follows Pi SDK `isAdReady` → `requestAd` → `showAd`; only `AD_REWARDED` grants the selected Booster under the temporary client-trust policy.
- Full Next.js typecheck/build was not completed because frontend dependencies (including React type packages) are not installed in this environment. Run `pnpm install` and `pnpm build` locally or in Vercel before production deployment.

## Production checklist

1. Confirm the Pi Developer Portal app is configured for Mainnet and the user is prompted to grant the `payments` scope.
2. Run the SQL file before deploying backend routes.
3. Deploy backend and confirm it starts without syntax/runtime errors.
4. Deploy frontend and test a 0.1 Pi purchase for each Booster with a controlled account.
5. Confirm one completed Pi payment creates exactly one transaction row and increments only the matching inventory item once.
6. Test cancellation and an interrupted/incomplete payment; neither should grant a Booster before Pi completion is verified.
7. Verify Votely login, VT purchase, and other existing APIs still work after replacing the shared backend file.


## Gameplay and payment fixes in this revision

- Every new run starts with 3 bombs. Remaining bombs are held by the run-level state and carried into the next level; throwing any bomb decrements that shared count. A purchased/ad-earned +1 Bomb adds exactly one to the same count.
- Every level has a fixed 60-second timer.
- Gold ×2 is scoped to the current level. Clearing a level resets the multiplier to ×1 before the next level starts; the player may activate ×2 again.
- The backend CORS allowlist includes `https://goldminer-kappa.vercel.app`. Restart the DirectAdmin Node.js app after deploying `backend/server.js`, otherwise the browser's payment API requests may fail CORS preflight and surface as `Load failed`.
- Pi payment approval and completion callbacks now return/await their backend requests, allowing the Pi SDK to wait for server approval/completion and retry failed callback requests instead of silently swallowing network errors.
