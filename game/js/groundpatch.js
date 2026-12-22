/* =========================================================================
 * 벨레스타 연대기 — 빈터 돌바닥 (groundpatch.js)
 *  · 바깥 지도(마을 · 숲 · 대나무숲 · 안개숲 · 왕성 앞)의 넓게 빈 풀밭을 찾아
 *    지역마다 특색 있는 돌바닥을 깐다. 그림만 바뀌고 지나다니는 건 그대로.
 *      - 원형 돌마당: 둥글게 깐 판석 + 가운데 문양(주사위 눈 · 별 · 시그마 · 나침반)
 *      - 징검돌 길: 크고 작은 납작돌이 이어진 오솔길
 *      - 무너진 모자이크: 바둑판 판석, 군데군데 깨지고 이끼 낀 옛 광장
 *  · 겨울엔 돌 위에 눈이 살짝 덮인다 (계절 덧칠보다 먼저 그려서 함께 어울리게)
 * ========================================================================= */
'use strict';
(function () {
  if (typeof renderMapLayer !== 'function') return;
  const OUT = m => m && (m.theme === 'town' || m.theme === 'forest') && !m.dg && !/^(myroom|inn)/.test(m.id);
  const GRASS = new Set(['.', ',']);
  const STYLE_OF = { bambooW: ['circle', 'steps', 'circle'], mistS: ['ruin', 'steps', 'ruin'], forest: ['steps', 'circle', 'ruin'], gateN: ['ruin', 'circle', 'ruin'], town: ['circle', 'ruin', 'steps', 'circle'] };
  const MOTIF_OF = { bambooW: ['star', 'dice'], mistS: ['moon', 'sigma'], forest: ['leaf', 'dice'], gateN: ['crown', 'sigma'], town: ['compass', 'dice', 'sigma'] };
  const TONE = { // 돌 색 (지역마다 다르게)
    bambooW: ['#9fa89a', '#b3baa9', '#8c9588', '#c3c8b6'], mistS: ['#8d8ea3', '#a3a2b6', '#7b7b92', '#b6b4c6'],
    forest: ['#a59a86', '#b9ae97', '#928872', '#c6bba2'], gateN: ['#b0a9a0', '#c4bdb2', '#9b948b', '#d3cdc2'], town: ['#b5a993', '#c8bea8', '#a19581', '#d6ccb5']
  };
  const MOSS = '#6f9a4e', DARK = '#4b4640';

  // ---------------------------------------------------------------- 빈터 찾기
  function blocked(m) {
    const B = new Set(), add = (x, y, r = 0) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) B.add((x + i) + ',' + (y + j)); };
    const k2 = k => k.split(',').map(Number);
    Object.keys(m.signs || {}).forEach(k => { const [x, y] = k2(k); add(x, y, 1); });
    Object.keys(m.chests || {}).forEach(k => { const [x, y] = k2(k); add(x, y, 1); });
    Object.values(m.slots || {}).forEach(p => p && add(p[0], p[1], 1));
    (m.labels || []).forEach(l => add(l.x, l.y, 1));
    (m.decor || []).forEach(d => add(d.x, d.y, 2));
    (m.dgGates || []).forEach(g => add(g.x, g.y, 2));
    (m.landmarks || []).forEach(l => { for (let j = -2; j <= (l.fh || 2) + 1; j++) for (let i = -2; i <= (l.fw || 2) + 1; i++) B.add((l.x + i) + ',' + (l.y + j)); });
    (m.puzzles || []).forEach(P => { for (let j = -1; j <= 4; j++) for (let i = -1; i <= 5; i++) B.add((P.reset[0] + i) + ',' + (P.reset[1] + j)); });
    if (m.sprout) { const s = m.sprout; for (let j = -2; j <= 5; j++) for (let i = -4; i <= 5; i++) B.add((s.x0 + i) + ',' + (s.y0 + j)); }
    (m.hard || []).forEach(h => { for (let j = -1; j <= h.h; j++) for (let i = -1; i <= h.w; i++) B.add((h.x0 + i) + ',' + (h.y0 + j)); });
    (m.edgeWarps || []).forEach(e => { const lo = e.y0 != null ? e.y0 : e.x0, hi = e.y1 != null ? e.y1 : e.x1; for (let v = lo - 2; v <= hi + 2; v++) for (let d = 0; d < 4; d++) { if (e.side === 'W') B.add(d + ',' + v); if (e.side === 'E') B.add((m.w - 1 - d) + ',' + v); if (e.side === 'N') B.add(v + ',' + d); if (e.side === 'S') B.add(v + ',' + (m.h - 1 - d)); } });
    return B;
  }
  function find(m) {
    if (m._gpatch) return m._gpatch;
    const W = m.w, H = m.h, B = blocked(m), free = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && GRASS.has(m.g[y][x]) && !B.has(x + ',' + y);
    // 각 칸에서 오른쪽 아래로 몇 칸까지 빈 정사각형인지 (DP)
    const S = []; for (let y = 0; y <= H; y++) S.push(new Int16Array(W + 1));
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) S[y][x] = free(x, y) ? 1 + Math.min(S[y + 1][x], S[y][x + 1], S[y + 1][x + 1]) : 0;
    const cand = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (S[y][x] >= 5) cand.push([S[y][x], x, y]);
    cand.sort((a, b) => b[0] - a[0] || ((a[1] * 31 + a[2] * 17) % 13) - ((b[1] * 31 + b[2] * 17) % 13));
    const out = [], max = m.id === 'town' ? 4 : 3, used = [];
    for (const [n, x, y] of cand) {
      if (out.length >= max) break;
      const s = Math.min(n, 9), cx = x + s / 2, cy = y + s / 2;
      if (used.some(([ux, uy, us]) => Math.abs(ux - cx) < (us + s) / 2 + 4 && Math.abs(uy - cy) < (us + s) / 2 + 4)) continue;
      used.push([cx, cy, s]); out.push({ x, y, s });
    }
    const styles = STYLE_OF[m.id] || ['circle', 'steps', 'ruin'], motifs = MOTIF_OF[m.id] || ['dice', 'star'];
    out.forEach((p, i) => { p.style = styles[i % styles.length]; p.motif = motifs[i % motifs.length]; p.seed = (m.seed || 7) * 131 + i * 977 + p.x * 7 + p.y * 13; });
    return (m._gpatch = out);
  }

  // ---------------------------------------------------------------- 그리기
  function hrng(a, b, c) { let s = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909); return ((s ^= s >>> 16) >>> 0) / 4294967296; }; }
  const R = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  function shadeC(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1); }
  // 한 장의 판석: 모서리를 깎은 네모 + 윗면 하이라이트 + 아래 그림자
  function stone(x, a, b, w, h, c, q) {
    if (w < 3 || h < 3) return;
    R(x, a + 1, b, w - 2, h, shadeC(c, -.32)); R(x, a, b + 1, w, h - 2, shadeC(c, -.32));
    R(x, a + 1, b + 1, w - 2, h - 2, c);
    R(x, a + 1, b + 1, w - 2, 1, shadeC(c, .22)); R(x, a + 1, b + h - 2, w - 2, 1, shadeC(c, -.14));
    if (q() < .35) R(x, a + 2 + (q() * (w - 4) | 0), b + 2 + (q() * (h - 4) | 0), 1, 1, shadeC(c, -.2));
  }
  function inMask(p, x, y) { // 패치 모양 (칸 단위)
    const cx = p.x + p.s / 2 - .5, cy = p.y + p.s / 2 - .5, r = p.s / 2;
    const dx = (x - cx) / r, dy = (y - cy) / r, n = hrng(x, y, p.seed)() * .28;
    if (p.style === 'circle') return dx * dx + dy * dy <= .92 - n * .6;
    if (p.style === 'ruin') return Math.abs(dx) <= .98 && Math.abs(dy) <= .98 && !(Math.abs(dx) > .7 && Math.abs(dy) > .7 && n > .14);
    return true;
  }
  function drawCircle(x, m, p, tone, OUTC) {
    for (let j = p.y; j < p.y + p.s; j++) for (let i = p.x; i < p.x + p.s; i++) {
      if (OUTC(i, j) || !GRASS.has(m.g[j][i]) || !inMask(p, i, j)) continue;
      const q = hrng(i, j, p.seed + 1), px = i * TS, py = j * TS;
      R(x, px, py, TS, TS, shadeC(tone[0], -.38)); // 줄눈
      // 칸을 크고 작은 판석 2~4장으로
      const split = q() < .5;
      if (split) { const k = 6 + (q() * 4 | 0); stone(x, px, py, k, TS, tone[q() * 4 | 0], q); stone(x, px + k, py, TS - k, 8 + (q() * 3 | 0), tone[q() * 4 | 0], q); stone(x, px + k, py + 9, TS - k, TS - 9, tone[q() * 4 | 0], q); }
      else { const k = 7 + (q() * 3 | 0); stone(x, px, py, TS, k, tone[q() * 4 | 0], q); stone(x, px, py + k, 9, TS - k, tone[q() * 4 | 0], q); stone(x, px + 9, py + k, TS - 9, TS - k, tone[q() * 4 | 0], q); }
      if (q() < .18) { R(x, px + (q() * 12 | 0), py + 15, 3, 1, MOSS); R(x, px + (q() * 12 | 0), py + (q() * 14 | 0), 2, 1, MOSS); }
    }
    // 가장자리 테두리돌: 패치 밖과 닿은 변에 작은 돌을 박는다
    for (let j = p.y; j < p.y + p.s; j++) for (let i = p.x; i < p.x + p.s; i++) {
      if (OUTC(i, j) || !GRASS.has(m.g[j][i]) || !inMask(p, i, j)) continue;
      const q = hrng(i, j, p.seed + 2), px = i * TS, py = j * TS, c = shadeC(tone[3], -.05);
      if (!inMask(p, i, j - 1)) for (let k = 0; k < 16; k += 5) stone(x, px + k, py - 2, 5, 4, c, q);
      if (!inMask(p, i, j + 1)) for (let k = 0; k < 16; k += 5) stone(x, px + k, py + 13, 5, 4, c, q);
      if (!inMask(p, i - 1, j)) for (let k = 0; k < 16; k += 5) stone(x, px - 2, py + k, 4, 5, c, q);
      if (!inMask(p, i + 1, j)) for (let k = 0; k < 16; k += 5) stone(x, px + 14, py + k, 4, 5, c, q);
    }
    motif(x, p, tone);
  }
  function drawSteps(x, m, p, tone, OUTC) {
    // 대각선으로 굽이치는 오솔길 위의 납작돌
    const q = hrng(p.x, p.y, p.seed + 3), n = p.s * 3, x0 = p.x * TS, y0 = p.y * TS, L = p.s * TS;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), cx = x0 + 8 + t * (L - 16) + Math.sin(t * 5.2 + p.seed) * 14, cy = y0 + 10 + t * (L - 20) + Math.cos(t * 4.1 + p.seed) * 10;
      const ti = cx / TS | 0, tj = cy / TS | 0; if (OUTC(ti, tj) || !m.g[tj] || !GRASS.has(m.g[tj][ti])) continue;
      const w = 7 + (q() * 6 | 0), h = 5 + (q() * 4 | 0), c = tone[q() * 4 | 0];
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(cx - w / 2 + 1 | 0, cy - h / 2 + 2 | 0, w, h);
      stone(x, cx - w / 2 | 0, cy - h / 2 | 0, w, h, c, q);
      if (q() < .3) R(x, (cx - w / 2 | 0) + 1, (cy + h / 2 | 0) - 1, 2, 1, MOSS);
      if (q() < .4) { const sw = 3 + (q() * 2 | 0); stone(x, (cx + w / 2 + 2) | 0, (cy - 1 + q() * 4) | 0, sw, 3, tone[3], q); }
    }
  }
  function drawRuin(x, m, p, tone, OUTC) {
    for (let j = p.y; j < p.y + p.s; j++) for (let i = p.x; i < p.x + p.s; i++) {
      if (OUTC(i, j) || !GRASS.has(m.g[j][i]) || !inMask(p, i, j)) continue;
      const q = hrng(i, j, p.seed + 4), px = i * TS, py = j * TS, chk = (i + j) % 2;
      if (q() < .1) continue; // 빠진 판석: 풀이 그대로 보인다
      R(x, px, py, TS, TS, shadeC(tone[0], -.4));
      const c = chk ? tone[1] : tone[2];
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
        if (q() < .07) continue;
        stone(x, px + a * 8, py + b * 8, 8, 8, shadeC(c, (q() - .5) * .08), q);
      }
      if (q() < .22) { const cx = px + 3 + (q() * 9 | 0), cy = py + 3 + (q() * 9 | 0); R(x, cx, cy, 1, 3, DARK); R(x, cx + 1, cy + 2, 2, 1, DARK); R(x, cx + 3, cy + 3, 1, 2, DARK); } // 금
      if (q() < .3) { R(x, px + (q() * 13 | 0), py + 7, 3, 1, MOSS); R(x, px + 7, py + (q() * 13 | 0), 1, 2, MOSS); }
    }
    motif(x, p, tone, true);
  }
  // 가운데 문양 (9×9 도트)
  const MOT = {
    dice: ['.........', '.XX...XX.', '.XX...XX.', '.........', '....X....', '.........', '.XX...XX.', '.XX...XX.', '.........'],
    star: ['....X....', '....X....', '...XXX...', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '..XX.XX..', '.XX...XX.', '.X.....X.'],
    sigma: ['XXXXXXXX.', 'X......X.', '.X.......', '..X......', '...X.....', '..X......', '.X.......', 'X......X.', 'XXXXXXXX.'],
    compass: ['....X....', '...XXX...', '....X....', '.X..X..X.', 'XXXXXXXXX', '.X..X..X.', '....X....', '...XXX...', '....X....'],
    moon: ['...XXX...', '..XX.....', '.XX......', '.XX......', '.XX......', '.XX......', '..XX.....', '...XXX...', '.........'],
    leaf: ['.....XX..', '...XXXX..', '..XXXXX..', '.XXX.XX..', '.XX.XXX..', '.X.XXX...', '..XXX....', '.X.......', 'X........'],
    crown: ['.........', 'X...X...X', 'XX.XXX.XX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '.X.X.X.X.', '.XXXXXXX.', '.........']
  };
  function motif(x, p, tone, small) {
    const B = MOT[p.motif]; if (!B) return;
    const k = small ? 2 : 3, w = 9 * k, cx = Math.round((p.x + p.s / 2) * TS - w / 2), cy = Math.round((p.y + p.s / 2) * TS - w / 2);
    // 둥근 받침돌
    const r = w / 2 + 5; x.fillStyle = shadeC(tone[0], -.4); for (let j = -r; j <= r; j++) { const h = Math.round(Math.sqrt(r * r - j * j)); x.fillRect(cx + w / 2 - h, cy + w / 2 + j, h * 2, 1); }
    x.fillStyle = shadeC(tone[3], .05); const r2 = r - 2; for (let j = -r2; j <= r2; j++) { const h = Math.round(Math.sqrt(r2 * r2 - j * j)); x.fillRect(cx + w / 2 - h, cy + w / 2 + j, h * 2, 1); }
    const ink = p.motif === 'star' || p.motif === 'crown' ? '#c9a24a' : p.motif === 'leaf' ? '#5f8a44' : p.motif === 'moon' ? '#8a86b8' : '#6a5a4a';
    B.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') { R(x, cx + i * k, cy + j * k, k, k, ink); R(x, cx + i * k, cy + j * k, k, 1, shadeC(ink, .25)); } }));
  }
  function snow(x, m, p, OUTC) {
    for (let j = p.y - 1; j < p.y + p.s + 1; j++) for (let i = p.x - 1; i < p.x + p.s + 1; i++) {
      if (OUTC(i, j) || !m.g[j] || !GRASS.has(m.g[j][i])) continue;
      const q = hrng(i, j, p.seed + 9), px = i * TS, py = j * TS;
      x.fillStyle = 'rgba(238,244,251,.42)'; x.fillRect(px, py, TS, TS);
      for (let k = 0; k < 5; k++) R(x, px + (q() * 14 | 0), py + (q() * 15 | 0), 2 + (q() * 2 | 0), 1, '#f6f9fc');
    }
  }
  function decorate(m, cv) {
    const P = find(m); if (!P.length) return;
    const x = cv.getContext('2d'), CL = m._clip, OUTC = (i, j) => CL && (i < CL[0] || i > CL[2] || j < CL[1] || j > CL[3]);
    const tone = TONE[m.id] || TONE.town;
    let win = false; try { win = !!(window.SEASON && SEASON.get() === 'winter'); } catch (e) {}
    x.save();
    if (CL) { x.beginPath(); x.rect(CL[0] * TS, CL[1] * TS, (CL[2] - CL[0] + 1) * TS, (CL[3] - CL[1] + 1) * TS); x.clip(); }
    for (const p of P) {
      try {
        if (p.style === 'circle') drawCircle(x, m, p, tone, OUTC); else if (p.style === 'ruin') drawRuin(x, m, p, tone, OUTC); else drawSteps(x, m, p, tone, OUTC);
        if (win && p.style !== 'steps') snow(x, m, p, OUTC);
      } catch (e) { console.warn('[groundpatch]', e); }
    }
    x.restore();
  }
  const f = renderMapLayer;
  window.renderMapLayer = renderMapLayer = function (map) {
    const cv = f.apply(this, arguments);
    try { if (cv && OUT(map)) decorate(map, cv); } catch (e) { console.warn('[groundpatch]', e); }
    return cv;
  };
  window.GROUND_PATCH = { list: m => find(m || MAP) };
})();
