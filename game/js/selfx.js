/* =====================================================================
 *  캐릭터 선택 ↔ 로비 연출
 *  · 로비 → 선택: 로비 캐릭터를 중심으로 닫힌 원이, 선택 화면의 카드 줄을 중심으로 열리고 카드가 하나씩 올라온다 (sessionStorage sel_in)
 *  · 선택 → 로비: 고른 카드가 폴짝 뛰며 빛나고, 나머지는 물러나고, 그 캐릭터를 중심으로 원이 닫힌다.
 *    로비는 같은 캐릭터를 중심으로 원이 열리며 캐릭터가 위에서 내려선다 (sessionStorage hub_sel → index.html)
 * ===================================================================== */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = document.createElement('style');
  st.textContent = `
  #sel-iris { position: fixed; inset: 0; z-index: 95; pointer-events: none; background: #000; }
  .tc.tc-in { animation: tcIn .55s cubic-bezier(.2,1.25,.4,1) both; }
  @keyframes tcIn { from { opacity: 0; transform: translateY(36px) scale(.92); } }
  #title.sel-going :is(.tt-top, .tt-bot, .tt-sort, .tt-go, .tt-plus, .tt-side, .tt-x, .tt-title, .tt-hub) { opacity: 0; transition: opacity .35s; }
  #title.sel-going .tc.tc-go { opacity: 1 !important; }
  #title.sel-going .tc:not(.tc-go) { opacity: 0; transform: translateY(18px) scale(.94); transition: opacity .35s, transform .35s; }
  .tc.tc-go { z-index: 2; }
  .tc.tc-go .tc-spr { animation: tcGo .5s cubic-bezier(.3,.8,.4,1) 2; }
  .tc.tc-go .tc-spr::before { opacity: 1 !important; filter: brightness(1.6); }
  @keyframes tcGo { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(-22px); } }`;
  document.head.appendChild(st);
  const ease = k => k * k * (3 - 2 * k);
  const ring = (ov, x, y, R) => { ov.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.max(0, R - 1)}px, #000 ${R}px)`; };

  // ---- 로비에서 왔을 때: 검은 화면 → 카드 줄을 중심으로 원이 열림
  let selIn = false; try { selIn = sessionStorage.getItem('sel_in') === '1'; sessionStorage.removeItem('sel_in'); } catch (e) {}
  if (selIn && !reduce) {
    const ov = document.createElement('div'); ov.id = 'sel-iris';
    (document.body || document.documentElement).appendChild(ov);
    const t0 = performance.now();
    const wait = () => {
      const title = document.getElementById('title'), cards = document.querySelectorAll('#title .tc'), ld = document.getElementById('loading');
      const loadingGone = !ld || ld.classList.contains('done') || getComputedStyle(ld).display === 'none';
      if (!(title && title.classList.contains('open') && cards.length && loadingGone)) {
        if (performance.now() - t0 > 20000) { ov.remove(); return; }
        return setTimeout(wait, 60);
      }
      const box = (document.querySelector('#title .tc.sel') || document.querySelector('#title .tt-cards') || cards[0]).getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.top + box.height * .55;
      cards.forEach((c, i) => { c.style.animationDelay = (120 + i * 70) + 'ms'; c.classList.add('tc-in'); setTimeout(() => { c.classList.remove('tc-in'); c.style.animationDelay = ''; }, 1200 + i * 70); });
      const R1 = Math.hypot(innerWidth, innerHeight), s0 = performance.now(), D = 950;
      const tick = now => { const k = Math.min(1, (now - s0) / D); ring(ov, x, y, 20 + (R1 - 20) * ease(k)); if (k < 1) requestAnimationFrame(tick); else ov.remove(); };
      ring(ov, x, y, 20); setTimeout(() => requestAnimationFrame(tick), 80);
    };
    wait();
  }

  // ---- 선택 → 로비
  let going = false;
  window.selToLobby = function () {
    const url = './index.html';
    try { sessionStorage.setItem('hub_sel', '1'); } catch (e) {}
    if (going) return; going = true;
    const card = document.querySelector('#title .tc.sel'), title = document.getElementById('title');
    if (reduce || !card || !title) { location.href = url; return; }
    const sp = (card.querySelector('.tc-spr') || card).getBoundingClientRect();
    const x = sp.left + sp.width / 2, y = sp.top + sp.height * .5;
    card.classList.add('tc-go'); title.classList.add('sel-going');
    try { AudioSys.sfx('select'); } catch (e) {}
    const ov = document.createElement('div'); ov.id = 'sel-iris'; ov.style.zIndex = '120'; ov.style.pointerEvents = 'all'; ov.style.background = 'transparent'; document.body.appendChild(ov);
    const R0 = Math.hypot(innerWidth, innerHeight), t0 = performance.now(), D = 1100;
    const tick = now => {
      const k = Math.min(1, (now - t0) / D), e = k < .35 ? 0 : ease((k - .35) / .65);
      ring(ov, x, y, R0 * (1 - e));
      if (k < 1) requestAnimationFrame(tick); else setTimeout(() => { location.href = url; }, 100);
    };
    requestAnimationFrame(tick);
  };
  addEventListener('pageshow', e => { if (e.persisted) { going = false; const o = document.getElementById('sel-iris'); if (o) o.remove(); const t = document.getElementById('title'); if (t) t.classList.remove('sel-going'); document.querySelectorAll('.tc-go').forEach(c => c.classList.remove('tc-go')); } });
})();
