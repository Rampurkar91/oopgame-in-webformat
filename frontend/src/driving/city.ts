import { HOMES, type Point } from "./model";

/** Addressable homes, not resident meshes. Chunk (0,0) is the original neighbourhood. */
export const CITY = Object.freeze({
  columns: 250,
  rows: 125,
  chunkSize: 240,
  homesPerChunk: 16,
  homes: 500_000,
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
  {
    name: "Thane Creek",
    character: "Creek bridges, factories and hospitals",
    color: 0xa7baba,
  },
  {
    name: "Navi Mumbai",
    character: "Planned avenues and mixed-use districts",
    color: 0xbdc5b8,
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
  const c = chunkAt(p);
  return (
    Math.min(2, Math.max(0, Math.floor((c.z * 3) / CITY.rows))) * 3 +
    Math.min(2, Math.max(0, Math.floor((c.x * 3) / CITY.columns)))
  );
}
export function districtSpawn(id: number): Point {
  if (!Number.isInteger(id) || id < 0 || id >= DISTRICTS.length)
    throw new Error("Unknown district");
  if (id === 0) return { x: 0, z: 76 };
  return {
    x: Math.floor((((id % 3) + 0.5) * CITY.columns) / 3) * 240,
    z: Math.floor(((Math.floor(id / 3) + 0.5) * CITY.rows) / 3) * 240 + 76,
  };
}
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
    ["hospital", -28, 43, 22, 16, 10],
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
  const c = chunkAt(p);
  return {
    x: Math.max(0, Math.min(CITY.columns - 1, c.x)) * 240 - 28,
    z: Math.max(0, Math.min(CITY.rows - 1, c.z)) * 240 + 57,
  };
}

export function buildingDoor(b: CityBuilding): Point {
  return b.home !== undefined
    ? homeDoor(b.home)
    : { x: b.x, z: b.z + b.depth / 2 + 1 };
}
