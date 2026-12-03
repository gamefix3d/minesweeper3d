import './style.css';
import './focus.js';
import { showEndgame, hideEndgame } from './endgame.js';
import { sfx } from './sfx.js';
import { MinesweeperGame } from './minesweeper-engine.js';
import { MinesweeperRenderer } from './renderer.js';
import { BOARD_THEMES, loadThemePrefs, saveThemePrefs } from './themes.js';

let prefs = loadThemePrefs();
const game = new MinesweeperGame('easy');
let flagMode = false;
let endgameShown = false;

const statusPill = document.getElementById('status-pill');
const minesPill = document.getElementById('mines-pill');
const btnFlagMode = document.getElementById('btn-flag-mode');
const presetSelect = document.getElementById('preset-select');
const themeBoard = document.getElementById('theme-board');

function handleCell(r, c, isRight) {
  if (game.over) return;
  if (isRight || flagMode) {
    if (game.toggleFlag(r, c)) sfx.play(game.flagged[r][c] ? 'flag' : 'deselect');
  } else {
    const before = game.revealedCount;
    if (game.reveal(r, c)) {
      const opened = game.revealedCount - before;
      if (game.over && !game.won) sfx.play('explode');
      else if (opened > 1) sfx.play('reveal', { rate: 0.75, vol: 1.2 });
      else sfx.play('reveal');
      if (game.won) sfx.play('good', { vol: 0.7, delay: 0.2 });
    } else if (game.flagged[r][c]) sfx.play('error', { vol: 0.5 });
  }
  render();
}
const renderer = new MinesweeperRenderer(document.getElementById('board'), game, prefs, handleCell);
renderer.renderLoop();
window.addEventListener('resize', () => renderer.resize());

function render() {
  renderer.sync(game);
  minesPill.textContent = `💣 ${game.flagsRemaining()}`;
  if (game.over) {
    statusPill.textContent = game.won ? '🏆 Field Cleared!' : '💥 Boom! Game Over';
    if (!endgameShown) {
      endgameShown = true;
      showEndgame({
        container: document.getElementById('board').parentElement,
        outcome: game.won ? 'win' : 'loss',
        title: game.won ? 'Field Cleared!' : 'Boom!',
        subtitle: game.won ? 'Every safe tile uncovered.' : 'You triggered a hidden mine.',
        onPlayAgain: () => document.getElementById('btn-reset').click(),
      });
    }
  } else {
    endgameShown = false;
    statusPill.textContent = 'Sweep the field';
  }
}

btnFlagMode.addEventListener('click', () => {
  flagMode = !flagMode;
  btnFlagMode.textContent = flagMode ? '🚩 Flag: ON' : '🚩 Flag: OFF';
});
document.getElementById('btn-reset').addEventListener('click', () => {
  hideEndgame(document.getElementById('board').parentElement);
  endgameShown = false;
  game.reset(presetSelect.value);
  sfx.play('shuffle', { vol: 0.7 });
  renderer.rebuild(game);
  render();
});
presetSelect.addEventListener('change', () => document.getElementById('btn-reset').click());

for (const t of BOARD_THEMES) {
  const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; if (t.id === prefs.boardId) o.selected = true; themeBoard.appendChild(o);
}
themeBoard.addEventListener('change', () => { prefs.boardId = themeBoard.value; saveThemePrefs(prefs); renderer.setTheme(prefs.boardId, game); });

for (const tab of document.querySelectorAll('[data-tab]')) {
  tab.addEventListener('click', () => {
    const t = tab.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === tab)));
    document.getElementById('panel-play').classList.toggle('hidden', t !== 'play');
    document.getElementById('panel-rules').classList.toggle('hidden', t !== 'rules');
    document.getElementById('panel-rules').classList.toggle('flex', t === 'rules');
  });
}

render();

// Automation hook used by end-to-end tests (only active with ?e2e in the URL).
if (new URLSearchParams(window.location.search).has('e2e')) {
  window.__gf3d = { game, click: (r, c, right = false) => handleCell(r, c, right) };
}
