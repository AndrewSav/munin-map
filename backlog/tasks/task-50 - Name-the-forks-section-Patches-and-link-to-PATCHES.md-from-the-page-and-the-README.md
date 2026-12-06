---
id: TASK-50
title: >-
  Name the fork's section Patches and link to PATCHES.md from the page and the
  README
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T04:59:58Z'
updated_date: '2026-12-06T05:27:40Z'
labels:
  - web
dependencies: []
type: feature
ordinal: 54000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make it clear on the page and in the repository which parts are the fork's.

- The fork's group in the left bar is called "Settings" (web/js/patches/patches-settings.js), which doesn't say it is ours. Rename it "Patches", matching the page's own name for the fork ("Munin Map Patches", TASK-32).
- In that group, a link to PATCHES.md, the full list of the fork's changes: the PATCHES.md of the fork release the server runs (its patches-* tag, e.g. patches-3.4.1-3), so a visitor reads about what their server has, not what the next release will. The version and repository URL are already sent to the page (Patches/ForkVersion.cs, repo_url).
- A note at the top of README.md saying this is a fork and linking to PATCHES.md for the differences (one marked line in an upstream file, decision-2).

Came out of the tooltip discussion (TASK-49), but doesn't depend on it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The fork's group in the left bar reads "Patches" instead of "Settings"
- [x] #2 The group has a link to PATCHES.md at the fork release the server runs; without a known release it links to the patches branch
- [x] #3 README.md starts with a short note that this is a fork, linking to PATCHES.md, as one marked edit
- [x] #4 PATCHES.md's entry for the fork's group and name is updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done on patches. The group is built by patches-settings.js; ui.js's card() remembers folding by title, so a viewer who had folded 'Settings' sees 'Patches' open once. Link worked out when hovered or clicked (the config can arrive after the bar is built): release build 3.4.1-3 -> .../blob/patches-3.4.1-3/PATCHES.md (checked: 200), dev build -> .../blob/patches/PATCHES.md (what the local test server shows). README: a quote line under the tagline with an HTML marker comment. Also renamed in PATCHES.md (Spoilers, Clock, Bosses entries), docs/ADVANCED.md (Spoilers row, the reveal_all note) and comments in creatures.js and spoilers.js.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The fork's left-bar group is now 'Patches' and ends with a link, 'Everything this fork changes', to PATCHES.md at the fork release the server runs (the patches branch for a dev build). README starts with a note that this is Munin Map Patches, a fork, linking to PATCHES.md (one marked line). PATCHES.md's fork-name entry describes the group and link and links TASK-50; other mentions of the Settings group renamed. Release-notes line added.
<!-- SECTION:FINAL_SUMMARY:END -->
