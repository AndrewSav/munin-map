---
id: TASK-55
title: Subcategories for marker layers (traders, landmarks and others)
status: Done
assignee:
  - '@claude'
created_date: '2026-11-19T10:18:00Z'
updated_date: '2026-12-17T07:47:18Z'
labels:
  - web
dependencies: []
references:
  - web/js/vegpack.js
  - web/js/ui.js
type: feature
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The vegetation layers already have subcategories: Trees, Ore, Mushrooms and the other groups each list their kinds (copper, tin, silver…; red, yellow, magecap…), and each kind can be shown or hidden on its own (`VEG_GROUPS` in `web/js/vegpack.js`). The marker layers in the left bar don't. Traders is one layer holding Haldor, Hildir and the Bog Witch. Landmarks is one layer holding the Forge of Potential, Ancestral Memorials, Orbs of Fimbulvinter and hot springs. You can't show just one of them, and the layer's "go to the next one" cycling mixes them all. With the spoiler view (TASK-1) that gets worse: one trader's up to 10 candidate sites are interleaved with the others'.

Give marker layers subcategories where that helps, in the same spirit as the vegetation groups: per-kind counts, show and hide per kind, and cycling within a kind.

Before starting: review every current marker layer and decide which would benefit from subcategories. List them all clearly in this task, with the subcategories each would get, and agree the list with the user before implementing. Traders and Landmarks are the two obvious examples. Candidates to look at include Boss altars, Mini-boss lairs, Dungeons and Camps & resources, which already sort their locations into kinds with their own icons, plus anything else that mixes several kinds in one layer.

Write it per decision-2.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Before implementing, every current marker layer is reviewed, and the layers that get subcategories are listed in the task notes with the subcategories of each; the list is agreed with the user
- [x] #2 Traders and Landmarks get subcategories, one per kind (for example Haldor, Hildir and the Bog Witch), unless the review agrees otherwise
- [x] #3 Each agreed layer shows its subcategories in the left bar with a count each, and each one can be shown or hidden on its own, as the vegetation kinds can
- [x] #4 "Go to the next one" can cycle within a single subcategory, so for example one trader's sites come one after another
- [x] #5 Turning a whole layer on or off, and the choices people already have saved for it, keep working as before
- [x] #6 With the spoiler view (TASK-1), subcategory counts and cycling follow what is currently shown, as for whole layers
- [x] #7 Written per decision-2
- [x] #8 `PATCHES.md` has an entry for this change: what changes for players and admins, and how it differs from upstream
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. A file of ours, web/js/patches/marker-kinds.js: the layers with subcategories, a marker's kind (its name as the server gives it), the hidden kinds per layer kept in this browser (munin-fork-marker-kinds), and the rows under a layer's arrow: a checkbox, the kind's name and count; a click on the name goes to the next of that kind.
2. Two marked lines in upstream files: layers/markers.js drawList skips hidden kinds; ui.js appends the kinds' list after each marker layer row.
3. Counts and cycling read the set's markers as the page has them, so with the spoiler view off they follow what is shown, as the whole layer's count does.
4. Check headless on the test map: lists, counts, hiding a kind, cycling within a kind, a layer off and on, kept after a reload; then PATCHES.md and the release notes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
To consider before starting: the Markers panel already has individual entries for each kind within a layer (Landmarks and Traders, for example), so you can find one kind there even without subcategories. That makes the missing subcategories less of a problem, and may make this task unnecessary. Decide whether it is still worth doing.

Every marker layer row keeps the arrow's room, so the switches line up whether a row has an arrow or not (user, 2026-12-17: the column looked uneven). All 19 switches measured at the same x.

Widened to the whole side panel (user, 2026-12-17): every row with a switch and no arrow keeps the arrow's room, in The world, the Patches group and the rest too. All 48 switches measured at the same x; selects and the marker-size slider unchanged. PATCHES.md entry has a bullet for it.

AC6 checked on a fresh copy of live (2026-12-17): with Spoilers off every layer's kinds add up to its own count and follow explored ground (Dungeons 107: Burial chamber 62, Sunken crypt 21, Troll cave 16, Frost cave 5, Bear cave 3; Boss altars 6, Vegvisirs 40); with Spoilers on 1519 etc. Layers with fewer than two kinds shown (Mini-boss lairs and Landmarks at 0 with Spoilers off) get no list. Cycling uses the same list as the counts.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Marker layers that hold several kinds of place get an arrow in the left bar opening their kinds, each with a count, a checkbox to show or hide it on its own (kept in the browser), and its name to go to the next one of that kind. Nine layers: Boss altars, Mini-boss lairs, Dungeons, Landmarks, Camps & resources, Traders, Runestones, Vegvisirs, Boats & carts. In web/js/patches/marker-kinds.js, from one marked line each in layers/markers.js (drawList) and ui.js (marker rows). Also, at the user's request, every switch in the side panel now lines up whether its row has an arrow or not. Verified headless on the fully generated world (counts, hiding, kept after reload, cycling, no errors) and on a fresh copy of live with Spoilers off and on (counts follow explored ground). PATCHES.md entry and release-notes line added.
<!-- SECTION:FINAL_SUMMARY:END -->
