---
id: TASK-48
title: Show a creature's health on the map only when it is hurt
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T00:05:10Z'
updated_date: '2026-12-06T00:08:15Z'
labels:
  - web
dependencies:
  - TASK-45
references:
  - web/js/patches/creatures.js
type: feature
ordinal: 52000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Most bosses and big enemies on the map are at full health, and every one of them takes a second label line for it (and bosses a health bar), which takes label space from the markers around them. Show the health line only when the health is less than full, for bosses and big enemies alike. The popup keeps showing the health.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A boss or big enemy at full health is labelled with its name and stars only: no health line
- [x] #2 One below full health (what the label would show as under 100%) also gets the health line, as now
- [x] #3 A boss's health bar shows only when its health line does
- [x] #4 A creature that gets hurt or heals to full changes its label without fading out and in
- [x] #5 The popup still shows the health whatever it is
- [x] #6 PATCHES.md entry for bosses and big enemies says so
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Hurt means the label's own text is under 100% (healthText rounds, so 4999.6/5000 counts as full). The boss bar follows the health line, as asked: it took label space too. Tested in headless Chrome with test data: a hurt troll and hurt Bonemass showed two lines (and the bar), full-health bears one; Bonemass healed to full in the next poll and its label became name only, its fade staying at 1 throughout (5 s). Popup unchanged (always shows health). No release-notes line: TASK-43 is unreleased.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
A boss's or big enemy's label shows the health line (and a boss's bar) only when the health text is under 100%; at full health only name and stars, one line of label space. The label stays the same label (same key) as it changes, so it doesn't fade. PATCHES.md bosses entry updated.
<!-- SECTION:FINAL_SUMMARY:END -->
