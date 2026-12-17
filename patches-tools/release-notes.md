# Release notes

The user-facing changes the next fork release announces (TASK-33). Each release's notes are made from
this file as it is at the release's tag (`patches-tools/ci/release-tag.sh notes`), and a release fails
when the list below is the same as at the previous release: nothing new to announce means a change was
not logged here.

Upkeep: when a user-facing task or subtask is finished, add one line for it, `- TASK-n: <what changed>`
(its PATCHES.md heading where that fits). Before adding it, remove the lines that were already released:
the ones in this file at the latest `patches-*` tag. Internal and tooling tasks get no line.

After a rebase onto a new upstream version, add `- Updated to Munin Map X.Y.Z` (trimming the released
lines first, as above); a release on a new upstream version fails without it. Only lines starting with
`- ` are read.
- TASK-43: Bosses and big enemies on the map, with their current health
- TASK-46: Ore no longer covers map markers and their labels
- TASK-50: The fork's group in the left bar is now called Patches, and links to the list of everything the fork changes
- Updated to Munin Map 3.4.2
- TASK-49.1: Tooltip mode: hover says what a thing is, a click is for doing something (a Tooltips switch in the Patches group, off by default)
- TASK-49.2: Tooltip mode names trees, bushes, rocks, plants and ore under the pointer, with the wood a tree gives; tree kinds that each give one wood, under the game's names (Timber tree, Ancient tree, Swamp tree, Scorched tree, Yggdrasil shoot)
- TASK-49.3: Tooltip mode: a square's activity (time spent, deaths, trails, building, lag) is a tooltip while Ctrl is held, not a popup on a click
- TASK-49.4: Tooltip mode: Ctrl + click on the map opens a place window with the biome, the weather and what an alt biome changes (the enemies it adds and keeps out, and more)
- TASK-52: Alt biome stripes are drawn after a page reload
- TASK-49.5: Tooltip mode: a click on a base shows what it is built of (stations and upgrades, furniture, building), and a click on overlapping icons asks which one
- TASK-44: Marker labels near other markers: other spots, short stacks, hover for the rest
- TASK-20: What waits for a claimed player (the base name field, Rename, Hide; the pin's kind and label, Add pin, Ping) is greyed out until you claim
- TASK-53: Popups pan clear of the top bar and the side panel; a tall one scrolls inside
- TASK-54: Count badges can be switched off: every marker is then drawn as its own icon at every zoom
- TASK-55: Subcategories for marker layers: show or hide each kind (Frost caves, Haldor...) on its own, and go through one kind at a time
