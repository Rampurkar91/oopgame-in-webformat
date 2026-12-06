import { it, expect, vi, afterEach } from "vitest";
import {
  LEVELS,
  CAMPAIGN_SIZE,
  freshProfile,
  readProfile,
  persist,
  unlocked,
} from "./model";
afterEach(() => vi.unstubAllGlobals());
it("has 900 unique sequential playable definitions and nine difficulty stages", () => {
  expect(CAMPAIGN_SIZE).toBe(900);
  expect(LEVELS).toHaveLength(900);
  expect(LEVELS.slice(0, 7).map((l) => l.name)).toEqual([
    "First Call",
    "Neighbourhood Rescue",
    "Rush Hour",
    "Road Closed",
    "Night Shift",
    "Rainy Rescue",
    "City Emergency",
  ]);
  for (const [i, l] of LEVELS.entries()) {
    expect(l.id).toBe(i + 1);
    expect(l.houses.length).toBeGreaterThan(0);
    expect(l.houses.length).toBeLessThanOrEqual(6);
    expect(new Set(l.houses).size).toBe(l.houses.length);
    expect(l.limit).toBeGreaterThanOrEqual(360);
    if (i >= 7) expect(l.difficultyStage).toBe(Math.ceil(l.id / 100));
  }
});
it("preserves old saves and persists the expanded coin ledger without replay farming", () => {
  let value = "";
  vi.stubGlobal("localStorage", {
    getItem: () => value,
    setItem: (_k: string, v: string) => {
      value = v;
    },
  });
  const p = freshProfile();
  for (let level = 1; level <= 899; level++)
    p.completed[level] = { stars: 3, time: 100 };
  p.coins = 899000;
  persist(p);
  expect(readProfile()).toEqual(p);
  expect(unlocked(readProfile())).toBe(900);
  p.completed[900] = { stars: 3, time: 100 };
  p.coins = 900000;
  persist(p);
  expect(readProfile().completed[900].stars).toBe(3);
  expect(readProfile().coins).toBe(900000);
  expect(unlocked(readProfile())).toBe(900);
  const old = freshProfile();
  old.completed[1] = { stars: 2, time: 220 };
  old.coins = 1000;
  persist(old);
  expect(readProfile()).toEqual(old);
  expect(unlocked(readProfile())).toBe(2);
});
