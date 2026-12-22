/* =========================================================================
 * 벨레스타 연대기 — 건물 간판 · 2층 (bsigns.js)
 *  · 마을의 특별한 건물마다 하는 일에 맞는 도트 간판을 단다
 *      - 지붕 처마 위: 건물을 대표하는 큰 간판 (색 · 무늬 · 그림이 건물마다 다르다)
 *      - 문 옆: 쇠 받침대에 매달린 작은 걸이 간판 (예전 네모 간판을 바꾼다)
 *  · 2층짜리인데 계단이 없던 건물(범주 상회 · 대장간 · 신전 · 모험가 길드)에 계단과 2층을 만든다
 * ========================================================================= */
'use strict';
(function () {
  // ---------------------------------------------------------------- 도트 그림 (글자 = 색)
  const PAL = { o: '#2a1e24', y: '#e8b23a', Y: '#ffe27a', g: '#7c7c88', G: '#c8c8d2', w: '#fbf6ea', k: '#3a3440', b: '#8a5a32', B: '#c08a52', r: '#c83a3a', R: '#ff7a6a', p: '#6a3ab8', P: '#b48aff', c: '#3a9ad8', C: '#9ad8ff', e: '#2f9a4a', E: '#8ae07a', s: '#5a6a8a', m: '#f4d0a0' };
  const ICON = {
    coin: ['...oooo...', '..oyYYyo..', '.oyYyyYyo.', '.oYy..yYo.', '.oYy..yYo.', '.oyYyyYyo.', '..oyYYyo..', '...oooo...'],
    scale: ['.....oo.....', '.oooooooooo.', '.o...oo...o.', 'ooo..oo..ooo', 'yyy..oo..yyy', '.....oo.....', '...oooooo...'],
    anvil: ['oooooooooo..', 'oGGGGGGGGGoo', '.oGGGGGGGGGo', '..ooogggoo..', '....oggo....', '...oggggo...', '..oooooooo..'],
    hammer: ['.oooo.', 'oGGGGo', 'oggggo', '.oooo.', '..ob..', '..ob..', '..ob..', '..oo..'],
    bell: ['....oo....', '...oyyo...', '..oyYYyo..', '..oyYyyo..', '.oyYyyyyo.', '.oyyyyyyo.', 'oooooooooo', '....oo....'],
    star: ['....oo....', '...oYYo...', 'oooYYYYooo', 'oYYYYYYYYo', '.oYYYYYYo.', '.oYYooYYo.', 'oYYo..oYYo', 'oo......oo'],
    shield: ['oooooooooo', 'orrrwwrrro', 'orrrwwrrro', 'owwwwwwwwo', 'orrrwwrrro', '.orrwwrro.', '..orwwro..', '...oooo...'],
    swords: ['o........o', '.oG....Go.', '..oG..Go..', '...oGGo...', '...oGGo...', '..obooBo..', '.ob....bo.', 'oo......oo'],
    mug: ['.wwwwww...', 'oWwwwwwo..', 'obBbBbBooo', 'obBbBbBo.o', 'obBbBbBo.o', 'obBbBbBooo', 'obBbBbBo..', '.oooooo...'],
    moon: ['..ooo.', '.oYYo.', 'oYYo..', 'oYYo..', 'oYYo..', '.oYYo.', '..ooo.'],
    book: ['oooooooooooo', 'owwwwoowwwwo', 'owkkwoowkkwo', 'owwwwoowwwwo', 'owkkwoowkkwo', 'owwwwoowwwwo', 'oooooBBooooo'],
    flask: ['...oooo...', '....GG....', '....GG....', '...oGGo...', '..oEEEEo..', '.oEeEEeEo.', '.oEEEEEEo.', '..oooooo..'],
    bubbles: ['.o..', 'oEo.', '.o.o', '..oE', '...o'],
    tele: ['......oooo', '....ooCCCo', '..ooCCCooo', 'ooCCCoo...', 'oCoo......', '.o.ob.....', '...ob.....', '..o..o....'],
    q: ['.oooo.', 'o....o', '.....o', '...oo.', '..o...', '......', '..o...'],
    key: ['.ooo......', 'oYYYo.....', 'oY.Yoooooo', 'oYYYoYoYo.', '.ooo......']
  };
  function drawBits(ctx, bits, x, y, s) {
    s = s || 1;
    for (let j = 0; j < bits.length; j++) for (let i = 0; i < bits[j].length; i++) { const c = bits[j][i]; if (c === '.' || !PAL[c]) continue; ctx.fillStyle = PAL[c]; ctx.fillRect(x + i * s, y + j * s, s, s); }
  }
  const W = b => b[0].length, Hh = b => b.length;
  // 건물별 간판 꾸밈: 판 색 · 테두리 · 지붕 간판 그림들 · 걸이 간판 그림
  const STYLE = {
    guild:    { board: '#1f6a6a', edge: '#e8b23a', roof: ['coin', 'scale', 'coin'], hang: 'coin', trim: 'gold' },
    smithy:   { board: '#3a3440', edge: '#9a9aa6', roof: ['hammer', 'anvil', 'hammer'], hang: 'anvil', trim: 'rivet' },
    temple:   { board: '#f4ecd8', edge: '#e8b23a', roof: ['star'], hang: 'bell', trim: 'gold', round: true },
    advguild: { board: '#7a2a2a', edge: '#c08a52', roof: ['swords', 'shield', 'swords'], hang: 'shield', trim: 'rivet' },
    inn1:     { board: '#5a3a22', edge: '#e8b23a', roof: ['moon', 'mug', 'moon'], hang: 'mug', trim: 'gold' },
    alch1:    { board: '#3a2a5a', edge: '#8ae07a', roof: ['bubbles', 'flask', 'bubbles'], hang: 'flask', trim: 'dots' },
    lib1:     { board: '#2a3a6a', edge: '#e8b23a', roof: ['book'], hang: 'book', trim: 'gold' },
    court1:   { board: '#ece4d2', edge: '#5a5a6a', roof: ['scale'], hang: 'scale', trim: 'rivet' },
    tower1:   { board: '#1a1a3a', edge: '#9ad8ff', roof: ['star', 'tele'], hang: 'star', trim: 'dots' },
    house:    { board: '#6a6a5a', edge: '#3a3440', roof: ['q'], hang: 'key', trim: 'crooked' }
  };
  const cache = {};
  function board(w, h, st) {
    const k = w + 'x' + h + st.board + st.edge + (st.round ? 'r' : '') + st.trim; if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = PAL.o; if (st.round) { x.beginPath(); x.moveTo(0, h); x.lineTo(0, 5); x.quadraticCurveTo(w / 2, -4, w, 5); x.lineTo(w, h); x.fill(); } else x.fillRect(0, 0, w, h);
    x.fillStyle = st.edge; if (st.round) { x.beginPath(); x.moveTo(1, h - 1); x.lineTo(1, 6); x.quadraticCurveTo(w / 2, -2, w - 1, 6); x.lineTo(w - 1, h - 1); x.fill(); } else x.fillRect(1, 1, w - 2, h - 2);
    x.fillStyle = st.board; if (st.round) { x.beginPath(); x.moveTo(2, h - 2); x.lineTo(2, 7); x.quadraticCurveTo(w / 2, 0, w - 2, 7); x.lineTo(w - 2, h - 2); x.fill(); } else x.fillRect(2, 2, w - 4, h - 4);
    x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(2, 2, w - 4, 1); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(2, h - 3, w - 4, 1);
    if (st.trim === 'rivet') { x.fillStyle = '#c8c8d2'; for (const [a, b] of [[3, 3], [w - 4, 3], [3, h - 4], [w - 4, h - 4]]) x.fillRect(a, b, 1, 1); }
    if (st.trim === 'gold') { x.fillStyle = '#ffe27a'; x.fillRect(4, 3, 2, 1); x.fillRect(w - 6, 3, 2, 1); x.fillRect(4, h - 4, 2, 1); x.fillRect(w - 6, h - 4, 2, 1); }
    if (st.trim === 'dots') { x.fillStyle = st.edge; for (let i = 5; i < w - 4; i += 5) { x.fillRect(i, 3, 1, 1); x.fillRect(i + 2, h - 4, 1, 1); } }
    return (cache[k] = c);
  }
  // 건물 겉모습에서 처마 높이 · 벽 폭 찾기
  function facade(m, b) {
    const [dx, dy] = b.door, at = (x, y) => (m.g[y] && m.g[y][x]) || '';
    let top = dy; while (top > 0 && 'WwDE'.includes(at(dx, top - 1))) top--;
    let l = dx, r = dx; while ('WwDE'.includes(at(l - 1, dy))) l--; while ('WwDE'.includes(at(r + 1, dy))) r++;
    return { top, l, r, dx, dy };
  }
  function drawRoofSign(ctx, f, st, t) {
    const icons = st.roof.map(k => ICON[k]), gap = 3, iw = icons.reduce((s, b) => s + W(b), 0) + gap * (icons.length - 1);
    const w = Math.max(30, iw + 12), h = Math.max(...icons.map(Hh)) + (st.round ? 10 : 7);
    const cx = (f.dx + .5) * TS, x = Math.round(cx - w / 2), y = f.top * TS - h - 15; /* 지붕 위 (이름표보다 위) */
    // 받침 기둥 두 개
    ctx.fillStyle = PAL.o; ctx.fillRect(x + 4, y + h - 1, 2, 7); ctx.fillRect(x + w - 6, y + h - 1, 2, 7); ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x + 5, y + h - 1, 1, 6); ctx.fillRect(x + w - 5, y + h - 1, 1, 6);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, y + h, w - 2, 2);
    ctx.drawImage(board(w, h, st), x, y);
    let ix = Math.round(cx - iw / 2); const base = y + h - 3;
    for (const b of icons) { drawBits(ctx, b, ix, base - Hh(b)); ix += W(b) + gap; }
  }
  function drawHangSign(ctx, f, st, side) {
    const ic = ICON[st.hang], bw = Math.max(14, W(ic) + 6), bh = Hh(ic) + 6;
    const wallX = side > 0 ? (f.dx + 1) * TS + 1 : f.dx * TS - 1, armY = f.dy * TS - 12;
    const ax = side > 0 ? wallX : wallX - 13;
    // 쇠 받침 (벽에서 튀어나온 팔 + 장식 소용돌이)
    ctx.fillStyle = '#2d2d38'; ctx.fillRect(ax, armY, 13, 2); ctx.fillRect(side > 0 ? wallX : wallX - 2, armY - 3, 2, 7);
    ctx.fillRect(side > 0 ? ax + 2 : ax + 8, armY + 2, 3, 1);
    const bx = side > 0 ? ax + 13 - bw + 3 : ax - 3, by = armY + 4;
    ctx.fillRect(bx + 2, armY + 2, 1, 3); ctx.fillRect(bx + bw - 3, armY + 2, 1, 3);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(bx + 1, by + bh, bw, 2);
    ctx.drawImage(board(bw, bh, Object.assign({}, st, { round: false })), bx, by);
    drawBits(ctx, ic, bx + ((bw - W(ic)) >> 1), by + 3);
  }

  // 지도(정적 레이어)를 그릴 때 덧그린다 → 매 프레임 비용 없음
  function decorate(map, cv) {
    if (!map || map.id !== 'town' || typeof BUILDINGS === 'undefined') return;
    const ctx = cv.getContext ? cv.getContext('2d') : null; if (!ctx) return;
    for (const b of BUILDINGS) {
      const st = STYLE[b.id]; if (!st) continue;
      const f = facade(map, b); if (f.top >= f.dy) continue;
      try { drawRoofSign(ctx, f, st, 0); } catch (e) {}
      // 걸이 간판: 문 왼쪽 벽이 넓으면 왼쪽, 아니면 오른쪽
      const side = f.dx - f.l >= 2 ? -1 : 1;
      try { drawHangSign(ctx, f, st, side); } catch (e) {}
    }
  }
  if (typeof renderMapLayer === 'function') {
    const f = renderMapLayer;
    window.renderMapLayer = renderMapLayer = function (map) {
      // 예전 네모 간판은 그리지 않는다
      try { if (map && map.id === 'town' && map.decor && !map._bsign) { map._bsign = true; map.decor = map.decor.filter(d => !(d.kind === 'shopsign' && BUILDINGS.some(b => STYLE[b.id] && d.x === b.door[0] + 1 && d.y === b.door[1] - 1))); } } catch (e) {}
      const cv = f.apply(this, arguments);
      try { if (cv) decorate(map, cv); } catch (e) { console.warn('[bsigns]', e); }
      return cv;
    };
  }

  // ---------------------------------------------------------------- 2층
  const UP = {
    guild: { at: [3, 2], id: 'guild2', def: { name: '범주 상회 2층 · 장부실', theme: 'interior', music: 'shop', npcs: [], signs: ['sg_guild2'], rows: [
      '#################',
      '#################',
      '#BBB_k_k___XXHH_#',
      '#_______________#',
      '#__t_h___t_h____#',
      '#_______________#',
      '#S____rrrrr____X#',
      '#v____rrrrr____H#',
      '#################'] } },
    smithy: { at: [11, 2], id: 'smithy2', def: { name: '자유도 대장간 2층 · 다락 작업실', theme: 'interior', music: 'smithy', npcs: [], signs: ['sg_smithy2'], rows: [
      '#############',
      '#############',
      '#uu_XX__Z__v#',
      '#___________#',
      '#_t_h____H__#',
      '#___________#',
      '#S____Y_____#',
      '#X_________u#',
      '#############'] } },
    temple: { at: [12, 2], id: 'temple2', def: { name: '스토카 신전 2층 · 종탑', theme: 'interior', music: 'temple', slotFloor: 'M', npcs: [], signs: ['sg_temple2'], under: { P: 'M', a: 'M', A: 'M', n: 'M', S: 'M', v: 'M' }, rows: [
      '###############',
      '###############',
      '#P____aAa___vP#',
      '#MMMMMMMMMMMMM#',
      '#PMMMMMMMMMMMP#',
      '#MMnnnMMMnnnMM#',
      '#SMMMMMMMMMMMM#',
      '#PMMMMMMMMMMMP#',
      '###############'] } },
    advguild: { at: [2, 2], id: 'advguild2', def: { name: '모험가 길드 2층 · 숙소', theme: 'interior', music: 'inn', npcs: [], signs: ['sg_adv2'], rows: [
      '###################',
      '###################',
      '#v_Y_Y_Y_____B_B_k#',
      '#_________________#',
      '#_h_t_____rrrrr___#',
      '#_________rrrrr___#',
      '#S______________t_#',
      '#H_Y_Y_Y_________X#',
      '###################'] } }
  };
  const NOTES = {
    sg_guild2: { t: '장부실 벽의 메모', ch: 1, x: '이번 달 손님 수: 월 12 · 화 15 · 수 9 · 목 14 · 금 30\n평균 16명… 이라고 적으려다 금요일 장날 때문에 줄을 긋고 「중앙값 14명」이라고 고쳐 적었다.\n💡 튀는 값이 하나 있으면 평균보다 중앙값이 「보통의 날」을 더 잘 보여 준다.' },
    sg_smithy2: { t: '다락 작업대의 쪽지', ch: 7, x: '볼칸의 검 길이 측정: 같은 틀로 뽑은 검 10자루, 표준편차 0.3cm.\n「틀이 같아도 조금씩 다르다. 그게 자유도다.」\n…밑에 누군가 「그건 분산이고요」라고 적어 두었다.' },
    sg_temple2: { t: '종탑 기둥의 새김글', ch: 3, x: '열두 개의 종, 하루에 한 번 무작위로 하나가 울린다.\n같은 종이 이틀 연달아 울릴 확률은 1/12.\n누군가 그 아래 작게 적었다: 「열세 번째 종은 확률이 0인데도 울렸다.」' },
    sg_adv2: { t: '숙소 게시판', ch: 7, x: '【숙소 규칙】\n하나. 침대 수 6, 투숙객 평균 4.2명. 금요일엔 7명. (한 명은 바닥)\n둘. 「던전 하나 다녀왔는데 별거 없더라」는 표본 1개짜리 후기입니다. 믿지 마세요.\n셋. 코 고는 사람은 귀무가설: 「안 곤다」. 증거가 쌓이면 기각합니다.' }
  };
  function addFloors() {
    if (typeof roomFromRows !== 'function' || typeof MAPS === 'undefined' || typeof LINKS === 'undefined') return;
    if (typeof LESSONS !== 'undefined') for (const k in NOTES) if (!LESSONS[k]) LESSONS[k] = NOTES[k];
    for (const base in UP) {
      const u = UP[base], m = MAPS[base]; if (!m) continue;
      MAPS[u.id] = roomFromRows(u.id, u.def);
      const [x, y] = u.at; if (m.g[y] && (m.g[y][x] === '_' || m.g[y][x] === 'M')) m.g[y][x] = '^';
      if (!LINKS.some(l => l[0] === base && l[2] === u.id)) LINKS.push([base, '^', u.id, 'v']);
    }
  }
  if (typeof buildExtraMaps === 'function') { const f = buildExtraMaps; window.buildExtraMaps = buildExtraMaps = function () { const r = f.apply(this, arguments); try { addFloors(); } catch (e) { console.warn('[bsigns 2F]', e); } return r; }; }
  try { if (typeof MAPS !== 'undefined' && MAPS.guild && !MAPS.guild2) addFloors(); } catch (e) {}
  window.BSIGNS = { STYLE, addFloors };
})();
