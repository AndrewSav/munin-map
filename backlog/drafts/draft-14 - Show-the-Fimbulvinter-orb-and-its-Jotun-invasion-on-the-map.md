---
id: DRAFT-14
title: Show the Fimbulvinter orb and its Jotun invasion on the map
status: Draft
assignee: []
created_date: '2026-12-17T05:29:16Z'
updated_date: '2026-12-17T05:44:38Z'
labels:
  - web
  - server
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The Orb of Fimbulvinter is never in the world's location list, which Munin's Landmarks rule reads (src/World/Markers.cs), so it never shows. In Valheim 1.0.32 its location entry (FimbulLocation01) is disabled; destroying the start orb at the end of a Mörkhalla (FimbulvinterOrb_start) starts the persistent event jotun_invasion, the only PersistentEvent in the game, which spawns FimbulLocation01 as plain objects (BlackIce_Core and shards, a SpawnArea of Jotun warriors and witches) with 250 to 800 ice shelves in water around it. Up to 3 at once, in the Meadows, Black Forest, Swamp, Mountains or Plains, 1000 to 12000 m from the centre, at least 400 m apart, radius 100 to 300. Destroying BlackIce_Core ends it and drops Hateful Blood.
<!-- SECTION:DESCRIPTION:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
