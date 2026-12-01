import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getBoardTheme } from './themes.js';

const NUM_COLORS = ['', '#38bdf8', '#22c55e', '#ef4444', '#a855f7', '#f59e0b', '#14b8a6', '#e2e8f0', '#94a3b8'];

function makeNumberTexture(n, bgHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  if (n > 0) {
    ctx.fillStyle = NUM_COLORS[n] || '#ffffff';
    ctx.font = '900 72px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 64, 68);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MinesweeperRenderer {
  constructor(canvas, game, prefs, onTileClick) {
    this.canvas = canvas;
    this.theme = getBoardTheme(prefs.boardId);
    this.onTileClick = onTileClick;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 11.5, 8.2);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 22;
    this.controls.maxPolarAngle = Math.PI / 2.2;

    this.scene.add(new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(5, 13, 7);
    key.castShadow = true;
    this.scene.add(key);

    this.numTexCache = {};
    this._buildGrid(game);
    this._setupClick();
    this.resize();
  }

  _getNumTex(n) {
    const bgHex = '#' + this.theme.open.toString(16).padStart(6, '0');
    const key = `${n}_${bgHex}`;
    if (!this.numTexCache[key]) this.numTexCache[key] = makeNumberTexture(n, bgHex);
    return this.numTexCache[key];
  }

  _buildGrid(game) {
    if (this.boardGroup) this.scene.remove(this.boardGroup);
    this.boardGroup = new THREE.Group();
    this.tiles = [];
    this.flags = [];
    this.mineMeshes = [];

    const span = 8.4;
    const step = span / Math.max(game.rows, game.cols);
    const tileW = step * 0.9;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(game.cols * step + 0.5, 0.35, game.rows * step + 0.5),
      new THREE.MeshStandardMaterial({ color: this.theme.frame, roughness: 0.5 })
    );
    frame.position.y = -0.2;
    this.boardGroup.add(frame);

    const tileGeo = new THREE.BoxGeometry(tileW, 0.24, tileW);
    const flagPoleGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8);
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const mineGeo = new THREE.SphereGeometry(tileW * 0.3, 14, 12);
    const mineMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.4 });

    for (let r = 0; r < game.rows; r++) {
      for (let c = 0; c < game.cols; c++) {
        const x = (c - (game.cols - 1) / 2) * step;
        const z = (r - (game.rows - 1) / 2) * step;
        const mat = new THREE.MeshStandardMaterial({ color: this.theme.cover, roughness: 0.4 });
        const m = new THREE.Mesh(tileGeo, mat);
        m.position.set(x, 0.1, z);
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData = { r, c };
        this.boardGroup.add(m);
        this.tiles.push(m);

        const fg = new THREE.Group();
        const pole = new THREE.Mesh(flagPoleGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        pole.position.y = 0.18;
        const banner = new THREE.Mesh(new THREE.BoxGeometry(tileW * 0.42, tileW * 0.26, 0.04), flagMat);
        banner.position.set(tileW * 0.18, 0.28, 0);
        fg.add(pole, banner);
        fg.position.set(x, 0.22, z);
        fg.visible = false;
        this.boardGroup.add(fg);
        this.flags.push(fg);

        const mm = new THREE.Mesh(mineGeo, mineMat);
        mm.position.set(x, 0.16, z);
        mm.visible = false;
        this.boardGroup.add(mm);
        this.mineMeshes.push(mm);
      }
    }
    this.scene.add(this.boardGroup);
  }

  _setupClick() {
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let down = null;
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, btn: e.button }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down) return;
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const isRight = down.btn === 2 || e.button === 2;
      down = null;
      if (dist > 6) return;
      const rect = this.canvas.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ptr, this.camera);
      const hits = ray.intersectObjects(this.tiles);
      if (hits.length > 0) {
        const { r, c } = hits[0].object.userData;
        this.onTileClick(r, c, isRight);
      }
    });
  }

  sync(game) {
    let i = 0;
    for (let r = 0; r < game.rows; r++) {
      for (let c = 0; c < game.cols; c++) {
        const m = this.tiles[i];
        const fg = this.flags[i];
        const mm = this.mineMeshes[i];
        i++;

        const isRev = game.revealed[r][c];
        const isMine = game.mines[r][c];
        if (isRev) {
          m.position.y = 0.01;
          m.material.color.setHex(0xffffff);
          m.material.map = this._getNumTex(isMine ? 0 : game.adj[r][c]);
          m.material.needsUpdate = true;
          fg.visible = false;
          mm.visible = isMine;
        } else {
          m.position.y = 0.1;
          m.material.map = null;
          m.material.color.setHex(this.theme.cover);
          m.material.needsUpdate = true;
          fg.visible = game.flagged[r][c];
          mm.visible = game.over && !game.won && isMine;
        }
      }
    }
  }

  rebuild(game) { this._buildGrid(game); this.sync(game); }
  setTheme(boardId, game) { this.theme = getBoardTheme(boardId); this.numTexCache = {}; this.rebuild(game); }
  resize() {
    const p = this.canvas.parentElement;
    if (!p || !p.clientWidth || !p.clientHeight) return;
    this.camera.aspect = p.clientWidth / p.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(p.clientWidth, p.clientHeight, false);
  }
  renderLoop() {
    const tick = () => { requestAnimationFrame(tick); this.controls.update(); this.renderer.render(this.scene, this.camera); };
    requestAnimationFrame(tick);
  }
}
