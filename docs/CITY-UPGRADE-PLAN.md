> **Subsequent update:** See [CITY-900-EXPANSION.md](CITY-900-EXPANSION.md) for the new 900-level / seven-city / seven-hospital / 900,000-home configuration. Counts in the implementation log below record the earlier increment.

# Existing-game upgrade plan and integration map

## Repository analysis (2026-11-17)

This is the existing Rampurkar91/oopgame-in-webformat checkout, not a replacement project. The default entry is `frontend/src/main.tsx` → `frontend/src/driving/DriveApp.tsx`. The active game already uses React 19 / TypeScript / Three.js with a small independent C++17 rewards module compiled with Emscripten. This upgrade will retain that architecture and existing UI.

- `model.ts`: 16 home positions, seven missions, four ambulance variants, profile schema, local storage and RD1 challenges.
- `session.ts`: RescueSession class; kinematic driving, collision checks, traffic yielding, timed fallen tree, patient state, ordered aid, stretcher carrying, hospital delivery, replay samples.
- `scene.ts`: RescueScene class; procedural Three.js city, houses and animated doors, vehicles, actors, weather, camera, graphics lifecycle.
- `GameScreen.tsx`: existing keyboard/touch controls, minimap, radio, aid/pause/fullscreen HUD.
- `DriveApp.tsx`: existing Play / Levels / Garage / friend menus, saves, C++ grading/purchases and results.
- `cpp-engine/include/core/DrivingRewards.hpp`, `src/driving-main.cpp`: reward/purchase validation; currently hard-coded seven-level and four-vehicle bounds.
- `App.tsx`, `components/CityMap.tsx`, `pages/MissionLevels.tsx`, `hooks/useGame.ts`, `services/engine.ts`, `types/engine.ts`: preserved classic command-centre implementation, currently unmounted.
- `cpp-engine`: preserved Game, GameManager, DisasterMap, Civilian/Person, Vehicle, Facility/Hospital/FireStation, RescueManager, ScoreManager, Dijkstra and scenario systems. These remain intact.
- Tests: native CTest; Node integration for both compiled WASM modules; Vitest session/model tests; six existing production-browser tests. CI builds and tests existing systems.

The current neighbourhood is bounded by collision checks at ±96. Its geometry and minimap are built directly from 16 HOMES. Doors animate during first aid but do not yet support independent opening, entering or interiors. There is no multiplayer backend. Adding a room-code UI without a server would not meet the multiplayer requirement.

## Ordered development phases

1. **Analysis and plan** — this document; baseline build and existing tests.
2. **City expansion** — extend RescueScene and RescueSession with a deterministic, chunk-addressed Mumbai-inspired world, spatial collision queries and bounded instanced rendering. Keep the original neighbourhood/campaign coordinates. Add free-drive district exploration using the existing mode/HUD. 500,000 is an addressable procedural-home target, not a claim that 500,000 meshes render simultaneously or that real Mumbai is geographically reproduced.
3. **Building interaction** — independent door states, proximity checks, enter/exit, reusable cutaway interiors, walk/carry collision rules. Preserve the original campaign doorstep rescue for backwards compatibility; integrate indoor rescues with new city calls.
4. **Patient system** — reuse Call and existing treatment/carry/onboard/delivery states; extend injuries, priorities and local hospital support rather than duplicate rescue logic.
5. **Vehicles** — extend VEHICLES and existing renderer/control logic with class-specific equipment; update C++ catalog and compiled WASM together. Boats need real water traversal rules, not just boat labels.
6. **Disasters** — extend existing timed event simulation with bounded deterministic multi-event incidents, actual hazard/equipment rules and visible feedback. Do not represent decorative effects as working response systems.
7. **900 levels** — preserve levels 1–7; generate later missions in nine stages, paginate the existing UI, migrate compatible saves, extend policy limits and tests. No 900-level claim until C++/WASM, save/unlock, UI and mission solvability checks agree.
8. **Online co-op** — required new server integrated through the existing session; authoritative room lifecycle and entity ownership, shared missions/hazards and rescue conflict handling; validated messages, limits and disconnect behaviour. Two independent clients must pass a real networked co-op test. Local RD1 challenge sharing is not multiplayer. Public play requires a reachable authorized backend deployment; no fake local-only online claim.
9. **Performance/graphics** — measure residency and draw calls, disposal after travel, graphics quality fallback; never allocate the entire home target as objects/meshes.
10. **Regression and delivery** — rerun existing unit/browser/native/WASM suites plus new tests; document modified/new files, run instructions, deployment needs and remaining work.

## Delivery discipline

Work is incremental. A phase is only complete when its behaviour and regressions are tested; unfinished phases remain explicitly identified. No framework/language swap, original-file deletion, save-key replacement or new standalone game is planned. Existing report/presentation deliverables are unrelated and must not be deleted or included in gameplay commits accidentally.

## Implemented in this increment

