/* =========================================================================
 * 벨레스타 연대기 — 아침 · 밤에 사람들이 걸어서 드나든다 (npcwake.js)
 *  · 마을에 있는 동안 시간(밤 ↔ 낮 · 행사)이 바뀌어 사람들이 다시 배치되면,
 *    - 새로 나타날 사람은 「뿅」 대신 가까운 건물 문에서 하나씩 걸어 나와 제자리로 간다
 *    - 사라질 사람은 가까운 문까지 걸어가 안으로 들어간다
 *    - 그대로 있는 사람은 있던 자리에서 계속 움직인다 (순간이동하지 않는다)
 *  · 다른 지도에서 마을로 들어올 때(처음 배치)는 원래대로 바로 둔다
 *  ※ 걷기는 commute.js 의 길 따라 걷기(a.path)를 그대로 쓴다
 * ========================================================================= */
'use strict';
(function () {
  if (typeof spawnActors !== 'function') return;
  const doors = () => (typeof BUILDINGS !== 'undefined' ? BUILDINGS : []).filter(b => b.door && MAPS[b.map] && MAPS[b.map].theme === 'interior');
  function bfs(sx, sy, gx, gy, max) {
    const m = MAP, seen = new Set([sx + ',' + sy]), q = [[sx, sy, null]]; let hit = null;
    for (let i = 0; i < q.length && i < 5000; i++) {
      const [x, y] = q[i]; if (x === gx && y === gy) { hit = q[i]; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k);
        if (!(nx === gx && ny === gy) && (!walkable(nx, ny, true) || 'D^v'.includes(m.g[ny] && m.g[ny][nx]))) continue;
        q.push([nx, ny, q[i]]);
      }
    }
    if (!hit) return null; const path = []; for (let n = hit; n && n[2]; n = n[2]) path.unshift([n[0], n[1]]); return path.length <= max ? path : null;
  }
  function nearestDoor(x, y) {
    let best = null, bd = 1e9;
    for (const b of doors()) { const [dx, dy] = b.door, d = Math.abs(dx - x) + Math.abs(dy + 1 - y); if (d < bd) { bd = d; best = b; } }
    return best && bd < 40 ? best : null;
  }
  const busy = () => (typeof dlgOpen !== 'undefined' && dlgOpen) || (typeof cutOpen !== 'undefined' && cutOpen);
  const plain = a => a && a !== PLAYER && NPCS[a.id] && !NPCS[a.id].monster && !a.temp && !['troll', 'pebble', 'mimic'].includes(a.id);

  // 문에서 걸어 나오기
  function emerge(a, delay) {
    const home = [a.x, a.y], d = nearestDoor(a.x, a.y);
    if (!d) return false;
    const [dx, dy] = d.door, p = bfs(dx, dy + 1, home[0], home[1], 70);
    if (!p) return false;
    const w = a.wander;
    setTimeout(() => {
      if (!MAP || MAP.id !== 'town' || ACTORS.some(b => b.id === a.id)) return;
      a.x = dx; a.y = dy; a.px = dx * TS; a.py = dy * TS; a.dir = 0; a.moving = 0; a.wander = 0; a._w = w || 2;
      a.path = [[dx, dy + 1]].concat(p); a.onArrive = act => { act.wander = act._w || 2; act.home = home.slice(); };
      ACTORS.push(a); try { if (Math.abs(dx - PLAYER.x) < 12 && Math.abs(dy - PLAYER.y) < 8) AudioSys.sfx('door'); } catch (e) {}
    }, delay);
    return true;
  }
  // 가까운 문으로 걸어 들어가기
  function retreat(a, delay) {
    const d = nearestDoor(a.x, a.y); if (!d) return false;
    const [dx, dy] = d.door, p = bfs(a.x, a.y, dx, dy + 1, 70); if (!p) return false;
    a.temp = true; a.leaving = true; a._born = Date.now() + delay + 26000; /* 임시 인물 정리(4초)에 걸리지 않게 */ a.wander = 0; a.path = null; a.moving = 0;
    ACTORS.push(a);
    setTimeout(() => {
      if (ACTORS.indexOf(a) < 0) return;
      a.path = p; a.onArrive = act => {
        act.dir = 3; act.x = dx; act.y = dy; act.mdx = 0; act.mdy = -1; act.moving = 260;
        setTimeout(() => { const k = ACTORS.indexOf(act); if (k >= 0) ACTORS.splice(k, 1); try { if (Math.abs(dx - PLAYER.x) < 12 && Math.abs(dy - PLAYER.y) < 8) AudioSys.sfx('door'); } catch (e) {} }, 300);
      };
    }, delay);
    // 혹시 길이 막혀 멈추면 조용히 들어간 셈 친다
    setTimeout(() => { const k = ACTORS.indexOf(a); if (k >= 0 && a.leaving) ACTORS.splice(k, 1); }, delay + 30000);
    return true;
  }

  let lastMap = null;
  const _sa = spawnActors;
  window.spawnActors = spawnActors = function () {
    const same = MAP && lastMap === MAP && MAP.id === 'town' && typeof started !== 'undefined' && started;
    const before = same ? ACTORS.filter(plain) : [];
    const r = _sa.apply(this, arguments);
    lastMap = MAP;
    if (!same || busy() || (S && S.dayEv && S.dayEv.id === 'halluc')) return r;
    try {
      const byId = new Map(before.map(a => [a.id, a]));
      const now = ACTORS.filter(plain), nowIds = new Set(now.map(a => a.id));
      // 그대로 있는 사람: 있던 자리 · 걸음을 이어 간다
      for (const a of now) { const o = byId.get(a.id); if (!o) continue; Object.assign(a, { x: o.x, y: o.y, px: o.px, py: o.py, dir: o.dir, moving: o.moving, mdx: o.mdx, mdy: o.mdy, fr: o.fr, path: o.path, onArrive: o.onArrive, home: o.home || a.home }); }
      // 새로 나타날 사람: 문에서 하나씩
      let k = 0;
      for (const a of now) {
        if (byId.has(a.id)) continue;
        const i = ACTORS.indexOf(a); if (i < 0) continue; ACTORS.splice(i, 1);
        if (!emerge(a, 400 + k * 900 + Math.random() * 700)) ACTORS.push(a); else k++;
      }
      // 사라질 사람: 문으로 걸어 들어간다
      let j = 0;
      for (const o of before) { if (nowIds.has(o.id)) continue; const ok = retreat(o, 200 + j * 700 + Math.random() * 500); if (ok) j++; }
    } catch (e) { console.warn('[npcwake]', e); }
    return r;
  };
  window.NPC_WAKE = { emerge, retreat };
})();
