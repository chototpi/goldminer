"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { PI_NETWORK_CONFIG } from "@/lib/system-config";
import { setApiAuthToken } from "@/lib/api";
import { recoverIncompleteBoosterPayment, recoverIncompletePlayPayment } from "@/lib/pi-payment";

export interface PiUser {
  uid: string;
  username: string;
}

export interface PiPaymentCallbacks {
  onReadyForServerApproval: (paymentId: string) => void | Promise<void>;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void | Promise<void>;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: unknown) => void;
}

export interface PiGameSdk {
  user: PiUser;
  accessToken: string;
  createPayment: (
    payment: { amount: number; memo: string; metadata: Record<string, unknown> },
    callbacks: PiPaymentCallbacks,
  ) => void;
}

interface PiAuthContextType {
  isAuthenticated: boolean;
  authMessage: string;
  hasError: boolean;
  user: PiUser | null;
  sdk: PiGameSdk | null;
  accessToken: string | null;
  reinitialize: () => Promise<void>;
  reauthenticate: () => Promise<string>;
}

const PiAuthContext = createContext<PiAuthContextType | undefined>(undefined);

declare global {
  interface Window {
    Pi?: {
      init: (config: { version: string; sandbox: boolean }) => void;
      authenticate: (
        scopes: string[],
        onIncompletePaymentFound: (payment: unknown) => void,
      ) => Promise<{ user: PiUser; accessToken: string }>;
      createPayment: PiGameSdk["createPayment"];
      Ads?: {
        isAdReady: (adType: "interstitial" | "rewarded") => Promise<{ type: "interstitial" | "rewarded"; ready: boolean }>;
        requestAd: (adType: "interstitial" | "rewarded") => Promise<{ type: "interstitial" | "rewarded"; result: string }>;
        showAd: (adType: "interstitial" | "rewarded") => Promise<{
          type: "interstitial" | "rewarded";
          result: string;
          adId?: string;
        }>;
      };
    };
  }
}

function loadPiSDK(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Pi) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = PI_NETWORK_CONFIG.SDK_URL;
    script.async = true;
    script.onload = () => (window.Pi ? resolve() : reject(new Error("Pi SDK did not initialize.")));
    script.onerror = () => reject(new Error("Could not load the Pi SDK. Open this app in Pi Browser and try again."));
    document.head.appendChild(script);
  });
}


export function PiAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authMessage, setAuthMessage] = useState("Preparing Pi Network sign-in…");
  const [hasError, setHasError] = useState(false);
  const [user, setUser] = useState<PiUser | null>(null);
  const [sdk, setSdk] = useState<PiGameSdk | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const initialize = async () => {
    setHasError(false);
    setIsAuthenticated(false);
    setSdk(null);
    setUser(null);
    setAccessToken(null);
    setApiAuthToken(null);

    try {
      setAuthMessage("Loading Pi SDK…");
      await loadPiSDK();

      if (!window.Pi) throw new Error("Pi SDK is unavailable. Please open Gold Miner in Pi Browser.");

      setAuthMessage("Connecting to Pi Network mainnet…");
      window.Pi.init({
        version: "2.0",
        sandbox: PI_NETWORK_CONFIG.SANDBOX,
      });

      setAuthMessage("Please approve Pi sign-in…");
      let authenticatedAccessToken: string | null = null;
      let incompletePayment: unknown = null;
      const handleIncompletePayment = (payment: unknown) => {
        if (!authenticatedAccessToken) {
          incompletePayment = payment;
          return;
        }
        void recoverIncompleteBoosterPayment(authenticatedAccessToken, payment)
          .then(async (recovered) => recovered || recoverIncompletePlayPayment(authenticatedAccessToken!, payment))
          .then((recovered) => {
            if (!recovered) console.warn("[Gold Miner] An incomplete Pi payment needs manual review.");
          })
          .catch((recoveryError) => {
            console.error("[Gold Miner] Could not recover incomplete Pi payment:", recoveryError);
          });
      };
      const auth = await window.Pi.authenticate(
        ["username", "payments"],
        handleIncompletePayment,
      );

      if (!auth?.user?.uid) {
        throw new Error("Pi authentication did not return a valid user. Please try again.");
      }

      const authenticatedUser = {
        uid: auth.user.uid,
        username: auth.user.username || "Miner",
      };

      if (!auth.accessToken || typeof auth.accessToken !== "string") {
        throw new Error("Pi sign-in did not return an access token.");
      }

      authenticatedAccessToken = auth.accessToken;
      setApiAuthToken(auth.accessToken);
      if (incompletePayment) handleIncompletePayment(incompletePayment);
      setAccessToken(auth.accessToken);
      setUser(authenticatedUser);
      setSdk({
        user: authenticatedUser,
        accessToken: auth.accessToken,
        createPayment: window.Pi.createPayment.bind(window.Pi),
      });
      setIsAuthenticated(true);
      setAuthMessage(`Welcome, ${authenticatedUser.username}!`);
    } catch (error) {
      console.error("[Gold Miner] Pi authentication failed:", error);
      setHasError(true);
      setAuthMessage(
        error instanceof Error ? error.message : "Pi sign-in failed. Please try again.",
      );
    }
  };

  useEffect(() => {
    void initialize();
    // Authentication is initialized once when the provider mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const reauthenticate = useCallback(async (): Promise<string> => {
    if (typeof window === "undefined") throw new Error("Pi sign-in is unavailable");
    await loadPiSDK();
    if (!window.Pi) throw new Error("Pi SDK is unavailable");
    window.Pi.init({ version: "2.0", sandbox: PI_NETWORK_CONFIG.SANDBOX });

    let refreshedToken: string | null = null;
    const auth = await window.Pi.authenticate(["username", "payments"], (payment) => {
      if (!refreshedToken) return;
      void recoverIncompleteBoosterPayment(refreshedToken, payment)
        .then(async (recovered) => recovered || recoverIncompletePlayPayment(refreshedToken!, payment))
        .catch((recoveryError) => console.error("[Gold Miner] Incomplete payment recovery failed:", recoveryError));
    });
    refreshedToken = auth?.accessToken || null;
    if (!auth?.user?.uid || !auth?.accessToken) throw new Error("Pi re-authentication did not return valid credentials.");

    // Never silently switch the active game to a different Pi account.
    if (user?.uid && String(auth.user.uid) !== String(user.uid)) {
      throw new Error("Pi account changed during re-authentication.");
    }

    const refreshedUser = {
      uid: auth.user.uid,
      username: auth.user.username || user?.username || "Miner",
    };
    setApiAuthToken(auth.accessToken);
    setAccessToken(auth.accessToken);
    setUser(refreshedUser);
    setSdk({
      user: refreshedUser,
      accessToken: auth.accessToken,
      createPayment: window.Pi.createPayment.bind(window.Pi),
    });
    setIsAuthenticated(true);
    setHasError(false);
    return auth.accessToken;
  }, [user?.uid, user?.username]);

  const value: PiAuthContextType = {
    isAuthenticated,
    authMessage,
    hasError,
    user,
    sdk,
    accessToken,
    reinitialize: initialize,
    reauthenticate,
  };

  return <PiAuthContext.Provider value={value}>{children}</PiAuthContext.Provider>;
}

export function usePiAuth() {
  const context = useContext(PiAuthContext);
  if (!context) throw new Error("usePiAuth must be used within a PiAuthProvider");
  return context;
}
