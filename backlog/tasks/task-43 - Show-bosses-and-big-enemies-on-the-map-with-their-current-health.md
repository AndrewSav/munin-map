---
id: TASK-43
title: Show bosses and big enemies on the map with their current health
status: Done
assignee:
  - '@claude'
created_date: '2026-12-04T19:50:44Z'
updated_date: '2026-12-05T10:53:38Z'
labels:
  - plugin
  - web
dependencies: []
type: feature
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A group can't always finish a boss in one session, and nothing tells them afterwards where it is, how much health it has left or how long they have before it heals. The map can show that, and the same for the bigger, rarer enemies.

Munin runs in the server, which has every creature's position and health, so players need no client mod.

**Decided:**
- Two switches in the left bar's Settings group, **Bosses** and **Big enemies**, both off by default and remembered per browser. No server setting: any visitor can turn them on.
- Each switch has a checklist under its arrow, like the Ore row's, to show or hide each type on its own. A type is a name players know, so all of its prefabs go together (Bear is `Bjorn` and `Bjorn_sleeping`, Kall Fimbulbringer is all three forms).
- No Telegram or Discord posts.

**Bosses** (prefab names from the 1.0.32 game data):
- Eikthyr `Eikthyr`, The Elder `gd_king`, Bonemass `Bonemass`, Moder `Dragon`, Yagluth `GoblinKing`, The Queen `SeekerQueen`, Fader `Fader`, Kall Fimbulbringer `FrozenKing`, `FrozenKing_p2`, `FrozenKing_p3`. The game flags these as bosses (`Character.m_boss`). It also flags `Hive` and `TheHive`, which have no English name and look unused.
- Mini-bosses, which the game doesn't flag: Brenna `Skeleton_Hildir`, Geirrhafa `Fenring_Cultist_Hildir`, Zil & Thungr `GoblinBruteBros`, `GoblinShaman_Hildir`, `GoblinBrute_Hildir` (most also have a `_nochest` variant), Lord Reto `Charred_Melee_Dyrnwyn`.

**Big enemies** (display name, prefab):
- Bear `Bjorn`, `Bjorn_sleeping`
- Troll `Troll`, `Troll_sleeping`
- Abomination `Abomination`
- Writhan `Writhan`
- Vile `Unbjorn`
- Lox `Lox`
- Serpent `Serpent`
- Gjall `Gjall`
- Seeker Soldier `SeekerBrute`
- Fallen Valkyrie `FallenValkyrie`
- Morgen `Morgen`, `Morgen_NonSleeping`
- Barka `Barka`
- Gammeltroll `TrollFrost`
- Moose `Moose`
- Krigen `JotunWarrior`, `JotunWarriorDualWield`
- Hexen `JotunWitch`

