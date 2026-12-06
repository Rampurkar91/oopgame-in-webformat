import { describe, it, expect } from "vitest";
import {
  CITY,
  CITY_HOSPITALS,
  cityRoute,
  DISTRICTS,
  cityChunk,
  homePosition,
  homeDoor,
  chunkAt,
  nearbyChunks,
  cityRoad,
  cityWater,
  cityBounds,
  districtSpawn,
  nearestCityHospital,
} from "./city";
import { LEVELS, HOMES, HOSPITAL } from "./model";
import { RescueSession, emptyControls, door, distance } from "./session";
const free = () => new RescueSession({ ...LEVELS[0], mode: "free", limit: 0 });
describe("additive Mumbai-inspired streamed city", () => {
  it("addresses exactly 900,000 homes without allocating them globally", () => {
    expect(CITY.columns * CITY.rows * CITY.homesPerChunk).toBe(900000);
    for (let i = 0; i < 16; i++) {
      expect(homePosition(i)).toEqual(HOMES[i]);
      expect(homeDoor(i)).toEqual(door(i));
    }
    expect(homePosition(899999)).toEqual({
      x: 374 * 240 + 78,
      z: 149 * 240 + 78,
    });
    expect(() => homePosition(900000)).toThrow();
    expect(() => homePosition(-1)).toThrow();
    expect(() => homePosition(NaN)).toThrow();
    expect(() => cityChunk(375, 0)).toThrow();
  });
  it("generates deterministic bounded chunks and all requested amenity classes", () => {
    const a = cityChunk(100, 60);
    expect(cityChunk(100, 60)).toEqual(a);
    expect(a.buildings.filter((b) => b.kind === "home")).toHaveLength(16);
    expect(a.buildings.map((b) => b.kind)).toEqual(
      expect.arrayContaining([
        "mall",
        "station",
        "school",
        "market",
        "industrial",
        "commercial",
      ]),
    );
    expect(nearbyChunks({ x: 24000, z: 14400 })).toHaveLength(9);
    expect(nearbyChunks({ x: 0, z: 0 })).toHaveLength(4);
    expect(() => nearbyChunks({ x: 0, z: 0 }, 100)).toThrow();
    expect(new Set(a.buildings.map((b) => b.id)).size).toBe(22);
  });
  it("gives all seven cities a valid road spawn and nearby hospital", () => {
    for (let i = 0; i < DISTRICTS.length; i++) {
      const p = districtSpawn(i);
      expect(cityRoad(p)).toBe(true);
      expect(cityWater(p)).toBe(false);
      expect(cityBounds(p)).toBe(false);
      expect(distance(nearestCityHospital(p), p)).toBeLessThan(50);
      const chunk = chunkAt(p);
      expect(chunk.x).toBeGreaterThanOrEqual(0);
      expect(chunk.z).toBeGreaterThanOrEqual(0);
    }
    expect(nearestCityHospital({ x: 0, z: 76 })).toEqual(HOSPITAL);
    expect(cityWater({ x: 240 + 15, z: 96 })).toBe(true);
    expect(cityWater({ x: 240, z: 96 })).toBe(false);
  });
  it("preserves the seven existing missions, profile boundary and campaign map edge", () => {
    expect(LEVELS).toHaveLength(1800);
    const s = new RescueSession(LEVELS[0]);
    expect(s.cityEnabled).toBe(false);
    s.car = { x: 0, z: -96, angle: Math.PI, speed: 15 };
    s.step(0.02, { ...emptyControls(), up: true });
    expect(s.collisions).toBe(1);
    expect(s.travelDistrict(1)).toBe(false);
  });
  it("lets free drive cross the original edge while keeping city building collision", () => {
    const s = free();
    s.car = { x: 0, z: 96, angle: 0, speed: 15 };
    s.step(0.02, { ...emptyControls(), up: true });
    expect(s.car.z).toBeGreaterThan(96);
    s.car = { x: 240 + 24, z: 18, angle: 0, speed: 15 };
    const z = s.car.z;
    s.step(0.02, { ...emptyControls(), up: true });
    expect(s.car.z).toBe(z);
  });
  it("travels using the same session and gives local optional calls, never campaign progress", () => {
    const s = free();
    expect(s.travelDistrict(6)).toBe(true);
    expect(s.mission.mode).toBe("free");
    expect(s.calls).toHaveLength(2);
    for (const call of s.calls) {
      expect(call.house).toBeGreaterThan(15);
      expect(distance(door(call.house), s.car)).toBeLessThan(150);
    }
    expect(distance(s.hospital, s.car)).toBeLessThan(50);
    expect(s.trace).toHaveLength(1);
    s.car.speed = 5;
    expect(s.travelDistrict(3)).toBe(false);
    s.car.speed = 0;
    s.paused = true;
    expect(s.travelDistrict(3)).toBe(false);
    s.paused = false;
    s.calls[0].status = "onboard";
    expect(s.travelDistrict(3)).toBe(false);
    expect(s.travelDistrict(-1)).toBe(false);
  });
  it("uses the existing rescue and hospital lifecycle for a procedural city address", () => {
    const s = free();
    s.travelDistrict(4);
    const d = door(s.current.house);
    s.car = { x: d.x, z: d.z - 3, angle: 0, speed: 0 };
    s.interact();
    s.person = { ...d, angle: 0 };
    s.interact();
    expect(s.stage).toBe("walking");
    expect(s.toggleDoor()).toBe(true);
    expect(s.enterExitBuilding()).toBe(true);
    s.interact();
    expect(s.stage).toBe("treating");
    for (let n = 0; n < 3; n++) {
      s.aid(n);
      for (let j = 0; j < 35; j++) s.step(0.02, emptyControls());
    }
    expect(s.stage).toBe("carrying");
    expect(s.enterExitBuilding()).toBe(true);
    s.person = { ...s.car };
    s.interact();
    expect(s.onboard).toHaveLength(1);
    s.car = { ...s.hospital, angle: 0, speed: 0 };
    s.interact();
    expect(s.delivered).toBe(1);
    expect(s.calls[0].status).toBe("delivered");
    expect(s.result).toBeNull();
  });
});

