export const BOARD_THEMES = [
  { id: 'slate', name: 'Slate Matrix', cover: 0x334155, open: 0x0f172a, frame: 0x090d16 },
  { id: 'classic', name: 'Classic Steel', cover: 0x94a3b8, open: 0xe2e8f0, frame: 0x334155 },
  { id: 'emerald', name: 'Cyber Emerald', cover: 0x115e59, open: 0x042f2e, frame: 0x021a19 },
];
const KEY = 'minesweeper3d.themePrefs.v1';
export const getBoardTheme = (id) => BOARD_THEMES.find((t) => t.id === id) || BOARD_THEMES[0];
export function loadThemePrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { boardId: getBoardTheme(p.boardId).id };
  } catch { return { boardId: BOARD_THEMES[0].id }; }
}
export function saveThemePrefs(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} }
