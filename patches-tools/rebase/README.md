# Rebasing `patches` onto an upstream release

How `patches` moves to a new upstream release (decision-1: onto release tags only), and what each
rebase taught. Add an entry after every rebase that taught something new.

## The routine

1. `git fetch upstream --tags` and find the new release tag (`vX.Y.Z`); read what it changed:
   `git log --oneline <old>..vX.Y.Z` and `git diff --stat <old> vX.Y.Z`.
2. Uncommitted work: commit it first, or set it aside (`git stash push -u`). Fork changes upstream
   has now taken in are dropped here, with their PATCHES.md entries and release-notes lines.
3. `git rebase vX.Y.Z`. At each conflict, keep both sides, then reshape our part so the spot is
   less likely to conflict again (CLAUDE.md).
4. Build and deploy to the local test server (`patches-tools/local-test/deploy.ps1`) and check what
   the release changed together with our features near it.
   Always check the parts of ours that git can't flag, because they reach into upstream at run
   time instead of through an edited line:
   - Tooltip mode (`web/js/patches/tooltip-mode.js`): with Tooltips on, a raid's area, icon and
     Markers-list row must open no popup, and a player must have one tooltip, not two. It wraps
     `RaidLayer.draw`, replaces `openInvasion` and unbinds the players' Leaflet tooltips.
   - The same file and `activity-tip.js`: with Tooltips and Time spent on, Ctrl over a coloured
     square must show its activity (it calls the activity layer's `trailAt`, `trailHtml`,
     `heatHtml`, `hotHtml`, `buildHtml` and `nearestBase`, and rewrites two row texts of the
     Activity card by their exact wording).
   - Marker labels (`web/js/patches/labels.js`): replaces upstream's label pass in `MarkerGL.draw`
     and reads its locals by name (`placed` with `it, x, y, n`, `grow`, `v`, `key`, `labelWidth`,
     `labelImage`, `labelBudget`, `layer.image`, `zoomEndAt`, `owner.hover`). If upstream changes
     its label rules (zoom 5, fades, always-labelled kinds), carry them over.
   - Base window (`src/Patches/BaseSummary.cs`): it repeats upstream's base clustering
     (`Structures.Bases`: 64 m cells, neighbours joined, the base settings) to find a base's pieces.
     If upstream changes how bases are found, change it to match, or the window says "Not known".
   - Vegetation kinds (`src/Patches/VegKinds.cs`, `web/js/patches/veg-kinds.js`): kinds 39 and 40
     are the fork's by number, not in upstream's enum. If upstream added a kind, move ours.
   - Caches on disk (since 3.4.4): `structures-cache.txt`, `ruins-cache.txt` and `location-ground.txt`
     are trusted when `ChunkCache.Stamp` matches, which is upstream's version and the game's, not the
     fork's build. If a fork change alters what upstream writes to them (chunk JSON, what goes into a
     fingerprint, a location's ground), put something of ours in the stamp, or a new fork build on the
     same upstream version keeps serving the old data.
5. `patches-tools/release-notes.md`: add `- Updated to Munin Map X.Y.Z` (trimming released lines first).
6. Point `main` at the release with `git branch -f main vX.Y.Z` (it mirrors upstream; don't `git pull`
   into it), then force-push `patches` (with the user's OK).

## Lessons

### 3.4.3 → 3.4.4 (2026-12-25)

- No conflicts; server code only (the first sweep after a restart skips what didn't change).
- One deploy doesn't test a cache change: the first start after an update rebuilds everything, and only
  the second (`deploy.ps1 -NoBuild`) reads the new caches. Checked by comparing what the map served
  after each: the same chunks and revs (the index lists them in another order), the same regions, and the
  same base windows (`Structures.AllPieces` needs the pieces the first sweep fills in for skipped chunks).

### 3.4.2 → 3.4.3 (2026-12-24)

- No conflicts. The release's only code change was our own alt biome fix (MUN-52, upstream PR #36).
  Its commit on `patches` also held the PATCHES.md entry and backlog notes, so the rebase didn't drop
  the commit, only its `ground.js` edit; the PATCHES.md entry had to be removed by hand afterwards.
- `main` had a rewritten copy of upstream's 3.4.2 commit (a `git pull` had rebased it), so it could not
  be fast-forwarded. The content was the same as the tag; `main` was reset to the new tag.

### 3.4.1 → 3.4.2 (2026-12-07)

- The release contained a fork fix upstream had merged (portal links, our TASK-51, upstream PR #34).
  Our port of it was still uncommitted, so it was dropped before rebasing instead of being skipped
  during the rebase; TASK-51 notes record that upstream took it.
- One conflict, in `web/js/layers/markers.js`: TASK-45's `items.push(...extraMarkers())` line sat
  directly above the portal-lines loop that upstream rewrote. Resolved by keeping both, with our line
  now after upstream's loop, next to the `this.list = …` line, which upstream changes rarely.
- Upstream's `ui.js` change (the Portals list shows linked pairs) merged cleanly with the fork's
  `ui.js` lines. Checked together on the test server: portal links and the Portals list,
  bosses, the Patches group.
