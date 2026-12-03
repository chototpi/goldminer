import type { PiGameSdk, PiPaymentCallbacks } from "@/contexts/pi-auth-context";
import { api } from "@/lib/api";

export const GOLD_MINER_BOOSTER_PRICE_PI = 0.1 as const;

export type GoldMinerBoosterType = "time_15s" | "gold_x2" | "bomb_1";
export type BoosterInventory = Record<GoldMinerBoosterType, number>;

export const EMPTY_BOOSTER_INVENTORY: BoosterInventory = {
  time_15s: 0,
  gold_x2: 0,
  bomb_1: 0,
};

export const GOLD_MINER_BOOSTERS: Record<GoldMinerBoosterType, {
  label: string;
  description: string;
  memo: string;
}> = {
  time_15s: {
    label: "+15 Seconds",
    description: "Add 15 seconds to the current level.",
    memo: "Gold Miner Booster: +15 Seconds",
  },
  gold_x2: {
    label: "2× Gold Rewards",
    description: "Double gold points for the entire current run.",
    memo: "Gold Miner Booster: 2x Gold Rewards",
  },
  bomb_1: {
    label: "+1 Bomb",
    description: "Add one dynamite to your inventory.",
    memo: "Gold Miner Booster: +1 Bomb",
  },
};

export async function getBoosterInventory(accessToken: string): Promise<BoosterInventory> {
  const { data } = await api.post<{ success: boolean; inventory: BoosterInventory }>(
    "/api/goldminer/boosters/inventory",
    { accessToken },
  );
  if (!data?.success || !data.inventory) throw new Error("Unable to load Booster inventory.");
  return { ...EMPTY_BOOSTER_INVENTORY, ...data.inventory };
}

export async function consumeBooster(
  accessToken: string,
  boosterType: GoldMinerBoosterType,
): Promise<number> {
  const { data } = await api.post<{ success: boolean; quantity: number; error?: string }>(
    "/api/goldminer/boosters/consume",
    { accessToken, boosterType },
  );
  if (!data?.success) throw new Error(data?.error || "Unable to use Booster.");
  return Number(data.quantity) || 0;
}

export function purchaseBooster(
  sdk: PiGameSdk,
  boosterType: GoldMinerBoosterType,
): Promise<void> {
  const booster = GOLD_MINER_BOOSTERS[boosterType];
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    const callbacks: PiPaymentCallbacks = {
      onReadyForServerApproval: (paymentId) => {
        void api.post<{ success: boolean; approved: boolean; error?: string }>(
          "/api/goldminer/boosters/approve",
          { accessToken: sdk.accessToken, paymentId, boosterType },
        ).then(({ data }) => {
          if (!data?.success || !data.approved) throw new Error(data?.error || "Payment approval failed.");
        }).catch((error: unknown) => {
          // Pi SDK retries this callback while its approval window remains open.
          console.error("[Gold Miner] Pi payment approval attempt failed:", error);
        });
      },
      onReadyForServerCompletion: (paymentId, txid) => {
        void api.post<{ success: boolean; granted: boolean; error?: string }>(
          "/api/goldminer/boosters/complete",
          { accessToken: sdk.accessToken, paymentId, txid, boosterType },
        ).then(({ data }) => {
          if (!data?.success || !data.granted) throw new Error(data?.error || "Booster delivery could not be verified.");
          if (!settled) {
            settled = true;
            resolve();
          }
        }).catch((error: unknown) => {
          // Pi SDK retries completion callbacks; do not reject before its retry window ends.
          console.error("[Gold Miner] Pi payment completion attempt failed:", error);
        });
      },
      onCancel: () => fail(new Error("Payment cancelled.")),
      onError: (error) => fail(error instanceof Error ? error : new Error("Pi payment failed.")),
    };

    try {
      sdk.createPayment({
        amount: GOLD_MINER_BOOSTER_PRICE_PI,
        memo: booster.memo,
        metadata: {
          app: "goldminer",
          purpose: "booster_purchase",
          boosterType,
          buyerUid: sdk.user.uid,
        },
      }, callbacks);
    } catch (error) {
      fail(error instanceof Error ? error : new Error("Unable to start Pi payment."));
    }
  });
}

/** Recover a blockchain-submitted payment interrupted before server completion. */
export async function recoverIncompleteBoosterPayment(
  accessToken: string,
  payment: unknown,
): Promise<boolean> {
  if (!payment || typeof payment !== "object") return false;
  const dto = payment as {
    identifier?: unknown;
    metadata?: { app?: unknown; purpose?: unknown; boosterType?: unknown };
    transaction?: { txid?: unknown };
  };
  const paymentId = typeof dto.identifier === "string" ? dto.identifier : "";
  const boosterType = dto.metadata?.boosterType;
  const txid = typeof dto.transaction?.txid === "string" ? dto.transaction.txid : "";
  if (!paymentId || dto.metadata?.app !== "goldminer" ||
      dto.metadata?.purpose !== "booster_purchase" ||
      (boosterType !== "time_15s" && boosterType !== "gold_x2" && boosterType !== "bomb_1") || !txid) {
    return false;
  }

  await api.post("/api/goldminer/boosters/approve", { accessToken, paymentId, boosterType });
  const { data } = await api.post<{ success: boolean; granted: boolean }>(
    "/api/goldminer/boosters/complete",
    { accessToken, paymentId, txid, boosterType },
  );
  return Boolean(data?.success && data.granted);
}


/**
 * Rewarded ad flow for the current temporary product policy.
 * The game trusts the Pi SDK's AD_REWARDED client result and grants immediately.
 * This is intentionally client-trusted and can be spoofed; switch to backend
 * adId verification before treating ad rewards as secure or economically valuable.
 */
export async function showRewardedBoosterAd(): Promise<void> {
  const ads = window.Pi?.Ads;
  if (!ads) {
    throw new Error("Pi rewarded ads are not available in this Pi Browser version.");
  }

  const readiness = await ads.isAdReady("rewarded");
  if (!readiness.ready) {
    const requested = await ads.requestAd("rewarded");
    if (requested.result !== "AD_LOADED") {
      throw new Error("A rewarded ad is not available right now. Please try again later.");
    }
  }

  const result = await ads.showAd("rewarded");
  if (result.result !== "AD_REWARDED") {
    const messages: Record<string, string> = {
      AD_CLOSED: "The ad was closed before the reward was completed.",
      AD_DISPLAY_ERROR: "The rewarded ad could not be displayed.",
      AD_NETWORK_ERROR: "Pi Ads network error. Please try again.",
      AD_NOT_AVAILABLE: "No rewarded ad is available right now.",
      ADS_NOT_SUPPORTED: "Please update Pi Browser to use rewarded ads.",
      USER_UNAUTHENTICATED: "Please sign in to Pi Network again.",
    };
    throw new Error(messages[result.result] || "Rewarded ad was not completed.");
  }
}
