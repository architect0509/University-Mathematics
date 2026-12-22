/* =========================================================================
 * 벨레스타 연대기 — 환각의 날 분위기 (hallucfx.js)
 *  · 깜빡임은 줄이고(붉은 맥박 · 초상화 떨림 · 노이즈를 느리고 약하게) 화면은 전반적으로 더 어둡게
 *  · 마을 곳곳이 불타고, 연기가 피어오른다 (지붕 · 나무 · 땅 위 몇 곳)
 *  · 멀리서 검은 누군가가 이쪽을 쳐다보고 있다. 가까이 다가가면 스르르 사라지고, 잠시 뒤 다른 곳에 또 서 있다
 * ========================================================================= */
'use strict';
(function () {
  const isH = () => typeof S !== 'undefined' && S && S.dayEv && S.dayEv.id === 'halluc';
  const st = document.createElement('style');
  st.textContent = `
  body.halluc::after { animation: hzPulseSoft 11s ease-in-out infinite !important; background: radial-gradient(ellipse at 50% 50%, rgba(80,0,6,.34) 22%, rgba(8,0,2,.9) 100%) !important; }
  @keyframes hzPulseSoft { 50% { opacity: .9; } }
  body.halluc::before { background: repeating-linear-gradient(0deg, rgba(0,0,0,.1) 0 2px, transparent 2px 4px), rgba(60,0,8,.18) !important; }
  body.halluc #game { filter: saturate(.5) contrast(1.08) sepia(.35) hue-rotate(-28deg) brightness(.6) !important; }
  body.halluc #dlg-portrait img, body.halluc #dlg-portrait .dlgpic, body.halluc .mg-av > *, body.halluc .ig-sf-in > *, body.halluc #cut-left .cutpic, body.halluc img.ovr { animation: hzJit 1.6s steps(2) infinite !important; }
  body.halluc #dlg-portrait::after, body.halluc .mg-av::after, body.halluc .ig-sf-in::after, body.halluc #cut-left::after { animation: hzNoise 1.4s steps(3) infinite !important; opacity: .5 !important; }
  .dcard.d-halluc b { animation-duration: .5s !important; }`;
  document.head.appendChild(st);

  // ---------------------------------------------------------------- 불 · 연기 자리
  const ROOF = c => typeof ROOFCH !== 'undefined' && ROOFCH.includes(c);
  function spots(m) {
    if (m._hzFire) return m._hzFire;
    const out = [], out2 = m.theme === 'town' || m.theme === 'forest';
    const h = (x, y) => ((x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995) >>> 0;
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      const c = m.g[y][x], v = h(x, y) % 1000;
      if (out2) {
        if (ROOF(c) && !ROOF(m.g[y - 1][x]) && v < 120) out.push({ x, y, k: 'roof', s: v });
        else if (c === 'T' && v < 55) out.push({ x, y, k: 'tree', s: v });
        else if ((c === '.' || c === ',' || c === '=' || c === 'p') && v < 9) out.push({ x, y, k: 'ground', s: v });
      } else if ((c === '_' || c === 't' || c === 'B') && v < 6) out.push({ x, y, k: 'smoke', s: v });
    }
    return (m._hzFire = out);
  }
  let glow = null;
  function glowC() { if (glow) return glow; glow = document.createElement('canvas'); glow.width = glow.height = 48; const g = glow.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24); gr.addColorStop(0, 'rgba(255,150,50,.8)'); gr.addColorStop(.5, 'rgba(255,80,20,.32)'); gr.addColorStop(1, 'rgba(255,40,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); return glow; }
  function flame(ctx, cx, by, t, s, big) {
    const k = big ? 2 : 1.45, f = n => Math.round(Math.sin(t / (90 + n * 13) + s + n) * 1.2);
    ctx.globalAlpha = .75 + .15 * Math.sin(t / 300 + s); ctx.drawImage(glowC(), cx - 24 * k, by - 30 * k, 48 * k, 48 * k); ctx.globalAlpha = 1;
    const col = [['#8a1a0a', 7, 9], ['#e2401a', 5, 8], ['#ff9a2a', 3, 6], ['#ffe27a', 1, 3]];
    col.forEach(([c, w, hh], i) => { ctx.fillStyle = c; const W = Math.round(w * k), H = Math.round((hh + 2 * Math.abs(Math.sin(t / 170 + s + i))) * k); ctx.fillRect(cx - (W >> 1) + f(i), by - H, W, H); ctx.fillRect(cx - (W >> 1) + 1 + f(i + 3), by - H - 2, Math.max(1, W - 2), 2); });
    if ((t / 140 + s) % 7 < 1) { ctx.fillStyle = '#ffcf6a'; ctx.fillRect(cx + f(9) * 3, by - 14 * k - ((t / 30 + s) % 10), 1, 1); } // 튀는 불티
  }
  function smoke(ctx, cx, by, t, s, n) {
    for (let i = 0; i < n; i++) {
      const ph = ((t / 2600 + s * .37 + i / n) % 1), y = by - 6 - ph * 46, x = cx + Math.sin(ph * 5 + s) * 5 + ph * 7, r = 2 + ph * 6;
      ctx.fillStyle = `rgba(${44 + i * 6},${40 + i * 5},${40 + i * 5},${(1 - ph) * .42})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
  }
  function drawFires(ctx, t, vx0, vy0, vx1, vy1) {
    for (const p of spots(MAP)) {
      if (p.x < vx0 - 2 || p.x > vx1 + 2 || p.y < vy0 - 2 || p.y > vy1 + 4) continue;
      const cx = p.x * 16 + 8, by = p.y * 16 + (p.k === 'roof' ? 6 : p.k === 'tree' ? 4 : 14);
      if (p.k === 'smoke') { smoke(ctx, cx, by + 6, t, p.s, 3); continue; }
      if (p.s % 3 === 0 && p.k !== 'ground') { smoke(ctx, cx, by, t, p.s, 4); continue; } // 이미 꺼지고 연기만
      smoke(ctx, cx, by - 4, t, p.s, 3);
      flame(ctx, cx, by, t, p.s, p.k === 'roof');
      if (p.k === 'ground') { ctx.fillStyle = 'rgba(30,24,22,.8)'; ctx.fillRect(cx - 6, by - 1, 12, 2); }
    }
  }

  // ---------------------------------------------------------------- 멀리서 쳐다보는 검은 형체
  const SH = { x: 0, y: 0, on: false, a: 0, fade: 0, next: 0, map: null };
  const okTile = (x, y) => MAP.g[y] && '.,=ps_M'.includes(MAP.g[y][x]) && !(typeof ACTORS !== 'undefined' && ACTORS.some(a => a.x === x && a.y === y));
  function place(vx0, vy0, vx1, vy1) {
    for (let k = 0; k < 40; k++) {
      const x = vx0 + 1 + Math.floor(Math.random() * Math.max(1, vx1 - vx0 - 1)), y = vy0 + 1 + Math.floor(Math.random() * Math.max(1, vy1 - vy0 - 1));
      const d = Math.hypot(x - PLAYER.x, y - PLAYER.y); if (d < 7 || d > 13 || !okTile(x, y)) continue;
      Object.assign(SH, { x, y, on: true, a: 0, fade: 0, born: performance.now() }); return true;
    }
    return false;
  }
  function drawShadow(ctx, t, vx0, vy0, vx1, vy1) {
    const now = performance.now();
    if (SH.map !== MAP.id) { SH.map = MAP.id; SH.on = false; SH.next = now + 4000 + Math.random() * 5000; }
    if (!SH.on) { if (now > SH.next && !(typeof dlgOpen !== 'undefined' && dlgOpen)) { if (!place(vx0, vy0, vx1, vy1)) SH.next = now + 3000; } return; }
    const d = Math.hypot(SH.x - PLAYER.x, SH.y - PLAYER.y);
    if (!SH.fade && (d <= 4.5 || SH.x < vx0 - 3 || SH.x > vx1 + 3 || SH.y < vy0 - 3 || SH.y > vy1 + 3 || now - SH.born > 40000)) SH.fade = now;
    if (SH.fade) { SH.a = Math.max(0, 1 - (now - SH.fade) / 650); if (SH.a <= 0) { SH.on = false; SH.next = now + 9000 + Math.random() * 14000; return; } }
    else SH.a = Math.min(1, (now - SH.born) / 1800);
    const x = SH.x * 16 + 8, by = SH.y * 16 + 15, a = SH.a * (.82 + .06 * Math.sin(t / 900));
    const spread = SH.fade ? (1 - SH.a) * 4 : 0; // 사라질 때 흩어지듯
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, by, 6, 2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#050305';
    ctx.fillRect(x - 3 - spread, by - 21, 6 + spread * 2, 7);      // 머리
    ctx.fillRect(x - 5 - spread, by - 14, 10 + spread * 2, 9);     // 몸 (축 처진 어깨)
    ctx.fillRect(x - 6 - spread, by - 12, 1, 7); ctx.fillRect(x + 5 + spread, by - 12, 1, 7); // 늘어진 팔
    ctx.fillRect(x - 4, by - 5, 3, 5); ctx.fillRect(x + 1, by - 5, 3, 5); // 다리
    // 이쪽을 바라보는 눈 (아주 가끔 깜빡)
    if (Math.floor(t / 2600) % 7 !== 3) { ctx.fillStyle = `rgba(255,40,40,${.85})`; const ex = PLAYER.x < SH.x ? -1 : PLAYER.x > SH.x ? 1 : 0; ctx.fillRect(x - 2 + ex, by - 18, 1, 1); ctx.fillRect(x + 1 + ex, by - 18, 1, 1); }
    ctx.restore();
  }

  if (typeof drawAmbient === 'function') {
    const f = drawAmbient;
    window.drawAmbient = drawAmbient = function (ctx, t, vx0, vy0, vx1, vy1) {
      const r = f.apply(this, arguments);
      if (isH() && typeof MAP !== 'undefined' && MAP && !MAP.myroom && !MAP.dg) {
        try { ctx.save(); drawFires(ctx, t, vx0, vy0, vx1, vy1); ctx.restore(); } catch (e) {}
        try { drawShadow(ctx, t, vx0, vy0, vx1, vy1); } catch (e) {}
      }
      return r;
    };
  }
  window.HZ_FX = { shadow: SH, spots: m => spots(m || MAP) };
})();
