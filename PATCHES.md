# Changes from upstream

This fork ([AndrewSav/munin-map](https://github.com/AndrewSav/munin-map), branch `patches`) is
Munin Map ([cocopuff2u-gaming/munin-map](https://github.com/cocopuff2u-gaming/munin-map)) with
the product changes below on top. Each is rebased onto every upstream release.

Only changes to what the plugin and the map do are listed here. The fork's own tooling (the
local test server, CI, the backlog) is not. Each entry ends with links to its
backlog tasks, which have the full details: the one that added it, then those that improved it.

## Spoiler switch: the whole world and planned locations

With `reveal_all = true`, the left bar's **Patches** group gets a **Spoilers** switch,
off by default for each viewer. Flipping it reloads the page, which comes back at the same view.

- **Spoilers off:** the map looks exactly as it does with `reveal_all = false`: fog of war, and
  only explored ground and what stands on it.
- **Spoilers on:** no fog, the whole generated world, and also the locations the game has
  planned but not built yet. These are boss altars, mini-boss lairs, dungeons, traders,
  camps & resources and landmarks.
  - A planned location's popup says it hasn't been generated yet.
  - Some locations get several candidate sites and are only ever built once: the traders and
    the Forge of Potential. For these, the popup says it is one of N possible sites.
- **With `reveal_all = false`,** nothing changes.

How it differs from upstream:
- Upstream `reveal_all` removes the fog for every visitor. Here, turning it on only makes
  the switch available, and each viewer decides.
- Upstream never shows locations the game hasn't built yet.
- No new settings.
- **Keeps the record of explored ground.** Upstream's `reveal_all` is meant for testing, and
  while it is on, the saved record of explored ground becomes "the whole world", so turning
  `reveal_all` off later leaves the map fully revealed. This fork makes `reveal_all` an everyday
  setting, so it always saves the real record. A world that has run with upstream's
  `reveal_all` can be repaired: stop the server, delete the world's `fog.png` and `fog.grid` in
  Munin's data folder, and start it again. Munin rebuilds the record from the zones players have
  visited, cartography tables and traces, with 64 m-square edges instead of exact trails.

Task: [TASK-1](backlog/tasks/task-1%20-%20Show-planned-locations-on-the-map-when-reveal_all-is-on.md)

## In-game day and time on the map

A **Clock** switch in the left bar's **Patches** group, off by default and remembered in each
browser. When on, a chip at the left end of the bottom-left row (beside coordinates, biome and
wind) shows the game's day and time, such as "Day 205 · 06:34", with a moon at night.

- It uses the game's own clock: 06:00 is sunrise and 18:00 sunset, and the day number matches
  the stats panel's.
- It stands still while nobody is on the server (the game pauses its clock then), and runs fast
  while everyone sleeps and the game fast-forwards to morning.
- It is hidden while the page is disconnected, and on a server that doesn't send the time.

How it differs from upstream:
- Upstream has no clock on the map. Off by default, because the game itself shows none.
- The players update gains a `clock` field (world time, day length, day, time of day, night).
  Nothing existing changes. No new server settings.

Task: [TASK-2](backlog/tasks/task-2%20-%20Show-in-game-day-and-time-in-the-map-HUD.md)

## Steam IDs left out of the public stats

The public stats (`data/stats.json`) no longer give away players' Steam IDs. Nothing changes on
the page: it finds players by name, as before.

How it differs from upstream:
- Upstream's public stats give each player a `key` of `<SteamID64>/<character name>`. Here the
  public stats leave `key` out, the way upstream already leaves out `playerId`.
- The stats Munin saves to disk keep the full key, so characters stay apart and existing stats
  files load as before. No new settings.

Task: [TASK-19](backlog/tasks/task-19%20-%20Privacy-stop-publishing-Steam-IDs-in-the-public-stats.md)

## Player access: optionally, only claimed players can change things from the page

Two new settings. At their defaults the server behaves as upstream:

- **`enable_sweep_api`** (default true): false makes `POST /api/sweep` and `/structures/refresh`
  admin-token only.
- **`require_auth`** (default false): true lets only **claimed players** place or remove pins,
  ping or rename or hide bases from the page, or ask for a world sweep by API. Viewing stays open.
  - Players claim their character from the right-click pin form or a base
    popup: pick it from the list of players Munin has seen, enter the **user key** (a long
    random string in `user.token` beside `announce.token`, shared by the admin; no file, no
    claiming). Players are expected to claim their main character: the claim only puts a name
    on pins, pings and base renames, so which of their characters they claim makes little
    difference.
  - The claim belongs to the browser's ID (upstream's **Pin key**, shown as **Browser ID** in the
    pin form and, new, in the base popup); entering it in another browser makes that the same
    player. One player per ID, one ID per player. A browser whose ID holds a claim only switches
    to another ID that holds one.
  - Pins and pings carry the claimed name: the pin form has no name field and middle-click no
    name prompt (the server ignores any name a request sends, and uses the name corresponding
    to the browser's ID instead). Middle-click without a claim says to claim first.
  - The admin unclaims from the players panel (**Claimed players**, in a browser with the admin
    key) or by API, for example after someone claimed the wrong player.
  - Accepted limitations: anyone with the user key can claim any unclaimed character;
    same-name characters on two accounts look alike; the Browser ID is a login
    that travels in a URL query and can land in access logs.

Also, whatever `require_auth` says:
- Who last renamed or hid each base, and when, is kept (`bases-edits.json`), and a renamed base's
  popup names who renamed it ("admin" for the admin token; nothing shown for an anonymous edit).
- `GET /api/bases` (admin token) lists every renamed or hidden base with that record. Upstream
  drops a base's custom name when it is hidden; the list keeps the last one as `previousLabel`,
  so the admin can restore it with `POST /api/base`.
- New endpoints: `data/claim.json`, `data/claimable.json`, `api/claim`, and admin-only
  `api/claims`, `api/unclaim`, `api/bases`.

How it differs from upstream:
- Upstream lets anyone who can reach the map pin, ping and edit bases under any name, and run
  sweeps. Its switches (`web_pins`, `web_pings`, `web_edit_bases`) keep their meaning here: off
  means off for everyone except the admin token holder; `require_auth` only adds the claim on top.
- Chat pins (`!pin`, `!undopin`, `!deletepin`) are unchanged: the game has already identified the
  player.
- The README and docs describe the admin token as a long random string rather than a word.

Task: [TASK-20](backlog/tasks/task-20%20-%20Player-access-control-require_auth-with-claimed-players-enable_sweep_api-strong-token-docs.md)

## Web ping limit per player

Upstream limits web pings to one per visitor every 10 seconds (and 2 seconds between any two),
telling visitors apart by the connection's network address.

- **With `require_auth = true`:** the 10 seconds are per claimed player, so one player's ping
  doesn't make another wait.
- **With `require_auth = false`:** unchanged. Behind a reverse proxy every visitor arrives from
  the proxy's address, so there the limit is shared by everyone.

How it differs from upstream: upstream always keys the limit by network address. No new settings.

Task: [TASK-22](backlog/tasks/task-22%20-%20Per-player-web-ping-limit-with-require_auth.md)

## World seed in Server details

A new server setting, **`show_seed`** (default false). With it on, the stats panel's **Server
details** gets a last line, **Seed**, with the world's seed, so players can look the world up on
seed-map websites without asking. The seed reveals the whole world on those sites, so it is a
spoiler and off by default. With it off, the seed is not sent to the page at all (the config
carries it only when the setting is on). It is not secret from players on the server, though: the
game's own `printseeds` console command prints it (F5, with the `-console` launch option).

How it differs from upstream: upstream never shows or sends the seed.

Task: [TASK-15](backlog/tasks/task-15%20-%20Optional-world-seed-in-Server-details.md)

## Player trails kept across restarts

The activity layer's player trails (the last 3 or 24 hours of where each player went) now
survive a server restart. They are saved to `trails.txt` in the world's folder, beside
`activity.txt`, every `stats_save_interval` (60 s by default) and at shutdown.

- **Clean shutdown:** everything recorded up to then is kept.
- **Crash or killed process:** what was recorded since the last save is lost.
- **On start:** points older than 24 hours are dropped, and so are players listed in
  `hidden_players`. A missing, empty or unreadable file means starting with no trails and a
  warning in the log.

The file holds each player's key (which can be a Steam ID) and name, as `stats.json` does. It
stays on the server and is not sent to the page.

How it differs from upstream: upstream keeps trails in memory only, so every restart empties
them. No new settings.

Task: [TASK-3](backlog/tasks/task-3%20-%20Keep-player-trails-across-server-restarts.md)

## Who built a portal or base, in its popup

A portal's popup and a player base's popup (the editable one included) get a line **Built by
<name>**. A base's builder is the player who placed most of its pieces. The name is the
character's, from the game's own record of who placed the piece, so visitors can't fake it. It
is shown only for a player the map has seen (one in the stats) who is not in `hidden_players`;
otherwise the popup has no builder line.

How it differs from upstream: upstream sends the builder too, but shows it only on the player
card's list of what a player built, not in the popups. No server change, no new settings.

Task: [TASK-17](backlog/tasks/task-17%20-%20Show-who-built-a-portal-or-base-in-its-popup.md)

## Telegram group posts

Munin can post to a Telegram group what upstream posts to a Discord webhook: the server going
online and offline, players joining and leaving, and raids and invasions. Optionally it relays
the game's chat (shouts, or all chat). A bot made with @BotFather posts; nothing written in the
group reaches the game. Setup and settings: docs/ADVANCED.md, "Telegram".

- **Online:** the server's name and address, with buttons to copy the address and, when turned
  on, the server password and the user key, and a button to the map. The address can be set
  (`telegram_post_address`) for a DNS name or a forwarded port.
- **Offline:** the online post is struck through and loses its buttons, and an offline post
  follows. Only on a proper shutdown; Munin waits at most 3 s for it.
- **Raids and invasions:** with a button to the spot on the map.
- **Chat:** shouts, or all chat (`telegram_chat_scope`); whispers never. A player's game sends
  chat to the server only when other players are online to receive it, so a player alone sends
  no chat to post.
- **Updates:** on the first start after a Valheim update a `server_update` post names the old
  and new version and links Steam's patch notes for every version in between; after a Munin
  update a `munin_update` post links its release. The versions last run are kept in
  `versions.txt` in Munin's data folder.
- **Players in `hidden_players`** are left out of every Telegram post, including the names near
  a raid.
- **Which kinds are posted** (`telegram_post`: online, offline, join, leave, raid, chat,
  server_update, munin_update) and which arrive without a notification sound
  (`telegram_post_silent`, the same names) are set per kind.
  Without offline the online post stays as it is at shutdown; without online the offline post is
  sent on its own.
- Posts go out in the background, so a slow or unreachable Telegram never holds up the game.

How it differs from upstream:
- Upstream has Discord only. Discord is unchanged here and works as before, alone or with
  Telegram.
- New settings: `telegram_bot_token`, `telegram_chat_id`, `telegram_topic_id`,
  `telegram_post`, `telegram_chat_scope`, `telegram_post_address`,
  `telegram_post_password`, `telegram_post_user_key`, `telegram_post_silent`.
- The Telegram posts differ from the Discord ones: the password is posted only when turned on,
  the port shown is read from the game's `-port` (the Discord post shows `:1`), hidden players
  are never named, and chat can be relayed (Discord gets no chat).

Tasks: [TASK-18](backlog/tasks/task-18%20-%20Post-Munins-server-notices-and-optionally-chat-to-a-Telegram-group.md), [TASK-34](backlog/tasks/task-34%20-%20Telegram-choose-which-kinds-of-post-are-sent-as-finely-as-which-are-silent.md), [TASK-40](backlog/tasks/task-40%20-%20Telegram-post-when-the-game-server-or-Munin-was-updated-server_update-munin_update.md)

## Predicted ore deposits

With `reveal_all = true` and the new setting `predict_ore = true` (default false), the map shows
where ore deposits will be in zones nobody has visited yet, to viewers who have turned Spoilers on.
The game places ore from the world seed and its own rules when a zone is first generated, so Munin
works the deposits out in advance: inside the game server, it re-runs the game's placement rules for
each zone not generated yet, with the server's own game data (what is placed where, prefabs and
their colliders, the planned locations). A whole world usually takes under a minute, on two
lowest-priority background threads (longer on a slow or busy server; reading the location prefabs it
needs costs about 100 MB of memory); zones a viewer zooms into go first; a restart resumes; after a
game update it works the zones out again by itself. About 99% of deposits match the real ones; near
locations it can be wrong, since which way a location faces is often not decided by the seed. Its
rules are copied from the game's code and verified for Valheim 1.0.32.

On the map, real and predicted ore are one layer, driven by the Ore row:
- **Style**, in the Ore row's checklist, remembered per browser: *Classic* (the default, upstream's
  small filled dots; predicted ones hollow) or *Shapes* (a shape per ore, filled for real and hollow
  for predicted, easy to see zoomed out; ore inside Sunken Crypts is shown in Classic only).
- **Predicted ore**, in the same checklist, shows or hides the predictions; the per-ore checkboxes
  and the Ore switch apply to both.
- A generated zone shows only its real deposits. One a player generates keeps its predictions until
  Munin's sweep has its real ones, so the spot is never empty in between.
- Server details get rows for the server's game version and the predicted deposits, the progress
  while a prediction is being worked out, and a Verified on row with a note when the server runs
  another game version.

How it differs from upstream:
- Upstream shows no predicted ore. New setting `predict_ore`; new endpoints `data/ore.json` and
  `data/predicted-ore.json`; a new file, `predicted-ore.csv`, in the world's data folder.
- Munin runs two background threads at the lowest priority (on Linux through `setpriority`) and
  loads location prefabs in the background. Every tile a browser asks for is passed on to it (one
  line in upstream's `TileStore.Get`), so it can work those zones out first.
- On the WebGL map the fork draws the ore itself (upstream's GPU ore dots are switched off while it
  does), in upstream's look by default. The 3D view and the non-WebGL map keep upstream's ore and
  show no predictions.
- A fork-owned `src/Directory.Build.targets` adds a reference to Unity's physics module; upstream's
  project files are unchanged.

Tasks: [TASK-4](backlog/tasks/task-4%20-%20Predict-ore-deposits-in-unvisited-zones.md), [TASK-4.4](backlog/tasks/task-4.4%20-%20Show-predicted-ore-from-an-extract-file-predict_ore-file.md), [TASK-4.6](backlog/tasks/task-4.6%20-%20In-place-ore-prediction-predict_ore-in-place.md), [TASK-4.7](backlog/tasks/task-4.7%20-%20Keep-only-in-place-remove-file-and-server-modes-ore-extract-back-to-tooling.md), [TASK-35](backlog/tasks/task-35%20-%20Ore-stays-behind-when-the-map-glides-to-a-marker.md), [TASK-46](backlog/tasks/task-46%20-%20Ore-is-drawn-over-map-markers-and-their-labels.md)

## Bosses and big enemies on the map, with their current health

Two switches in the left bar's **Patches** group, **Bosses** and **Big enemies**, show the living
ones on the map. Both are off by default, and each viewer's choice is kept in their browser.

- **On the map:** the creature's trophy as its icon, its name and its stars. A hurt one also shows
  its health as `2150/5000 (43%)`, and a hurt boss a health bar; one at full health shows neither,
  so it takes no more label space than a name.
- **Drawn like the map's other markers:** bosses are named at every zoom, as boss altars are; big
  enemies' names come in at the zoom where other names do, fade like them, and make room for other
  labels (and the other way round). Icons grow with the zoom and follow **Marker size**.
- **Health is what a player would find now.** The game stops updating a creature nobody is near, and
  heals it in one go when someone comes back. The map adds that healing to the last known health.
- **Click one** for its health, the time until it is fully healed and how long ago a player was last
  near. Both times are in game time, which stands still (healing too) while nobody is on the server.
- **Pick the types:** the arrow on each switch opens a checklist.
  - Bosses: the bosses and mini-bosses (Brenna, Geirrhafa, Zil & Thungr, Lord Reto).
  - Big enemies: Bear, Troll, Abomination, Writhan, Vile, Lox, Serpent, Gjall, Seeker Soldier, Fallen
    Valkyrie, Morgen, Barka, Gammeltroll, Moose, Krigen and Hexen.
- **Left out:** tamed animals, creatures of a raid, and everything on unexplored ground (except for a
  viewer with **Spoilers** on).
- The 3D view doesn't show them. Nothing is posted to Telegram or Discord.

How it differs from upstream: upstream shows boss altars, not the bosses. No new settings. The data
comes from a new endpoint, `data/creatures.json`, which the page asks every 2 seconds while a switch is
on. The code is in `src/Patches/Creatures.cs` and `web/js/patches/creatures.js`, with one marked line
each in three upstream files. On the page they are items in upstream's marker list, added through
`web/js/patches/extra-markers.js` (two marked lines in `layers/markers.js`); five marked lines in
`layers/markercanvas.js` let an item bring its own icon and label pictures, and a label taller than
one line.

Tasks: [TASK-43](backlog/tasks/task-43%20-%20Show-bosses-and-big-enemies-on-the-map-with-their-current-health.md), [TASK-47](backlog/tasks/task-47%20-%20Boss-and-big-enemy-icons-stay-behind-while-the-map-glides.md), [TASK-45](backlog/tasks/task-45%20-%20Draw-bosses-and-big-enemies-on-the-marker-canvas-like-the-other-markers.md), [TASK-48](backlog/tasks/task-48%20-%20Show-a-creatures-health-on-the-map-only-when-it-is-hurt.md)

## The fork's name, version and releases on the page

The page names the fork: the GitHub button links to the fork's repository ("Munin Map Patches
3.4.0-17 on GitHub"), and Server details show "Munin Map Patches" with the fork's release. The
update check (`check_updates`) follows the fork's releases instead of upstream's, so the "is out"
notice and its link point at the fork's next release.

The fork's switches sit in their own group in the left bar, **Patches**, which ends with a link,
"Everything this fork changes", to this file as it is in the fork release the server runs. The
README starts with a note that this is a fork, linking here.

How it differs from upstream: upstream links to, shows and checks its own repository and version,
and has no Patches group. Upstream files get marked one-line edits; the rest is in
`src/Patches/ForkVersion.cs` and `web/js/patches/patches-settings.js`.

Tasks: [TASK-32](backlog/tasks/task-32%20-%20Show-the-forks-version-and-link-to-the-fork-on-the-page.md), [TASK-50](backlog/tasks/task-50%20-%20Name-the-forks-section-Patches-and-link-to-PATCHES.md-from-the-page-and-the-README.md)

## Tooltip mode: hover says what a thing is, a click is for doing something

A **Tooltips** switch in the left bar's **Patches** group, off by default and remembered in each
browser. Flipping it reloads the page, which comes back at the same view.

- **Off:** the map's tooltips and popups are exactly upstream's.
- **On:** everything that is only there to be read is a hover tooltip, and a click opens a window
  only where there is something to do in it.
  - **Hover** a marker, a player, or a boss or big enemy: a tooltip with what its popup shows in
    upstream. It stays on its marker while the map is dragged or glides, follows a walking player
    or creature, and is hidden while the zoom changes.
  - **Several things under the pointer** are listed in one tooltip, a row each with its kind, the
    same ones counted ("Runestone ×2"), up to 20 rows and then "+N more". Zoomed out, where upstream
    draws neighbours as one icon with a count, the tooltip lists what the count stands for.
  - **A raid or invasion** has a tooltip anywhere in its area, and while it lasts it is the only
    tooltip there. The raid's says what ends one: its time running out, with the clock stopped
    while no player is in the area (upstream's popup says beating the attackers ends it).
  - **A click** on a portal that has another end takes the map straight there, with no window in
    between. It still opens the window of a pin that this browser can remove and of a base that
    can be renamed or hidden, and a player still opens the player card. Their tooltips say so.
    Nothing else answers a click.
  - **Trees, bushes, berries, rocks, ore, mushrooms and plants** are named where no marker is under
    the pointer: every kind under the Layers panel's vegetation switches, at the zooms where it is
    drawn and only while its switch is on. Crowns that overlap are listed with counts. A tree's
    tooltip says what felling it gives ("Birch: wood, fine wood"). These tooltips wait for the
    pointer to rest for a moment, since trees and boulders cover most of the map.
  - **Predicted ore** is named as such: "Copper deposit (predicted)".
  - **A square's activity is a tooltip while Ctrl is held**, not a popup on a click: with an Activity
    layer on (Trails, Time spent, Deaths, New building, Lag hotspots), holding Ctrl over the map
    shows what upstream's click popup shows for the 64 m square under the pointer, and nothing
    else. A click on a coloured square opens nothing. The Activity section says "Hold Ctrl over a
    square for more info", and its rows no longer say "click". On a touch screen a tap on a square
    shows it. Who spent how long is asked of the server only once the pointer rests on a square,
    and kept for a minute.
  - **A place window on Ctrl + click** on ground with no icon (Cmd + click on a Mac, a tap on a
    touch screen): the biome, the weather there now and its next changes with how many minutes
    until each (upstream's forecast for the biome, about an hour ahead), the
    coordinates, and what spawns there: every creature the game's spawners name for the biome,
    with its icon, group size, stars, time of day and what it waits for (a boss beaten, a
    weather, an event). For one of the game's alt biomes it first says what makes it differ from
    the plain biome: the enemies it adds and the ones it keeps out, its star chance, what there
    is more of or none of (only things the game or the map has a name for), the places it adds,
    and its weather. On a touch screen
    it also lists what grows on the spot and, with an Activity layer on, the square's activity.
    A plain click on empty ground opens nothing; a click on an icon never opens it. A line under
    the Alt biomes switch says "Ctrl + click the map for more info". The alt biome details are a
    new feed, `data/altbiomes.json`, read from the game's data at start-up
    (`src/Patches/AltBiomes.cs`).
  - **A base window instead of the building piece tooltip**: a click on a player base's marker
    shows what the base is built of, in the names players see in the game: its crafting stations
    with their upgrades, what it makes (smelters, kilns, windmills), its furniture and the rest,
    each with a count, and its building pieces folded away. When bases are editable, upstream's
    rename, hide and claim are under it. From a new feed, `data/base.json`, worked out on the
    server from the sweep's pieces (`src/Patches/BaseSummary.cs`, one marked line in
    `src/World/Structures.cs`).
  - **A click on overlapping icons asks which one**: with more than one thing to do under the
    pointer (a base's marker on its portal, a group of portals zoomed out), a small window lists
    them instead of the map acting on the nearest. A portal is never followed unless the pointer
    is on its icon.
  - **No building piece tooltip** (the piece's internal name, material and height).
  - **Touch screens:** a tap shows the tooltip of what was tapped, until the next tap or a zoom,
    or opens the window where there is one; a second tap on a portal goes to its other end. A long
    press is still the new-pin form.

How it differs from upstream:
- Upstream opens a click popup for every marker and for a raid's area, shows a hover tooltip for
  players and building pieces only, and has nothing that lists several markers at one spot.
- The Markers list and the search still take the map to a marker; a raid's row no longer opens
  its popup there.
- No new server settings. The mode is in `web/js/patches/tooltip-mode.js`, fetched only when the
  switch is on; upstream files get marked one-line hooks.

Tasks: [TASK-49](backlog/tasks/task-49%20-%20Redesign-the-maps-tooltips-and-popups-hover-and-click.md), [TASK-49.1](backlog/tasks/task-49.1%20-%20Tooltip-mode-the-opt-in-switch-marker-tooltips-and-no-building-tooltip.md), [TASK-49.2](backlog/tasks/task-49.2%20-%20Tooltip-mode-vegetation-and-predicted-ore-tooltips-with-tree-kinds-split-by-wood.md), [TASK-49.3](backlog/tasks/task-49.3%20-%20Tooltip-mode-the-squares-activity-as-a-Ctrl-tooltip.md), [TASK-49.4](backlog/tasks/task-49.4%20-%20Tooltip-mode-the-place-window-Ctrl-click-on-empty-ground-biome-alt-biome-weather.md), [TASK-49.5](backlog/tasks/task-49.5%20-%20Tooltip-mode-the-base-window-with-a-summary-of-the-bases-pieces.md)

## Tree kinds that each give one wood, under the game's names

For everyone, with or without the tooltip mode: the map's tree kinds now line up with the wood a
tree gives, and three of them carry the game's names.

- **Timber tree** is a kind of its own: the snow firs and pines, and their dead ones, which give
  timberwood. Upstream has them among Fir, Pine and Dead tree.
- **Swamp tree** is now only the giant swamp trees that can't be cut down. The ones that give
  ancient bark are the **Ancient tree** (the game's name; upstream calls both Swamp tree).
- **Scorched tree** (upstream: Ash tree) and **Yggdrasil shoot** (upstream: Yggdrasil, and
  Mistlands tree in the map key), as the game names them.
- Both new kinds have their own switch in the Trees list, their own colour, and are in the map key
  and the 3D view. They show after the server's first sweep of the world on the new version.

How it differs from upstream: two more vegetation kinds (39 and 40) in the vegetation data, and
the renamed kinds. A page from before the update would not draw the two new kinds. No new
settings. The kinds are in `src/Patches/VegKinds.cs` and `web/js/patches/veg-kinds.js`; upstream
files get marked one-line hooks.

Task: [TASK-49.2](backlog/tasks/task-49.2%20-%20Tooltip-mode-vegetation-and-predicted-ore-tooltips-with-tree-kinds-split-by-wood.md)

## Marker labels near other markers: other spots, short stacks, hover for the rest

For everyone: fewer marker names go missing where markers stand close together, as in a base with
its portals and beds.

- **One rule for every label**: it never overlaps another label, and it covers icons only when no
  spot avoids them (right under its own icon it may cover icons, as upstream's labels do).
- **Other spots**: a label with no room under its icon tries under it shifted along, then right,
  left and above it, then the corners. Where there is room, labels sit under their icons as
  upstream has them.
- **Stacks**: icons on top of each other, and markers of the same name side by side ("Lox ×3"),
  share one label; so do labels that find no room anywhere, with the nearest label. One name a
  line, the first the icon nearest the label, the last "+N" when there are more (N counts
  markers). Two lines with the tooltip mode on, four with it off; with no room for that, one line,
  "Name +N". A stack's icons stay close together, and bigger stacks get their spot first. Pins always
  keep their own labels; creatures share one only with their kind standing together ("Lox ×3"),
  never with anything else.
- **Player bases first**: a label holding a base, on its own or a stack with the icons round it,
  is placed before all others, in the nearest spot to the base, so the labels near it give way; in
  a stack the base is the first line. A label with no room may join it, but only where it already
  is: the base's label doesn't move for it.
- **Hover a label** (tooltip mode on): the tooltip lists everything the label stands for, a stack's
  every name included, as hovering its icons would. A click or a tap on a label does what one on
  its icon would; on a stack it asks which (see the tooltip mode).
- Labels are laid out afresh each time the map comes to rest, from what is on screen, and kept
  until it changes, so labels don't flicker; in a glide or a zoom they may drop out, never come in
  or move.
- The always-labelled kinds (spawn, boss altars, traders, mini-boss lairs) are unchanged.

How it differs from upstream: upstream tries one spot under the icon and drops a label that would
overlap another. No new settings. The plain 2D canvas (no WebGL) keeps upstream's labels, and
`?labels=upstream` in the page address shows them for comparing. The labels are in
`web/js/patches/labels.js`, from one marked line in `web/js/layers/markercanvas.js` (MarkerGL.draw).

Task: [TASK-44](backlog/tasks/task-44%20-%20Labels-are-hidden-near-other-markers.md)

## Alt biome stripes are drawn after a page reload

With Alt biomes switched on, upstream's page draws no stripes after a reload until the switch is
flipped off and on (upstream issue #35). The stripe layer now loads when it is added to the map if
it is already switched on.

How it differs from upstream: one line in `web/js/layers/ground.js`, the same change as the pull
request for issue #35 (branch `fix-alt-biomes-reload`), unmarked so that it stays identical to it:
when upstream takes the change, the rebase drops ours, and this entry goes with it.

Task: [TASK-52](backlog/tasks/task-52%20-%20Alt-biomes-stripes-missing-after-page-reload.md)

## Popups pan clear of the top bar and the side panel

For everyone: a popup that moves the map to fit, such as a base window, the new pin form or a marker's
popup, now ends clear of the top bar and the side panel, not partly under them.

- A popup taller than the map area left visible scrolls inside, so all of it can be reached.
- A popup whose content grows after it opens (the pin form's claim block, a base window's summary)
  is fitted again.
- Popups that don't move the map (a portal's other end, a creature) are unchanged.

How it differs from upstream: Leaflet fits a popup inside the whole map, which runs under the bars,
and pans only when the popup opens. No new settings. In `web/js/patches/popup-fit.js`, from one
marked import in `web/js/app.js`.

Task: [TASK-53](backlog/tasks/task-53%20-%20Popups-that-pan-into-view-stay-clear-of-the-top-bar-and-the-side-panel.md)

## Count badges can be switched off

For everyone: zoomed out, markers with the same icon close together are drawn as one icon with a
count. A **Count badges** switch in the Patches group, on by default, turns that off: every marker is
then drawn as its own icon at every zoom, with no badge, and hovering in tooltip mode lists the
markers that are really under the pointer, not a group's members far away.

- The switch takes effect at once and is kept in the browser.

How it differs from upstream: upstream always groups below zoom 6 and has no switch. In
`web/js/patches/badges.js`, read from one marked line each in `web/js/layers/markercanvas.js` and
`web/js/patches/tooltip-mode.js`.

Task: [TASK-54](backlog/tasks/task-54%20-%20Count-badges-can-be-switched-off.md)

## Subcategories for marker layers

For everyone: marker layers that hold several kinds of place get an arrow in the left bar, as the
tree, rock and ore groups have. It opens a list of the layer's kinds, each with its count:

- **Show or hide each kind on its own**, for example only Frost caves among the Dungeons, or only
  Haldor among the Traders. The choice is kept in the browser.
- **Click a kind's name to go to the next one of that kind**, round and round, where the layer's own
  name goes through all of them mixed.
- The layers: Boss altars, Mini-boss lairs, Dungeons, Landmarks, Camps & resources, Traders,
  Runestones, Vegvisirs, and Boats & carts. A layer with a single kind gets no list.
- Counts follow what is shown: with Spoilers off, only places on explored ground.
- Every switch in the side panel lines up in one column, on rows with an arrow or without (upstream's
  rows with an arrow had their switch further left).

How it differs from upstream: upstream has one switch per marker layer, and its name goes through
all of the layer's markers. In `web/js/patches/marker-kinds.js`, from one marked line each in
`web/js/layers/markers.js` (drawList) and `web/js/ui.js` (the marker layer rows).

Task: [TASK-55](backlog/tasks/task-55%20-%20Subcategories-for-marker-layers-traders-landmarks-and-others.md)
