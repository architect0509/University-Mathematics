/* =========================================================================
 * 벨레스타 연대기 — 마을 동서남북 성문 (towngates.js)
 *  · 성벽에 뚫린 구멍뿐이던 네 입구에 성문 망루 두 채 · 아치 · 깃발 · 등불을 세운다
 *  · 망루는 주인공보다 앞(아래)에 있으면 주인공을 가리고, 아치는 늘 머리 위로 지나간다
 *  · 밤엔 등불이 켜지고, 겨울엔 망루 꼭대기에 눈이 쌓인다
 *  ※ 지도 칸(부딪힘)은 건드리지 않는다. 그림만 얹는다
 * ========================================================================= */
'use strict';
(function () {
  const STONE = '#9a96a0', STONE_D = '#6f6b78', STONE_L = '#c4c0c8', LINE = '#57535f', OUTL = '#2e2b36';
  const BAN = { N: ['#5a2a8a', '#ffd04a'], S: ['#1f6f78', '#e8f0ff'], W: ['#2f7a3a', '#ffe9a0'], E: ['#9a2a2a', '#ffd04a'] };
  const R = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const cache = {};
  // 망루 그림 (w × h). 위 8px 은 톱니 성가퀴
  function towerArt(w, h) {
    const k = w + 'x' + h; if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    R(x, 0, 6, w, h - 6, OUTL); R(x, 1, 7, w - 2, h - 8, STONE);
    // 벽돌 줄눈
    for (let y = 12, row = 0; y < h - 2; y += 5, row++) { R(x, 1, y, w - 2, 1, LINE); for (let bx = (row % 2) * 4 + 2; bx < w - 2; bx += 8) R(x, bx, y - 4, 1, 4, LINE); }
    R(x, 1, 7, 2, h - 8, STONE_L); R(x, w - 4, 7, 3, h - 8, STONE_D);           // 빛 · 그늘
    R(x, 1, 7, w - 2, 3, STONE_L); R(x, 1, 10, w - 2, 1, STONE_D);              // 윗단 테
    // 성가퀴 (톱니)
    for (let mx = 0; mx < w; mx += 8) { R(x, mx, 0, 6, 7, OUTL); R(x, mx + 1, 1, 4, 6, STONE); R(x, mx + 1, 1, 4, 1, STONE_L); R(x, mx + 4, 2, 1, 5, STONE_D); }
    // 화살 구멍
    const sx = (w >> 1) - 1; R(x, sx, 16, 3, 9, OUTL); R(x, sx + 1, 17, 1, 7, '#14121a');
    // 받침돌
    R(x, 0, h - 5, w, 5, OUTL); R(x, 1, h - 4, w - 2, 3, STONE_D); R(x, 1, h - 4, w - 2, 1, STONE);
    return (cache[k] = c);
  }
  // 남북 성문 아치 (가로로 길을 덮는 돌 아치). 가운데가 비어 있다
  function archNS(w) {
    const k = 'ans' + w; if (cache[k]) return cache[k];
    const h = 20, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    R(x, 0, 0, w, h, OUTL); R(x, 1, 1, w - 2, h - 2, STONE);
    for (let i = 0; i < w; i += 8) R(x, i, 6, 1, 6, LINE);
    R(x, 1, 1, w - 2, 2, STONE_L); R(x, 1, 5, w - 2, 1, LINE); R(x, 1, 12, w - 2, 1, LINE);
    // 아래쪽 반원 (구멍): 투명하게 파낸다
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(w / 2, h + 2, w / 2 - 5, 9, 0, Math.PI, 0); x.fill(); x.globalCompositeOperation = 'source-over';
    // 쐐기돌 · 아치 테두리
    x.strokeStyle = OUTL; x.lineWidth = 1; x.beginPath(); x.ellipse(w / 2, h + 2, w / 2 - 5, 9, 0, Math.PI, 0); x.stroke();
    R(x, (w >> 1) - 3, 9, 6, 6, STONE_L); R(x, (w >> 1) - 3, 9, 6, 1, OUTL); R(x, (w >> 1) - 1, 11, 2, 2, '#ffd04a');
    // 쇠창살 (올려 둔 내림문의 이빨)
    for (let i = 8; i < w - 8; i += 4) { const tip = 13 + Math.round(4 * Math.sin(Math.PI * (i - 6) / (w - 12))); R(x, i, 13, 1, Math.max(0, tip - 12), '#3a3844'); }
    return (cache[k] = c);
  }
  // 동서 성문 지붕 다리 (세로로 길을 덮는 돌 들보)
  function archEW(h) {
    const k = 'aew' + h; if (cache[k]) return cache[k];
    const w = 18, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    R(x, 0, 0, w, h, OUTL); R(x, 1, 1, w - 2, h - 2, STONE);
    for (let y = 6; y < h - 2; y += 6) R(x, 1, y, w - 2, 1, LINE);
    R(x, 1, 1, 3, h - 2, STONE_L); R(x, w - 4, 1, 3, h - 2, STONE_D);
    for (let y = 2; y < h - 4; y += 8) { R(x, 0, y, 2, 4, OUTL); R(x, w - 2, y, 2, 4, OUTL); }
    R(x, 6, (h >> 1) - 3, 6, 6, STONE_L); R(x, 8, (h >> 1) - 1, 2, 2, '#ffd04a');
    return (cache[k] = c);
  }

  // ---------------------------------------------------------------- 성문 자리 찾기 (지도에서 직접)
  let GATES = null, gMap = null;
  function find(m) {
    const out = [], W = m.w, H = m.h, wall = (x, y) => m.g[y] && m.g[y][x] === '#';
    for (const e of m.edgeWarps || []) {
      if (e.side === 'N' || e.side === 'S') {
        const ys = []; for (let i = 0; i < 12; i++) { const y = e.side === 'N' ? i : H - 1 - i; if (wall(e.x0 - 1, y) && wall(e.x1 + 1, y)) ys.push(y); }
        if (!ys.length) continue; const y0 = Math.min(...ys), y1 = Math.max(...ys);
        out.push({ side: e.side, x0: e.x0, x1: e.x1, wy0: y0, wy1: y1 });
      } else {
        const xs = []; for (let i = 0; i < 12; i++) { const x = e.side === 'W' ? i : W - 1 - i; if (wall(x, e.y0 - 1) && wall(x, e.y1 + 1)) xs.push(x); }
        if (!xs.length) continue; const x0 = Math.min(...xs), x1 = Math.max(...xs);
        out.push({ side: e.side, y0: e.y0, y1: e.y1, wx0: x0, wx1: x1 });
      }
    }
    return out;
  }
  // 그릴 조각들: { kind, x, y, base(가림 기준 y px), ... }
  function pieces(g) {
    const P = [];
    if (g.side === 'N' || g.side === 'S') {
      const base = (g.wy1 + 1) * TS, th = (g.wy1 - g.wy0 + 1) * TS + 26;
      P.push({ k: 'tower', x: (g.x0 - 2) * TS - 2, y: base - th, w: 2 * TS + 2, h: th, base, side: g.side, flag: 1 });
      P.push({ k: 'tower', x: (g.x1 + 1) * TS, y: base - th, w: 2 * TS + 2, h: th, base, side: g.side, flag: -1 });
      const aw = (g.x1 - g.x0 + 1) * TS + 4; P.push({ k: 'archNS', x: g.x0 * TS - 2, y: g.wy0 * TS - 8, w: aw, base: 1e9 });
      P.push({ k: 'lamp', x: g.x0 * TS + 1, y: base - 12 }); P.push({ k: 'lamp', x: (g.x1 + 1) * TS - 2, y: base - 12 });
    } else {
      const w = (g.wx1 - g.wx0 + 1) * TS + 4, x = g.wx0 * TS - 2;
      const ub = g.y0 * TS, lb = (g.y1 + 3) * TS, th = 2 * TS + 26;
      P.push({ k: 'tower', x, y: ub - th, w, h: th, base: ub, side: g.side, flag: 0 });
      P.push({ k: 'tower', x, y: lb - th, w, h: th, base: lb, side: g.side, flag: 0 });
      const ah = (g.y1 - g.y0 + 1) * TS + 6; P.push({ k: 'archEW', x: ((g.wx0 + g.wx1 + 1) / 2) * TS - 9, y: g.y0 * TS - 6, h: ah, base: 1e9, mid: (ub + lb) / 2, lb });
      const lx = g.side === 'W' ? (g.wx1 + 1) * TS - 1 : g.wx0 * TS - 4;
      P.push({ k: 'lamp', x: lx, y: g.y0 * TS - 6 }); P.push({ k: 'lamp', x: lx, y: (g.y1 + 1) * TS + 2 });
    }
    return P;
  }
  function list() {
    if (typeof MAP === 'undefined' || !MAP || MAP.id !== 'town') return null;
    if (gMap !== MAP) { gMap = MAP; try { GATES = find(MAP).map(g => ({ g, p: pieces(g) })); } catch (e) { GATES = []; } }
    return GATES;
  }
  const night = () => { try { return typeof nightAmount === 'function' ? nightAmount() : 0; } catch (e) { return 0; } };
  const winter = () => { try { return !!(window.SEASON && SEASON.get() === 'winter'); } catch (e) { return false; } };

  function drawPiece(ctx, p, side, t) {
    if (p.k === 'tower') {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(p.x + 2, p.base - 2, p.w, 4); // 그림자
      ctx.drawImage(towerArt(p.w, p.h), p.x, p.y);
      if (winter()) { for (let mx = 0; mx < p.w; mx += 8) { ctx.fillStyle = '#f4f8fc'; ctx.fillRect(p.x + mx + 1, p.y, 4, 2); } ctx.fillRect(p.x + 1, p.y + 7, p.w - 2, 2); }
      // 깃발 (살랑)
      const [bc, ec] = BAN[side] || BAN.N, bw = Math.min(12, p.w - 10), bx = p.x + ((p.w - bw) >> 1), by = p.y + 12, bh = Math.min(22, p.h - 22);
      const sway = Math.round(Math.sin(t / 520 + p.x) * 1);
      ctx.fillStyle = OUTL; ctx.fillRect(bx - 2, by - 1, bw + 4, 2); ctx.fillStyle = '#c9a24a'; ctx.fillRect(bx - 1, by - 1, bw + 2, 1);
      ctx.fillStyle = bc; ctx.fillRect(bx, by + 1, bw, bh - 4);
      for (let i = 0; i < bw; i++) { const tail = Math.abs(i - (bw - 1) / 2) < 1.5 ? 0 : 3; ctx.fillRect(bx + i + (i > bw / 2 ? sway : 0), by + bh - 3, 1, tail); }
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(bx, by + 1, 2, bh - 4);
      ctx.fillStyle = ec; const cx = bx + (bw >> 1), cy = by + 8; ctx.fillRect(cx - 1, cy - 3, 2, 6); ctx.fillRect(cx - 3, cy - 1, 6, 2); ctx.fillRect(cx - 2, cy + 4, 4, 1);
    } else if (p.k === 'archNS') {
      ctx.drawImage(archNS(p.w), p.x, p.y);
      if (winter()) { ctx.fillStyle = '#f4f8fc'; ctx.fillRect(p.x + 1, p.y, p.w - 2, 2); }
    } else if (p.k === 'archEW') {
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(p.x + 3, p.y + 3, 18, p.h);
      ctx.drawImage(archEW(p.h), p.x, p.y);
      if (winter()) { ctx.fillStyle = 'rgba(244,248,252,.9)'; ctx.fillRect(p.x + 1, p.y + 1, 3, p.h - 2); ctx.fillRect(p.x + 1, p.y + 1, 16, 2); }
    } else if (p.k === 'lamp') {
      const n = night(), fl = .8 + .2 * Math.sin(t / 90 + p.x);
      if (n > .05) { const g = ctx.createRadialGradient(p.x + 2, p.y + 4, 0, p.x + 2, p.y + 4, 22); g.addColorStop(0, `rgba(255,200,110,${.5 * n * fl})`); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 20, p.y - 18, 44, 44); }
      ctx.fillStyle = OUTL; ctx.fillRect(p.x, p.y, 5, 7); ctx.fillRect(p.x + 1, p.y - 2, 3, 2);
      ctx.fillStyle = n > .05 ? `rgba(255,${200 + 40 * fl | 0},120,1)` : '#c9b07a'; ctx.fillRect(p.x + 1, p.y + 1, 3, 5);
    }
  }
  // 앞/뒤 나누기: 주인공 발끝보다 아래(앞)에 놓인 것은 앞 레이어에서 주인공을 가린다
  function draw(ctx, t, front) {
    const L = list(); if (!L || !L.length) return;
    const py = typeof PLAYER !== 'undefined' && PLAYER ? PLAYER.py + 15 : 0;
    for (const { g, p } of L) {
      // 좌우 문 상판은 위 망루와 아래 망루 「사이」 층: 위 망루보다 앞, 아래 망루보다 뒤 (발끝 기준으로 정렬)
      const pick = [];
      for (const q of p) {
        let isFront, key;
        if (q.k === 'archEW') { isFront = (py < q.lb) === front; key = q.mid; }
        else if (q.k === 'lamp') { isFront = front; key = 1e12; }
        else if (q.base >= 1e9) { isFront = front; key = 1e11; }
        else { isFront = (q.base > py) === front; key = q.base; }
        if (isFront) pick.push([key, q]);
      }
      pick.sort((a, b) => a[0] - b[0]);
      for (const [, q] of pick) try { drawPiece(ctx, q, g.side, t); } catch (e) {}
    }
  }
  if (typeof drawPuzzles === 'function') { const f = drawPuzzles; window.drawPuzzles = drawPuzzles = function (ctx, t) { const r = f.apply(this, arguments); try { draw(ctx, t, false); } catch (e) {} return r; }; }
  const hookFront = () => { const base = window.drawFrontLayer; if (base && base._tg) return; const f = function (ctx, t) { if (typeof base === 'function') base.apply(this, arguments); try { draw(ctx, t, true); } catch (e) {} }; f._tg = true; for (const k in base || {}) if (k[0] === '_') f[k] = base[k]; window.drawFrontLayer = f; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hookFront, 80)); else setTimeout(hookFront, 80);
  setInterval(() => { try { if (window.drawFrontLayer && !window.drawFrontLayer._tg) hookFront(); } catch (e) {} }, 2000);
  window.TOWN_GATES = { list: () => list() };
})();
