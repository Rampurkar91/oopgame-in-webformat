import { CAMPAIGN_SIZE } from "./model";
export interface DrivingEngine {
  evaluateDrivingResult(text: string): string;
  purchaseDrivingVehicle(
    id: number,
    coins: number,
    level: number,
    owned: boolean,
  ): string;
}
declare global {
  interface Window {
    createDrivingRewards?: (options: {
      locateFile: (file: string) => string;
    }) => Promise<DrivingEngine>;
  }
}
let pending: Promise<DrivingEngine> | undefined;
export function loadDrivingEngine() {
  return (pending ??= new Promise<DrivingEngine>((resolve, reject) => {
    const script = document.createElement("script");
    script.type = "module";
    script.src = "/wasm/driving-boot.js";
    script.onerror = () =>
      reject(new Error("Driving reward loader could not load."));
    script.onload = () => {
      if (!window.createDrivingRewards) {
        reject(new Error("Missing reward module."));
        return;
      }
      window
        .createDrivingRewards({ locateFile: (file) => `/wasm/${file}` })
        .then((native) => resolve(campaignPolicy(native)), reject);
    };
    document.head.appendChild(script);
  }));
}

/** Keep the shipped native grade/shop math; campaign IDs and treasury bounds are app metadata.
 * The legacy native ABI accepts IDs 1–7 and a 7,000-coin wallet. Never bypass its grade or price decision.
 */
export function campaignPolicy(native: DrivingEngine): DrivingEngine {
  return {
    evaluateDrivingResult(text: string) {
      try {
        if (text.length > 2000)
          return JSON.stringify({ error: "Result too large" });
        const d = JSON.parse(text);
        if (
          !Number.isInteger(d.level) ||
          d.level < 1 ||
          d.level > CAMPAIGN_SIZE
        )
          return JSON.stringify({ error: "Invalid campaign level" });
        return native.evaluateDrivingResult(
          JSON.stringify({ ...d, level: Math.min(7, d.level) }),
        );
      } catch {
        return JSON.stringify({ error: "Invalid result payload" });
      }
    },
    purchaseDrivingVehicle(id, coins, level, owned) {
      if (
        !Number.isInteger(coins) ||
        coins < 0 ||
        coins > CAMPAIGN_SIZE * 1000 ||
        !Number.isInteger(level) ||
        level < 1 ||
        level > CAMPAIGN_SIZE
      )
        return JSON.stringify({ error: "Invalid purchase" });
      const wallet = Math.min(7000, coins),
        reserve = coins - wallet;
      const result = JSON.parse(
        native.purchaseDrivingVehicle(id, wallet, Math.min(7, level), owned),
      );
      return JSON.stringify(
        result.approved
          ? { ...result, remaining: result.remaining + reserve }
          : result,
      );
    },
  };
}
