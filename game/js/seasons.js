/* =========================================================================
 * 벨레스타 연대기 — 계절 (seasons.js)
 *  · 실제 날짜를 따른다: 3~5월 봄 · 6~8월 여름 · 9~11월 가을 · 12~2월 겨울
 *  · 가끔(하루 약 8%) 「이상기후」: 그날 하루만 다른 계절 날씨가 된다 (날짜로 정해져서 하루 동안은 같다)
 *  · 여름은 원래 모습 그대로.
 *    봄: 벚꽃 나무 · 꽃잎 깔린 풀밭 · 날리는 벚꽃잎
 *    가을: 단풍 나무(빨강 · 주황 · 노랑) · 마른 풀 · 낙엽 · 날리는 단풍잎
 *    겨울: 눈 덮인 나무 · 눈밭 · 지붕과 담 위의 눈 · 내리는 눈 · 옅은 안개
 *  · 시험용: 주소에 ?season=spring|summer|autumn|winter, 또는 localStorage belesta_season
 * ========================================================================= */
'use strict';
(function () {
  const INFO = {
    spring: { k: '봄', e: '🌸', msg: '벚꽃이 흩날리는 봄이에요' },
    summer: { k: '여름', e: '☀️', msg: '햇살 가득한 여름이에요' },
    autumn: { k: '가을', e: '🍁', msg: '단풍이 물든 가을이에요' },
    winter: { k: '겨울', e: '❄️', msg: '눈이 소복이 쌓인 겨울이에요' }
  };
  const ORDER = ['spring', 'summer', 'autumn', 'winter'];
  const realSeason = d => { const m = d.getMonth() + 1; return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; };
  const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return n >>> 0; };
  function today() {
    const d = new Date(), base = realSeason(d), h = hash(dayKey(d));
    // 👁 환각의 날은 언제나 가을 (낙엽만 흩날린다)
    try { if (typeof S !== 'undefined' && S && S.dayEv && S.dayEv.id === 'halluc') return { season: 'autumn', base, anomaly: false, halluc: true }; } catch (e) {}
    // 🔮 예지 자판기로 산 「이상기후」 (그 게임 날 하루만)
    try { const f = typeof S !== 'undefined' && S && S.seasonFx; if (f && INFO[f.s] && typeof gameClock === 'function' && gameClock().n === f.n) return { season: f.s, base, anomaly: f.s !== base, bought: true }; } catch (e) {}
    let forced = null;
    try { forced = new URLSearchParams(location.search).get('season') || localStorage.getItem('belesta_season'); } catch (e) {}
    if (forced && INFO[forced]) return { season: forced, base, anomaly: forced !== base, forced: true };
    if (h % 100 < 8) { const others = ORDER.filter(s => s !== base); return { season: others[(h >>> 8) % 3], base, anomaly: true }; }
    return { season: base, base, anomaly: false };
  }
  let NOW = today();
  window.SEASON = { get: () => NOW.season, info: () => Object.assign({}, NOW, INFO[NOW.season]), refresh: () => (NOW = today()) };

  const OUTDOOR = m => m && (m.theme === 'town' || m.theme === 'forest');
  let ON = null; // 지금 그리는 맵에 적용할 계절 (바깥 맵을 그리는 동안에만)

  // ---------------------------------------------------------------- 풀밭
  const GRASS = {
    spring: { '#6fbf4f': '#7dca5c', '#5aa845': '#68b452', other: '#7dca5c' },
    autumn: { '#6fbf4f': '#b3a34c', '#5aa845': '#9c8d3f', other: '#ad9c48' },
    winter: { '#6fbf4f': '#e7eef5', '#5aa845': '#dce5ee', other: '#e4ecf4' }
  };
  const LEAF = ['#d9472a', '#e9792a', '#f2b632', '#b8321e', '#f59a3a'];
  const _grass = drawGrass, _flowers = drawFlowers, _tree = drawTree, _bush = drawBush;
  window.drawGrass = drawGrass = function (ctx, px, py, r, base = '#6fbf4f') {
    if (!ON || !GRASS[ON]) return _grass(ctx, px, py, r, base);
    const g = GRASS[ON], nb = g[base] || g.other;
    _grass(ctx, px, py, r, nb);
    const q = rng((px * 73856093) ^ (py * 19349663) ^ 0x5ea5);
    if (ON === 'spring') { const n = q() < .45 ? 1 + (q() * 3 | 0) : 0; for (let i = 0; i < n; i++) { const x = px + 1 + (q() * 13 | 0), y = py + 1 + (q() * 14 | 0); P(ctx, x, y, 2, 1, q() < .5 ? '#ffc4d8' : '#f7a3c0'); if (q() < .4) P(ctx, x, y + 1, 1, 1, '#ffe3ec'); } }
    else if (ON === 'autumn') { const n = q() < .55 ? 1 + (q() * 3 | 0) : 0; for (let i = 0; i < n; i++) { const x = px + 1 + (q() * 13 | 0), y = py + 1 + (q() * 13 | 0), c = LEAF[q() * LEAF.length | 0]; P(ctx, x, y, 2, 2, c); P(ctx, x + 2, y + 1, 1, 1, shade(c, -.25)); } }
    else if (ON === 'winter') { for (let i = 0; i < 3; i++) P(ctx, px + (q() * 16 | 0), py + (q() * 16 | 0), 1, 1, q() < .6 ? '#ffffff' : '#c3d3e6'); if (q() < .35) { const x = px + 2 + (q() * 10 | 0), y = py + 3 + (q() * 10 | 0); P(ctx, x, y, 4, 1, '#cbd8e8'); } }
  };
  window.drawFlowers = drawFlowers = function (ctx, px, py, r, base) {
    if (ON === 'winter') return drawGrass(ctx, px, py, r, base);
    return _flowers(ctx, px, py, r, base);
  };

  // ---------------------------------------------------------------- 나무 · 덤불
  // 원래 나무와 같은 모양 · 다른 색 [외곽선, 그늘, 본색, 빛, 반짝임, 점]
  const PAL = {
    spring: [['#7a3550', '#e48aac', '#f4a7c3', '#ffc8da', '#ffe4ee', '#c76a8e']],
    autumn: [['#5c1a12', '#b8321e', '#d9472a', '#f06a3a', '#ff9a5a', '#8a2414'], ['#5e2f0e', '#c45a1a', '#e07a22', '#f59a3a', '#ffc070', '#9a4512'], ['#5e4a0e', '#c49416', '#e3b52a', '#f5d24a', '#fff08a', '#9a7410']],
    winter: [['#3e4c62', '#a9b9cd', '#d5dfeb', '#eef3f9', '#ffffff', '#2f5a3a']]
  };
  function leafyTree(ctx, px, py, r, pal) {
    const cx = px + 8, cy = py + 4;
    const blob = (x, y, rad, c) => { for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) if (i * i + j * j <= rad * rad + 1) P(ctx, x + i, y + j, 1, 1, c); };
    P(ctx, px + 4, py + 13, 8, 3, 'rgba(0,0,0,.22)');
    P(ctx, px + 6, py + 9, 4, 6, '#6e4226'); P(ctx, px + 6, py + 9, 1, 6, '#4e2e18');
    ctx.fillStyle = 'rgba(20,40,20,.22)'; ctx.beginPath(); ctx.ellipse(cx + 1, py + 15, 7, 2.2, 0, 0, 7); ctx.fill();
    P(ctx, px + 5, py + 14, 2, 1, '#4e2e18'); P(ctx, px + 9, py + 14, 2, 1, '#4e2e18');
    const lobes = [[0, 0, 7], [-4, 1, 4], [4, 1, 4], [0, -3, 5], [-2, 3, 4], [3, 3, 4]];
    lobes.forEach(([dx, dy, rr]) => blob(cx + dx, cy + dy, rr + 1, pal[0]));
    lobes.forEach(([dx, dy, rr]) => blob(cx + dx, cy + dy, rr, pal[1]));
    [[-1, -1, 5], [-4, 0, 3], [3, 0, 3]].forEach(([dx, dy, rr]) => blob(cx + dx, cy + dy, rr, pal[2]));
    [[-2, -3, 3], [-5, -1, 1]].forEach(([dx, dy, rr]) => blob(cx + dx, cy + dy, rr, pal[3]));
    for (let j = -6; j <= 2; j++) for (let i = -6; i <= 2; i++) if ((i + j) % 2 === 0 && i * i + j * j < 14 && i * i + j * j > 4) P(ctx, cx - 2 + i, cy - 2 + j, 1, 1, pal[4]);
    for (let k = 0; k < 6; k++) P(ctx, cx - 5 + (r() * 11 | 0), cy - 3 + (r() * 9 | 0), 1, 1, pal[5]);
    P(ctx, cx - 4, cy - 5, 2, 1, pal[4]);
    if (ON === 'winter') for (let k = 0; k < 7; k++) { const gx = cx - 6 + (r() * 12 | 0), gy = cy + 1 + (r() * 6 | 0); P(ctx, gx, gy, 2, 1, k % 2 ? '#2f5a3a' : '#3f7448'); }
    // 나무 밑에 떨어진 꽃잎 · 낙엽 · 눈 더미
    if (ON === 'spring') for (let k = 0; k < 4; k++) P(ctx, px + 1 + (r() * 14 | 0), py + 13 + (r() * 3 | 0), 1, 1, r() < .5 ? '#ffc4d8' : '#f7a3c0');
    if (ON === 'autumn') for (let k = 0; k < 4; k++) P(ctx, px + 1 + (r() * 14 | 0), py + 13 + (r() * 3 | 0), 2, 1, pal[2 + (k % 2)]);
  }
  window.drawTree = drawTree = function (ctx, px, py, r, pine) {
    if (!ON || !PAL[ON]) return _tree(ctx, px, py, r, pine);
    if (pine) {
      _tree(ctx, px, py, r, pine);
      if (ON === 'winter') for (let k = 0; k < 4; k++) { const w = 4 + k * 3, y = py - 6 + k * 4; P(ctx, px + 8 - w / 2, y, w, 1, '#f4f8fc'); P(ctx, px + 8 - w / 2 + 1, y + 1, Math.max(1, w - 3), 1, '#dbe5f0'); }
      return;
    }
    const pals = PAL[ON]; leafyTree(ctx, px, py, r, pals[(r() * pals.length) | 0]);
  };
  window.drawBush = drawBush = function (ctx, px, py, r) {
    if (!ON || !PAL[ON]) return _bush(ctx, px, py, r);
    const blob = (x, y, rad, c) => { for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) if (i * i + j * j <= rad * rad) P(ctx, x + i, y + j, 1, 1, c); };
    P(ctx, px + 2, py + 13, 12, 2, 'rgba(0,0,0,.2)');
    if (ON === 'spring') { blob(px + 8, py + 9, 6, '#24572b'); blob(px + 8, py + 9, 5, '#3d9443'); blob(px + 6, py + 7, 3, '#55b04f'); for (let k = 0; k < 5; k++) P(ctx, px + 4 + (r() * 9 | 0), py + 5 + (r() * 8 | 0), 1, 1, r() < .5 ? '#ffc4d8' : '#ff8fb5'); }
    else if (ON === 'autumn') { const p = PAL.autumn[(r() * 3) | 0]; blob(px + 8, py + 9, 6, p[0]); blob(px + 8, py + 9, 5, p[1]); blob(px + 6, py + 7, 3, p[3]); }
    else { blob(px + 8, py + 10, 6, '#4a5a70'); blob(px + 8, py + 10, 5, '#2f6a3a'); blob(px + 8, py + 8, 5, '#dbe5f0'); blob(px + 7, py + 7, 3, '#ffffff'); }
  };

  // ---------------------------------------------------------------- 맵 위 덧칠 (겨울: 지붕 · 담 · 울타리 위 눈, 길 위 눈발 / 봄 · 가을: 길 위 꽃잎 · 낙엽)
  function finish(map, cv) {
    const x = cv.getContext('2d'), W = map.w, H = map.h, at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? '#' : map.g[j][i];
    const CL = map._clip, OUTC = (i, j) => CL && (i < CL[0] || i > CL[2] || j < CL[1] || j > CL[3]);
    // 땅 칸에 남은 초록 픽셀(길 가장자리 풀 등)을 계절 색으로
    if (ON === 'winter' || ON === 'autumn') try {
      const GROUND = new Set(['.', ',', '=', 'p', 's', '_']);
      const i0 = CL ? Math.max(0, CL[0]) : 0, j0 = CL ? Math.max(0, CL[1]) : 0, i1 = CL ? Math.min(W - 1, CL[2]) : W - 1, j1 = CL ? Math.min(H - 1, CL[3]) : H - 1;
      const X0 = i0 * TS, Y0 = j0 * TS, w = (i1 - i0 + 1) * TS, h = (j1 - j0 + 1) * TS, img = x.getImageData(X0, Y0, w, h), d = img.data;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!GROUND.has(at(i, j))) continue;
        for (let yy = 0; yy < TS; yy++) { let o = (((j - j0) * TS + yy) * w + (i - i0) * TS) * 4; for (let xx = 0; xx < TS; xx++, o += 4) {
          const R = d[o], G = d[o + 1], B = d[o + 2]; if (!(G > R + 18 && G > B + 10)) continue;
          const L = (R + G + B) / 765;
          if (ON === 'winter') { const v = 196 + L * 70; d[o] = Math.min(255, v - 10); d[o + 1] = Math.min(255, v - 3); d[o + 2] = Math.min(255, v + 6); }
          else if (NOW.halluc) { const k = .35 + L * .55; d[o] = Math.min(255, 96 * k); d[o + 1] = Math.min(255, 88 * k); d[o + 2] = Math.min(255, 82 * k); } // 환각의 날: 타 버린 잿빛 풀
          else { const k = .55 + L * .9; d[o] = Math.min(255, 179 * k); d[o + 1] = Math.min(255, 163 * k); d[o + 2] = Math.min(255, 76 * k); }
        } }
      }
      x.putImageData(img, X0, Y0);
    } catch (e) {}
    const roof = c => typeof ROOFCH !== 'undefined' && ROOFCH.includes(c);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (OUTC(i, j)) continue;
      const c = at(i, j), px = i * TS, py = j * TS, q = rng(i * 7919 ^ j * 104729 ^ 0x51);
      if (ON === 'winter') {
        if (roof(c)) {
          const eave = !roof(at(i, j + 1)); x.fillStyle = 'rgba(236,243,251,.86)'; x.fillRect(px, py, TS, eave ? TS - 4 : TS); if (eave) { P(x, px, py + TS - 5, TS, 1, '#c9d6e6'); for (let k = 0; k < 4; k++) P(x, px + 1 + (q() * 13 | 0), py + TS - 4, 1, 1 + (q() * 2 | 0), '#eef3f9'); } for (let k = 0; k < 5; k++) P(x, px + (q() * 15 | 0), py + 2 + (q() * 13 | 0), 2, 1, q() < .5 ? '#ffffff' : '#c9d6e6');
          if (!roof(at(i, j - 1))) { P(x, px, py, TS, 4, '#f6f9fc'); P(x, px, py + 4, TS, 1, '#dbe5f0'); for (let k = 0; k < 3; k++) { const dx = q() * 14 | 0; P(x, px + dx, py + 4, 2, 1 + (q() * 3 | 0), '#eef3f9'); } }
        } else if (c === '#' && !OUTC(i, j - 1) && at(i, j - 1) !== '#') { P(x, px, py, TS, 3, '#f4f8fc'); P(x, px, py + 3, TS, 1, '#c9d6e6'); }
        else if (c === 'f') { const k = typeof fenceLinks === 'function' ? fenceLinks((dx, dy) => at(i + dx, j + dy)) : { l: true, r: true }; if (k.l) P(x, px, py + 5, 7, 1, '#f4f8fc'); if (k.r) P(x, px + 9, py + 5, 7, 1, '#f4f8fc'); if (k.u) P(x, px + 7, py, 2, 7, 'rgba(244,248,252,.9)'); if (k.d) P(x, px + 7, py + 9, 2, 7, 'rgba(244,248,252,.9)'); P(x, px + 6, py + 2, 4, 1, '#f4f8fc'); }
        else if (c === '=' || c === 'p' || c === 's') { x.fillStyle = 'rgba(236,242,250,.38)'; x.fillRect(px, py, TS, TS); for (let k = 0; k < 6; k++) P(x, px + (q() * 15 | 0), py + (q() * 15 | 0), 2, 1, '#f6f9fc'); }
        else if (c === '~') { x.fillStyle = 'rgba(215,232,250,.22)'; x.fillRect(px, py, TS, TS); }
        else if (c === 'L' || c === 'S' || c === 'N') { P(x, px + 3, py - 4, 10, 1, '#f4f8fc'); }
      } else if (ON === 'spring' && (c === '=' || c === 'p' || c === 's')) { if (q() < .4) P(x, px + (q() * 14 | 0), py + (q() * 15 | 0), 2, 1, q() < .5 ? '#ffc4d8' : '#f7a3c0'); }
      else if (ON === 'autumn' && !NOW.halluc && (c === '=' || c === 'p' || c === 's')) { if (q() < .45) { const lx = px + (q() * 13 | 0), ly = py + (q() * 13 | 0), lc = LEAF[q() * LEAF.length | 0]; P(x, lx, ly, 2, 2, lc); P(x, lx + 2, ly + 1, 1, 1, shade(lc, -.25)); } }
    }
  }
  const _layer = renderMapLayer;
  window.renderMapLayer = renderMapLayer = function (map) {
    if (!OUTDOOR(map)) return _layer.apply(this, arguments);
    NOW = today(); const s = NOW.season;
    if (s === 'summer') return _layer.apply(this, arguments);
    const prev = ON; ON = s;
    try { const cv = _layer.apply(this, arguments); try { finish(map, cv); } catch (e) {} return cv; } finally { ON = prev; }
  };

  // ---------------------------------------------------------------- 날리는 꽃잎 · 단풍잎 · 눈 + 겨울 안개
  const fx = document.createElement('canvas'); fx.id = 'seasonfx'; fx.setAttribute('aria-hidden', 'true');
  const st = document.createElement('style');
  st.textContent = `#seasonfx { position: fixed; inset: 0; z-index: 4; width: 100%; height: 100%; pointer-events: none; transition: opacity .4s; }
    body.dlg-on #seasonfx { opacity: .45; } html.lx-room #seasonfx, body.get-on #seasonfx { opacity: 0; }
    #season-note { position: fixed; left: 50%; bottom: 64px; transform: translate(-50%, 8px); z-index: 60; pointer-events: none; opacity: 0; transition: opacity .5s, transform .5s;
      padding: 9px 16px; border-radius: 999px; background: rgba(22,18,28,.82); color: #f3ece4; font: 600 13px 'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', system-ui, sans-serif;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.1), 0 8px 24px rgba(0,0,0,.35); white-space: nowrap; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
    #season-note.on { opacity: 1; transform: translate(-50%, 0); } #season-note b { color: #f3cf7e; font-weight: 700; }
    @media (max-height: 520px) { #season-note { bottom: 20px; font-size: 12px; padding: 7px 13px; } }`;
  document.head.appendChild(st);
  const g = document.getElementById('game');
  if (g && g.parentNode) g.parentNode.insertBefore(fx, g.nextSibling); else document.body.appendChild(fx);
  const c2 = fx.getContext('2d');
  let fogC = null, acc = 0, parts = [], kind = null, lastCam = null, W = 0, H = 0, DPR = 1, was = false;
  function size() { DPR = 1; fogC = null; W = Math.round(innerWidth * DPR); H = Math.round(innerHeight * DPR); if (fx.width !== W || fx.height !== H) { fx.width = W; fx.height = H; } }
  addEventListener('resize', size); size();
  function spawn(p, top) {
    p.x = Math.random() * W; p.y = top ? -10 - Math.random() * H * .3 : Math.random() * H;
    p.ph = Math.random() * 6.28; p.sp = .6 + Math.random() * .8;
    if (kind === 'winter') { p.vy = (14 + Math.random() * 26) * DPR; p.vx = (-4 + Math.random() * 8) * DPR; p.s = Math.random() < .25 ? 2 : 1; p.c = Math.random() < .2 ? '#dfeaf7' : '#ffffff'; }
    else if (kind === 'spring') { p.vy = (16 + Math.random() * 18) * DPR; p.vx = (10 + Math.random() * 16) * DPR; p.s = 1; p.c = ['#ffc4d8', '#f7a3c0', '#ffe3ec', '#ff9fc0'][Math.random() * 4 | 0]; }
    else { p.vy = (18 + Math.random() * 20) * DPR; p.vx = (6 + Math.random() * 14) * DPR; p.s = 1; p.c = LEAF[Math.random() * LEAF.length | 0]; }
    return p;
  }
  function build(k) { kind = k; const n = Math.round(Math.max(28, Math.min(k === 'winter' ? 140 : 70, innerWidth * innerHeight / (k === 'winter' ? 9000 : 16000)))); parts = []; for (let i = 0; i < n; i++) parts.push(spawn({}, false)); }
  function active() {
    try { return typeof MAP !== 'undefined' && MAP && OUTDOOR(MAP) && NOW.season !== 'summer' && !NOW.halluc && !document.hidden; /* 환각의 날은 낙엽 대신 재(ash.js) */ } catch (e) { return false; }
  }
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    if (!active()) { if (was) { c2.clearRect(0, 0, W, H); was = false; } return; }
    acc += dt; if (acc < 1 / 31) return; const fdt = acc; acc = 0; // 30fps면 충분 (화면 전체를 매 프레임 다시 칠하지 않게)
    if (kind !== NOW.season) build(NOW.season);
    was = true; c2.clearRect(0, 0, W, H);
    const z = (typeof cam !== 'undefined' && cam && cam.zoom ? cam.zoom : 3) * DPR;
    const px = Math.max(2, Math.round(z * .9)); // 게임 픽셀 한 칸 크기
    // 카메라가 움직이면 입자도 세상에 붙어 함께 흐른다 (조금 덜 움직여 깊이감)
    let dx = 0, dy = 0;
    if (typeof cam !== 'undefined' && cam) { const cur = [cam.x, cam.y]; if (lastCam) { dx = (cur[0] - lastCam[0]) * z * .8; dy = (cur[1] - lastCam[1]) * z * .8; if (Math.abs(dx) > W / 3 || Math.abs(dy) > H / 3) { dx = dy = 0; } } lastCam = cur; }
    let night = 0; try { night = typeof nightAmount === 'function' ? nightAmount() : 0; } catch (e) {}
    c2.globalAlpha = 1 - night * .5;
    for (const p of parts) {
      p.ph += fdt * p.sp * 2.2;
      p.x += (p.vx + Math.sin(p.ph) * (kind === 'winter' ? 8 : 22) * DPR) * fdt - dx; p.y += p.vy * fdt - dy;
      if (p.y > H + 12 || p.x > W + 20 || p.x < -20 || p.y < -H * .4) spawn(p, true), p.x = Math.random() * W * 1.1 - W * .1;
      const X = Math.round(p.x / px) * px, Y = Math.round(p.y / px) * px;
      c2.fillStyle = p.c;
      if (kind === 'winter') c2.fillRect(X, Y, px * p.s, px * p.s);
      else if (kind === 'spring') { const f = Math.floor(p.ph * 1.3) % 3; if (f === 0) c2.fillRect(X, Y, px * 2, px); else if (f === 1) c2.fillRect(X, Y, px, px * 2); else { c2.fillRect(X, Y, px, px); c2.fillRect(X + px, Y + px, px, px); } }
      else { const f = Math.floor(p.ph * 1.1) % 4; c2.fillRect(X, Y, px * 2, px * 2); c2.fillRect(f < 2 ? X + px * 2 : X - px, Y + px, px, px); c2.fillStyle = 'rgba(0,0,0,.25)'; c2.fillRect(X + px, Y + px, px, px); }
    }
    c2.globalAlpha = 1;
    if (kind === 'winter') { // 살짝 안개: 한 번 그려 둔 그림을 천천히 일렁이는 투명도로 붙인다
      if (!fogC) { fogC = document.createElement('canvas'); fogC.width = Math.max(1, W >> 2); fogC.height = Math.max(1, H >> 2); const f = fogC.getContext('2d'), w = fogC.width, h = fogC.height;
        let gr = f.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(226,234,244,.9)'); gr.addColorStop(.45, 'rgba(226,234,244,.35)'); gr.addColorStop(1, 'rgba(226,234,244,1)'); f.fillStyle = gr; f.fillRect(0, 0, w, h);
        gr = f.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); gr.addColorStop(0, 'rgba(230,238,248,0)'); gr.addColorStop(1, 'rgba(230,238,248,1)'); f.fillStyle = gr; f.fillRect(0, 0, w, h); }
      c2.globalAlpha = .15 + .04 * Math.sin(t / 4000); c2.imageSmoothingEnabled = true; c2.drawImage(fogC, 0, 0, W, H); c2.globalAlpha = 1;
    }
  }
  requestAnimationFrame(frame);
  // 이 파일보다 먼저 그려 둔 바깥 맵(시작 화면 배경 등)도 계절에 맞게 다시 그린다
  try { if (NOW.season !== 'summer' && typeof MAP !== 'undefined' && MAP && OUTDOOR(MAP)) renderMapDirty = true; } catch (e) {}

  // ---------------------------------------------------------------- 하루 한 번 알림 (이상기후면 더 눈에 띄게)
  function note() {
    if (!active() && !(typeof MAP !== 'undefined' && MAP && OUTDOOR(MAP))) return false;
    if (NOW.halluc) return true;
    const k = 'season_note_' + dayKey(new Date()) + '_' + NOW.season; try { if (sessionStorage.getItem(k)) return true; sessionStorage.setItem(k, '1'); } catch (e) {}
    const i = INFO[NOW.season], b = INFO[NOW.base];
    const el = document.createElement('div'); el.id = 'season-note';
    el.innerHTML = NOW.bought ? `🔮 <b>예지 자판기의 이상기후</b> · 오늘 하루는 ${i.k} 날씨예요 ${i.e}` : NOW.anomaly ? `⚠️ <b>이상기후</b> · ${b.k}인데 오늘 하루는 ${i.k} 날씨예요 ${i.e}` : `${i.e} ${i.msg}`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 600); }, 4200);
    return true;
  }
  // 게임이 시작되고 위치 이름이 사라진 뒤에 보여 준다
  let tries = 0, t0 = 0; const iv = setInterval(() => {
    tries++; if (tries > 600) return clearInterval(iv);
    try { if (typeof titleMode !== 'undefined' && titleMode) return; if (!document.getElementById('title') || !document.getElementById('title').classList.contains('open')) { if (!t0) t0 = Date.now(); if (Date.now() - t0 > 5500 && note()) clearInterval(iv); } } catch (e) {}
  }, 500);
  // 게임 속 날이 바뀌어 계절이 달라지면 (자판기 이상기후 · 환각의 날) 지도를 다시 그리고 알림
  let lastS = null;
  setInterval(() => {
    try {
      if (typeof S === 'undefined' || !S || (typeof titleMode !== 'undefined' && titleMode)) return;
      const n = today(); if (lastS === null) { lastS = n.season; return; }
      if (n.season !== lastS) { lastS = n.season; NOW = n; renderMapDirty = true; if (!n.halluc) { const k = 'season_note_' + dayKey(new Date()) + '_' + n.season; try { sessionStorage.removeItem(k); } catch (e) {} setTimeout(note, 1500); } }
    } catch (e) {}
  }, 1500);
})();
