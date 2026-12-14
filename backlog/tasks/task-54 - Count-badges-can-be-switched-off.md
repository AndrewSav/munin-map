---
id: TASK-54
title: Count badges can be switched off
status: Done
assignee: []
created_date: '2026-12-14T18:09:46Z'
updated_date: '2026-12-14T18:15:37Z'
labels: []
dependencies: []
type: feature
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Zoomed out (below zoom 6, as upstream), same-icon markers within 22 px draw as one icon with a count badge. The user finds the badges unhelpful: on a busy map you can't tell which icon a badge belongs to, and they add clutter. Add a Patches switch, Count badges, on by default (upstream's behaviour). Off, nothing is grouped at any zoom: every marker is drawn as its own icon, with no badge, and the tooltip lists the markers that are really under the pointer. This replaces TASK-44's change that stopped the badges from zoom 5 (41f6fe2), which goes back to upstream's zoom 6.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A Count badges switch in the Patches group, on by default, kept between visits
- [x] #2 With it on, markers group and show badges below zoom 6, as upstream
- [x] #3 With it off, no marker is grouped at any zoom: every marker has its own icon and no badge shows
- [x] #4 Turning it on or off redraws the map at once, without a reload
- [x] #5 The tooltip follows the switch: with it off, no group members are listed for an icon
- [x] #6 PATCHES.md has an entry for the switch
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Checked on the test map (Spoilers on, every marker set shown), 2026-12-15: the switch is in the Patches group, on at first; icons drawn at the spawn, on: 1920 at zoom 3.5 and 1294 at 5.5, off: 3339 and 1444 (no grouping), measured right after the click with no reload; off is kept after a reload (munin-fork-badges = 0); no page errors. Tooltip fully zoomed out by the spawn: on, a hover lists a group's far members (beds and tombstones in groups); off, it lists the separate markers under the pointer (runestones, portals, table pins round the spawn). The user chose this from screenshots of three ways (grouped with badges, grouped with no number, nothing grouped).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
A Count badges switch in the Patches group (web/js/patches/badges.js), on by default. Off, markercanvas.js and tooltip-mode.js skip the grouping at every zoom, so every marker is drawn as its own icon and no badge shows; the map redraws at once. Goes with TASK-44 putting the grouping back to upstream's zoom 6 (9cd9391). PATCHES.md entry and release-notes line added.
<!-- SECTION:FINAL_SUMMARY:END -->
