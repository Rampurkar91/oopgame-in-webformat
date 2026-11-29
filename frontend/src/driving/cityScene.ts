import * as T from "three";
import {
  chunkAt,
  nearbyChunks,
  DISTRICTS,
  homeDoor,
  type CityBuilding,
  type CityChunk,
} from "./city";
import type { Point } from "./model";

/** Streamed addition to RescueScene, not a separate renderer/game. Shares GPU resources. */
export class CityScenery {
  readonly root = new T.Group();
  private chunks = new Map<string, T.Group>();
  private geometry = new T.BoxGeometry(1, 1, 1);
  private material = new T.MeshStandardMaterial({
    vertexColors: false,
    roughness: 0.85,
  });
  private last = "";
  private room = new T.Group();
  private indoorPatient = new T.Group();
  residentBuildings = 0;
  residentChunks = 0;
  private matrix = new T.Object3D();
  constructor(parent: T.Scene) {
    parent.add(this.root);
    this.root.add(this.room, this.indoorPatient);
    this.batch(this.indoorPatient, [
      { x: 0, y: 0.75, z: -1, w: 0.65, h: 0.35, d: 1.6, color: 0xe9a86a },
      { x: 0, y: 0.8, z: -2, w: 0.45, h: 0.45, d: 0.45, color: 0xdcae87 },
    ]);
  }
  private batch(
    parent: T.Group,
    boxes: {
      x: number;
      y: number;
      z: number;
      w: number;
      h: number;
      d: number;
      color: number;
      rotation?: number;
    }[],
  ) {
    if (!boxes.length) return;
    const mesh = new T.InstancedMesh(
      this.geometry,
      this.material,
      boxes.length,
    );
    boxes.forEach((b, i) => {
      this.matrix.position.set(b.x, b.y, b.z);
      this.matrix.scale.set(b.w, b.h, b.d);
      this.matrix.rotation.y = b.rotation ?? 0;
      this.matrix.updateMatrix();
      mesh.setMatrixAt(i, this.matrix.matrix);
      mesh.setColorAt(i, new T.Color(b.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  private create(
    chunk: CityChunk,
    inside: CityBuilding | null,
    openDoors: ReadonlySet<string>,
  ) {
    const group = new T.Group(),
      cx = chunk.x * 240,
      cz = chunk.z * 240;
    // Avoid drawing over the existing neighbourhood; only fill its outer connecting avenues.
    const boxes: {
      x: number;
      y: number;
      z: number;
      w: number;
      h: number;
      d: number;
      color: number;
      rotation?: number;
    }[] = [{ x: cx, y: -0.34, z: cz, w: 240, h: 0.3, d: 240, color: 0x86a987 }];
    for (const axis of [0, 1])
      for (const r of [-120, -60, 0, 60, 120]) {
        if (chunk.x === 0 && chunk.z === 0 && Math.abs(r) < 100) {
          for (const end of [-110.5, 110.5])
            boxes.push({
              x: axis ? r : end,
              y: 0.04,
              z: axis ? end : r,
              w: axis ? 12 : 19,
              h: 0.1,
              d: axis ? 19 : 12,
              color: 0x3d4c4a,
            });
          continue;
        }
        boxes.push({
          x: axis ? cx + r : cx,
          y: 0.04,
          z: axis ? cz : cz + r,
          w: axis ? 12 : 240,
          h: 0.1,
          d: axis ? 240 : 12,
          color: 0x3d4c4a,
        });
        // Lane markers are bounded per chunk, instanced with the roads.
        for (let n = -108; n <= 108; n += 18)
          boxes.push({
            x: axis ? cx + r : cx + n,
            y: 0.102,
            z: axis ? cz + n : cz + r,
            w: axis ? 0.15 : 4,
            h: 0.015,
            d: axis ? 4 : 0.15,
            color: 0xf2db94,
          });
      }
    if (cx !== 0 || cz !== 0) {
      boxes.push({
        x: cx,
        y: 0.1,
        z: cz + 96,
        w: 48,
        h: 0.15,
        d: 16,
        color: 0x3b91b2,
      });
      boxes.push({
        x: cx,
        y: 0.26,
        z: cz + 96,
        w: 13,
        h: 0.35,
        d: 20,
        color: 0x6d7678,
      });
      for (const x of [-7, 7])
        boxes.push({
          x: cx + x,
          y: 0.9,
          z: cz + 96,
          w: 0.2,
          h: 1.2,
          d: 20,
          color: 0xd2d9d0,
        });
      for (const b of chunk.buildings) {
        if (b.id === inside?.id) continue;
        const color =
          b.kind === "home"
            ? DISTRICTS[chunk.district].color
            : b.kind === "hospital"
              ? 0xf5efe0
              : b.kind === "industrial"
                ? 0x8d9d9e
                : 0xccb390;
        boxes.push({
          x: b.x,
          y: b.height / 2,
          z: b.z,
          w: b.width,
          h: b.height,
          d: b.depth,
          color,
        });
        boxes.push({
          x: b.x,
          y: b.height + 0.2,
          z: b.z,
          w: b.width + 0.4,
          h: 0.4,
          d: b.depth + 0.4,
          color: 0x4f7471,
        });
        // Street-facing windows and independent door state, shared with the session guards.
        for (const dx of [-2.8, 2.8])
          boxes.push({
            x: b.x + dx,
            y: 2.6,
            z:
              b.z +
              (b.kind === "home" ? Math.sign(homeDoor(b.home!).z - b.z) : 1) *
                (b.depth / 2 + 0.04),
            w: 1.8,
            h: 1.4,
            d: 0.1,
            color: 0x77adb4,
          });
        boxes.push({
          x: b.x,
          y: 1.4,
          z:
            b.z +
            (b.kind === "home" ? Math.sign(homeDoor(b.home!).z - b.z) : 1) *
              (b.depth / 2 + 0.06),
          w: 1.5,
          h: 2.8,
          d: 0.12,
          color: 0x244e59,
          rotation: openDoors.has(b.id) ? -1.3 : 0,
        });
        if (b.kind === "hospital") {
          boxes.push(
            {
              x: b.x,
              y: 8,
              z: b.z + 8.1,
              w: 4,
              h: 0.8,
              d: 0.2,
              color: 0xf04452,
            },
            {
              x: b.x,
              y: 8,
              z: b.z + 8.2,
              w: 0.8,
              h: 4,
              d: 0.2,
              color: 0xf04452,
            },
          );
        }
        if (b.kind === "station")
          for (const x of [-3, 3])
            boxes.push({
              x: b.x + x,
              y: 0.15,
              z: b.z + 15,
              w: 0.25,
              h: 0.2,
              d: 45,
              color: 0x454d53,
            });
        if (b.kind === "market")
          boxes.push({
            x: b.x,
            y: 3,
            z: b.z + 11,
            w: 14,
            h: 0.25,
            d: 4,
            color: 0xe3a850,
          });
      }
    }
    this.batch(group, boxes);
    this.root.add(group);
    return group;
  }
  update(
    p: Point,
    inside: CityBuilding | null = null,
    openDoors: ReadonlySet<string> = new Set(),
    revision = 0,
    showPatient = false,
  ) {
    this.indoorPatient.visible = !!inside && showPatient;
    if (inside) this.indoorPatient.position.set(inside.x, 0, inside.z);
    const c = chunkAt(p),
      key = `${c.x}:${c.z}|${revision}`;
    if (this.last === key) return;
    const changed = this.last.split("|")[1] !== String(revision);
    this.last = key;
    const wanted = nearbyChunks(p),
      ids = new Set(wanted.map((c) => c.key));
    for (const [id, g] of this.chunks)
      if (!ids.has(id) || changed) {
        this.root.remove(g);
        g.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
        });
        this.chunks.delete(id);
      }
    for (const chunk of wanted)
      if (!this.chunks.has(chunk.key))
        this.chunks.set(chunk.key, this.create(chunk, inside, openDoors));
    this.room.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
    });
    this.room.clear();
    this.room.visible = !!inside;
    if (inside) {
      const { x, z, width: w, depth: d, kind } = inside;
      // Open-roof cutaway room, with a bed at the patient anchor and furniture appropriate to use.
      this.batch(this.room, [
        { x, y: 0.08, z, w, h: 0.15, d, color: 0xe5ddc7 },
        { x: x - w / 2 + 0.1, y: 0.65, z, w: 0.2, h: 1.3, d, color: 0xdbcbb7 },
        { x: x + w / 2 - 0.1, y: 0.65, z, w: 0.2, h: 1.3, d, color: 0xdbcbb7 },
        { x, y: 0.65, z: z - d / 2 + 0.1, w, h: 1.3, d: 0.2, color: 0xdbcbb7 },
        { x, y: 0.65, z: z + d / 2 - 0.1, w, h: 1.3, d: 0.2, color: 0xdbcbb7 },
        { x, y: 0.4, z: z - 1, w: 1.2, h: 0.5, d: 3.3, color: 0xf1eee4 },
        {
          x: x + w / 2 - 1.5,
          y: 0.8,
          z: z - d / 2 + 1.5,
          w: 2,
          h: 1.5,
          d: 2,
          color: kind === "home" ? 0x7a9f91 : 0xb79a70,
        },
        {
          x: x - w / 2 + 1.3,
          y: 0.55,
          z: z + 1,
          w: 1.6,
          h: 1.1,
          d: 3,
          color: kind === "home" ? 0x73959a : 0x88765a,
        },
      ]);
    }
    this.residentChunks = this.chunks.size;
    this.residentBuildings = wanted.reduce(
      (n, c) => n + (c.x || c.z ? c.buildings.length : 16),
      0,
    );
  }

  dispose() {
    this.root.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
    });
    this.chunks.clear();
    this.root.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}
