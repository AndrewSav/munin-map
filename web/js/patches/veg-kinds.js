// patches: TASK-49.2. The fork's vegetation kinds and names on the page (fork only, see PATCHES.md).
//
// - Two tree kinds of the fork's own, so every tree kind gives one wood (server: Patches/VegKinds.cs,
//   the same numbers): 39 Timber tree (the snow firs and pines, and their dead ones), 40 Swamp tree
//   (the giant swamp trees that can't be cut; kind 3 keeps the Ancient tree).
// - The game's names for three of upstream's kinds: Ancient tree (was Swamp tree), Scorched tree
//   (Ash tree), Yggdrasil shoot (Yggdrasil).
// - A name for every kind and what a tree gives, for the tooltip mode (patches/veg-tips.js).
//
// Upstream keeps a table of kinds in four files; each calls in here from one marked line:
// vegpack.js (the WebGL map and its Layers lists), layers/veg.js (the plain map), view3d.js, ui.js
// (the map key). vegpack.js is also loaded by the vegetation worker, so nothing here touches the page.

const TIMBER = 39, SWAMP = 40;
const COLOUR = { [TIMBER]: '#3e6c68', [SWAMP]: '#2e382c' };   // Patches/VegKinds.cs Color
const RENAME = { 3: 'Ancient tree', 11: 'Scorched tree', 4: 'Yggdrasil shoot' };

// a [kind, name] list: the three renamed, Timber tree after Pine, Swamp tree after the Ancient tree
function fixList(list) {
  for (const e of list) if (RENAME[e[0]]) e[1] = RENAME[e[0]];
  const after = (k, entry) => { if (list.some((e) => e[0] === entry[0])) return; const i = list.findIndex((e) => e[0] === k); list.splice(i < 0 ? list.length : i + 1, 0, entry); };
  after(14, [TIMBER, 'Timber tree']);
  after(3, [SWAMP, 'Swamp tree']);
}

// vegpack.js: VEG (kind -> [crown radius, colour, isRock]) and the Trees group's list
export function forkVeg(VEG, GROUPS) {
  VEG[TIMBER] = [3.0, COLOUR[TIMBER]]; VEG[SWAMP] = [3.0, COLOUR[SWAMP]];
  const trees = GROUPS && GROUPS.find((g) => g.key === 'vegTrees');
  if (trees) fixList(trees.kinds);
}
// view3d.js: VEG (kind -> [crown radius, height, colour, shape]), as its Fir and its swamp tree
export function forkVeg3D(VEG) {
  VEG[TIMBER] = [3.0, 16, COLOUR[TIMBER], 'cone']; VEG[SWAMP] = [3.0, 10, COLOUR[SWAMP], 'sphere'];
}
// ui.js: the map key's [kind, name] list
export const forkVegKey = fixList;

// ---- for tooltips

// every kind's name, as the game names the thing where it has a name for it
export const VEG_NAME = {
  1: 'Beech', 12: 'Oak', 13: 'Birch', 18: 'Birch (autumn)', 2: 'Fir', 14: 'Pine', 39: 'Timber tree', 3: 'Ancient tree', 40: 'Swamp tree',
  4: 'Yggdrasil shoot', 11: 'Scorched tree', 5: 'Dead tree', 9: 'Stump',
  6: 'Shrub', 31: 'Ash fern', 30: 'Ash vine',
  15: 'Raspberry bush', 16: 'Blueberry bush', 17: 'Cloudberry bush', 29: 'Lingonberry bush', 10: 'Berry bush',
  7: 'Boulder', 32: 'Cliff', 33: 'Giant bones',
  34: 'Copper deposit', 35: 'Tin deposit', 36: 'Silver vein', 37: 'Obsidian deposit', 38: 'Muddy scrap pile', 8: 'Ore deposit',
  19: 'Mushroom', 20: 'Yellow mushroom', 21: 'Magecap', 22: 'Jotun puffs',
  24: 'Thistle', 25: 'Dandelion', 26: 'Fiddlehead', 23: 'Smoke puff', 27: 'Wild barley', 28: 'Wild flax',
};

// what felling a tree gives (the game's 1.0.32 data: the felled log's halves), by kind
export const VEG_GIVES = {
  1: 'wood', 2: 'wood', 5: 'wood', 12: 'wood, fine wood', 13: 'wood, fine wood', 18: 'wood, fine wood', 14: 'wood, core wood',
  3: 'wood, ancient bark', 4: 'wood, Yggdrasil wood', 11: 'ashwood, wood', 39: 'timberwood, wood',
};
export const VEG_NOTE = { 40: 'Can\'t be cut down' };
