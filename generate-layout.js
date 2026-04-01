/**
 * Pixel Agents — Metaverse Office v4
 * Plano aberto: sem paredes internas, corredores largos, salas densas
 *
 * Colunas: [0-17 sala] [18-22 corredor 5px] [23-40 sala] [41-45 corredor 5px] [46-63 sala]
 * Linhas:  [0-11 C-Level] [12-15 corr] [16-27 A1] [28-31 corr] [32-43 A2]
 *          [44-47 corr] [48-59 A3] [60-63 A4 rápido]
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const COLS = 64,
  ROWS = 64;
const VOID = 255,
  FLOOR = 1,
  CORR = 2;

const CORR_C = { h: 215, s: 20, b: -72, c: -35 };

const C = {
  clevel: { h: 42, s: 82, b: -10, c: -45 },
  traffic: { h: 18, s: 70, b: -18, c: -60 },
  design: { h: 272, s: 60, b: -18, c: -58 },
  brand: { h: 118, s: 60, b: -22, c: -62 },
  copy: { h: 172, s: 60, b: -22, c: -62 },
  cyber: { h: 218, s: 68, b: -28, c: -68 },
  data: { h: 52, s: 68, b: -18, c: -58 },
  advisory: { h: 148, s: 48, b: -28, c: -68 },
  mastery: { h: 248, s: 62, b: -22, c: -62 },
  hormozi: { h: 4, s: 72, b: -18, c: -58 },
  movement: { h: 93, s: 72, b: -18, c: -58 },
  breakrm: { h: 33, s: 32, b: -14, c: -44 },
  story: { h: 328, s: 62, b: -18, c: -58 },
};

// ── Estado ──────────────────────────────────────────────────────
const tiles = new Array(COLS * ROWS).fill(VOID);
const tileColors = new Array(COLS * ROWS).fill(null);
const furniture = [];
let uidN = Date.now();

const uid = () => `f-${uidN++}-g`;
const set = (c, r, t, col) => {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
  tiles[r * COLS + c] = t;
  tileColors[r * COLS + c] = col || null;
};
const fill = (c0, r0, c1, r1, t, col) => {
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) set(c, r, t, col);
};
const addF = (type, c, r) => {
  if (c >= 0 && c < COLS && r >= 0 && r < ROWS)
    furniture.push({ uid: uid(), type, col: c, row: r });
};

// ── Zonas de coluna ─────────────────────────────────────────────
// [0-17] | [18-22 corrV] | [23-40] | [41-45 corrV] | [46-63]
const Z = {
  A: [0, 17],
  VA: [18, 22],
  B: [23, 40],
  VB: [41, 45],
  CC: [46, 63],
};

// ── Zonas de linha ──────────────────────────────────────────────
const ROW = {
  clevel: [0, 11],
  hc1: [12, 15],
  f1: [16, 27],
  hc2: [28, 31],
  f2: [32, 43],
  hc3: [44, 47],
  f3: [48, 59],
  hc4: [60, 63],
};

// ── Helpers ─────────────────────────────────────────────────────
const zone = (col_range, row_range, t, col) =>
  fill(col_range[0], row_range[0], col_range[1], row_range[1], t, col);

// Corredor (vertical ou horizontal)
const corr = (c0, r0, c1, r1) => fill(c0, r0, c1, r1, CORR, CORR_C);

// Workstation: DESK na linha r, PC na linha r-1
const ws = (c, r) => {
  addF('DESK', c, r);
  addF('PC', c, r - 1);
};

// ── Mobília densa de departamento ──────────────────────────────
function dept(c0, r0, c1, r1, extras = []) {
  const w = c1 - c0 + 1;
  const mid = Math.floor((c0 + c1) / 2);
  const h = r1 - r0 + 1;

  // Whiteboard centralizado no topo
  addF('WHITEBOARD', mid, r0 + 1);

  // Estantes laterais
  addF('BOOKSHELF', c0 + 1, r0 + 3);
  addF('BOOKSHELF', c0 + 1, r0 + 6);
  if (w >= 16) addF('DOUBLE_BOOKSHELF', c1 - 2, r0 + 3);

  // Plantas nos cantos
  addF('LARGE_PLANT', c0 + 1, r0 + 1);
  addF('LARGE_PLANT', c1 - 1, r0 + 1);

  // 6 workstations em grade 3×2
  const cols = [c0 + 4, c0 + 9, c0 + 14];
  const rows = [r0 + 5, r0 + 9];
  rows.forEach((wr) =>
    cols.forEach((wc) => {
      if (wc <= c1 - 1 && wr <= r1 - 1) ws(wc, wr);
    }),
  );

  // BIN no canto inferior
  addF('BIN', c0 + 2, r1 - 1);

  extras.forEach(([type, dc, dr]) => addF(type, c0 + dc, r0 + dr));
}

// ── Sala de Descanso ────────────────────────────────────────────
function breakRoom(c0, r0, c1, r1) {
  const mid = Math.floor((c0 + c1) / 2);
  addF('LARGE_PLANT', c0 + 1, r0 + 1);
  addF('LARGE_PLANT', c1 - 1, r0 + 1);
  addF('COFFEE', c0 + 2, r0 + 2);
  addF('SMALL_TABLE', c0 + 4, r0 + 2);
  addF('SOFA', mid - 3, r0 + 3);
  addF('SOFA', mid + 1, r0 + 3);
  addF('COFFEE_TABLE', mid - 1, r0 + 5);
  addF('CUSHIONED_BENCH', mid - 3, r0 + 7);
  addF('CUSHIONED_BENCH', mid + 1, r0 + 7);
  addF('CUSHIONED_CHAIR', mid - 1, r0 + 9);
  addF('CACTUS', c1 - 2, r0 + 2);
  addF('PLANT_2', c1 - 2, r0 + 6);
}

// ── C-Level Suite ───────────────────────────────────────────────
function clevel(c0, r0, c1, r1) {
  const mid = Math.floor((c0 + c1) / 2);
  // Mesa de conferência (7 peças)
  for (let i = -3; i <= 3; i++) addF('TABLE_FRONT', mid + i, r0 + 5);
  // Cadeiras ao redor
  [-4, -2, 0, 2, 4].forEach((d) => {
    addF('CUSHIONED_CHAIR', mid + d, r0 + 4);
    addF('CUSHIONED_CHAIR', mid + d, r0 + 7);
  });
  // Whiteboard + pinturas
  addF('WHITEBOARD', mid, r0 + 1);
  addF('WHITEBOARD', c0 + 8, r0 + 1);
  addF('WHITEBOARD', c1 - 8, r0 + 1);
  addF('LARGE_PAINTING', c0 + 3, r0 + 5);
  addF('LARGE_PAINTING', c1 - 3, r0 + 5);
  // Plantas grandes
  addF('LARGE_PLANT', c0 + 1, r0 + 1);
  addF('LARGE_PLANT', c1 - 1, r0 + 1);
  addF('LARGE_PLANT', c0 + 1, r0 + 9);
  addF('LARGE_PLANT', c1 - 1, r0 + 9);
  // Sofás executivos
  addF('SOFA', c0 + 5, r0 + 9);
  addF('SOFA', c1 - 5, r0 + 9);
  addF('SMALL_TABLE', c0 + 8, r0 + 9);
  addF('SMALL_TABLE', c1 - 8, r0 + 9);
  // Estantes
  addF('DOUBLE_BOOKSHELF', c0 + 1, r0 + 5);
  addF('DOUBLE_BOOKSHELF', c1 - 1, r0 + 5);
  addF('CLOCK', mid, r0 + 9);
}

// ════════════════════════════════════════════════════════════════
//  PINTAR O ESCRITÓRIO
// ════════════════════════════════════════════════════════════════

// C-Level Suite (linha completa)
fill(0, ROW.clevel[0], 63, ROW.clevel[1], FLOOR, C.clevel);
clevel(0, ROW.clevel[0], 63, ROW.clevel[1]);

// Corredores horizontais
[ROW.hc1, ROW.hc2, ROW.hc3, ROW.hc4].forEach(([r0, r1]) => corr(0, r0, 63, r1));

// Decoração nos corredores horizontais
[ROW.hc1, ROW.hc2, ROW.hc3].forEach(([r0, r1]) => {
  const mid = Math.floor((r0 + r1) / 2);
  [8, 20, 31, 43, 55].forEach((c) => addF('PLANT', c, mid));
  [13, 26, 38, 50].forEach((c) => addF('HANGING_PLANT', c, r0));
});

// ── Andar 1: Traffic | Design | Brand ──────────────────────────
const [f1r0, f1r1] = ROW.f1;
zone(Z.A, ROW.f1, FLOOR, C.traffic);
zone(Z.VA, ROW.f1, CORR, CORR_C);
zone(Z.B, ROW.f1, FLOOR, C.design);
zone(Z.VB, ROW.f1, CORR, CORR_C);
zone(Z.CC, ROW.f1, FLOOR, C.brand);

// Decoração corredores verticais do andar 1
[f1r0 + 2, f1r0 + 6, f1r0 + 10].forEach((r) => {
  addF('PLANT', 20, r);
  addF('PLANT', 43, r);
});

dept(Z.A[0], f1r0, Z.A[1], f1r1);
dept(Z.B[0], f1r0, Z.B[1], f1r1, [['SMALL_PAINTING', 16, 6]]);
dept(Z.CC[0], f1r0, Z.CC[1], f1r1);

// ── Andar 2: Copy | Cybersecurity | Data ───────────────────────
const [f2r0, f2r1] = ROW.f2;
zone(Z.A, ROW.f2, FLOOR, C.copy);
zone(Z.VA, ROW.f2, CORR, CORR_C);
zone(Z.B, ROW.f2, FLOOR, C.cyber);
zone(Z.VB, ROW.f2, CORR, CORR_C);
zone(Z.CC, ROW.f2, FLOOR, C.data);

[f2r0 + 2, f2r0 + 6, f2r0 + 10].forEach((r) => {
  addF('PLANT', 20, r);
  addF('PLANT', 43, r);
});

dept(Z.A[0], f2r0, Z.A[1], f2r1);
dept(Z.B[0], f2r0, Z.B[1], f2r1, [['BIN', 16, 9]]);
dept(Z.CC[0], f2r0, Z.CC[1], f2r1);

// ── Andar 3: Advisory | Mastery | Hormozi ──────────────────────
const [f3r0, f3r1] = ROW.f3;
zone(Z.A, ROW.f3, FLOOR, C.advisory);
zone(Z.VA, ROW.f3, CORR, CORR_C);
zone(Z.B, ROW.f3, FLOOR, C.mastery);
zone(Z.VB, ROW.f3, CORR, CORR_C);
zone(Z.CC, ROW.f3, FLOOR, C.hormozi);

[f3r0 + 2, f3r0 + 6, f3r0 + 10].forEach((r) => {
  addF('PLANT', 20, r);
  addF('PLANT', 43, r);
});

dept(Z.A[0], f3r0, Z.A[1], f3r1, [['SOFA', 2, 9]]);
dept(Z.B[0], f3r0, Z.B[1], f3r1);
dept(Z.CC[0], f3r0, Z.CC[1], f3r1);

// ── Andar 4: Movement | Break Room | Storytelling ──────────────
const [f4r0, f4r1] = ROW.hc4;
zone(Z.A, ROW.hc4, FLOOR, C.movement);
zone(Z.VA, ROW.hc4, CORR, CORR_C);
zone(Z.B, ROW.hc4, FLOOR, C.breakrm);
zone(Z.VB, ROW.hc4, CORR, CORR_C);
zone(Z.CC, ROW.hc4, FLOOR, C.story);

dept(Z.A[0], f4r0, Z.A[1], f4r1);
breakRoom(Z.B[0], f4r0, Z.B[1], f4r1);
dept(Z.CC[0], f4r0, Z.CC[1], f4r1);

// ════════════════════════════════════════════════════════════════
//  SALVAR
// ════════════════════════════════════════════════════════════════
const layout = {
  version: 1,
  cols: COLS,
  rows: ROWS,
  layoutRevision: 100,
  tiles,
  tileColors,
  furniture,
};

const outPath = path.join(os.homedir(), '.pixel-agents', 'layout.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(layout, null, 2), 'utf-8');

const walls = tiles.filter((t) => t === 0).length;
const floor = tiles.filter((t) => t === FLOOR).length;
const corrs = tiles.filter((t) => t === CORR).length;
const voids = tiles.filter((t) => t === VOID).length;

console.log('\n✓ Layout v4 gerado:', outPath);
console.log(`  Chão: ${floor} | Corredores: ${corrs} | Void: ${voids} | Paredes: ${walls}`);
console.log(`  Mobília: ${furniture.length} itens | Revisão: ${layout.layoutRevision}\n`);