- Analysis complete; baseline verified before gameplay changes.
- City expansion integrated **in existing free drive**. All 500,000 home addresses are deterministic, including the original 16 in chunk (0,0). Nine named fictional districts are accessible through the in-game atlas or continuous driving. This is an abstract repeated-block city, not a geographical model or a claim of 500,000 simultaneously active households.
- `city.ts` provides pure chunk/address/district/amenity/road/water queries. `cityScene.ts` adds bounded instanced scenery to the **existing** RescueScene, with at most nine resident chunks, shared geometry/material and chunk eviction/disposal. It does not create another game or WebGL renderer.
- Houses, malls, stations, hospitals, schools, markets, industrial and commercial blocks have accessible reusable ground-floor cutaway rooms in city exploration. F toggles a nearby door; G enters/exits; touch buttons expose the same guards. No upper-floor or multi-room navigation is claimed. The seven old campaign rescues still work at their original doors.
- New city calls place a patient inside a home. Existing ordered aid, stretcher carrying, passenger capacity and hospital handover are reused. Injury/priority labels and initial condition differ; free drive intentionally retains no condition-decay penalties. New timed city campaigns / disaster-specific triage remain pending.
- Atlas travel is a clearly labelled free-drive convenience, not multiplayer or an automatic mission solution. It requires a stopped, empty vehicle and replaces optional calls with local ones. It resets the in-memory route trace to avoid a fake driven line across the entire city. Manual doors have bounded session-only state; no save-key/schema change was made.

### Outstanding phases — NOT implemented or advertised as complete

- Specialist fire/police/boat/heavy-rescue vehicles and their equipment.
- Fires, train crashes, earthquakes, collapses, floods, gas/industrial hazards and coexisting disaster objectives. Original traffic and fallen tree remain functional.
- 900 playable/progression-validated levels and achievements. The current campaign remains seven levels, with the original first-clear reward policy.
- Actual online co-op, authoritative server, room codes and a public backend. RD1 remains asynchronous challenge sharing only. No database or backend is required by this increment.
- Full-world device/load benchmarking and real Mumbai geography.

### Modified existing files

| File | Targeted addition |
|---|---|
| `frontend/src/driving/session.ts` | Opt-in free-drive city bounds/collision queries, local hospital/calls, door/inside guards, reuse of existing patient lifecycle, guarded district travel |
| `frontend/src/driving/scene.ts` | Attach streamed scenery to existing scene; sync local hospital/doors/interior; preserve legacy geometry and dispose the extension |
| `frontend/src/driving/GameScreen.tsx` | Free-drive atlas, local minimap, F/G keyboard and touch actions, injury/priority display; original campaign HUD remains |
| `frontend/src/driving/drive.css` | Scoped city atlas/interior action styling only |
| `frontend/tests/driving.spec.ts` | Keep all six tests; add real keyboard-driven district/door/indoor aid/carry/load regression |
| `README.md` | Link this phased status and run controls |

### New files and why

- `frontend/src/driving/city.ts`: deterministic large-world data cannot be represented by a 500,000-element HOMES array without unnecessary allocations.
- `frontend/src/driving/cityScene.ts`: isolate the new instancing/residency lifecycle while retaining the existing renderer, scene, actors and camera.
- `frontend/src/driving/city.test.ts`: procedural bounds/determinism, compatibility, travel guards, collision, door/interior/market interactions, indoor rescue and streamed-residency/disposal tests.
- This document: inspection, ordered plan, implementation status and honest remaining scope.

### Run / check

```bash
cd frontend
npm ci
npm run dev
# Play → Start free drive → City atlas → choose a district while stopped and empty.
# Walk with WASD/arrows; near a door F toggles, G enters/exits; E performs the existing rescue interaction.
# Touch: use existing pedals/direction pad plus the nearby building buttons.

npm run test:unit
npm run test:wasm
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

Native original/regression tests remain `cmake -S cpp-engine -B build/native`, `cmake --build build/native`, `ctest --test-dir build/native --output-on-failure`. No C++/WASM source or binaries were changed in this increment.

### Validation recorded for this increment

- Baseline before changes: 20/20 unit tests, both real WASM suites and production build passed.
- After initial city streaming: 27/27 unit tests and all six original browser tests passed.
- Final city/interior increment: **32/32 unit tests, 7/7 browser tests, 2/2 native CTest suites**, both real WASM suites and production TypeScript/Vite build passed.
- The seventh browser test uses real keyboard input and UI controls to select Powai Lakes, walk to a procedural home, open its door, enter, treat the patient, exit carrying the stretcher, return and load the existing ambulance. No simulation state is injected.
- Residency test travels among all nine district spawns repeatedly: at most 9 chunks / 207 building records, one shared extension geometry, and the extension detaches on disposal. This is a bounded-residency test, not a full-device FPS/load benchmark.
- Manual Chromium screenshots of the district exterior and cutaway room were inspected; no page errors were reported.
- Existing non-fatal Three.js chunk-size build warning remains. No C++ rebuild or public deployment was needed or claimed.
