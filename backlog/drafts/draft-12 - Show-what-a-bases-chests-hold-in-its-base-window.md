---
id: DRAFT-12
title: Show what a base's chests hold, in its base window
status: Draft
assignee: []
created_date: '2026-12-06T09:44:20Z'
updated_date: '2026-12-06T09:44:34Z'
labels:
  - plugin
  - web
dependencies:
  - TASK-49
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Show what a player base's chests hold, in the base window that TASK-49 proposes (the base summary, opened by clicking a base marker).

Chest contents are in the save, in each container's ZDO string "items", as for the locations in DRAFT-8. DRAFT-8 is the same work for locations and dungeons, so the two might make sense to do at the same time.

Unlike locations, a base's chests are other players' belongings, and the game hides some of them (Valheim 1.0.32, from the game's code; TASK-49 notes):
- Personal chest (`piece_chest_private`): opens only for the character who built it.
- Chests that check wards (wood, reinforced, black metal, barrel, grausten chests, the wardrobe, the incinerator): closed to anyone not permitted on an enabled ward within 32 m. The check is made by the player's game only, not the server.
Who may see what on a public map has to be decided first.

Left out of TASK-49 (user, 2026-12-06). Re-evaluate once TASK-49 is implemented, seeing how the base window came together.
<!-- SECTION:DESCRIPTION:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
