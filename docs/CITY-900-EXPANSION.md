# Latest follow-up: simpler city campaigns and 1,800 levels

The 900-shift increment below is historical. Current changes:

- Campaign count is **1,800**, grouped into nine 200-level stages. Definitions 8–1,800 rotate among all seven city areas using their actual global home addresses and nearby hospital. Levels 1–7 are unchanged.
- Added missions spawn at the relevant city hospital approach, with patients within 200 world units. Traffic loops and the timed fallen-tree closure are translated to that mission area. Roads and chunk streaming use the same existing renderer and session as Free Drive.
- Larger map access is now integrated into campaign gameplay, not only exploration. The existing 900,000-home city dimensions are retained; this follow-up does not claim a further increase in address count or geographic fidelity.
- New mission budgets are `600 + patientCount * 180` seconds; generated campaign patients start at 100 condition and use the original decay multiplier. The closure is delayed to 90 seconds. This is a more forgiving preset, not a claim of physical-device usability validation.
- For added campaigns: stop/E exits the ambulance; E near the selected patient's doorway opens and enters; E helps; the original three aid buttons remain; E while carrying indoors takes the patient outside; E near the vehicle loads. Manual F/G controls still work. A short on-screen checklist explains the sequence. Free-drive controls are unchanged.
- Campaign atlas travel is disabled in the UI and simulation: players must drive to complete the mission. Free-drive atlas travel remains available.
- Old profile keys/schema remain. Completed levels 1–900 are preserved, level 901 unlocks after 900, and balances/records now support all 1,800 first clears (1,800,000 gross coins). The existing native-policy compatibility adapter scales its validated campaign/treasury limits; native binaries are unchanged.
- Generated missions reuse existing mechanics and repeated procedural city blocks; these are not 1,800 individually authored maps or new disaster types. No online co-op, specialist vehicles or achievements are claimed.

Validation: **1,831 unit tests passed**, including arranged rescue lifecycles for all 1,800 levels and city placement, event locality, E-key flow, save/unlock compatibility. **All eight existing browser tests passed**, updated to start level 1,800. A **ninth new browser test also passed**: real keyboard movement in City Response 9, locked campaign atlas, E-to-enter/help, ordered aid and E-to-exit carrying. The production build and both actual WASM integration suites passed. The tests are not 1,800 manually driven route/time proofs; the existing non-fatal graphics chunk-size warning remains.

Modified existing files: `model.ts` (mission city metadata/shared origin helper/generation/save limits), `city.ts` (reuse shared city start/dimensions), `session.ts` (campaign initialization/translated traffic and closure/simpler guarded interactions), `scene.ts` (translated closure geometry), `DriveApp.tsx` (updated totals/city labels), `GameScreen.tsx` and `drive.css` (checklist and locked travel), existing tests and this documentation. No replacement game or new backend was introduced.

---

# Existing-game expansion: 9 lakh homes and 900 shifts

## Implemented

- **900,000 deterministic residential addresses:** 375 × 150 chunks × 16 homes. Only nearby chunks are instantiated, using the existing streamed Three.js extension. Original home IDs 0–15 and their coordinates remain unchanged. Address capacity is not a claim of 900,000 simultaneous active interiors, patients or meshes.
- **Seven city areas:** Colaba Harbour, Dadar Junction, Bandra West, Kurla Works, Powai Lakes, Andheri Centre and Borivali Green. These are fictional Mumbai-inspired areas arranged in contiguous bands, not a geographically accurate map.
- **Exactly seven hospitals globally:** one per city, retaining the original hospital. Generic chunks no longer create a hospital each. Nearby streaming loads the matching hospital building; the original detailed hospital remains in the origin neighbourhood. Free-drive hospital handover chooses the nearest of the seven actual hospital positions. Travel between distant parts of the city may therefore require a long drive.
- **Road graph overview:** the atlas shows the seven connected city/hospital nodes. The existing minimap adds a bounded orthogonal road-corridor polyline towards the selected call or hospital. It is not obstacle-aware shortest-path planning: tree closures, water, and the short driveway approach still need player judgement. It does not enumerate millions of graph nodes in memory.
- **900 playable campaign definitions:** the first seven are retained exactly. Levels 8–900 are generated combinations of patient count, house selection, time budget, traffic, closure, night and rain within the **existing neighbourhood and mission mechanics**. These are not 900 unique hand-authored maps or 900 different disaster types. The large city is available through existing Free Drive, not yet through geographically distributed campaign missions.
- **Nine difficulty stages:** 100 levels per stage; later generated stages increase call counts and introduce existing hazards/conditions. Existing authored levels 1–7 retain their original special configurations.
- **Progression and performance:** twelve level cards per page, jump to current unlock, sequential completion, saved ratings/times, maximum 900,000 cumulative first-clear earnings. Replays still grant no additional coins. The v1 localStorage key/schema is compatible with old saves; saved levels up to 900 and larger balances now survive reload.

