import test from 'node:test';
import assert from 'node:assert/strict';
import { MinesweeperGame } from '../src/minesweeper-engine.js';

test('guarantees safe first click and flood-fills empty regions', () => {
  const g = new MinesweeperGame('easy');
  assert.equal(g.reveal(4, 4), true);
  assert.equal(g.mines[4][4], false);
  assert.equal(g.adj[4][4], 0);
  assert.ok(g.revealedCount >= 9);
});

test('toggles flags and prevents revealing flagged tiles', () => {
  const g = new MinesweeperGame('easy');
  g.reveal(0, 0);
  const target = [8, 8];
  if (!g.revealed[8][8]) {
    assert.equal(g.toggleFlag(target[0], target[1]), true);
    assert.equal(g.flagsRemaining(), 9);
    assert.equal(g.reveal(target[0], target[1]), false);
  }
});

test('detects win when all safe tiles are revealed and loss when hitting a mine', () => {
  const g = new MinesweeperGame('easy');
  g.reveal(0, 0);
  let minePos = null;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      if (g.mines[r][c]) minePos = [r, c];
      else g.reveal(r, c);
    }
  }
  assert.equal(g.over, true);
  assert.equal(g.won, true);

  const g2 = new MinesweeperGame('easy');
  g2.reveal(0, 0);
  for (let r = 0; r < g2.rows; r++) {
    for (let c = 0; c < g2.cols; c++) {
      if (g2.mines[r][c]) { g2.reveal(r, c); break; }
    }
    if (g2.over) break;
  }
  assert.equal(g2.over, true);
  assert.equal(g2.won, false);
  assert.ok(minePos !== null);
});
