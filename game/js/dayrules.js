/* =========================================================================
 * 벨레스타 연대기 — 날 · 장소별 규칙 (dayrules.js)
 *  · 🏠 내 방: 돌발 이벤트 · 편향단 · 길거리 문제 · 회상 장면이 뜨지 않는다
 *  · 👁 환각의 날
 *      - 주울 수 있는 것(보물 상자 · 카드 · 옷 상자 · 숨겨진 기록)이 모두 사라진다
 *      - 시계가 제멋대로 돈다: 빨리 감기고, 거꾸로 가고, 멈췄다가, 엉뚱한 시각으로 튄다
 *        하지만 하루는 절대 끝나지 않는다 (침대에서 자야만 다음 날)
 *  ※ 던전 폐쇄는 dungeons.js, 회상 차단은 events_plus.js, 가을 고정은 seasons.js
 * ========================================================================= */
'use strict';
(function () {
  const hz = () => !!(typeof S !== 'undefined' && S && S.dayEv && S.dayEv.id === 'halluc');
  const room = () => !!(typeof MAP !== 'undefined' && MAP && (MAP.myroom || MAP.noEvents));

  // ---------------------------------------------------------------- 내 방: 돌발 이벤트 없음
  ['maybeRandomEvent', 'maybeBias', 'maybeQuizEncounter'].forEach(k => {
    if (typeof window[k] !== 'function') return; const f = window[k];
    const w = function () { if (room()) return false; return f.apply(this, arguments); };
    window[k] = w;
    try { if (k === 'maybeRandomEvent') maybeRandomEvent = w; if (k === 'maybeBias') maybeBias = w; if (k === 'maybeQuizEncounter') maybeQuizEncounter = w; } catch (e) {}
  });

  // ---------------------------------------------------------------- 환각의 날: 주울 것 숨기기
  // 카드 · 옷 상자 · 숨겨진 기록 (lore.js 는 옷 상자 그리기 · 줍기에 붙어 있다)
  if (typeof drawCards === 'function') { const f = drawCards; drawCards = window.drawCards = function () { if (hz()) return; return f.apply(this, arguments); }; }
  if (typeof drawCostumeBoxes === 'function') { const f = drawCostumeBoxes; drawCostumeBoxes = window.drawCostumeBoxes = function () { if (hz()) return; return f.apply(this, arguments); }; }
  if (typeof cardCheck === 'function') { const f = cardCheck; cardCheck = window.cardCheck = function () { if (hz()) return; return f.apply(this, arguments); }; }
  if (typeof costumeCheck === 'function') { const f = costumeCheck; costumeCheck = window.costumeCheck = function () { if (hz()) return; return f.apply(this, arguments); }; }
  // 아직 안 연 보물 상자: 지도를 그릴 때 그 칸을 옆 바닥으로 칠해서 보이지 않게 (부딪힘은 그대로)
  const SOLIDS = () => (typeof SOLID !== 'undefined' ? SOLID : new Set());
  function floorNear(g, x, y) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1]]) { const r = g[y + dy]; const c = r && r[x + dx]; if (c && c !== 'C' && !SOLIDS().has(c) && !'D^v~'.includes(c)) return c; }
    return null;
  }
  const setC = (g, x, y, c) => { if (Array.isArray(g[y])) g[y][x] = c; else g[y] = g[y].slice(0, x) + c + g[y].slice(x + 1); };
  if (typeof renderMapLayer === 'function') {
    const f = renderMapLayer;
    window.renderMapLayer = renderMapLayer = function (map) {
      if (!hz() || !map || !map.g) return f.apply(this, arguments);
      const g = map.g, swap = [];
      try { for (let y = 0; y < g.length; y++) for (let x = 0; x < (g[y] || '').length; x++) if (g[y][x] === 'C' && !(S.opened && S.opened[map.id + ':' + x + ',' + y])) { const fl = floorNear(g, x, y); if (fl) { swap.push([x, y]); setC(g, x, y, fl); } } } catch (e) {}
      try { return f.apply(this, arguments); } finally { swap.forEach(([x, y]) => setC(g, x, y, 'C')); }
    };
  }
  // 보이지 않는 상자를 건드려도 아무 일 없게
  if (typeof openTurn === 'function') { const f = openTurn; window.openTurn = openTurn = function (t) { try { if (hz() && t && (t.obj === 'chest' || t._chest) && !t.hzKeep) return; } catch (e) {} return f.apply(this, arguments); }; }
  if (typeof chestTurn === 'function') { const f = chestTurn; window.chestTurn = chestTurn = function () { const t = f.apply(this, arguments); try { if (t && hz()) t._chest = true; } catch (e) {} return t; }; }
  // 날이 바뀌면 지도를 다시 그린다 (상자가 사라지고 · 돌아오게)
  let lastH = null;
  setInterval(() => { try { const h = hz(); if (h !== lastH) { lastH = h; renderMapDirty = true; } } catch (e) {} }, 700);

  // ---------------------------------------------------------------- 환각의 날: 미친 시계
  // engine.js 의 시간 흐름이 환각의 날엔 이 함수를 부른다
  const HZ = { n: null, p: 0, mode: 'run', v: .05, left: 0 };
  window.hzClock = function (dt) {
    if (!S || typeof DAY === 'undefined') return;
    const sec = Math.min(dt, 100) / 1000, n = Math.floor((S.time || 0) / DAY);
    if (HZ.n !== n) { HZ.n = n; HZ.p = ((S.time || 0) % DAY) / DAY; HZ.left = 0; }
    if ((HZ.left -= sec) <= 0) {
      const r = Math.random();
      if (r < .3) { HZ.mode = 'run'; HZ.v = (.04 + Math.random() * .22) * (Math.random() < .5 ? -1 : 1); HZ.left = .8 + Math.random() * 2.2; }   // 빨리 감기 · 되감기
      else if (r < .55) { HZ.mode = 'jump'; HZ.p = Math.random(); HZ.left = .3 + Math.random() * 1.2; }                                         // 엉뚱한 시각으로 툭
      else if (r < .75) { HZ.mode = 'stop'; HZ.left = 1 + Math.random() * 2.5; }                                                                // 멈춤
      else { HZ.mode = 'tick'; HZ.v = (Math.random() < .5 ? -1 : 1) * .015; HZ.left = 1.5 + Math.random() * 2; }                               // 째깍째깍 (거꾸로일 수도)
    }
    if (HZ.mode === 'run' || HZ.mode === 'tick') HZ.p += HZ.v * sec;
    if (HZ.mode === 'jump' && Math.random() < sec * 3) HZ.p = Math.random();
    HZ.p = ((HZ.p % 1) + 1) % 1;
    S.time = n * DAY + Math.min(HZ.p, .999) * DAY;   // 같은 날 안에서만 돈다 → 하루는 끝나지 않는다
  };
})();
