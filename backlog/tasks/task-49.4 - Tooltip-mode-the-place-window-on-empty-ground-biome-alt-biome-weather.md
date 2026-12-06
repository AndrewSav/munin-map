---
id: TASK-49.4
title: 'Tooltip mode: the place window on empty ground (biome, alt biome, weather)'
status: To Do
assignee: []
created_date: '2026-12-06T09:51:58Z'
labels:
  - web
  - plugin
dependencies:
  - TASK-49.1
parent_task_id: TASK-49
type: feature
ordinal: 59000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Nothing on the map says much about a place itself: the chips at the bottom left give the biome, its alt biome name and the coordinates, but not what makes an alt biome different (DRAFT-11: which enemies spawn there), nor the weather. In the tooltip mode a click on empty ground opens a place window for that. It is read-only but bigger than a tooltip, with icons, and belongs to no icon to hover, so it is one of the two click windows kept for size (TASK-49 notes). What alt biomes change, and that the server can read it at runtime, is in DRAFT-11's notes.

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 In the tooltip mode, a click on empty ground (not on an icon) opens a place window: biome, alt biome, weather and coordinates
- [ ] #2 For an alt biome, the window shows what makes it different from the plain biome, the enemies that spawn there with their icons and names first (DRAFT-11)
- [ ] #3 On a touch screen the window also carries the square's activity when an Activity layer is on
- [ ] #4 Clicking an icon still opens that icon's window or nothing, never the place window
- [ ] #5 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
