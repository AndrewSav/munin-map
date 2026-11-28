---
id: TASK-38
title: 'Rebase onto 3.4.1: drop TASK-36, now upstream'
status: Done
assignee:
  - '@claude'
created_date: '2026-11-25T13:56:41Z'
updated_date: '2026-11-28T21:23:06Z'
labels:
  - rebase
dependencies: []
type: chore
ordinal: 44000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
TASK-36 merges System.Memory and System.Runtime.CompilerServices.Unsafe into MuninMap.dll (two marked lines in src/ILRepack.targets) because Valheim 1.0.30 stopped shipping them. The same fix was offered upstream on branch fix/system-memory. On the next rebase onto an upstream release, check whether upstream now merges them; if it does, the fork change is no longer needed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 On the next rebase, upstream src/ILRepack.targets is checked for System.Memory and Unsafe in its InputAssemblies
- [x] #2 If upstream has them: the TASK-36 lines are gone from src/ILRepack.targets (the rebase drops or resolves them) and the TASK-36 entry is removed from PATCHES.md
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-29: upstream 3.4.1 is our PR #32 (fix/system-memory) plus the version bump. Rebased patches (95 commits) from v3.4.0 onto v3.4.1: one conflict, src/ILRepack.targets at the TASK-36 commit, resolved to upstream's version, so the fork no longer touches that file (git diff v3.4.1..patches -- src/ILRepack.targets is empty). The old tip and the new differ only by upstream's 3.4.1 changes. Removed the TASK-36 PATCHES.md entry; release notes: "Updated to Munin Map 3.4.1".
The lessons-learned criterion became a standing rule in CLAUDE.md (after every rebase, write down what it taught in patches-tools/rebase/README.md); this rebase taught nothing new, so no entry. The "upstream has not" criterion no longer applies.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Rebased patches onto upstream 3.4.1 (our System.Memory PR plus the version bump). The one conflict, src/ILRepack.targets, resolved to upstream, so TASK-36 no longer changes any upstream file; its PATCHES.md entry is gone and the release notes say "Updated to Munin Map 3.4.1". The rebased build runs on the local server as 3.4.1 with no load warning. Standing rule added to CLAUDE.md: after every rebase, write down what it taught in patches-tools/rebase/README.md.
<!-- SECTION:FINAL_SUMMARY:END -->
