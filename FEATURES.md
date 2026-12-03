# Minesweeper 3D — Implemented Features
- 3D raised tile board with Easy (9×9), Medium (12×12), and Hard (16×16) difficulties.
- Safe first-click guarantee, automatic flood-fill of empty regions, right-click & Flag Mode toggle, and 3D red flags/mines.
- Board Theme customization (Slate Matrix, Classic Steel, Cyber Emerald).
- **Focus mode**: the header's `Focus` button (or `Alt+F`) hides the header and side panel so only the game field fills the screen; the gameplay controls that normally live in the side panel (marked `data-focus-keep`) move into a compact dock under the field, and `Exit focus` / `Esc` restores everything. Works on narrow screens, mirrors the online status and the Sound toggle in the focus bar, and `?focus` (or the remembered preference) opens straight into it.
- **Sound effects**: synthesised gameplay sounds (no audio files) for every meaningful moment — selections, moves, captures, dice, cards, chips, scoring, special events — plus a soft click on every button, the end-game jingles, and a header `Sound` toggle that is remembered across games (`localStorage['gf3d.sound']`).