describe("building guard and interior rescue extensions", () => {
  it("requires an open nearby door and refuses driving, paused and distant interactions", () => {
    const s = free();
    s.travelDistrict(4);
    expect(s.toggleDoor()).toBe(false);
    expect(s.enterExitBuilding()).toBe(false);
    s.interact();
    s.person = { x: 0, z: 0, angle: 0 };
    expect(s.toggleDoor()).toBe(false);
    s.person = { ...door(s.current.house), angle: 0 };
    expect(s.enterExitBuilding()).toBe(false);
    expect(s.toggleDoor()).toBe(true);
    expect(s.openDoors.has(`home-${s.current.house}`)).toBe(true);
    expect(s.toggleDoor()).toBe(true);
    expect(s.enterExitBuilding()).toBe(false);
    s.toggleDoor();
    s.paused = true;
    expect(s.enterExitBuilding()).toBe(false);
    s.paused = false;
    expect(s.enterExitBuilding()).toBe(true);
    expect(s.toggleDoor()).toBe(false);
    expect(s.travelDistrict(1)).toBe(false);
  });
  it("contains walking inside the room and never loads a patient through its wall", () => {
    const s = free();
    s.travelDistrict(4);
    s.interact();
    s.person = { ...door(s.current.house), angle: 0 };
    s.toggleDoor();
    s.enterExitBuilding();
    const b = s.inside!;
    s.person = { x: b.x + b.width / 2 - 0.7, z: b.z, angle: 0 };
    for (let i = 0; i < 150; i++)
      s.step(0.02, { ...emptyControls(), right: true });
    expect(s.person.x).toBeLessThan(b.x + b.width / 2 - 0.5);
    s.car = { ...s.person, angle: 0, speed: 0 };
    s.interact();
    expect(s.stage).not.toBe("driving");
    expect(s.onboard).toHaveLength(0);
  });
  it("supports entering and closing a market door through the same interaction system", () => {
    const s = free();
    s.travelDistrict(4);
    s.interact();
    const p = chunkAt(s.person),
      b = cityChunk(p.x, p.z).buildings.find((b) => b.kind === "market")!;
    s.person = { x: b.x, z: b.z + b.depth / 2 + 1, angle: 0 };
    expect(s.nearbyBuilding?.kind).toBe("market");
    s.toggleDoor();
    expect(s.enterExitBuilding()).toBe(true);
    expect(s.inside?.kind).toBe("market");
    expect(s.enterExitBuilding()).toBe(true);
    expect(s.toggleDoor()).toBe(true);
    expect(s.openDoors.has(b.id)).toBe(false);
  });
  it("assigns actual injury conditions and priorities without altering old campaign starts", () => {
    expect(new RescueSession(LEVELS[0]).current.condition).toBe(100);
    const s = free();
    s.travelDistrict(3);
    expect(s.calls.map((c) => c.priority)).toEqual([2, 1]);
    expect(s.current.injury).toBe("fracture");
    expect(s.calls[1].injury).toBe("smoke inhalation");
    const a = s.calls[0].condition,
      b = s.calls[1].condition;
    for (let i = 0; i < 50; i++) s.step(0.02, emptyControls());
    expect(s.calls[0].condition).toBe(a);
    expect(s.calls[1].condition).toBe(b); // Free drive preserves its original no-decay rule.
  });
});

import * as Three from "three";
import { CityScenery } from "./cityScene";
it("bounds streamed residency across travel and releases scene resources", () => {
  const root = new Three.Scene(),
    scenery = new CityScenery(root),
    geometries = new Set<Three.BufferGeometry>();
  for (let pass = 0; pass < 3; pass++)
    for (let id = 0; id < 7; id++) {
      scenery.update(districtSpawn(id));
      expect(scenery.residentChunks).toBeLessThanOrEqual(9);
      expect(scenery.residentBuildings).toBeLessThanOrEqual(207);
      expect(scenery.root.children.length).toBeLessThanOrEqual(11);
      scenery.root.traverse((o) => {
        if (o instanceof Three.Mesh) geometries.add(o.geometry);
      });
    }
  expect(geometries.size).toBe(1);
  scenery.dispose();
  expect(root.children).toHaveLength(0);
});

it("provides exactly seven global hospitals and a bounded connected road graph", () => {
  expect(DISTRICTS).toHaveLength(7);
  expect(CITY_HOSPITALS).toHaveLength(7);
  for (const h of CITY_HOSPITALS) {
    const c = chunkAt(h);
    expect(
      c.x === 0 && c.z === 0
        ? 1
        : cityChunk(c.x, c.z).buildings.filter((b) => b.kind === "hospital")
            .length,
    ).toBe(1);
  }
  const from = homeDoor(899999),
    to = nearestCityHospital(from),
    route = cityRoute(from, to);
  expect(route).toHaveLength(6);
  expect(route[0]).toEqual(from);
  expect(route[5]).toEqual(to);
  for (let i = 1; i < route.length; i++)
    expect(route[i].x === route[i - 1].x || route[i].z === route[i - 1].z).toBe(
      true,
    );
});
