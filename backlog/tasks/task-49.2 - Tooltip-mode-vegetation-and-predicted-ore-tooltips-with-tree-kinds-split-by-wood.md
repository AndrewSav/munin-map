---
id: TASK-49.2
title: >-
  Tooltip mode: vegetation and predicted ore tooltips, with tree kinds split by
  wood
status: To Do
assignee: []
created_date: '2026-12-06T09:51:39Z'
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
Many things on the map are only coloured dots and crowns: trees, bushes, berries, rocks, ore, mushrooms, plants (DRAFT-3), and the fork's predicted ore. Nothing names them, and a player looking for a particular wood can't tell which tree is which. The page already holds every point's position, size and kind (VegStore in web/js/data.js, packed by vegpack.js), so a hover needs no new data.

The map's tree kinds don't line up with the wood they give: Fir and Pine also hold the snow trees (timberwood), Dead tree mixes both, and Swamp tree mixes the Ancient Tree (ancient bark) with swamp trees that can't be cut. The user decided to split them so each kind gives one wood, and to use the game's names for three kinds. What each tree, bush and rock drops (Valheim 1.0.32 data) is in DRAFT-3's notes.

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Hovering any kind under the vegetation switches (Trees, Bushes, Berries, Rocks, Ore, Mushrooms, Plants) names it, at the zooms where it is drawn; overlapping ones are listed, grouped by kind
- [ ] #2 Hovering a predicted ore deposit names it and says it is predicted
- [ ] #3 Tree tooltips name the wood the tree gives (for example Birch: wood, fine wood)
- [ ] #4 The server's classifier has a Timber tree kind (snow firs and pines, and their dead ones) and keeps the Ancient tree apart from the swamp trees that can't be cut, so every tree kind gives one wood
- [ ] #5 The kinds are named as the game names them (Ancient tree, Scorched tree, Yggdrasil shoot), and the new kinds appear in the Trees list with their own switch
- [ ] #6 Hovering stays smooth on the densest parts of the copied live world
- [ ] #7 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
