---
id: TASK-49.3
title: 'Tooltip mode: the square''s activity as a Ctrl tooltip'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T09:51:43Z'
updated_date: '2026-12-09T21:53:33Z'
labels:
  - web
dependencies:
  - TASK-49.1
parent_task_id: TASK-49
type: feature
ordinal: 58000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Today the activity layers (trails, time spent, deaths, new building, lag hotspots) open a popup on a click almost anywhere in a busy area, which competes with every other click. In the tooltip mode the same information becomes a tooltip shown only while Ctrl is held, and a plain click on empty ground opens nothing (the place window is Ctrl + click, TASK-49.4). The square's time spent is fetched from the server (data/activity/zone.json).

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 With an Activity layer on, holding Ctrl over the map shows the 64 m square's activity under the pointer as a tooltip: what today's activity popup shows, for the layers that are on
- [x] #2 In the tooltip mode a click no longer opens the activity popup
- [x] #3 Moving with Ctrl held doesn't flood the server: fetches wait a moment and are cached per square; long player lists are capped
- [x] #4 A short line in the Activity section says "Hold Ctrl over a square for more info"
- [x] #5 Written per decision-2; PATCHES.md updated
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. `web/js/patches/activity-tip.js` (ours): the square's activity as a thing for the tooltip mode, built from upstream's own section builders on the activity layer (trailAt, trailHtml, heatHtml, hotHtml, buildHtml, nearestBase), so it says what the popup says. Time spent and deaths come from data/activity/zone.json: fetched only after the pointer has rested 200 ms on a square, cached per square for a minute, "loading" shown meanwhile.
2. tooltip-mode.js: track Ctrl; while it is held the tooltip is the activity under the pointer (nothing else), following the pointer. On touch, until the place window exists (TASK-49.4), a tap on ground with nothing else pins the same tooltip.
3. Upstream: one marked line in layers/activity.js onClick (no popup in the mode), one in ui.js handing the Activity card to our file for the "Hold Ctrl over a square for more info" line and the two row texts that say "click".
4. Test in headless Chrome with real activity data, count the fetches while sweeping with Ctrl held; PATCHES.md, release notes, rebase routine (run-time use of the activity layer's methods).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built 2026-12-10. `web/js/patches/activity-tip.js` (ours) builds the tooltip from the activity layer's own section builders (trailAt, trailHtml, heatHtml, hotHtml, buildHtml, nearestBase), so it says what the popup says; tooltip-mode.js tracks Ctrl and shows that thing alone while it is held, following the pointer. Upstream: one marked line in layers/activity.js onClick and one in ui.js (plus their imports).

Choices made while building:
- While Ctrl is held the tooltip is the activity only, also over a marker; where the layers that are on have nothing, there is no tooltip.
- zone.json is asked for only after the pointer has rested 200 ms on a square, one request at a time, answers kept a minute; "Time spent and deaths: loading…" meanwhile. The player list is capped at 8 with "and N more" by upstream's heatHtml.
- In the mode the rows "Click a square for who and how long" and "Busy areas: click one for why" read "Where players spend their time" and "Busy areas that cost frame rate".
- Touch: the criterion "on a touch screen the square's activity is in the place window" was removed here because TASK-49.4 criterion 3 carries it and the place window does not exist yet. Until then a tap on ground with no marker pins the same tooltip, and the hint line reads "Tap a square for more info". TASK-49.4 should move it into the window.

Checked in headless Chrome with GPU on the copied live world:
- Time spent and Deaths on, Ctrl over the busiest square: at once the heading and "loading", then time spent with who, how long and last here, and the deaths count; one request. Ctrl released: the marker tooltip is back. A click there: no popup.
- A fast sweep over about 200 spots with Ctrl held: no requests; one more on resting. A square with no data: no tooltip.
- Lag hotspot section shown from real data. Trails and New building had no data in this world for the period, so those two sections were checked with made-up data put into the layer: both shown, alone and together.
- Frames 16.7 ms median, 16.8 worst while moving with Ctrl held.
- Touch emulation: a tap on a square shows the tooltip, no popup.

Not checked: a real phone; macOS.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
In the tooltip mode the square's activity is a tooltip shown while Ctrl is held, and a click on a coloured square opens nothing.

- `web/js/patches/activity-tip.js`: the tooltip, from upstream's own section builders; server requests only on rest, cached a minute; the Activity card's hint line and row texts.
- tooltip-mode.js: Ctrl state; an interim tap on touch screens until the place window (TASK-49.4).
- Upstream: marked lines in layers/activity.js and ui.js.

Verified in headless Chrome on the copied live world (time spent, deaths, hotspots from real data; trails and building from made-up data; no popup on click; no requests during a sweep; steady frames). PATCHES.md, release notes and the rebase routine updated.

Follow-up in TASK-49.4: the touch-screen activity moves into the place window.
<!-- SECTION:FINAL_SUMMARY:END -->
