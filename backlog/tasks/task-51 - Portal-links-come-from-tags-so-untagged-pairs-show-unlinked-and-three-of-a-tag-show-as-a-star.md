---
id: TASK-51
title: >-
  Portal links come from tags, so untagged pairs show unlinked and three of a
  tag show as a star
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T05:56:39Z'
updated_date: '2026-12-06T19:42:16Z'
labels:
  - web
  - server
dependencies: []
type: bug
ordinal: 55000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The map works out which portals are linked from their tags, and gets it wrong in two ways:

- **Untagged portals never show as linked.** The page joins portals only when they have a tag (web/js/layers/markers.js: `byTag` is filled only `if (m.tag)`), so two untagged portals get no link line and no "Go to the other end". The game pairs them like any other tag: found on a live server, two untagged portals with a player travelling through them.
- **Three or more portals with one tag are drawn as a star.** The page draws a line from the first to every other one, and the popup offers every other one. The game links portals strictly in pairs: with three, two are linked and the third waits until one of them is taken down or retagged.

How the game does it (Valheim 1.0.32 code; not tested in a running game):
- Pairing runs on the server only, every 5 s (`Game.ConnectPortals`), over every portal in the world, loaded or not. A portal is linked to a random unlinked portal (any of the three portal prefabs) with exactly the same tag (case-sensitive; "" matches ""). No distance, prefab, creator or ward check. A linked pair is never reshuffled.
- The link is the ZDO's connection: `zdo.GetConnectionZDOID(ZDOExtraData.ConnectionType.Portal)`, `ZDOID.None` when unlinked; both ends point at each other. That is what the game teleports through.
- After a retag, the retagged portal is unlinked at once and the new link appears at the server's next pass (up to about 5 s), sometimes one pass later when a client owns the portal's ZDO. `ZDO.SetConnection` marks portals dirty (`ZDOMan.SetDirtyPortals`) on every change.

Fix: send the game's own links instead of guessing from tags. The server sweep reads each portal's connection (it already reads its ZDO: src/World/Markers.cs, the sweep and the portal refresh), and the page draws a line and a "Go to the other end" only for real links. A portal with no link says so in its popup.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Two linked untagged portals are drawn joined, and each popup has "Go to the other end"
- [x] #2 With three or more portals of one tag, only the game's actual pair is joined; an unlinked one shows no line and no "Go to the other end"
- [x] #3 Links come from the portal's connection in the game, not from tags, and follow a retag or a portal taken down within the map's usual refresh
- [x] #4 Upstream files get small marked edits, the same change as the upstream pull request for issue #33
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Confirmed in game on the local test server (2026-12-06): three untagged wooden portals built one after another; the first two connected, the third did not. Matches the game code described above.

Done on patches as the same change as the pull request for upstream issue #33 (branch fix-portal-links), with // patches: TASK-51 markers. The server reads each portal's link (ZDO.GetConnectionZDOID(Portal)) in the sweep and the live refresh, counts a link change as a change, and writes the other end as lx/lz when that end is on the map; markers.js looks portals up by "x,z" and draws one line per linked pair. An unlinked portal's popup simply has no button: the planned "no link" line was left out to keep the change the same as the upstream PR. Checked on the test server: three untagged portals (first two linked) and three tagged "test" (second and third linked) show exactly the game's pair; 27 portals, 12 pairs, as before. If upstream merges the PR, drop this change and its PATCHES.md entry at the rebase.

Found on the way: a Valheim save bug (portal section of the save is rewritten only when a portal is built/destroyed or the server writes a link itself; a tag set by a player near both ends is lost at the next restart). Not a Munin issue; no change made.

Upstream took the fix in Munin Map 3.4.2 (PR #34, merged 2026-12-06; 3.4.2 also lists the linked pairs in the sidebar's Portals list). The fork's port was never committed: it was dropped before rebasing patches onto v3.4.2, with its PATCHES.md entry and release-notes line. Nothing of TASK-51 remains in the fork.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The map now shows the portal links the game actually made: the server reads each portal's link from the game and sends its other end (lx/lz) when that end is on the map, and the page draws one line and one "Go to the other end" per linked pair. Untagged pairs show as linked; with three of a tag only the game's pair is joined. Same change as the upstream PR for issue #33, with patches markers; PATCHES.md entry and release-notes line added.
<!-- SECTION:FINAL_SUMMARY:END -->