## Native reward-policy compatibility

The existing compiled C++ module has a seven-level ID range and 7,000-coin wallet bound. Its grading math is level-independent and its largest vehicle price is 4,000. Rather than modify source without shipping matching compiled assets, `rewards.ts` explicitly adapts the production interface:

1. Validate the campaign ID in 1–900, then pass a supported ID to the native generic grader. Actual delivery, time, collision, condition, mode and completion-ledger inputs still go through the native grade unchanged.
2. Validate a wallet up to 900,000, isolate at most 7,000 as spendable funds and retain the remainder as reserve. Call the native purchase validator with the capped unlock gate and wallet. Add the untouched reserve only after a native approval.

The C++ module remains responsible for star calculation, successful-result rewards, duplicate first-clear policy input and purchase pricing/approval. Campaign IDs, completion records and the treasury are browser-managed metadata, as before. The native binary alone does **not** claim a new 900-level ABI. This is local single-player validation, not secure anti-cheat. Tests exercise this exact adapter against the real compiled WASM for all 900 first clears and repeats, including high-wallet purchases and invalid bounds.

## Modified files

- `model.ts`: generated campaign extension, stage metadata, expanded save/unlock/balance bounds.
- `DriveApp.tsx`: 12-card pagination, current-level jump, updated completion/star totals, reuses original cards/start/finish/garage.
- `rewards.ts`: explicit existing-native-ABI adapter described above, with bounds validation.
- `city.ts`: 900,000 address capacity, seven city bands/spawns, seven hospital positions and bounded road-corridor helper.
- `GameScreen.tsx`: network diagram and route overlay inside the existing atlas/minimap.
- `drive.css`: scoped pagination/atlas styling.
- Existing tests updated for expanded counts; `campaign.test.ts` adds save/catalog regression checks; `test-driving-wasm.mjs` tests the production adapter against the real native module.

No original C++ classes or game source files were removed. No new framework, standalone game, server or database was introduced. All previous city/interior functionality is retained.

## Run

```bash
cd frontend
npm ci
npm run dev
```

**Levels**: browse pages 1–12 through 889–900; locked levels unlock sequentially. **Play → Start free drive → City atlas**: explore the seven areas; hospital icon is the nearest real hospital, not a per-chunk duplicate. Existing WASD/arrows, brake, siren, F/G doors/interiors and E rescue controls remain.

## Verification

- **928 unit tests passed**, including one arranged-state rescue lifecycle for each of the 900 mission definitions. These isolate simulation transitions; they are not 900 manually driven playthroughs or a complete route/time solvability proof.
- **8 browser tests passed**: prior controls/garage/sharing/mobile/rescue/interior tests plus pagination, restoring unlocks through 899 and starting level 900 with a real WebGL canvas.
- Original and driving real WASM integration suites passed; expanded production adapter verified for 900 first clears, all corresponding replay rewards, last-level failure/custom handling and large-wallet purchases.
- Production TypeScript/Vite build passed. Existing non-fatal graphics chunk-size warning remains.

## Still not implemented

Online multiplayer, specialist emergency vehicles, the expanded multi-disaster system, achievements, city-scale timed campaign missions and load testing on physical devices remain separate work. No public deployment is claimed.
