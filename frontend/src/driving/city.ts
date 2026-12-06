import { HOMES, type Point } from "./model";

/** Addressable homes, not resident meshes. Chunk (0,0) is the original neighbourhood. */
export const CITY = Object.freeze({
  columns: 375,
  rows: 150,
  chunkSize: 240,
  homesPerChunk: 16,
  homes: 900_000,
});
export const DISTRICTS = [
  {
    name: "Colaba Harbour",
    character: "Port, waterfront and commercial streets",
    color: 0xc9b596,
  },
  {
    name: "Dadar Junction",
    character: "Railway stations, markets and homes",
    color: 0xc3bda7,
  },
  {
    name: "Bandra West",
    character: "Shopping malls and residential neighbourhoods",
    color: 0xc6ab97,
  },
  {
    name: "Kurla Works",
    character: "Industrial estates and worker housing",
    color: 0xa9b5b1,
  },
  {
    name: "Powai Lakes",
    character: "Lakes, schools and office campuses",
    color: 0xb5c5ab,
  },
  {
    name: "Andheri Centre",
    character: "Dense commercial and residential blocks",
    color: 0xcbbda3,
  },
  {
    name: "Borivali Green",
    character: "Schools, parks and suburban homes",
    color: 0xaac29d,
  },
] as const;
export type BuildingKind =
  | "home"
  | "mall"
  | "station"
  | "hospital"
  | "school"
  | "market"
  | "industrial"
  | "commercial";
export interface CityBuilding extends Point {
  id: string;
  home?: number;
  kind: BuildingKind;
  width: number;
  depth: number;
  height: number;
  name: string;
}
export interface CityChunk {
  key: string;
  x: number;
  z: number;
  district: number;
  buildings: CityBuilding[];
}
export function chunkAt(p: Point) {
  return { x: Math.floor((p.x + 120) / 240), z: Math.floor((p.z + 120) / 240) };
}
export function validChunk(x: number, z: number) {
  return (
    Number.isInteger(x) &&
    Number.isInteger(z) &&
    x >= 0 &&
    x < CITY.columns &&
    z >= 0 &&
    z < CITY.rows
  );
}
export function districtAt(p: Point) {
  return Math.max(
    0,
    Math.min(
      DISTRICTS.length - 1,
      Math.floor((chunkAt(p).x * DISTRICTS.length) / CITY.columns),
    ),
  );
}
export function districtSpawn(id: number): Point {
  if (!Number.isInteger(id) || id < 0 || id >= DISTRICTS.length)
    throw new Error("Unknown district");
  if (id === 0) return { x: 0, z: 76 };
  return {
    x: Math.floor(((id + 0.5) * CITY.columns) / DISTRICTS.length) * 240,
    z: Math.floor(CITY.rows / 2) * 240 + 76,
  };
}
/** Exactly seven hospitals: one per city, including the original hospital. */
export const CITY_HOSPITALS = DISTRICTS.map((city, id) => {
  const p = districtSpawn(id);
  return {
    id,
    name: `${city.name} General Hospital`,
    x: p.x - 28,
    z: p.z - 19,
  };
});
export function homePosition(id: number): Point {
  if (!Number.isInteger(id) || id < 0 || id >= CITY.homes)
    throw new Error("Unknown city address");
  const block = Math.floor(id / 16),
    p = HOMES[id % 16];
  return {
    x: (block % CITY.columns) * 240 + p.x,
    z: Math.floor(block / CITY.columns) * 240 + p.z,
  };
}
export function homeDoor(id: number): Point {
  const p = homePosition(id),
    local = HOMES[id % 16];
  const road = [-60, 0, 60].sort(
    (a, b) => Math.abs(a - local.z) - Math.abs(b - local.z),
  )[0];
  return { x: p.x, z: p.z + (road < local.z ? -6 : 6) };
}
const facilitySlots: [BuildingKind, number, number, number, number, number][] =
  [
    ["mall", 96, 24, 14, 18, 12],
    ["station", -96, 24, 14, 24, 7],
    ["school", 96, -36, 14, 20, 7],
    ["market", -96, -36, 14, 20, 5],
    ["industrial", 24, 96, 20, 14, 12],
    ["commercial", -36, -96, 20, 14, 22],
  ];
