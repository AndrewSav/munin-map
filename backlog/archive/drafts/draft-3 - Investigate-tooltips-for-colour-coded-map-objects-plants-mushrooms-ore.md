---
id: DRAFT-3
title: Investigate tooltips for colour-coded map objects (plants, mushrooms, ore)
status: Draft
assignee: []
created_date: '2026-11-18T09:40:00Z'
updated_date: '2026-12-06T19:55:05Z'
labels:
  - web
dependencies: []
references:
  - patches-tools/local-test/README.md
type: spike
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Many small objects on the map are shown only as colour-coded dots: plants, mushrooms, berries, ore and similar. There is no way to hover over one and see what it is. The idea may be that you learn the colours and stop needing names, but until then the map is hard to read, and the colours are easy to forget.

These objects are dense, often touching or overlapping, so a tooltip has to work when one object covers another. For example, it could list everything under the pointer in one tooltip, not only the top one.

This is an investigation first; it may or may not end in a change. Find out how these objects are drawn and what the page knows about each one (its kind and name, per map view), what tooltips the map already has and how they pick an object, and what hovering would cost on a dense map. Record the findings and a proposal in this task, and agree it with the user before implementing anything. The local test server (`patches-tools/local-test/`) with the copied live world is the place to try it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The findings are recorded in the task notes: how these objects are drawn in each map view, what the page knows about each one, and how existing tooltips pick what to show
- [ ] #2 A proposal is recorded and agreed with the user (or the user decides not to go ahead) before any implementation starts
- [ ] #3 If implemented: hovering over any colour-coded object shows what it is, in the views where those objects are drawn
- [ ] #4 If implemented: when objects overlap under the pointer, the tooltip shows all of them, not just the top one
- [ ] #5 If implemented: hovering stays smooth on the densest parts of the copied live world
- [ ] #6 If implemented: `PATCHES.md` has an entry for this change: what changes for players and admins, and how it differs from upstream
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
From TASK-4 (2026-11-21): ore deposits are among these colour-coded dots (vegetation kinds Copper, Tin, Silver, Obsidian, MuddyScrap in Tiles/Vegetation.cs). If TASK-4's predicted deposits land first, they are drawn differently and named only in the legend or layer panel; the tooltips here should cover them too, saying the deposit is predicted (for example 'Copper deposit (predicted)').

Folded into TASK-49 (tooltip redesign, 2026-12-06): the user wants hover and click redesigned as a whole; this draft's need is one of its inputs.

## What gives no tooltip today (2026-12-06, from the web code)

What the map draws with nothing to hover. "Data" says what the page already holds per item, which is what a tooltip could show without new server work.