**How the game treats a creature nobody is near** (read from the 1.0.32 code and game data, not tested in game):
- All of the above are saved with the world, so they survive restarts. Nothing was found that despawns a boss when players leave or die. Night-only spawns despawn by day, and raid creatures after the raid, once they are loaded again.
- The creature doesn't move, and its stored `health` stops changing. Healing is applied in one go when a player comes back: `BaseAI.UpdateRegeneration` heals max health / `m_regenAllHPTime` for each second of world time since the stored `lastWorldTime`.
- `m_regenAllHPTime` is 3600 s for all of these except Bear and Vile (3000 s) and `FrozenKing_p2` (so long that it never heals). So the stored health alone is misleading: it has to be worked out from the time passed.
- World time stands still while the server is empty, so damage keeps then. It runs while anyone is online anywhere, and sleeping skips it ahead.
- The stored `health` is missing at full health. `max_health` has the star level in it already.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The Settings group has a Bosses switch and a Big enemies switch, both off by default, each remembered in the browser; with both off the map looks as it does today
- [x] #2 With Bosses on, every living boss and mini-boss listed in the description is on the map with its name, a health bar, and its current and full health as x/y (z%), e.g. 2150/5000 (43%)
- [x] #3 With Big enemies on, every living enemy listed in the description is on the map with its name, stars, and its current and full health in the same x/y (z%) form
- [x] #4 While players are near one, its position and health on the map follow the game within a few seconds, and a newly spawned one appears without waiting for the next world sweep
- [x] #5 When nobody is near, the health shown includes the healing since then: on the local server, a damaged boss left for several minutes of world time has the health the map showed when a player returns
- [x] #6 Clicking one shows its current and full health as x/y (z%), how long until it is fully healed, and how long ago a player was last near it; with the server empty it says healing is paused
- [x] #7 A killed or despawned one disappears from the map within a few seconds
- [x] #8 After a server restart the ones still alive are shown again with the right health
- [x] #9 Tamed animals and raid creatures are not shown
- [x] #10 Ones on unexplored ground are not shown or sent to the browser, except to viewers with Spoilers on (TASK-1)
- [x] #11 No Telegram or Discord message is sent about any of them
- [x] #12 The game code the healing calculation copies is in patches-tools/game-update/watch.txt
- [x] #13 PATCHES.md has an entry for this change: what changes for players and admins, and how it differs from upstream
- [x] #14 Bosses and Big enemies each have a checklist like the Ore row's, with one entry per type (display name), that shows or hides that type on its own; all types are ticked at first, and the choices are remembered in the browser
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Server, src/Patches/Creatures.cs: the prefab table (name, group boss/enemy), the set of living ones by ZDOID. Filled by the world sweep (one marked line in WorldSweep.cs) and, for new ones, by a Harmony postfix of our own on ZDOMan.AddIfPortal, which every object a player's game sends passes (as Vehicles does).
2. A main-thread loop (one marked line in MuninMap.cs) reads position, health, max_health, level and lastWorldTime from the ZDOs once a second while a browser is asking, and otherwise only drops the dead now and then. Health = stored + max / m_regenAllHPTime x world time since lastWorldTime, capped, as BaseAI.UpdateRegeneration. Tamed and raid creatures are left out.
3. data/creatures.json, routed from Access.Handle (ours): filtered by explored ground per viewer, everything with Spoilers on. Not sent over the websocket, which is the same for everyone and could not be filtered. The page polls it every 2 s, only while a switch is on and the page is visible.
4. Page, web/js/patches/creatures.js (one marked import in app.js): two Settings rows with checklists, markers (the creature's trophy icon from the game), health bar, label x/y (z%), popup.
5. patches-tools/game-update/watch.txt, PATCHES.md, docs/ADVANCED.md, release-notes.md.
6. Test on the local server: spawn, damage, leave, come back, compare; restart; kill.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built: src/Patches/Creatures.cs, web/js/patches/creatures.js, one marked line each in WorldSweep.cs, MuninMap.cs and app.js. Tested on the local server without a player, with creatures made by a scratch plugin: healing sum (100/500 left 1000 s ago reads 238.9; a two-star troll 900/1800 left 100 s ago reads 950), missing stored health reads full, tamed and raid ones left out, one on unexplored ground sent only with the spoiler cookie, a restart keeps them, removed ones go within seconds. In a headless browser: off by default with no requests, switches and checklists remembered over a reload, label, bar and popup follow changes. Still to check in the game: health continues without a jump when a player comes back, positions follow, new spawns and kills.

In-game check on the local server (2026-12-05, one player): walking up to the damaged Eikthyr, the map's projected 251.8/500 became the game's own 252.4 two seconds later (troll: 1140.5 -> 1142.5), so no jump. Position and health then followed every few seconds while it was led around and hit. Killed ones went within 4 s. An Eikthyr summoned at an altar appeared within seconds, and froze with 'paused' once the player left. Bosses tested in game or with created ZDOs: Eikthyr, The Elder, Bonemass, Kall Fimbulbringer (p2: does not heal). The other listed prefabs, mini-bosses included, were read from the game's data but not spawned. Test creatures came from a scratch plugin outside the repo; it is removed and the test world restored from a copy taken before.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bosses and Big enemies switches in Settings (off by default, remembered per browser), each with a per-type checklist. Living ones are shown with the trophy icon, name, stars and health as x/y (z%), and bosses also get a health bar. Health is projected with the game's own healing sum (BaseAI.UpdateRegeneration) for ones nobody is near, and the popup gives time to full health and when a player was last near. Server: src/Patches/Creatures.cs (sweep and arriving-ZDO hooks, a 1 s main-thread loop only while someone asks, per-viewer data/creatures.json filtered by explored ground). Page: web/js/patches/creatures.js. One marked line each in WorldSweep.cs, MuninMap.cs and app.js, and one in our Access.cs. Verified on the local server in game and in a headless browser (see notes). Not in 3D. Follow-up: DRAFT-10 (dungeon contents) will apply to these markers too.
<!-- SECTION:FINAL_SUMMARY:END -->
