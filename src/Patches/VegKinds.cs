// patches: TASK-49.2. Two tree kinds of the fork's own, so that every tree kind on the map gives
// one wood (fork only, see PATCHES.md):
//   Timber tree: the snow firs and pines and their dead ones (timberwood). Upstream has them
//                among Fir, Pine and Dead tree.
//   Swamp tree:  the giant swamp trees that can't be cut. Upstream has them with the Ancient tree
//                (swamptree1, ancient bark), which keeps upstream's kind 3.
// Their numbers follow upstream's last kind and are not in its enum (Palette.Veg), so a kind
// upstream adds later can only clash by number, not as an edit to the same line: move these then,
// and the same numbers in web/js/patches/veg-kinds.js. The page draws them from that file.
// Upstream's code calls in from one marked line each: Vegetation.ClassifyName and WaterState,
// Palette.VegColor and VegRadius.

using System;
using MuninMap.Tiles;

namespace MuninMap.Patches
{
    internal static class VegKinds
    {
        public const Palette.Veg TimberTree = (Palette.Veg)39, SwampTree = (Palette.Veg)40;

        // n: the prefab's name in lower case, already known not to be a sapling, a stump or a log.
        // Sizes as upstream gave these prefabs, so they are drawn as big as before.
        public static bool Classify(string n, bool small, ref Vegetation.Class c)
        {
            if (n.StartsWith("pinetree_snow", StringComparison.Ordinal))
            {
                c.kind = TimberTree; c.size = n.Contains("_dead") ? 1f : 1.25f;   // upstream: Dead tree 1, Pine 1.25
                return true;
            }
            if (n.StartsWith("snowfirtree", StringComparison.Ordinal) || n.StartsWith("firtree_big", StringComparison.Ordinal))
            {
                c.kind = TimberTree; c.size = small ? 0.5f : 1f;
                return true;
            }
            if (n.StartsWith("swamptree2", StringComparison.Ordinal)) { c.kind = SwampTree; c.size = 1f; return true; }
            return false;
        }

        // mirrored in web/js/patches/veg-kinds.js
        public static bool Color(Palette.Veg v, out Palette.Rgb rgb)
        {
            if (v == TimberTree) { rgb = new Palette.Rgb(62, 108, 104); return true; }
            if (v == SwampTree) { rgb = new Palette.Rgb(46, 56, 44); return true; }
            rgb = default(Palette.Rgb);
            return false;
        }

        public static bool Radius(Palette.Veg v, out float r)
        {
            r = 3.0f;   // as Fir, Pine and the Ancient tree
            return v == TimberTree || v == SwampTree;
        }
    }
}