World layers:
- **Ground, biomes, height style**: no tooltip; the chips at the bottom left show the biome under the cursor (with the alt biome name) and the coordinates.
- **Alt biomes overlay** and **Mistlands mist**: no tooltip (the biome chip names the alt biome). Data: per-sector colour and name.
- **Fog of war** and the **world edge**: no tooltip, nothing to say.
- **World structures** (ruins, villages, wrecks; `layers/ruins.js`, drawn on the WebGL canvas): no tooltip. Data: each shape's site kind (the `RUIN_SITES` list the left bar filters on).
- **Trees, bushes, berries, rocks, ore, mushrooms, plants** (`TreesGL` in `layers/shapes.js`, and `layers/veg.js` without WebGL): no tooltip. Data: every point's position, size and kind (below).
- **Predicted ore** (the fork's ore layer, TASK-4): no tooltip. Data: each deposit's kind.

Map guides and activity:
- **Grid, distance rings, contour lines**: no tooltip (the coordinate chip covers the grid).
- **Trails, time spent, deaths, new building, lag hotspots**: no hover; a click opens the activity popup (TASK-49 inventory).
- **Raid areas**: no hover; click only.

Marker extras:
- **Ward rings** (the ground a ward protects): no tooltip; only the ward's icon has hover and a popup.
- **Portal link lines**: no tooltip.
- **Markers themselves**: hover only draws the marker's own label if it was hidden; there is no tooltip box.
- **Pings, measure lines**: no tooltip.

3D view: nothing has hover there.

Have a hover tooltip today, for contrast: building pieces and players only (TASK-49 inventory).

## Trees and bushes: how feasible a hover is

The user wants to find a particular kind of tree for its wood: filter by tree kind, and on hover see which tree it is. Only trees the game has generated (no prediction).

- **Only generated trees are drawn already.** Vegetation comes from the server's world sweep of real objects (`src/Tiles/Vegetation.cs`), classified by prefab into kinds. Zones the game hasn't generated have no trees on the map. No prediction is involved, so nothing changes there.
- **Filtering by tree kind exists already.** Each vegetation group in the left bar has a "Choose which" arrow listing its kinds, each with its own switch: Trees has Beech, Oak, Birch, Autumn birch, Fir, Pine, Swamp tree, Yggdrasil, Ash tree, Dead tree and Stump (`VEG_GROUPS` in `web/js/vegpack.js`). So "show only birches" works today. DRAFT-5 is about the marker layers, not these.
- **The page already holds what a hover needs.** Vegetation is fetched by region and kept for the visit (`VegStore` in `web/js/data.js`, about 2 MB for the whole explored world). Each chunk is packed for the GPU, 20 bytes per point: position, crown radius, and the kind in the colour's last byte (`kind << 2`, `packTrees` in `vegpack.js`). Reading those back for the chunk under the cursor gives the point whose crown is under it: a few hundred to a few thousand distance checks per mouse move, well under a millisecond. No server change and no extra download.
- **Zoom range:** trees are drawn from zoom 4.5 up; bushes, plants and small stones only from closer in. A hover would follow the same rules and only name what is drawn, so zoomed out it would say nothing.
- **What it could say:** the kind's name ("Birch"), and the wood it gives, which is what the user actually looks for ("Birch: fine wood"; to be checked against the game's data, e.g. with valheim-data, not from memory). Several crowns overlap in a forest, so the same rule as for markers applies: list what is under the pointer, grouped by kind with counts.
- **Kinds to check:** the classifier lumps some trees together (the "Swamp tree", "Ash tree", "Dead tree" kinds); whether each kind maps to one wood needs checking before a tooltip promises it.

So for TASK-49: vegetation needs no new data, only a hover over the packed points the page already has, and it fits the proposed hover card (a row per kind under the pointer, at the zooms where they are drawn).

## Scope and decisions (user, 2026-12-06)

This draft is about hover tooltips only (the user will say if that changes). Item by item, from the list above:

