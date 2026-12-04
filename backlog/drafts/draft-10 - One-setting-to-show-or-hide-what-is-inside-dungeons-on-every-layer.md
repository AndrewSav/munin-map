---
id: DRAFT-10
title: One setting to show or hide what is inside dungeons, on every layer
status: Draft
assignee: []
created_date: '2026-12-04T20:14:59Z'
updated_date: '2026-12-04T20:40:22Z'
labels:
  - plugin
  - web
dependencies: []
type: feature
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Dungeon interiors are built about 5,000 m above their entrance, at its x/z, so whatever is inside one is drawn on the map as if it lay on the ground there. Each layer treats that in its own way today, or not at all. One setting should decide it for the whole map.

**Decided:**
- One setting for every layer, hiding what is inside dungeons by default. Turned on, it is all shown.
- It is a switch in the left bar's Settings group that each viewer sets for themselves, remembered per browser like the others there. No server setting.
- Players inside a dungeon stay on the map whatever the switch says: someone vanishing when they enter a crypt would look like a fault.
- An object is inside a dungeon by its height (above y 1000), whatever its kind.

**What it covers, and what happens today** (read from the code, 2026-12-05):
- **Ore:** muddy scrap piles inside Sunken Crypts (`mudpile2`) are drawn in the Classic style and left out of Shapes (TASK-4.4). `src/Patches/OreLayer.cs` already sends them as a list of their own. Both styles are to follow the setting instead. Crypt scrap is never predicted, and that stays so.
- **Mushrooms:** yellow mushrooms (`Pickable_Mushroom_yellow`) are drawn, and seem to grow only inside dungeons. Upstream draws this layer, and `src/Tiles/Vegetation.cs` has no height check.
- **Player builds, portals, beds, signs, wards, tombstones:** drawn, no height check.
- **Bosses and big enemies (TASK-43):** not built yet. Several bosses spawn only inside dungeons, and some big enemies spawn both inside and outside.

Not covered: dungeon entrance markers and their popups, which stand on the ground, and ruins, where upstream already skips interiors.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 With it off, muddy scrap piles inside Sunken Crypts are hidden in both ore styles; with it on, they are shown in both
- [ ] #2 With it off, yellow mushrooms inside dungeons are hidden; with it on, they are shown
- [ ] #3 With it off, player builds, portals, beds, signs, wards and tombstones inside dungeons are hidden; with it on, they are shown
- [ ] #4 Objects on the ground, dungeon entrance markers and their popups are the same with it on and off
- [ ] #5 PATCHES.md has an entry for this change, and its predicted ore entry no longer says crypt ore is shown in Classic only
- [ ] #6 The Settings group has one switch that shows or hides what is inside dungeons on every layer the description lists; it is off (hidden) by default and remembered in the browser
- [ ] #7 Players inside a dungeon are on the map with it on and off
- [ ] #8 If TASK-43 is built, its bosses and big enemies inside dungeons follow the setting too
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
