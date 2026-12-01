export const PRESETS = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 12, cols: 12, mines: 24 },
  hard: { rows: 16, cols: 16, mines: 40 },
};

export class MinesweeperGame {
  constructor(preset = 'easy', rng = Math.random) {
    this.rng = rng;
    this.reset(preset);
  }

  reset(preset = this.preset) {
    this.preset = PRESETS[preset] ? preset : 'easy';
    const { rows, cols, mines } = PRESETS[this.preset];
    this.rows = rows;
    this.cols = cols;
    this.mineCount = mines;
    this.mines = Array.from({ length: rows }, () => Array(cols).fill(false));
    this.adj = Array.from({ length: rows }, () => Array(cols).fill(0));
    this.revealed = Array.from({ length: rows }, () => Array(cols).fill(false));
    this.flagged = Array.from({ length: rows }, () => Array(cols).fill(false));
    this.initialized = false;
    this.over = false;
    this.won = false;
    this.revealedCount = 0;
  }

  neighbors(r, c) {
    const res = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) res.push([nr, nc]);
      }
    }
    return res;
  }

  _placeMines(safeR, safeC) {
    const forbidden = new Set([`${safeR},${safeC}`]);
    for (const [nr, nc] of this.neighbors(safeR, safeC)) forbidden.add(`${nr},${nc}`);

    const pool = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (!forbidden.has(`${r},${c}`)) pool.push([r, c]);
      }
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (let k = 0; k < Math.min(this.mineCount, pool.length); k++) {
      const [mr, mc] = pool[k];
      this.mines[mr][mc] = true;
    }
    this._recomputeAdj();
    this.initialized = true;
  }

  _recomputeAdj() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.mines[r][c]) { this.adj[r][c] = -1; continue; }
        let count = 0;
        for (const [nr, nc] of this.neighbors(r, c)) if (this.mines[nr][nc]) count++;
        this.adj[r][c] = count;
      }
    }
  }

  toggleFlag(r, c) {
    if (this.over || this.revealed[r]?.[c]) return false;
    this.flagged[r][c] = !this.flagged[r][c];
    return true;
  }

  flagsRemaining() {
    let f = 0;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (this.flagged[r][c]) f++;
    return this.mineCount - f;
  }

  reveal(r, c) {
    if (this.over || r < 0 || c < 0 || r >= this.rows || c >= this.cols) return false;
    if (this.flagged[r][c] || this.revealed[r][c]) return false;

    if (!this.initialized) this._placeMines(r, c);

    if (this.mines[r][c]) {
      this.revealed[r][c] = true;
      this.over = true;
      this.won = false;
      return true;
    }

    const q = [[r, c]];
    while (q.length > 0) {
      const [cr, cc] = q.pop();
      if (this.revealed[cr][cc] || this.flagged[cr][cc]) continue;
      this.revealed[cr][cc] = true;
      this.revealedCount += 1;
      if (this.adj[cr][cc] === 0) {
        for (const [nr, nc] of this.neighbors(cr, cc)) {
          if (!this.revealed[nr][nc] && !this.mines[nr][nc]) q.push([nr, nc]);
        }
      }
    }

    if (this.revealedCount === this.rows * this.cols - this.mineCount) {
      this.over = true;
      this.won = true;
    }
    return true;
  }
}
