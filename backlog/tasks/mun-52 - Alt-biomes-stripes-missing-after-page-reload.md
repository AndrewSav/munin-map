---
id: MUN-52
title: 'Alt biomes: stripes missing after page reload'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-10T03:15:22Z'
updated_date: '2026-12-23T21:09:54Z'
field_updated_at:
  content: '2026-12-23T21:09:54.742Z'
labels:
  - web
dependencies: []
type: bug
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
With Alt biomes switched on, a page reload (F5) leaves the switch on but draws no stripes and an empty key, until the switch is flipped off and on. Found 2026-12-10 while testing MUN-49.4; not caused by the fork (the same with upstream's unmodified 3.4.2 page files). Reported upstream as issue #35 by the user.

Cause: `ui.js` calls `A.setOn(true)` while the Layers panel is built, before Leaflet has added the layer to the map, so `AltBiomeGL.refresh()` (`web/js/layers/ground.js`) finds no canvas (`this.sc`) and returns; the next try is its 2-minute timer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 After a reload with Alt biomes on, the stripes and the key are drawn without touching the switch
- [x] #2 The fix is a branch off upstream's main with no fork code, fit for a pull request for upstream issue #35
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-10: fixed on branch `fix-alt-biomes-reload` (off upstream/main at 3.4.2, one commit, 5eec67b, not pushed): `AltBiomeGL.onAdd` loads the layer when it is added, if it is on. One line in `web/js/layers/ground.js`.

Checked in headless Chrome by serving the page files from a checkout in place of the server's: with v3.4.2's files the layer had loaded nothing after each of three reloads (no names, no texture); with the branch's files it had loaded after each of three reloads (46 names on the test world, texture set). The server behind both was the fork's build.

Not on `patches`: the user asked for the fix off main. If upstream takes it, the next rebase brings it in; a port to patches meanwhile would need a marked edit and a PATCHES.md entry.

Pushed to origin as fix-alt-biomes-reload (2026-12-10) for the user to open the pull request for upstream issue #35.

Ported to patches 2026-12-10 at the user's request: the branch's commit cherry-picked as is (no patches marker, so the diff is identical to the pull request's and a rebase drops it once upstream has it), with a PATCHES.md entry and a release-notes line to remove then too.

2026-12-24: upstream took the fix in 3.4.3 (PR #36). patches is rebased onto it, so the fork's own copy and its PATCHES.md entry are gone.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
One-line fix for upstream issue #35 on branch `fix-alt-biomes-reload` off upstream's main: the alt biome stripe layer loads when it is added to the map if it is already switched on, so the stripes are there after a reload. Verified by serving the branch's page files against the local server (loaded after each of three reloads; with 3.4.2's files, never). Not ported to `patches`; it arrives with the rebase once upstream takes it.
<!-- SECTION:FINAL_SUMMARY:END -->
