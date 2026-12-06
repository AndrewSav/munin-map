---
id: TASK-49.1
title: 'Tooltip mode: the opt-in switch, marker tooltips, and no building tooltip'
status: To Do
assignee: []
created_date: '2026-12-06T09:51:22Z'
labels:
  - web
dependencies: []
parent_task_id: TASK-49
type: feature
ordinal: 56000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The first part of TASK-49's agreed design (its notes hold the inventory, the proposal and the decisions): the switch that turns the new tooltip system on, and the system itself for markers. The map's hover and click grew one at a time and disagree: the building tooltip shows internal piece names and opens over marker popups, read-only things open click popups, and dense spots have names no label can show (TASK-44).

The rule agreed: everything read-only is a hover tooltip and nothing else; a click window only where there is something to do, plus the two windows too big for a tooltip (the place window and the base window, their own subtasks). Like every fork addition this is opt-in: with the switch off the map is exactly upstream's.

The other subtasks of TASK-49 build on this one.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A switch in the Patches group, off by default and remembered per browser, turns the tooltip mode on; off, the map's tooltips and popups are exactly upstream's and none of this code runs
- [ ] #2 With it on, the building piece tooltip no longer appears
- [ ] #3 With it on, hovering a marker, a player or a creature shows a tooltip with what its click popup shows today; read-only markers no longer open a click popup
- [ ] #4 Several things under the pointer are listed in one tooltip, grouped by kind with counts, at most a handful of rows, then "+N more"
- [ ] #5 Hovering a stacked map label (TASK-44) lists the markers it stands for
- [ ] #6 A raid shows a hover tooltip, and while it lasts it takes priority over every other tooltip; its wording says a raid ends when its time runs out (doc-3)
- [ ] #7 Portals, pins and editable bases keep their click windows with their actions; a player still opens the player card
- [ ] #8 On a touch screen a tap shows an icon's tooltip, or its window where it has one; a long press still opens the new-pin form
- [ ] #9 Tooltips follow the map during a glide and close on zoom
- [ ] #10 Written per decision-2; PATCHES.md has an entry for the tooltip mode
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
