/* =========================================================================
 * 벨레스타 연대기 — 몬스터를 피해 가는 던전 (dungeons.js)
 *  · 방 여러 개가 문으로 이어져 있고, 몬스터가 정해진 길을 왔다 갔다 순찰한다
 *  · 몬스터에 닿으면: 확통 모드 → 문제 하나 (맞히면 몬스터가 잠시 기절)
 *                     일반 모드 → 검 전투 (이기면 쓰러뜨림)
 *    지면 HP가 깎이고 마지막 체크포인트(푸른 불꽃)로 돌아간다
 *  · 끝에 보물 상자, 처음 자리의 포털로 나간다
 *  · 입구: 마을 「하수도 맨홀」, 왕실 정원 「지하 납골당」, 안개숲 「골짜기 동굴」, 대나무숲 「바람굴」
 * ========================================================================= */
'use strict';
(function () {
  const DG = [
    { id: 'dg_sewer', name: '슬라임 하수도', theme: 'cave', music: 'cave', from: 'town', mon: 'dg_slime', look: { kind: 'slime', cloth: '#6ac04a' }, mname: '하수도 슬라임', rooms: 3, lanes: 2, speed: 330, seed: 11, reward: { gold: 60, item: 'potion' } },
    { id: 'dg_crypt', name: '왕성 지하 납골당', theme: 'dungeon', music: 'prison', from: 'gateN', mon: 'dg_bones', look: { kind: 'ghost' }, mname: '납골당 망령', rooms: 4, lanes: 3, speed: 290, seed: 23, reward: { gold: 90, item: 'potion', focus: 1 } },
    { id: 'dg_hollow', name: '안개 골짜기 동굴', theme: 'cave', music: 'cave', from: 'mistS', mon: 'dg_golem', look: { kind: 'golem' }, mname: '동굴 골렘', rooms: 4, lanes: 3, speed: 360, seed: 37, reward: { gold: 100, item: 'potion', focus: 1 } },
    { id: 'dg_wind', name: '대나무 바람굴', theme: 'cave', music: 'temple', from: 'bambooW', mon: 'dg_wisp', look: { kind: 'ghost', cloth: '#7ae0a0' }, mname: '바람 정령', rooms: 5, lanes: 3, speed: 250, seed: 51, reward: { gold: 140, item: 'potion', focus: 2 } }
  ];
  DG.forEach(d => { NPCS[d.mon] = { n: d.mname, title: d.name + '의 몬스터', map: '_ev', mood: 'angry', aff: 0, look: d.look, intro: '', again: ['…'], acts: [{ t: '물러선다', run: () => null }], monster: true }; });

  // ---------------------------------------------------------------- 지도 만들기
  function rng(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  // 던전 모양: 방을 격자 칸에 놓고 순서대로 문으로 잇는다 (일자 · ㄱ자 · ㄷ자 · 지그재그 · 세로로 내려가기)
  //   puz: 그 방은 몬스터 대신 퍼즐 방 — 풀어야 다음 방으로 가는 쇠창살이 열린다
  const LAYOUT = {
    dg_sewer: { cells: [[0, 0], [1, 0], [1, 1]] },
    dg_crypt: { cells: [[0, 0], [0, 1], [0, 2], [1, 2]], puz: { room: 2, kind: 'lights' } },
    dg_hollow: { cells: [[0, 1], [0, 0], [1, 0], [1, 1]] },
    dg_wind: { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1]], puz: { room: 3, kind: 'runes' } }
  };
  function build(d) {
    const L = LAYOUT[d.id] || { cells: Array.from({ length: d.rooms }, (_, k) => [k, 0]) };
    const RW = 10, RH = 9, cols = Math.max(...L.cells.map(c => c[0])) + 1, rows = Math.max(...L.cells.map(c => c[1])) + 1;
    const W = cols * (RW + 1) + 1, H = rows * (RH + 1) + 1, r = rng(d.seed);
    const g = []; for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push('#'); }
    const box = ([cx, cy]) => { const x0 = cx * (RW + 1) + 1, y0 = cy * (RH + 1) + 1; return { x0, y0, x1: x0 + RW - 1, y1: y0 + RH - 1 }; };
    const B = L.cells.map(box);
    B.forEach(b => { for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) g[y][x] = '_'; });
    const mons = [], checks = [], doors = [], gateTiles = [], entry = [null];
    // 문: 이웃한 두 방 사이 벽에 두 칸짜리 구멍 · 들어간 바로 안쪽에 체크포인트
    for (let k = 1; k < L.cells.length; k++) {
      const [ax, ay] = L.cells[k - 1], [bx, by] = L.cells[k], a = B[k - 1], b = B[k];
      let tiles, ck, dir;
      if (ay === by) { const wx = bx > ax ? a.x1 + 1 : a.x0 - 1, dy = a.y0 + 1 + Math.floor(r() * (RH - 3)); tiles = [[wx, dy], [wx, dy + 1]]; dir = bx > ax ? 'E' : 'W'; ck = [wx + (bx > ax ? 1 : -1), dy]; }
      else { const wy = by > ay ? a.y1 + 1 : a.y0 - 1, dx = a.x0 + 1 + Math.floor(r() * (RW - 3)); tiles = [[dx, wy], [dx + 1, wy]]; dir = by > ay ? 'S' : 'N'; ck = [dx, wy + (by > ay ? 1 : -1)]; }
      tiles.forEach(([x, y]) => g[y][x] = '_'); doors.push(tiles[0]); checks.push(ck); entry.push({ dir, tiles });
      if (L.puz && L.puz.room === k - 1) tiles.forEach(t => gateTiles.push(t)); // 퍼즐 방에서 나가는 문
    }
    const near = (px, py, n) => doors.some(([dx, dy]) => Math.abs(dx - px) <= n && Math.abs(dy - py) <= n) || checks.some(([cx, cy]) => Math.abs(cx - px) <= 1 && Math.abs(cy - py) <= 1);
    let puz = null;
    for (let k = 0; k < B.length; k++) {
      const b = B[k];
      if (L.puz && L.puz.room === k) { // 퍼즐 방: 몬스터 · 엄폐물 없음
        const cx = (b.x0 + b.x1) >> 1, cy = (b.y0 + b.y1) >> 1;
        puz = L.puz.kind === 'lights' ? { kind: 'lights', x0: cx - 1, y0: cy - 1, reset: [b.x0 + 1, b.y1 - 1], room: b, start: lightsStart(d.seed) }
          : { kind: 'runes', y: cy, xs: [cx - 3, cx - 1, cx + 1, cx + 3], vals: runeVals(d.seed), room: b };
        continue;
      }
      const lanes = k === 0 ? 1 : d.lanes, used = new Set();
      for (let l = 0; l < lanes; l++) {
        const vert = (l + k) % 2 === 0;
        if (vert) { let lx, tries = 0; do { lx = b.x0 + 2 + Math.floor(r() * (RW - 4)); } while ((used.has('x' + lx) || used.has('x' + (lx - 1)) || used.has('x' + (lx + 1))) && tries++ < 20); used.add('x' + lx);
          mons.push({ ax: 'y', fixed: lx, a: b.y0, b: b.y1, pos: b.y0 + Math.floor(r() * RH), dirn: r() < .5 ? 1 : -1 }); }
        else { let ly, tries = 0; do { ly = b.y0 + 1 + Math.floor(r() * (RH - 2)); } while ((used.has('y' + ly) || used.has('y' + (ly - 1)) || used.has('y' + (ly + 1))) && tries++ < 20); used.add('y' + ly);
          mons.push({ ax: 'x', fixed: ly, a: b.x0, b: b.x1, pos: b.x0 + Math.floor(r() * RW), dirn: r() < .5 ? 1 : -1 }); }
      }
      // 엄폐물(기둥 · 바위): 순찰길 · 문 앞은 비운다
      for (let i = 0; i < 5; i++) { const px = b.x0 + 1 + Math.floor(r() * (RW - 2)), py = b.y0 + 1 + Math.floor(r() * (RH - 2));
        if (mons.some(m => (m.ax === 'y' && m.fixed === px && py >= m.a && py <= m.b) || (m.ax === 'x' && m.fixed === py && px >= m.a && px <= m.b))) continue;
        if (near(px, py, 2)) continue;
        if (k === 0 && Math.abs(px - b.x0) <= 2 && Math.abs(py - ((b.y0 + b.y1) >> 1)) <= 2) continue; g[py][px] = d.theme === 'dungeon' ? 'j' : 'x'; }
    }
    // 시작 포털: 첫 방에서 다음 방 반대쪽 가장자리 / 보물: 마지막 방에서 들어온 문 반대쪽
    const opp = { E: 'W', W: 'E', N: 'S', S: 'N' }, edge = (b, side) => side === 'W' ? [b.x0, (b.y0 + b.y1) >> 1] : side === 'E' ? [b.x1, (b.y0 + b.y1) >> 1] : side === 'N' ? [(b.x0 + b.x1) >> 1, b.y0] : [(b.x0 + b.x1) >> 1, b.y1];
    const step1 = { W: [1, 0], E: [-1, 0], N: [0, 1], S: [0, -1] };
    const pSide = entry[1] ? opp[entry[1].dir] : 'W', start = edge(B[0], pSide), st1 = step1[pSide], startIn = [start[0] + st1[0], start[1] + st1[1]];
    const gSide = entry[B.length - 1] ? entry[B.length - 1].dir : 'E', goal = edge(B[B.length - 1], gSide);
    g[start[1]][start[0]] = 'K'; g[startIn[1]][startIn[0]] = '_'; g[goal[1]][goal[0]] = '_';
    // 길이 이어졌는지 확인 (막혔으면 엄폐물을 지운다)
    const ok = () => { const seen = new Set([startIn + '']), q = [startIn]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, kk = nx + ',' + ny; if (seen.has(kk) || !g[ny] || '#jxK'.includes(g[ny][nx])) continue; seen.add(kk); q.push([nx, ny]); } } return seen.has(goal + ''); };
    if (!ok()) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('jx'.includes(g[y][x])) g[y][x] = '_';
    g[goal[1]][goal[0]] = 'C';
    gateTiles.forEach(([x, y]) => g[y][x] = '¦'); // 퍼즐을 풀기 전엔 쇠창살
    const m = { id: d.id, name: d.name, theme: d.theme, dark: true, music: d.music, w: W, h: H, g, signs: {}, chests: {}, slots: {}, npcSlots: [], labels: [], seed: d.seed * 17,
      arrive: { [d.from]: startIn.concat([2]) }, edgeWarps: [], _reach: true, fit: 13, dg: { def: d, mons, checks, start: startIn, portal: start, goal, puz, gate: gateTiles } };
    m.chests[goal[0] + ',' + goal[1]] = d.id + '_chest';
    CHESTS[d.id + '_chest'] = Object.assign({ note: `${d.name} 끝의 보물 상자. 몬스터를 피해 여기까지 온 자에게.` }, d.reward);
    return m;
  }
  // 퍼즐 판: 모두 켜진 판에서 몇 칸을 밟아 둔 상태 → 같은 칸을 다시 밟으면 풀린다 (항상 풀 수 있음)
  function lightsToggle(s, i, j) { [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < 3 && y < 3) s[y * 3 + x] ^= 1; }); }
  function lightsStart(seed) { const s = Array(9).fill(1); [[1, 0], [0, 2], [2, 2]].forEach(([i, j]) => lightsToggle(s, i, j)); return s; }
  // 룬 돌: 확률이 작은 것부터 차례로 밟는다
  function runeVals(seed) { const v = [['1/6', 1 / 6], ['1/4', .25], ['1/2', .5], ['5/6', 5 / 6]]; const r = rng(seed + 5); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; }
  // 입구 자리: 그 지도에서 길로 이어진 빈 칸 하나 (주어진 기준점에서 가까운 곳)
  function placeGate(d) {
    const m = MAPS[d.from]; if (!m) return;
    // 슬라임 하수도: 강이 남쪽 성벽 밑으로 빠져나가는 강가(배수구 자리). 다른 던전은 예전 자리 근처.
    const want = { town: [39, 63], gateN: [4, 16], mistS: [8, 24], bambooW: [16, 20] }[d.from] || [m.w >> 1, m.h >> 1];
    const G = '.,=s_M', gr = (x, y) => m.g[y] && G.includes(m.g[y][x]);
    // 입구는 돌무더기(가로 3칸 · 세로 2칸) 아래 가운데. 앞칸이 비어 있고, 둘레가 넉넉히 트인 곳만 (길을 막지 않게)
    const free = (x, y) => { for (let yy = y - 1; yy <= y; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (!gr(xx, yy)) return false; if (!gr(x, y + 1)) return false;
      let n = 0; for (let yy = y - 2; yy <= y + 1; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (gr(xx, yy)) n++; return n >= 16; };
    let best = null, bd = 1e9;
    for (let y = 3; y < m.h - 3; y++) for (let x = 3; x < m.w - 3; x++) if (free(x, y)) { const dd = Math.abs(x - want[0]) + Math.abs(y - want[1]); if (dd < bd) { bd = dd; best = [x, y]; } }
    if (!best) return;
    const [gx, gy] = best;
    for (let yy = gy - 1; yy <= gy; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) m.g[yy][xx] = 'x'; // 돌무더기는 지나갈 수 없다
    m.g[gy][gx] = 'K'; m.dgGates = m.dgGates || []; m.dgGates.push({ x: gx, y: gy, to: d.id, kind: d.theme === 'dungeon' ? 'crypt' : 'cave' });
    MAPS[d.id].arrive[d.from] = MAPS[d.id].dg.start.concat([2]);
    m.arrive = m.arrive || {}; m.arrive[d.id] = [gx, gy + 1, 0];
    const lb = { x: gx, y: gy - 2, text: '⚠ ' + d.name, open: '⚠ ' + d.name }; (m.labels = m.labels || []).push(lb); m.dgGates[m.dgGates.length - 1].lb = lb;
  }
  // 👁 환각의 날엔 던전 입구가 무너져 막힌다
  const hz = () => !!(typeof S !== 'undefined' && S && S.dayEv && S.dayEv.id === 'halluc');
  function drawShut(ctx, px, py, t) {
    // 입구를 메운 돌더미 + 붉은 빗장
    ctx.fillStyle = '#0c0608'; ctx.fillRect(px + 1, py - 5, 14, 21);
    const R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(px + a, py + b, w, h); };
    R(1, 6, 7, 6, '#5a5258'); R(7, 3, 8, 7, '#6a6268'); R(3, 10, 11, 6, '#4a4248'); R(2, 1, 6, 5, '#625a60');
    R(2, 6, 5, 1, '#8a8288'); R(8, 3, 6, 1, '#8a8288'); R(3, 1, 4, 1, '#8a8288'); R(4, 10, 9, 1, '#6e666c');
    R(1, 12, 3, 1, '#2a2226'); R(9, 9, 1, 3, '#2a2226'); R(6, 14, 4, 1, '#2a2226');
    ctx.fillStyle = `rgba(200,30,40,${.55 + .25 * Math.sin(t / 400)})`;
    for (let i = 0; i < 14; i++) { ctx.fillRect(px + 1 + i, py - 4 + i, 1, 1); ctx.fillRect(px + 14 - i, py - 4 + i, 1, 1); }
  }
  if (typeof buildExtraMaps === 'function') { const _b = buildExtraMaps; window.buildExtraMaps = buildExtraMaps = function () { _b.apply(this, arguments); DG.forEach(d => { MAPS[d.id] = build(d); }); DG.forEach(placeGate); }; }

  // ---------------------------------------------------------------- 몬스터 움직이기
  const RT = { mons: [], map: null, last: 0, hitLock: 0 }; window._dgRT = RT;
  function spawn() {
    const m = MAP; RT.map = m ? m.id : null; RT.mons = [];
    if (!m || !m.dg) return;
    if (S.dgV !== 2) { S.dgV = 2; S.dgCk = {}; S.dgBeat = {}; } // 던전 모양이 바뀌어 예전 체크포인트 · 쓰러뜨린 몬스터 기록은 비운다
    const d = m.dg.def, beat = (S.dgBeat && S.dgBeat[m.id]) || {};
    if (!SPR[d.mon]) { try { SPR[d.mon] = buildSprite(d.look); } catch (e) {} }
    m.dg.mons.forEach((p, i) => {
      if (beat[i]) return;
      const x = p.ax === 'x' ? p.pos : p.fixed, y = p.ax === 'y' ? p.pos : p.fixed;
      RT.mons.push({ i, p, x, y, px: x * TS, py: y * TS, fx: x, fy: y, dir: p.dirn, t: 0, stun: 0, speed: d.speed * (0.85 + ((i * 37) % 30) / 100) });
    });
    if (!S.dgCk) S.dgCk = {}; S.dgCk[m.id] = S.dgCk[m.id] || m.dg.start.slice();
    try { puzSync(m); } catch (e) {}
  }
  const pass = (m, x, y) => m.g[y] && !'#jxK'.includes(m.g[y][x]) && m.g[y][x] !== 'C';
  function step(now) {
    const m = MAP; if (!m || !m.dg) { RT.mons = []; RT.map = null; return; }
    if (RT.map !== m.id) spawn();
    const dt = RT.last ? Math.min(60, now - RT.last) : 16; RT.last = now;
    const frozen = dlgOpen || cutOpen || transitioning || panelOpen || window._phoneOn || document.getElementById('combat');
    for (const a of RT.mons) {
      if (a.stun > 0) { a.stun -= dt; continue; }
      if (frozen) continue;
      a.t += dt;
      const k = Math.min(1, a.t / a.speed);
      a.px = (a.fx + (a.x - a.fx) * k) * TS; a.py = (a.fy + (a.y - a.fy) * k) * TS;
      if (k >= 1) {
        a.fx = a.x; a.fy = a.y; a.t = 0;
        const p = a.p; let nx = a.x, ny = a.y;
        if (p.ax === 'x') nx += a.dir; else ny += a.dir;
        const lim = p.ax === 'x' ? nx : ny;
        if (lim < p.a || lim > p.b || !pass(m, nx, ny)) { a.dir *= -1; nx = a.x; ny = a.y; if (p.ax === 'x') nx += a.dir; else ny += a.dir; if (!pass(m, nx, ny)) { nx = a.x; ny = a.y; } }
        a.x = nx; a.y = ny;
      }
    }
    // 체크포인트
    const ck = m.dg.checks.find(([x, y]) => x === PLAYER.x && y === PLAYER.y);
    if (ck && S.dgCk && (S.dgCk[m.id][0] !== ck[0] || S.dgCk[m.id][1] !== ck[1])) { S.dgCk[m.id] = ck.slice(); try { AudioSys.sfx('secret'); } catch (e) {} toast('🔥 체크포인트! 몬스터에게 지면 여기서 다시 시작해요.'); }
    // 닿았는지
    if (!frozen && now > RT.hitLock) {
      for (const a of RT.mons) {
        if (a.stun > 0) continue;
        if (Math.abs(a.px - PLAYER.px) < 11 && Math.abs(a.py - PLAYER.py) < 11) { RT.hitLock = now + 1500; contact(a); break; }
      }
    }
  }
  function contact(a) {
    const m = MAP, d = m.dg.def;
    try { AudioSys.sfx('hit'); } catch (e) {} if (typeof shake === 'function') shake(4);
    const back = () => { const c = (S.dgCk && S.dgCk[m.id]) || m.dg.start; PLAYER.x = c[0]; PLAYER.y = c[1]; PLAYER.px = c[0] * TS; PLAYER.py = c[1] * TS; PLAYER.moving = 0; if (typeof snapCam === 'function') snapCam(); };
    openTurn(quizTurn({ who: d.mon, title: d.mname, head: `<b>${d.mname}에게 붙잡혔다!</b>\n`, after: ok => {
      if (ok) {
        if (isNormalModeSafe()) { S.dgBeat = S.dgBeat || {}; S.dgBeat[m.id] = S.dgBeat[m.id] || {}; S.dgBeat[m.id][a.i] = 1; RT.mons = RT.mons.filter(x => x !== a); save(); return { title: d.mname, desc: `${d.mname}을(를) 쓰러뜨렸다! 이 방은 조금 더 안전해졌다.`, choices: [], fx: applyFx({ gold: 5 }) }; }
        a.stun = 6000; return { title: d.mname, desc: `정답! ${d.mname}이(가) 어지러워 휘청거린다. 6초 동안 지나갈 수 있다!`, choices: [] };
      }
      back(); return { title: d.mname, desc: '힘에 밀려 쓰러졌다… 정신을 차려 보니 마지막 체크포인트다.', choices: [], fx: applyFx({ hp: -3 }) };
    } }));
  }
  const isNormalModeSafe = () => typeof window.isNormalMode === 'function' && window.isNormalMode();
  (function loop(t) { try { step(t); } catch (e) {} requestAnimationFrame(loop); })(0);

  // ---------------------------------------------------------------- 퍼즐 방
  const PZ = id => { S.dgPuz = S.dgPuz || {}; return (S.dgPuz[id] = S.dgPuz[id] || {}); };
  function puzSync(m) { // 이미 푼 퍼즐이면 쇠창살을 걷어 둔다
    if (!m || !m.dg || !m.dg.puz) return; const st = PZ(m.id);
    if (st.done) m.dg.gate.forEach(([x, y]) => { if (m.g[y][x] === '¦') { if (typeof setTile === 'function') setTile(x, y, '_'); else m.g[y][x] = '_'; } });
    if (m.dg.puz.kind === 'lights' && !st.s) st.s = m.dg.puz.start.slice();
  }
  function puzSolve(m, msg) {
    const st = PZ(m.id); st.done = 1;
    m.dg.gate.forEach(([x, y]) => setTile(x, y, '_'));
    try { AudioSys.sfx('secret'); } catch (e) {} if (typeof shake === 'function') shake(4);
    toast(msg); try { save(); } catch (e) {}
  }
  let puzTip = {};
  function puzArrive() {
    const m = MAP; if (!m || !m.dg || !m.dg.puz) return; const P = m.dg.puz, st = PZ(m.id); if (st.done) return;
    const inRoom = PLAYER.x >= P.room.x0 && PLAYER.x <= P.room.x1 && PLAYER.y >= P.room.y0 && PLAYER.y <= P.room.y1;
    if (inRoom && !puzTip[m.id]) { puzTip[m.id] = 1; toast(P.kind === 'lights' ? '🔒 쇠창살로 막힌 방! 빛 발판을 밟으면 그 칸과 위아래 · 양옆이 뒤집혀요. 아홉 칸을 모두 빛나게 하면 열려요.' : '🔒 쇠창살로 막힌 방! 룬 돌에 적힌 확률이 작은 것부터 차례로 밟으세요.'); }
    if (P.kind === 'lights') {
      if (PLAYER.x === P.reset[0] && PLAYER.y === P.reset[1]) { st.s = P.start.slice(); try { AudioSys.sfx('secret'); } catch (e) {} toast('🔄 빛 발판이 처음 모양으로 돌아갔어요.'); return; }
      const i = PLAYER.x - P.x0, j = PLAYER.y - P.y0; if (i < 0 || j < 0 || i > 2 || j > 2) return;
      if (!st.s) st.s = P.start.slice(); lightsToggle(st.s, i, j); try { AudioSys.sfx('blip'); } catch (e) {}
      if (st.s.every(v => v)) puzSolve(m, '✨ 아홉 칸이 모두 빛난다! 철컥— 쇠창살이 내려갔다.');
    } else {
      const k = P.xs.indexOf(PLAYER.x); if (PLAYER.y !== P.y || k < 0) return;
      const order = P.vals.map((v, i) => [v[1], i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      st.n = st.n || 0;
      if (order[st.n] === k) { st.n++; try { AudioSys.sfx('blip'); } catch (e) {} if (st.n >= order.length) puzSolve(m, '✨ 룬 돌 넷이 차례로 빛난다! 철컥— 쇠창살이 내려갔다.'); }
      else if (!(st.n > 0 && order[st.n - 1] === k)) { st.n = 0; try { AudioSys.sfx('hit'); } catch (e) {} toast('💨 룬 빛이 꺼졌다… 가장 작은 확률부터 다시!'); }
    }
  }
  if (typeof puzzleOnArrive === 'function') { const _pa = puzzleOnArrive; window.puzzleOnArrive = puzzleOnArrive = function () { _pa.apply(this, arguments); try { puzArrive(); } catch (e) { console.warn('[dgpuz]', e); } }; }
  function drawPuz(ctx, t) {
    const m = MAP; if (!m || !m.dg || !m.dg.puz) return; const P = m.dg.puz, st = (S.dgPuz && S.dgPuz[m.id]) || {}, done = !!st.done;
    if (P.kind === 'lights') {
      const s = st.s || P.start;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const x = (P.x0 + i) * TS, y = (P.y0 + j) * TS, on = done || s[j * 3 + i];
        ctx.fillStyle = '#1a1424'; ctx.fillRect(x + 1, y + 1, 14, 14);
        ctx.fillStyle = on ? '#6ad0ff' : '#2e3a52'; ctx.fillRect(x + 2, y + 2, 12, 12);
        ctx.fillStyle = on ? '#d8f4ff' : '#45567a'; ctx.fillRect(x + 6, y + 4, 4, 8); ctx.fillRect(x + 4, y + 6, 8, 4);
        if (on) { const g = ctx.createRadialGradient(x + 8, y + 8, 0, x + 8, y + 8, 13); g.addColorStop(0, `rgba(120,210,255,${.35 + .1 * Math.sin(t / 300 + i + j)})`); g.addColorStop(1, 'rgba(120,210,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 5, y - 5, 26, 26); }
      }
      if (!done) { const [rx, ry] = P.reset, x = rx * TS, y = ry * TS; ctx.fillStyle = '#2a3a5a'; ctx.fillRect(x + 2, y + 3, 12, 11); ctx.fillStyle = '#3a6aa8'; ctx.fillRect(x + 3, y + 4, 10, 9); ctx.fillStyle = '#c8ecff'; ctx.fillRect(x + 5, y + 6, 6, 1); ctx.fillRect(x + 5, y + 6, 1, 4); ctx.fillRect(x + 5, y + 10, 6, 1); ctx.fillRect(x + 10, y + 8, 1, 3); ctx.fillRect(x + 4, y + 5, 3, 1); }
    } else {
      const order = P.vals.map((v, i) => [v[1], i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), lit = done ? 4 : (st.n || 0);
      P.xs.forEach((gx, i) => {
        const x = gx * TS, y = P.y * TS, on = order.indexOf(i) < lit;
        ctx.fillStyle = '#1a1424'; ctx.fillRect(x, y + 1, 16, 15);
        ctx.fillStyle = on ? '#7ae0a0' : '#4a4a5e'; ctx.fillRect(x + 1, y + 2, 14, 13);
        ctx.fillStyle = on ? '#e6fff0' : '#6a6a80'; ctx.fillRect(x + 1, y + 2, 14, 1);
        ctx.font = '7px Galmuri11, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = on ? '#123a22' : '#f0ecff'; ctx.fillText(P.vals[i][0], x + 8, y + 9);
        if (on) { const g = ctx.createRadialGradient(x + 8, y + 8, 0, x + 8, y + 8, 14); g.addColorStop(0, 'rgba(122,224,160,.4)'); g.addColorStop(1, 'rgba(122,224,160,0)'); ctx.fillStyle = g; ctx.fillRect(x - 6, y - 6, 28, 28); }
      });
    }
  }

  // ---------------------------------------------------------------- 그리기
  // 던전 입구: 돌로 쌓은 동굴 입구(납골당은 돌 제단 · 묘실 문) + 앞마당 판석 + 양옆 선돌. 정적인 그림은 한 번만 그려 둔다
  const GATE_ART = {};
  function gateArt(kind) {
    if (GATE_ART[kind]) return GATE_ART[kind];
    const c = document.createElement('canvas'); c.width = 64; c.height = 56; const x = c.getContext('2d'); // (0,0) = 입구 칸 왼쪽 위에서 (-24,-24)
    const P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    const crypt = kind === 'crypt';
    const st = crypt ? ['#3a3646', '#8e8a9c', '#b4b0c2', '#d6d2e2'] : ['#2e2a2a', '#6e6862', '#8e8780', '#b2aba2']; // 외곽선 · 그늘 · 본색 · 빛
    // 앞마당 판석 (입구 아래 한 줄 + 양옆)
    for (let i = 0; i < 6; i++) { const w = 9 + (i % 3), xx = 3 + i * 10 - (i % 2); P(xx, 41, w, 6, st[1]); P(xx, 41, w, 1, st[3]); P(xx, 46, w, 1, st[0]); }
    for (let i = 0; i < 3; i++) { P(17 + i * 10, 48, 9, 5, st[1]); P(17 + i * 10, 48, 9, 1, st[2]); }
    // 돌무더기(동굴) 또는 묘실 문(납골당)
    const boulder = (bx, by, w, h) => { P(bx, by + 1, w, h - 2, st[0]); P(bx + 1, by, w - 2, h, st[0]); P(bx + 1, by + 1, w - 2, h - 2, st[2]); P(bx + 1, by + h - 3, w - 2, 2, st[1]); P(bx + 2, by + 1, Math.max(1, w - 5), 1, st[3]); };
    if (crypt) {
      P(6, 6, 52, 36, st[0]); P(7, 7, 50, 34, st[2]); for (let r = 0; r < 5; r++) { P(7, 13 + r * 6, 50, 1, st[1]); for (let k = 0; k < 4; k++) P(10 + ((r % 2) * 6) + k * 12, 7 + r * 6, 1, 6, st[1]); }
      P(4, 3, 56, 5, st[0]); P(5, 3, 54, 3, st[3]); P(4, 7, 56, 1, st[1]); // 지붕돌
      P(28, 0, 8, 4, st[0]); P(29, 0, 6, 3, st[3]); // 꼭대기 장식
      P(6, 8, 6, 34, st[1]); P(52, 8, 6, 34, st[1]); P(7, 8, 1, 34, st[3]); P(53, 8, 1, 34, st[3]); // 기둥
    } else {
      // 바위 언덕 바탕 (돌 사이로 풀이 비치지 않게 둥글게 채운다)
      x.fillStyle = st[0]; x.beginPath(); x.moveTo(1, 42); x.quadraticCurveTo(0, 6, 32, 2); x.quadraticCurveTo(64, 6, 63, 42); x.closePath(); x.fill();
      x.fillStyle = st[1]; x.beginPath(); x.moveTo(3, 41); x.quadraticCurveTo(3, 8, 32, 4); x.quadraticCurveTo(61, 8, 61, 41); x.closePath(); x.fill();
      [[0, 22, 14, 20], [5, 12, 13, 13], [10, 4, 14, 12], [20, 1, 16, 12], [33, 4, 14, 12], [44, 12, 14, 13], [49, 22, 14, 20], [2, 30, 12, 12], [50, 30, 12, 12]].forEach(b => boulder(...b));
      [[8, 10], [23, 3], [40, 7], [52, 16], [3, 24]].forEach(([a, b]) => { P(a, b, 3, 1, '#4f8a3a'); P(a + 1, b - 1, 2, 1, '#6fae4e'); }); // 이끼
    }
    // 어두운 입구 (둥근 아치) + 아래로 이어지는 계단
    P(25, 19, 14, 22, st[0]); P(27, 17, 10, 2, st[0]); P(26, 20, 12, 21, '#07040c'); P(28, 18, 8, 2, '#07040c');
    for (let i = 0; i < 4; i++) { const yy = 37 - i * 4; P(27 + i, yy, 10 - i * 2, 3, ['#8a7a68', '#6a5c4e', '#4a4038', '#302a26'][i]); }
    if (crypt) { P(24, 17, 16, 2, st[3]); P(23, 19, 2, 22, st[3]); P(39, 19, 2, 22, st[3]); }
    // 양옆 선돌
    [[1, 28], [57, 28]].forEach(([a, b]) => { P(a, b, 6, 14, st[0]); P(a + 1, b + 1, 4, 12, st[2]); P(a + 1, b + 1, 1, 12, st[3]); P(a + 2, b + 5, 2, 3, st[0]); });
    return (GATE_ART[kind] = c);
  }
  function drawGate(ctx, x, y, t, kind) {
    const px = x * TS, py = y * TS, k = .5 + .5 * Math.sin(t / 260);
    ctx.drawImage(gateArt(kind || 'cave'), px - 24, py - 24);
    if (hz()) return drawShut(ctx, px, py, t);
    // 안쪽에서 새어 나오는 빛 · 선돌의 룬
    ctx.fillStyle = `rgba(160,90,255,${.18 + .14 * Math.sin(t / 300)})`; ctx.fillRect(px + 2, py - 4, 12, 13);
    ctx.fillStyle = `rgba(180,140,255,${.45 + .4 * k})`; ctx.fillRect(px - 21, py + 9, 2, 3); ctx.fillRect(px + 35, py + 9, 2, 3);
    // 계단처럼 눈에 띄게: 깜빡이는 금빛 테두리 + 통통 튀는 화살표
    ctx.strokeStyle = `rgba(255,216,77,${.55 + .45 * k})`; ctx.lineWidth = 1; ctx.strokeRect(px + 1.5, py - 5.5, 13, 22);
    const b = Math.round(Math.sin(t / 220) * 1.5), ax = px + 8, ay = py + 2 + b;
    const tri = (c, o) => { ctx.fillStyle = c; for (let i = 0; i < 4 + o; i++) { const w = 2 * i + 1; ctx.fillRect(ax - i, ay + 1 - i + o, w, 1); } };
    tri('#2b1a24', 1); tri('#ffd84d', 0);
  }
  function drawPortal(ctx, x, y, t) {
    const px = x * TS + 8, py = y * TS + 9;
    for (let r = 7; r > 0; r -= 2) { ctx.fillStyle = `rgba(${120 + r * 10},${180 + r * 6},255,${.25 + .1 * Math.sin(t / 200 + r)})`; ctx.beginPath(); ctx.ellipse(px, py, r, r * 1.2, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.fillRect(px - 1 + Math.round(Math.sin(t / 150) * 3), py - 2, 1, 1);
  }
  function drawFlame(ctx, x, y, t, on) {
    const px = x * TS + 8, py = y * TS + 12, f = Math.sin(t / 120 + x) * 1.2;
    ctx.fillStyle = '#3a3440'; ctx.fillRect(px - 3, py, 6, 3);
    ctx.fillStyle = on ? '#7ad0ff' : '#4a6a8a'; ctx.fillRect(px - 2, py - 5, 4, 5); ctx.fillStyle = on ? '#e0f6ff' : '#6a8aaa'; ctx.fillRect(px - 1 + Math.round(f * .5), py - 7, 2, 3);
    if (on) { const g = ctx.createRadialGradient(px, py - 3, 0, px, py - 3, 14); g.addColorStop(0, 'rgba(120,200,255,.35)'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(px - 14, py - 17, 28, 28); }
  }
  if (typeof drawPuzzles === 'function') {
    const _dp = drawPuzzles;
    window.drawPuzzles = drawPuzzles = function (ctx, t) {
      _dp.apply(this, arguments);
      const m = MAP; if (!m) return;
      (m.dgGates || []).forEach(g => { if (g.lb) g.lb.text = hz() ? '⛔ 무너진 입구' : g.lb.open; drawGate(ctx, g.x, g.y, t, g.kind); });
      if (m.dg) { try { drawPuz(ctx, t); } catch (e) {} drawPortal(ctx, m.dg.portal[0], m.dg.portal[1], t); const ck = S.dgCk && S.dgCk[m.id]; m.dg.checks.forEach(([x, y]) => drawFlame(ctx, x, y, t, ck && ck[0] === x && ck[1] === y)); }
    };
  }
  // 몬스터는 다른 물체 위에 (앞 레이어)
  function drawMons(ctx, t) {
    const m = MAP; if (!m || !m.dg) return; const d = m.dg.def, spr = SPR[d.mon]; if (!spr) return;
    for (const a of RT.mons) {
      const c = spr[0][0], hd = c.hd || 1, w = c.width / hd, h = c.height / hd;
      if (a.stun > 0 && Math.floor(t / 120) % 2) continue;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(a.px + 8, a.py + 14, 6, 2.5, 0, 0, 7); ctx.fill();
      const bob = Math.round(Math.sin(t / 160 + a.i) * 1);
      ctx.drawImage(c, Math.round(a.px + 8 - w / 2), Math.round(a.py + 15 - h + bob), w, h);
      if (a.stun > 0) { ctx.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const ang = t / 200 + i * 2.1; ctx.fillRect(Math.round(a.px + 8 + Math.cos(ang) * 6), Math.round(a.py + 15 - h - 2 + Math.sin(ang) * 2), 2, 2); } }
    }
  }
  const hookFront = () => { const base = window.drawFrontLayer; if (base && base._dg) return; const f = function (ctx, t, ents) { if (typeof base === 'function') base.apply(this, arguments); try { drawMons(ctx, t); } catch (e) {} }; f._dg = true; window.drawFrontLayer = f; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookFront); else hookFront();

  // ---------------------------------------------------------------- 들어가기 · 나가기
  function dgInteract() {
    const m = MAP; if (!m) return false;
    const [fx, fy] = frontTile();
    const g = (m.dgGates || []).find(q => q.x === fx && q.y === fy);
    if (g && hz()) { openTurn({ title: '무너진 입구', obj: 'gate', hzKeep: true, noIgnore: true, desc: '입구가 무너진 돌더미로 꽉 막혀 있다. 틈 사이로 차가운 바람만 새어 나온다.\n돌 위에 붉은 손자국이 겹겹이 찍혀 있다.\n\n<span class="ex">오늘은 들어갈 수 없다. 이 하루가 지나면 다시 열릴 것 같다.</span>', choices: [{ t: '물러선다', run: () => null }] }); return true; }
    if (g) { const d = DG.find(x => x.id === g.to), done = S.flags && S.flags['dg_clear_' + d.id];
      openTurn({ title: d.name, obj: 'gate', desc: `낡은 입구 아래로 사다리가 이어진다. 안쪽에서 ${d.mname}의 기척이 느껴진다.${done ? '\n<span class="ex">✔ 이미 끝까지 가 본 곳이다.</span>' : ''}\n<span class="ex">💡 순찰하는 몬스터를 피해 끝의 보물 상자까지 가자. 닿으면 ${isNormalModeSafe() ? '전투' : '문제'}! 푸른 불꽃은 체크포인트.</span>`,
        choices: [{ t: '내려간다', tag: '⚠ 던전', run: () => { S.dgCk = S.dgCk || {}; delete S.dgCk[d.id]; if (S.dgBeat) delete S.dgBeat[d.id]; warpTo(d.id); return null; } }, { t: '그만둔다', kind: 'ignore', run: () => null }] });
      return true; }
    if (m.dg && fx === m.dg.portal[0] && fy === m.dg.portal[1]) { const d = m.dg.def; openTurn({ title: '귀환 포털', obj: 'crystal', desc: '푸른 빛이 소용돌이친다. 들어가면 입구로 돌아간다.', choices: [{ t: '돌아간다', run: () => { warpTo(d.from); return null; } }, { t: '계속 탐험한다', kind: 'ignore', run: () => null }] }); return true; }
    return false;
  }
  if (typeof puzzleInteract === 'function') { const _pi = puzzleInteract; window.puzzleInteract = puzzleInteract = function () { try { if (dgInteract()) return true; } catch (e) { console.warn(e); } return _pi.apply(this, arguments); }; }
  // 보물 상자를 열면 완료 표시
  setInterval(() => { try { const m = MAP; if (!m || !m.dg) return; const k = m.dg.goal; if (S.opened && Object.keys(S.opened).some(x => x.indexOf(m.id + ':') === 0) && !S.flags['dg_clear_' + m.id]) { S.flags['dg_clear_' + m.id] = 1; toast(`🏆 ${m.name} 돌파! 포털로 돌아가자.`); save(); } } catch (e) {} }, 1500);
  // 던전 안에서는 돌발 이벤트 · 편향단 · 회상 없음 (퍼즐 구간처럼)
  if (typeof window.inPuzzleZone === 'function') { const _iz = window.inPuzzleZone; window.inPuzzleZone = function () { return !!(MAP && MAP.dg) || _iz(); }; }
})();
