# Font provenance

These fonts were copied from the original
[Toaru-Majutsu-no-Index-Title](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title)
project to preserve its lettering and metrics.

- `index.ttf`: unchanged original main font.
- `YuGothB.ttf`: face 0 extracted losslessly from the original `YuGothB.ttc` collection.

Font copyrights belong to their respective owners. The repository's GPL-3.0
license covers the application code and does not grant additional rights to
these third-party fonts. Consult the original project's font sources and each
font's embedded copyright/license metadata for permitted use and redistribution.
`subsets/` contains on-demand WOFF subsets generated from these original files.
Used TrueType outlines and composite dependencies are retained byte-for-byte;
unused outlines/metrics and unused cmap/shaping data are omitted. Glyph IDs,
advance widths and visible bounding boxes of included glyphs are preserved.
The source fonts and each subset retain their original name/copyright table.

At runtime these subsets are fetched from JSDMirror's domestic CDN using the
immutable `font-assets-v1` repository tag, with SHA-256 validation, persistent
browser caching and a same-origin fallback. See the main README for regeneration.
