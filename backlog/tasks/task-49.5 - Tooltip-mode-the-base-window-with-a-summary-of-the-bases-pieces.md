---
id: TASK-49.5
title: 'Tooltip mode: the base window with a summary of the base''s pieces'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T09:52:02Z'
updated_date: '2026-12-10T08:19:18Z'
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
- [x] #1 First: shown that the server can turn piece names into English; if it can't, this subtask is dropped with the reason in its notes
- [x] #2 Hovering a base marker shows a short tooltip: its name, who built it, and that a click opens the summary
- [x] #3 Clicking a base marker opens the base window: the kinds of pieces with counts, in player-facing names
- [x] #4 When bases are editable, the window keeps today's rename, remove and claim; with web_edit_bases off it shows the summary only
- [x] #5 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Server: `src/Patches/BaseSummary.cs` (ours): piece names in English from the game's Localization, read once on the main thread; data/base.json?x=&z= repeats upstream's base clustering over the sweep's pieces (one marked accessor line in Structures.cs) and counts the base's pieces by name, with category and station. Marked lines in MuninMap.cs and (ours) Access.cs.
2. Page: `web/js/patches/base-window.js` (ours): the window, with upstream's basePopup (rename, hide, claim) under it when bases are editable.
3. tooltip-mode.js: a base's tooltip says a click shows what is built; a click with several things to do under the pointer opens a chooser (user, 2026-12-10: a base marker often sits on its portal, and a click meant for the base went through the portal); a portal is followed only when the pointer is on it.
4. Test; PATCHES.md, release notes, rebase routine.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built 2026-12-10.

AC1: the dedicated server turns piece names into English: Piece.m_name through the game's Localization (Live.WorldEvents.Localize, by reflection) gives "Wood Wall", "Smith's Anvil", "Thatch Roof 26°" and so on. Every base tried: every piece named (none left unnamed), totals equal to the markers' piece counts.

Choices made while building:
- Window sections: Crafting (each station with its count and the upgrades of it that are there; an upgrade whose station isn't there is listed under the station marked "not here"), Production (crafting-category pieces that are no station or upgrade: smelter, kiln, windmill, cooking station...), Furniture, Other (the game's Misc and other categories, first 12 kinds), Building (the workbench, stonecutter and Deep North build categories) folded into "N pieces, M kinds".
- Several prefabs with one name are one row. Names the game has no English for are left out.
- A base is found again by its centroid (within 3 m) with upstream's clustering; if the pieces changed since the marker was made it may say "Not known".
- Overlapping icons (user, 2026-12-10): a click with more than one thing to do under the pointer (pin to remove, base, linked portal) opens "Which one?" with a button each; the tooltip ends "Click to choose". A portal is followed only when the pointer is on its icon, not from upstream's 15 px reach. This also settles TASK-49.1's follow-up (a click on a group of portals followed the nearest).
- After a click opens a window, no tooltip shows at that spot until the pointer moves 16 px.

Checked in headless Chrome with GPU (web_edit_bases on):
- Lone base: tooltip ends "Click for what is built here"; click opens the window with the summary, then Rename / Hide this base and the claim form.
- A base whose marker sits on its portal, at zoom 8, 6.5 and 5: the tooltip lists base and portals with "Click to choose"; a click opens the chooser and the map does not move through a portal. Choosing the base opens its window; choosing a portal goes to its other end.
- web_edit_bases off (set in the page): the window shows the summary and no form.
- Touch emulation: a tap on a base opens the window.

Not checked: a real phone; a base edited (renamed) while its window is open.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
A click on a player base now shows what it is built of, and a click on overlapping icons asks which one.

- Server: `src/Patches/BaseSummary.cs`, data/base.json: the base's pieces by their English game names, with category and crafting station (one marked accessor in Structures.cs; marked lines in MuninMap.cs, Access.cs).
- Page: `web/js/patches/base-window.js` (stations with upgrades, production, furniture, other, building folded), upstream's rename/hide/claim under it when editable; tooltip-mode.js: base hint, the "Which one?" chooser, portals followed only from on their icon, no tooltip over a just-opened window.

Verified in headless Chrome (every base tried fully named; base on its portal at three zooms; edits off; touch). PATCHES.md, release notes and rebase routine updated.
<!-- SECTION:FINAL_SUMMARY:END -->
