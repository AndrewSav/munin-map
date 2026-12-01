---
id: TASK-42
title: 'Valheim 1.0.32 (hotfix): run the game-update routine'
status: Done
assignee:
  - '@claude'
created_date: '2026-11-30T19:34:56Z'
updated_date: '2026-12-01T00:21:08Z'
labels:
  - game-update
dependencies: []
type: chore
ordinal: 48000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Valheim 1.0.32 is a hotfix that changed assets only, no code. Run patches-tools/game-update/README.md (TASK-37) and record each step here; steps 4 and 5 may be cut short if the evidence shows nothing Munin depends on changed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Step 1: local server on 1.0.32, versions match live
- [x] #2 Step 2: diff-game.ps1 1.0.31 vs 1.0.32: nothing missing, every watch entry same or explained
- [x] #3 Step 3: rebuilt against 1.0.32; local server log clean and WebP served both ways
- [x] #4 Steps 4-5: Windows run and in-place measurement done, or skipped with the reason recorded; CheckedAgainst raised to 1.0.32 if the evidence holds
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
1. update.ps1: local server on 1.0.32, BepInEx 5.4.2360, image 1.4.1; 1.0.31 assemblies kept.
2. diff-game.ps1 1.0.31 vs 1.0.32: no MuninMap.dll reference missing; same DLL list; all watch.txt entries same; the only other changed class is Version. The game code is identical; the hotfix changed assets only.
3. deploy.ps1 built against 1.0.32; log: Chainloader 1 loaded 0 failed, no type-load/missing-member/Harmony errors, HTTP server, in-place self-check match, location ground failed 0, world sweep #1; tile 4/10/3 200 as WebP and PNG. TASK-40 update notice logged "Valheim 1.0.31 -> 1.0.32, Steam patch notes: Hotfix 1.0.32".
4-5. Skipped, since no code changed: no Windows run, no ore-extract measurement. The one route left for an asset-only patch is placement data (vegetation/location settings, as in 1.0.30). Partial check: in-place re-run on an existing world under 1.0.32 gave the same deposit count as under 1.0.31 (not compared row by row). CheckedAgainst and PATCHES.md raised to 1.0.32; README table row records that it was not measured; /data/predicted-ore.json reports game 1.0.32, checked 1.0.32.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Valheim 1.0.32 hotfix: the game code is identical to 1.0.31 (only Version changed, every watched entry is the same); Munin loads clean with WebP both ways, and in-place gives the same deposit count on an existing world. Verified version raised to 1.0.32 without the Windows run or the full ore measurement. Risk: an asset change to placement data would not show in a count match. Run the full step 5 on the next patch that changes code or world generation.
<!-- SECTION:FINAL_SUMMARY:END -->