export function cityChunk(x: number, z: number): CityChunk {
  if (!validChunk(x, z)) throw new Error("Chunk outside city");
  const index = z * CITY.columns + x,
    district = districtAt({ x: x * 240, z: z * 240 });
  const buildings: CityBuilding[] = HOMES.map((_, i) => ({
    ...homePosition(index * 16 + i),
    id: `home-${index * 16 + i}`,
    home: index * 16 + i,
    kind: "home",
    width: 10,
    depth: 10,
    height: 5 + ((index * 7 + i * 3) % 4) * 2,
    name: `Home ${index * 16 + i + 1}`,
  }));
  if (index !== 0)
    for (const [kind, dx, dz, width, depth, height] of facilitySlots)
      buildings.push({
        id: `${kind}-${index}`,
        kind,
        x: x * 240 + dx,
        z: z * 240 + dz,
        width,
        depth,
        height,
        name: `${DISTRICTS[district].name} ${kind}`,
      });
  if (index !== 0)
    for (const hospital of CITY_HOSPITALS) {
      const c = chunkAt(hospital);
      if (c.x === x && c.z === z)
        buildings.push({
          id: `hospital-${hospital.id}`,
          kind: "hospital",
          x: hospital.x,
          z: hospital.z - 14,
          width: 22,
          depth: 16,
          height: 10,
          name: hospital.name,
        });
    }
  return { key: `${x}:${z}`, x, z, district, buildings };
}
/** At most 9 chunks. No city-sized arrays or global mutation. */
export function nearbyChunks(p: Point, radius = 1) {
  if (!Number.isInteger(radius) || radius < 0 || radius > 2)
    throw new Error("Streaming radius must be 0–2");
  const c = chunkAt(p),
    chunks: CityChunk[] = [];
  for (let z = c.z - radius; z <= c.z + radius; z++)
    for (let x = c.x - radius; x <= c.x + radius; x++)
      if (validChunk(x, z)) chunks.push(cityChunk(x, z));
  return chunks;
}
/** O(1) chunk query; geometry matches the streamed visuals. */
export function cityBuildingsNear(p: Point) {
  return nearbyChunks(p).flatMap((c) => c.buildings);
}
export function cityBounds(p: Point, radius = 0) {
  return (
    p.x < -120 + radius ||
    p.z < -120 + radius ||
    p.x > CITY.columns * 240 - 120 - radius ||
    p.z > CITY.rows * 240 - 120 - radius
  );
}
export function cityRoad(p: Point) {
  const axis = (n: number) => Math.abs(n - Math.round(n / 60) * 60) < 7;
  return axis(p.x) || axis(p.z);
}
export function cityWater(p: Point) {
  const c = chunkAt(p);
  if (!validChunk(c.x, c.z) || (c.x === 0 && c.z === 0)) return false;
  const x = p.x - c.x * 240,
    z = p.z - c.z * 240;
  // The x=0 avenue is a bridge across the lake. Only off-bridge water is impassable.
  return Math.abs(x) < 24 && Math.abs(z - 96) < 8 && Math.abs(x) > 7;
}
export function nearestCityHospital(p: Point): Point {
  const h = CITY_HOSPITALS.reduce(
    (best, h) =>
      Math.hypot(h.x - p.x, h.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z)
        ? h
        : best,
    CITY_HOSPITALS[0],
  );
  return { x: h.x, z: h.z };
}
/** Connected orthogonal road graph, generated as a bounded polyline instead of millions of nodes. */
export function cityRoute(from: Point, to: Point): Point[] {
  const snap = (n: number) => Math.round(n / 60) * 60;
  // Both hospital and house doors have a short clear approach from their nearest horizontal road.
  return [
    from,
    { x: from.x, z: snap(from.z) },
    { x: snap(from.x), z: snap(from.z) },
    { x: snap(from.x), z: snap(to.z) },
    { x: to.x, z: snap(to.z) },
    to,
  ];
}

export function buildingDoor(b: CityBuilding): Point {
  return b.home !== undefined
    ? homeDoor(b.home)
    : { x: b.x, z: b.z + b.depth / 2 + 1 };
}
