---
id: TASK-41
title: 'Release notes: link upstream release notes on "Updated to Munin Map X.Y.Z"'
status: Done
assignee:
  - '@claude'
created_date: '2026-11-29T00:34:45Z'
updated_date: '2026-11-29T00:35:12Z'
labels:
  - release
dependencies: []
type: chore
ordinal: 47000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
After a rebase onto an upstream release the fork release notes say "Updated to Munin Map X.Y.Z" (CLAUDE.md), but a reader who wants to know what upstream changed has to go and find upstream release themselves. Upstream publishes a GitHub release for each version tag (cocopuff2u-gaming/munin-map, releases/tag/vX.Y.Z).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 release-tag.sh notes turns a line "- Updated to Munin Map X.Y.Z" into one that also links upstream GitHub release for vX.Y.Z
- [x] #2 The link is added by the script, so release-notes.md keeps the plain line and nobody has to write the link
- [x] #3 Checked by running release-tag.sh notes on patches-3.4.1-1 (the link appears and opens) and on a release without such a line (output unchanged)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
release-tag.sh notes on patches-3.4.1-1: "- Updated to Munin Map 3.4.1 ([upstream release notes](https://github.com/cocopuff2u-gaming/munin-map/releases/tag/v3.4.1))", link opens (200); on patches-3.4.0-13 (no such line) the output is as before. Tested locally with python3 shimmed to python.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
release-tag.sh notes now appends a link to upstream GitHub release (releases/tag/vX.Y.Z) to the "Updated to Munin Map X.Y.Z" line; release-notes.md keeps the plain line.
<!-- SECTION:FINAL_SUMMARY:END -->