- **Ground, biomes, height style; alt biomes overlay; Mistlands mist:** no tooltip. They are areas with no single place to attach one; biomes are partly covered by DRAFT-11 and TASK-49.
- **Fog, world edge:** no tooltip, nothing to say.
- **World structures:** no tooltip, nothing useful to say unless someone finds something (building pieces don't count).
- **Trees:** the tree's name. **Berries, ore, mushrooms, plants:** their name. **Predicted ore (TASK-4):** its name.
- **Bushes and rocks:** their kind's name too (decided after the lists below). Every kind under the map's vegetation switches (Trees, Bushes, Berries, Rocks, Ore, Mushrooms, Plants) gets a hover with its name, Stump included.
- **Grid, distance rings, contour lines:** nothing that isn't covered already.
- **Trails, time spent, deaths, new building, lag hotspots:** areas; they stay click popups (TASK-49's inventory has them under the activity popup).
- **Raid areas:** undecided: move the raid's click popup to hover on the raid icon, or treat the area like the activity areas. The user wants to see a raid on the map first (noted in TASK-49).
- **Ward rings:** covered by the ward icons. **Portal link lines:** nothing for now (a tag could help when the other end isn't on the map; left for later). **Markers:** covered already. **Pings, measure lines:** nothing to add.

### Bush and rock kinds, for the user's decision

The kinds under the left bar's Bushes and Rocks switches (`VEG_GROUPS`, `web/js/vegpack.js`), and the game objects behind each in the copied live world (the server's own count of each prefab it classified, vegetation-kinds.txt). Everything listed under a switch is shown and hidden by that switch.

**Bushes** (three kinds):
- **Shrub:** `shrub_2` 31,647, `bush01` 6,217, `bush02_en` 1,445, `shrub_2_heath` 1,428, `bush01_heath` 1,274. All one kind on the map.
- **Ash fern:** Ashlands only; none in this world.
- **Ash vine:** Ashlands only; none in this world.

**Rocks** (three kinds):
- **Boulder:** `rock_4` 33,116, `rock_3` 11,505, `rock_4_plains` 2,782, `rock_7` 1,048, `rock_7_meadows` 651, `rock4_coast` 518, `rock4_forest` 455, `rock4_heath` 404, `rock1_mountain` 391, `rock2_mountain` 281, `rock3_mountain` 109, the fractured halves (`rock_3_frac`, `rock4_forest_frac`, `rock1_mountain_frac`, `rock2_mountain_frac`, `rock4_heath_frac`, `rock3_mountain_frac`, `rock4_coast_frac`), dolmens (`rockdolmen_1`-`3`), `rock2_heath`, `highstone`, `heathrockpillar`, `widestone`. All one kind on the map.
- **Cliff:** none in this world.
- **Giant bones:** none in this world.

Not under either switch: **Stump** (`stubbe` 2,762 and the stumps of felled trees) is a kind under the Trees switch.

**Flint is not on the map at all.** `pickable_flint` (997 in this world) is classified as nothing, like `pickable_stone` (27,679), `pickable_branch` (6,827), surtling core stands (346), wild carrot and turnip seeds and mountain cave crystals. Showing flint would mean a new kind in the server's classifier (`src/Tiles/Vegetation.cs`) and the page's lists, then the same hover as the others.

Flint and the other pickables the map doesn't draw (loose stones, branches, surtling core stands, seeds, cave crystals): left out for now; no follow-up task or draft (user, 2026-12-06).

## Wood type in the tree tooltip (2026-12-06)

What each tree gives, from the game's 1.0.32 data (valheim-data; not tested in game). The named wood comes from the felled log's halves; stumps give 2 plain wood (Ashwood or Timberwood for Ashlands and snow-pine stumps).
- Beech, Fir: wood. Oak, Birch (and autumn birch): wood and fine wood. Pine: wood and core wood. Ancient Tree (SwampTree1): wood and ancient bark. Yggdrasil Shoot: wood and Yggdrasil wood. Scorched Tree (Ashlands): ashwood and wood. Timber Tree (snow firs and pines: SnowFirTree, FirTree_big, Pinetree_Snow): timberwood and wood.
- Bushes: plain wood (Ashlands bushes: ashwood or charred bone). Rocks: stone; Ashlands cliffs grausten; giant bones black marble, soft tissue or scrap.

The map's kinds don't map one-to-one to these (classifier in `src/Tiles/Vegetation.cs`):
- **Fir** holds FirTree (wood) and the Timber Trees whose names start "firtree" or fall to the classifier's "tree" fallback (SnowFirTree, FirTree_big: timberwood).
- **Pine** holds Pinetree_01 (core wood) and Pinetree_Snow (timberwood).
- **Dead tree** holds FirTree_small_dead (wood) and Pinetree_Snow_dead (timberwood).
- **Swamp tree** holds SwampTree1 (ancient bark) and SwampTree2 / SwampTree2_darkland, which can't be cut at all.
- Some names differ from the game's: the map's Swamp tree is the game's Ancient Tree, Ash tree is Scorched Tree, Yggdrasil is Yggdrasil Shoot.

So a wood type in the tooltip, and filtering by wood, needs the classifier to split kinds first: a Timber tree kind (snow firs and pines, their dead ones), and Ancient tree apart from the uncuttable swamp trees. New kinds also appear in the Trees list, so the filter gets them too. Not yet decided.

Decided (user, 2026-12-06): split the kinds so each gives one wood (a Timber tree kind for the snow firs and pines and their dead ones; Ancient tree apart from the uncuttable swamp trees), and the tree tooltip names the wood. The new kinds appear in the Trees list, so the filter gets them too. Proposed with it, not objected to: the game's names for three kinds (Ancient tree, Scorched tree, Yggdrasil shoot). The kind number sits in 6 bits of the packed point (kind << 2), so up to 63 kinds fit; there are 38 now.

Built as TASK-49.2 (tooltip mode subtask).

Archived 2026-12-07: built as TASK-49.2, which now holds this draft's findings and decisions; the decisions about what gets no tooltip are in TASK-49's notes.
<!-- SECTION:NOTES:END -->
