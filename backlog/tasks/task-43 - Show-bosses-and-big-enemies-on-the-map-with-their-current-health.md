---
id: TASK-43
title: Show bosses and big enemies on the map with their current health
status: To Do
assignee: []
created_date: '2026-12-04T19:50:44Z'
updated_date: '2026-12-04T20:18:51Z'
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
- [ ] #1 The Settings group has a Bosses switch and a Big enemies switch, both off by default, each remembered in the browser; with both off the map looks as it does today
- [ ] #2 With Bosses on, every living boss and mini-boss listed in the description is on the map with its name, a health bar, and its current and full health as x/y (z%), e.g. 2150/5000 (43%)
- [ ] #3 With Big enemies on, every living enemy listed in the description is on the map with its name, stars, and its current and full health in the same x/y (z%) form
- [ ] #4 While players are near one, its position and health on the map follow the game within a few seconds, and a newly spawned one appears without waiting for the next world sweep
- [ ] #5 When nobody is near, the health shown includes the healing since then: on the local server, a damaged boss left for several minutes of world time has the health the map showed when a player returns
- [ ] #6 Clicking one shows its current and full health as x/y (z%), how long until it is fully healed, and how long ago a player was last near it; with the server empty it says healing is paused
- [ ] #7 A killed or despawned one disappears from the map within a few seconds
- [ ] #8 After a server restart the ones still alive are shown again with the right health
- [ ] #9 Tamed animals and raid creatures are not shown
- [ ] #10 Ones on unexplored ground are not shown or sent to the browser, except to viewers with Spoilers on (TASK-1)
- [ ] #11 No Telegram or Discord message is sent about any of them
- [ ] #12 The game code the healing calculation copies is in patches-tools/game-update/watch.txt
- [ ] #13 PATCHES.md has an entry for this change: what changes for players and admins, and how it differs from upstream
- [ ] #14 Bosses and Big enemies each have a checklist like the Ore row's, with one entry per type (display name), that shows or hides that type on its own; all types are ticked at first, and the choices are remembered in the browser
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
