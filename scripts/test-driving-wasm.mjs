import createRewards from "../frontend/public/wasm/driving.js";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const e = await createRewards({
  wasmBinary: await readFile(
    new URL("../frontend/public/wasm/driving.wasm", import.meta.url),
  ),
});
const data = {
  mode: "campaign",
  level: 1,
  delivered: 1,
  required: 1,
  collisions: 0,
  elapsed: 100,
  limit: 360,
  condition: 100,
  completedBefore: false,
};
const grade = (d) => JSON.parse(e.evaluateDrivingResult(JSON.stringify(d)));
assert.deepEqual(grade(data), { success: true, stars: 3, coins: 1000 });
assert.equal(grade({ ...data, completedBefore: true }).coins, 0);
for (const mode of ["custom", "training", "free"])
  assert.equal(grade({ ...data, mode }).coins, 0);
for (const patch of [{ delivered: 0 }, { elapsed: 361 }, { condition: 0 }]) {
  assert.equal(grade({ ...data, ...patch }).success, false);
  assert.equal(grade({ ...data, ...patch }).coins, 0);
}
assert.equal(grade({ ...data, collisions: 8, elapsed: 350 }).stars, 1);
assert.ok(JSON.parse(e.evaluateDrivingResult("{broken")).error);
assert.ok(grade({ ...data, level: 99 }).error);
assert.deepEqual(JSON.parse(e.purchaseDrivingVehicle(1, 2000, 2, false)), {
  approved: true,
  remaining: 500,
});
for (const args of [
  [1, 500, 2, false],
  [1, 2000, 1, false],
  [1, 2000, 2, true],
  [99, 2000, 2, false],
])
  assert.ok(JSON.parse(e.purchaseDrivingVehicle(...args)).error);
let coins = 0;
for (let level = 1; level <= 7; level++)
  coins += grade({ ...data, level }).coins;
assert.equal(coins, 7000);
console.log(
  "Driving WASM: actual C++ rewards, first-clear-only coins, all modes, ratings and shop validation passed.",
);

// Exercise the production compatibility adapter with the actual shipped native module.
// Transpile existing TS files in memory; no duplicated policy implementation in this test.
const { default: ts } =
  await import("../frontend/node_modules/typescript/lib/typescript.js");
const encode = (source) =>
  "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const modelJS = ts.transpileModule(
  await readFile(
    new URL("../frontend/src/driving/model.ts", import.meta.url),
    "utf8",
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const adapterTS = (
  await readFile(
    new URL("../frontend/src/driving/rewards.ts", import.meta.url),
    "utf8",
  )
).replace('"./model"', JSON.stringify(encode(modelJS)));
const { campaignPolicy } = await import(
  encode(
    ts.transpileModule(adapterTS, {
      compilerOptions: {
        module: ts.ModuleKind.ES2022,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
  )
);
const expanded = campaignPolicy(e),
  expandedGrade = (d) =>
    JSON.parse(expanded.evaluateDrivingResult(JSON.stringify(d)));
let treasury = 0;
for (let level = 1; level <= 1800; level++) {
  assert.equal(expandedGrade({ ...data, level }).coins, 1000);
  assert.equal(
    expandedGrade({ ...data, level, completedBefore: true }).coins,
    0,
  );
  treasury += expandedGrade({ ...data, level }).coins;
}
assert.equal(treasury, 1800000);
assert.ok(expandedGrade({ ...data, level: 1801 }).error);
assert.ok(expandedGrade({ ...data, level: 0 }).error);
assert.equal(
  expandedGrade({ ...data, level: 1800, condition: 0 }).success,
  false,
);
assert.equal(expandedGrade({ ...data, level: 1800, mode: "custom" }).coins, 0);
assert.equal(
  JSON.parse(expanded.purchaseDrivingVehicle(3, 1800000, 1800, false))
    .remaining,
  1796000,
);
assert.ok(
  JSON.parse(expanded.purchaseDrivingVehicle(3, 1800001, 900, false)).error,
);
assert.ok(
  JSON.parse(expanded.purchaseDrivingVehicle(3, 900000, 2, false)).error,
);
console.log(
  "Expanded campaign adapter + actual C++ WASM: all 1800 first clears/replays, last-level grading and large-wallet purchases passed.",
);
