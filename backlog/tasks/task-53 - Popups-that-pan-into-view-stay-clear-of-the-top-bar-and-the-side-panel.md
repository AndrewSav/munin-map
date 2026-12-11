---
id: TASK-53
title: Popups that pan into view stay clear of the top bar and the side panel
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11T04:36:11Z'
updated_date: '2026-12-11T04:43:14Z'
labels: []
dependencies: []
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A popup that pans the map to fit (Leaflet autoPan) fits itself inside the map's rectangle, which runs under the top bar and the side panel, so it can stop with part of it hidden under them. Only the place window (patches/place-window.js) passed margins from app.visibleArea(). A popup taller than the map can't fit at all and runs off the bottom (its top kept in view, under the top bar). Popups that never pan (autoPan: false: a portal's other end, a creature) stay as they are.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A popup that pans into view ends clear of the top bar and, when open, the side panel
- [x] #2 A popup taller than the area left visible scrolls inside, so all of it can be reached
- [x] #3 Popups with autoPan off still don't pan
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. New web/js/patches/popup-fit.js: wrap L.Popup.prototype._adjustPan and _updateLayout. Before each, a popup with no margins of its own gets autoPanPaddingTopLeft/BottomRight from app.visibleArea() (+8 px), and a maxHeight that fits the visible area (Leaflet then scrolls its content).
2. One marked import in web/js/app.js.
3. Check headless: a base window, a pin form and a marker popup near the panel and the top bar end clear of both; a tall popup scrolls; the creature popup still does not pan.
4. PATCHES.md entry, release-notes line.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found two causes: Leaflet fits a popup inside the map container, which runs under the top bar and the side panel (only the place window passed margins); and a popup whose content grows after it opens is not panned again unless the caller calls update() (the pin form's claim block loads afterwards; the base window does call update()). Upstream v3.4.2 and its history never set pan margins: the same behaviour there. popup-fit.js wraps L.Popup _adjustPan (margins from app.visibleArea() + 8 px, unless the popup sets its own) and _updateLayout (maxHeight to the visible height), and re-lays out, re-places and re-pans a popup when a ResizeObserver sees its content change size.
Checked headless, tooltip mode off and on: the base window opened with the base just inside the top-left corner of the visible area ends at 348,60 (visible area 340,52), zooms 8 and 10; from the tooltip-mode chooser it is 816 px tall and scrolls, ending at 876 of 900; the pin form at the top-left ends at 348,60. A popup with autoPan off that grows after opening does not move the map. Testing note: a right click at the corner of the whole-world view still can't fit: the map's pan limit stops it.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Popups that pan into view now end clear of the top bar and the side panel, a popup taller than the visible area scrolls inside, and a popup that grows after opening is fitted again. New web/js/patches/popup-fit.js, imported from one marked line in app.js. Verified headless (base window, chooser, pin form; autoPan-off popup unchanged). Not checked on a phone.
<!-- SECTION:FINAL_SUMMARY:END -->
