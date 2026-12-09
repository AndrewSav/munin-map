---
id: TASK-49.2
title: >-
  Tooltip mode: vegetation and predicted ore tooltips, with tree kinds split by
  wood
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T09:51:39Z'
updated_date: '2026-12-09T20:54:23Z'
labels:
  - web
  - plugin
dependencies:
  - TASK-49.1
parent_task_id: TASK-49
type: feature
ordinal: 57000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Many things on the map are only coloured dots and crowns: trees, bushes, berries, rocks, ore, mushrooms, plants, and the fork's predicted ore. Nothing names them, and a player looking for a particular wood can't tell which tree is which. The page already holds every point's position, size and kind (VegStore in web/js/data.js, packed by vegpack.js), so a hover needs no new data.

The map's tree kinds don't line up with the wood they give: Fir and Pine also hold the snow trees (timberwood), Dead tree mixes both, and Swamp tree mixes the Ancient Tree (ancient bark) with swamp trees that can't be cut. The user decided to split them so each kind gives one wood, and to use the game's names for three kinds. What each tree, bush and rock drops (Valheim 1.0.32 data), and the findings this is built on, are in this task's notes (carried over from DRAFT-3, now archived).

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Hovering any kind under the vegetation switches (Trees, Bushes, Berries, Rocks, Ore, Mushrooms, Plants) names it, at the zooms where it is drawn; overlapping ones are listed, grouped by kind
- [x] #2 Hovering a predicted ore deposit names it and says it is predicted
- [x] #3 Tree tooltips name the wood the tree gives (for example Birch: wood, fine wood)
- [x] #4 The server's classifier has a Timber tree kind (snow firs and pines, and their dead ones) and keeps the Ancient tree apart from the swamp trees that can't be cut, so every tree kind gives one wood
- [x] #5 The kinds are named as the game names them (Ancient tree, Scorched tree, Yggdrasil shoot), and the new kinds appear in the Trees list with their own switch
- [x] #6 Hovering stays smooth on the densest parts of the copied live world
- [x] #7 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Server: `src/Patches/VegKinds.cs` (ours) adds two tree kinds by number, 39 Timber tree and 40 Swamp tree (the ones that can't be cut; kind 3 keeps the Ancient tree), with their classifier, colour and radius. Upstream calls in from four inserted, marked lines: Vegetation.ClassifyName and WaterState, Palette.VegColor and VegRadius. The enum itself is not edited.
2. Page: `web/js/patches/veg-kinds.js` (ours) adds the two kinds to upstream's four kind tables (vegpack.js, layers/veg.js, view3d.js, the map key in ui.js), each from one marked line, renames three kinds to the game's names, and holds every kind's name and what a tree gives.
3. Hover: `web/js/patches/veg-tips.js` (ours, part of the tooltip mode) reads the packed points of the chunks round the pointer and lists the crowns under it, at the zooms and with the switches they are drawn with, not under fog; the fork's ore layer answers for real and predicted ore (`oreAt` in ore-layer.js). Shown only where no marker, player or raid has the tooltip; a tree's or rock's tooltip waits for the pointer to rest 120 ms.
4. Test on the copied live world (dense forest, every group, predicted ore, switches, zooms, speed), and the Timber tree on the generated snapshot world, which has the far north.
5. PATCHES.md (the tooltip mode's entry, and the kinds), release-notes line.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Carried over from DRAFT-3 (archived 2026-12-07)

DRAFT-3 asked for tooltips on the map's colour-coded dots; this subtask builds it. Its findings and the user's decisions, 2026-12-06:

### What gets a hover

- Every kind under the map's vegetation switches (Trees, Bushes, Berries, Rocks, Ore, Mushrooms, Plants) gets a hover with its name, Stump included (a kind under the Trees switch).
- Predicted ore (TASK-4) is drawn differently from the swept ore dots (vegetation kinds Copper, Tin, Silver, Obsidian, MuddyScrap in `src/Tiles/Vegetation.cs`); its tooltip names it and says it is predicted, for example "Copper deposit (predicted)".
- Only what the game has generated: vegetation comes from the server's world sweep of real objects (`src/Tiles/Vegetation.cs`), classified by prefab into kinds. Nothing is predicted except TASK-4's ore.
- Not on the map at all, and left out, with no follow-up task or draft: `pickable_flint` (997 in the copied live world), `pickable_stone` (27,679), `pickable_branch` (6,827), surtling core stands (346), wild carrot and turnip seeds, mountain cave crystals. The classifier gives them no kind.

### How the hover can work (from the web code)

- Drawn by `TreesGL` in `web/js/layers/shapes.js`, and `web/js/layers/veg.js` without WebGL.
- Filtering by kind exists already: each vegetation group in the left bar has a "Choose which" arrow listing its kinds, each with its own switch (`VEG_GROUPS` in `web/js/vegpack.js`). Trees has Beech, Oak, Birch, Autumn birch, Fir, Pine, Swamp tree, Yggdrasil, Ash tree, Dead tree and Stump.
- The page already holds what a hover needs. Vegetation is fetched by region and kept for the visit (`VegStore` in `web/js/data.js`, about 2 MB for the whole explored world). Each chunk is packed for the GPU, 20 bytes per point: position, crown radius, and the kind in the colour's last byte (`kind << 2`, `packTrees` in `vegpack.js`). Reading those back for the chunk under the cursor gives the points whose crowns are under it: a few hundred to a few thousand distance checks per mouse move, well under a millisecond. No server change and no extra download for the hover itself.
- The kind number has 6 bits (`kind << 2`), so up to 63 kinds fit; there are 38 now.
- Zoom range: trees are drawn from zoom 4.5 up; bushes, plants and small stones only from closer in. The hover follows the same rules and names only what is drawn.
- Crowns overlap in a forest, so the tooltip mode's rule applies: list what is under the pointer, grouped by kind with counts.

### Bush and rock kinds

The game objects behind each kind in the copied live world (the server's own count of each prefab it classified, vegetation-kinds.txt). Each is one kind on the map and gets one name.

- Bushes: **Shrub** (`shrub_2` 31,647, `bush01` 6,217, `bush02_en` 1,445, `shrub_2_heath` 1,428, `bush01_heath` 1,274); **Ash fern** and **Ash vine** (Ashlands only; none in this world).
- Rocks: **Boulder** (`rock_4` 33,116, `rock_3` 11,505, `rock_4_plains` 2,782, `rock_7` 1,048, `rock_7_meadows` 651, `rock4_coast` 518, `rock4_forest` 455, `rock4_heath` 404, `rock1_mountain` 391, `rock2_mountain` 281, `rock3_mountain` 109, the fractured halves `rock_3_frac`, `rock4_forest_frac`, `rock1_mountain_frac`, `rock2_mountain_frac`, `rock4_heath_frac`, `rock3_mountain_frac`, `rock4_coast_frac`, dolmens `rockdolmen_1`-`3`, `rock2_heath`, `highstone`, `heathrockpillar`, `widestone`); **Cliff** and **Giant bones** (none in this world).
- Stump: `stubbe` 2,762 and the stumps of felled trees.

### What each kind gives

From the game's 1.0.32 data (valheim-data; not tested in game). The named wood comes from the felled log's halves; stumps give 2 plain wood (ashwood or timberwood for Ashlands and snow-pine stumps).

- Beech, Fir: wood. Oak, Birch (and autumn birch): wood and fine wood. Pine: wood and core wood. Ancient Tree (SwampTree1): wood and ancient bark. Yggdrasil Shoot: wood and Yggdrasil wood. Scorched Tree (Ashlands): ashwood and wood. Timber Tree (snow firs and pines: SnowFirTree, FirTree_big, Pinetree_Snow): timberwood and wood.
- Bushes: plain wood (Ashlands bushes: ashwood or charred bone). Rocks: stone; Ashlands cliffs grausten; giant bones black marble, soft tissue or scrap.

The map's kinds don't map one-to-one to these (classifier in `src/Tiles/Vegetation.cs`):

- **Fir** holds FirTree (wood) and the Timber Trees whose names start "firtree" or fall to the classifier's "tree" fallback (SnowFirTree, FirTree_big: timberwood).
- **Pine** holds Pinetree_01 (core wood) and Pinetree_Snow (timberwood).
- **Dead tree** holds FirTree_small_dead (wood) and Pinetree_Snow_dead (timberwood).
- **Swamp tree** holds SwampTree1 (ancient bark) and SwampTree2 / SwampTree2_darkland, which can't be cut at all.
- Names that differ from the game's: the map's Swamp tree is the game's Ancient Tree, Ash tree is Scorched Tree, Yggdrasil is Yggdrasil Shoot.

Decided (user, 2026-12-06): split the kinds so each gives one wood (a Timber tree kind for the snow firs and pines and their dead ones; Ancient tree apart from the uncuttable swamp trees), and the tree tooltip names the wood. The new kinds appear in the Trees list, so the filter gets them too. Proposed with it and not objected to: the game's names for three kinds (Ancient tree, Scorched tree, Yggdrasil shoot).

Built 2026-12-10, uncommitted, on the local test server (the copied live world).

Server: `src/Patches/VegKinds.cs` holds the two kinds by number (39 Timber tree, 40 Swamp tree), not in upstream's enum; four inserted marked lines call it (Vegetation.ClassifyName and WaterState, Palette.VegColor and VegRadius). Sizes as upstream gave the same prefabs. Page: `web/js/patches/veg-kinds.js` adds them to upstream's four kind tables from one marked line each (vegpack.js, layers/veg.js, view3d.js, ui.js map key) and renames kinds 3, 11 and 4. Hover: `web/js/patches/veg-tips.js`, and `oreAt` in ore-layer.js for the fork's ore layer.

Choices made while building:
- Vegetation is named only where no marker, player or raid has the tooltip, and its tooltip follows the pointer.
- A tree's, bush's or rock's tooltip waits until the pointer has rested 120 ms (they cover most of the map); ore from the fork's layer shows at once.
- Named from half way up the zoom fades: trees and big rocks from zoom 4.9, the small things from 5.75. The fork's ore at every zoom, as it is drawn.
- A thing under 4 px across (a mushroom) counts as under the pointer within 4 px.
- Nothing under the fog, except predicted ore, which is drawn there.
- The two new kinds have colours of their own (#3e6c68 and #2e382c); the renames and the split apply to everyone, not only with Tooltips on.
- In a list, a tree's row shows its wood where other rows show the group.

Checked in headless Chrome with GPU:
- One point of each of the 25 kinds in the world hovered at zoom 8.5: named, with its group; trees with their wood ("Birch: wood, fine wood", "Pine: wood, core wood", "Ancient tree: wood, ancient bark"); overlapping crowns listed with counts.
- After the first sweep the server's vegetation-kinds.txt has swamptree2 as kind 40 (1,367) and swamptree1 still SwampTree (3,544), and the page data has the same counts; hovering one says "Swamp tree, can't be cut down". The Trees list reads Beech, Oak, Birch, Autumn birch, Fir, Pine, Timber tree, Ancient tree, Swamp tree, Yggdrasil shoot, Scorched tree, Dead tree, Stump.
- Predicted ore (spoiler view, 17,743 deposits): each of the five kinds says "(predicted)"; real ore from the fork's layer is named too.
- Zoom 4.6: nothing; 5.2: trees and boulders; 6: shrubs, mushrooms, dandelions and stumps too. Rocks switched off: no boulders named; the vegetation layer off: nothing. On a marker: the marker only.
- Speed in the densest fully explored chunk (3,052 points): 0.011 ms a lookup; frames stayed at 16.7 ms (median and worst) while the mouse crossed the forest. No tooltip while moving, one after resting.

Not verified: the Timber tree. The copied live world has no snow firs or pines, so the classifier lines for `snowfirtree`, `firtree_big`, `pinetree_snow` and `pinetree_snow_dead` (names from the DRAFT-3 notes) have not met a real prefab. The generated snapshot world has the far north and would show it.

Timber tree verified 2026-12-10 on the generated snapshot world (the test server switched to it and back to a fresh copy of live): after the first sweep vegetation-kinds.txt has snowfirtree_small (83,962), snowfirtree (59,200), pinetree_snow_dead (52,624) and pinetree_snow (38,972) as kind 39, and swamptree2 (12,222) as kind 40; pinetree_01 stays Pine. No firtree_big in that world. In the far north the page draws them in their own colour and the tooltip reads "Timber tree ×2: timberwood, wood".

On the fog (user asked, 2026-12-10): with Spoilers off the server sends no predicted ore and only explored real ore, so nothing under the fog is drawn or named; with Spoilers on there is no fog. The fog test is applied to vegetation only because only vegetation is sent by whole chunks that can be part fogged.

Follow-up 2026-12-10 (user: a mushroom needed an exact spot): a small thing now counts as under the pointer within 9 px (was 4), and the list is ordered smallest first (ore, then by crown radius), so a mushroom under a tree isn't cut off by the five-row limit. Checked on 12 mushrooms, thistles and dandelions at zooms 6, 7 and 8: named every time at 3 and 7 px off centre.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Vegetation and ore tooltips for the tooltip mode, and tree kinds that each give one wood.

- Hover (Tooltips on, where no marker has the tooltip): every kind under the vegetation switches is named at the zooms and with the switches it is drawn with, overlapping crowns listed with counts, a tree with the wood it gives; the fork's ore layer names real and predicted ore ("Copper deposit (predicted)"). `web/js/patches/veg-tips.js`, `oreAt` in ore-layer.js.
- Kinds (for everyone): 39 Timber tree and 40 Swamp tree (can't be cut) split off server-side in `src/Patches/VegKinds.cs`; Ancient tree, Scorched tree and Yggdrasil shoot named as in game; the new kinds in the Trees list, the map key and 3D (`web/js/patches/veg-kinds.js`). Upstream files: inserted marked one-line hooks only (4 in C#, 8 on the page).

Verified in headless Chrome with GPU on the copied live world (all 25 kinds there, switches, zooms, predicted ore, 0.011 ms a lookup and steady 16.7 ms frames in the densest explored forest) and on the generated world for the Timber tree. PATCHES.md has the tooltip part in the tooltip mode's entry and a new entry for the kinds; the rebase routine lists the fork's run-time hooks to check.

Not seen in any world tested: firtree_big, Ash fern, Ash vine, Cliff and Giant bones tooltips beyond their names in the table.
<!-- SECTION:FINAL_SUMMARY:END -->
