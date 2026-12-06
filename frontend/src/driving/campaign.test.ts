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
it("has 1800 unique sequential playable definitions and nine difficulty stages", () => {
  expect(CAMPAIGN_SIZE).toBe(1800);
  expect(LEVELS).toHaveLength(1800);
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
    if (i >= 7) expect(l.difficultyStage).toBe(Math.ceil(l.id / 200));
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
  expect(unlocked(readProfile())).toBe(901);
  for (let level = 901; level <= 1800; level++)
    p.completed[level] = { stars: 3, time: 100 };
  p.coins = 1800000;
  persist(p);
  expect(readProfile().completed[1800].stars).toBe(3);
  expect(readProfile().coins).toBe(1800000);
  expect(unlocked(readProfile())).toBe(1800);
  const old = freshProfile();
  old.completed[1] = { stars: 2, time: 220 };
  old.coins = 1000;
  persist(old);
  expect(readProfile()).toEqual(old);
  expect(unlocked(readProfile())).toBe(2);
});

import { RescueSession, door, emptyControls, distance } from "./session";
import { CITY, DISTRICTS, districtAt, homePosition } from "./city";
it("places generated campaigns in all seven real city areas near their hospital", () => {
  expect(new Set(LEVELS.slice(7, 14).map((l) => l.cityDistrict)).size).toBe(7);
  for (const m of LEVELS.slice(7)) {
    const s = new RescueSession(m);
    expect(s.cityEnabled).toBe(true);
    expect(districtAt(s.car)).toBe(m.cityDistrict);
    expect(distance(s.car, s.hospital)).toBeLessThan(50);
    expect(s.travelDistrict(2)).toBe(false);
    for (const h of m.houses) {
      expect(h).toBeLessThan(CITY.homes);
      expect(distance(s.car, homePosition(h))).toBeLessThan(200);
    }
  }
});
it("supports the easier E-to-enter / E-to-help / E-to-exit flow without removing manual F/G", () => {
  for (const m of LEVELS.slice(7, 14)) {
    const s = new RescueSession(m);
    const d = door(s.current.house);
    s.car = { x: d.x, z: d.z - 3, angle: 0, speed: 0 };
    s.interact();
    s.person = { ...d, angle: 0 };
    s.interact();
    expect(s.inside).not.toBeNull();
    s.interact();
    expect(s.stage).toBe("treating");
    for (let i = 0; i < 3; i++) {
      s.aid(i);
      for (let n = 0; n < 35; n++) s.step(0.02, emptyControls());
    }
    expect(s.stage).toBe("carrying");
    s.interact();
    expect(s.inside).toBeNull();
    s.person = { ...s.car };
    s.interact();
    expect(s.onboard.length).toBe(1);
  }
});
it("keeps campaign traffic and closures in the selected city, not at the original coordinates", () => {
  const m = LEVELS.find((l) => l.cityDistrict === 4 && l.events)!;
  const s = new RescueSession(m);
  for (let i = 0; i < 4600; i++) s.step(0.02, emptyControls());
  expect(s.event).toBe(true);
  for (const t of s.traffic)
    expect(distance(t, s.eventOrigin)).toBeLessThan(100);
  expect(s.eventOrigin.x).toBeGreaterThan(0);
});
