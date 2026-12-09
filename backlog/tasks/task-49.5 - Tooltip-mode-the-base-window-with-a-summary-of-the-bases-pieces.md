---
id: TASK-49.5
title: 'Tooltip mode: the base window with a summary of the base''s pieces'
status: To Do
assignee: []
created_date: '2026-12-06T09:52:02Z'
updated_date: '2026-12-06T19:55:05Z'
labels:
  - web
  - plugin
dependencies:
  - TASK-49.1
parent_task_id: TASK-49
type: feature
ordinal: 60000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
With the building piece tooltip gone (TASK-49.1), a base's builds are summed up instead: the kinds of pieces it has, with counts, in the names players see in game, showing at a glance how advanced the base is. Bases are upstream's base markers (Structures.ComputeBases). Hovering a base marker gives a short tooltip; clicking it opens the base window, which keeps today's rename, remove and claim when bases are editable (TASK-49 notes). Not positions of pieces: the earlier wish to find a workbench or chest under a roof (DRAFT-4, now archived) was settled as the summary being enough (user, 2026-12-06). Not chest contents either (DRAFT-12).

Player-facing piece names need the game's translations on the server (Piece.m_name tokens, Localization). That has never been tried on a dedicated server; if it can't be done, this subtask is dropped (user, 2026-12-06).

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 First: shown on the local test server that the server can turn piece names into English; if it can't, this subtask is dropped with the reason in its notes
- [ ] #2 Hovering a base marker shows a short tooltip: its name, who built it, and that a click opens the summary
- [ ] #3 Clicking a base marker opens the base window: the kinds of pieces with counts, in player-facing names
- [ ] #4 When bases are editable, the window keeps today's rename, remove and claim; with web_edit_bases off it shows the summary only
- [ ] #5 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
