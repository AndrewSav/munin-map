---
id: TASK-49.3
title: 'Tooltip mode: the square''s activity as a Ctrl tooltip'
status: To Do
assignee: []
created_date: '2026-12-06T09:51:43Z'
updated_date: '2026-12-06T20:11:56Z'
labels:
  - web
dependencies:
  - TASK-49.1
parent_task_id: TASK-49
type: feature
ordinal: 58000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Today the activity layers (trails, time spent, deaths, new building, lag hotspots) open a popup on a click almost anywhere in a busy area, which competes with every other click. In the tooltip mode the same information becomes a tooltip shown only while Ctrl is held, and a plain click on empty ground opens nothing (the place window is Ctrl + click, TASK-49.4). The square's time spent is fetched from the server (data/activity/zone.json).

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 With an Activity layer on, holding Ctrl over the map shows the 64 m square's activity under the pointer as a tooltip: what today's activity popup shows, for the layers that are on
- [ ] #2 In the tooltip mode a click no longer opens the activity popup
- [ ] #3 Moving with Ctrl held doesn't flood the server: fetches wait a moment and are cached per square; long player lists are capped
- [ ] #4 A short line in the Activity section says "Hold Ctrl over a square for more info"
- [ ] #5 On a touch screen the square's activity is in the place window instead (TASK-49 notes)
- [ ] #6 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
