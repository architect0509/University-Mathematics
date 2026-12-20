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

/* =====================================================================
 *  캐릭터 선택 화면 다듬기
 *  · 도트 느낌 대신 둥근 모서리의 깔끔한 카드 · 버튼 (글꼴도 일반 글꼴)
 *  · 캐릭터 그림: 모자 · 날개 같은 치장에 상관없이 같은 배율로 그리고, 발끝을 그림자 위에 맞춘다
 *  · 카드마다 「진도 보기」 → 모드 · 챕터별 진도를 한눈에 보는 창
 * ===================================================================== */
(function () {
  'use strict';
  const H = 'html body #title';
  const st = document.createElement('style');
  st.textContent = `
  ${H} .tt-sel, ${H} .tt-sel *, #tcp, #tcp * { font-family: 'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', system-ui, sans-serif !important; letter-spacing: -.01em; }
  ${H} .tt-sel { background: linear-gradient(180deg, rgba(10,8,14,.62), rgba(10,8,14,.78)) !important; }
  ${H} .tt-title { font-size: 17px; font-weight: 700; }
  ${H} .tt-sort { gap: 0; padding: 3px; margin-left: auto; margin-right: auto; width: max-content; border-radius: 999px !important; background: rgba(255,255,255,.07); box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); }
  ${H} .tt-sort button::before, ${H} .tt-sort button::after, ${H} .tt-plus::before, ${H} .tt-plus::after, ${H} .tt-go::before, ${H} .tt-go::after { display: none !important; }
  ${H} .tt-sort button { border: 0 !important; background-image: none !important; border-radius: 999px !important; background: none !important; box-shadow: none !important; color: rgba(243,236,228,.7); font-weight: 600; padding: 6px 16px; }
  ${H} .tt-sort button.on { background: #f3ece4 !important; color: #17131c !important; box-shadow: 0 1px 3px rgba(0,0,0,.3) !important; }
  ${H} .tt-cards { gap: clamp(10px, 1.6vw, 16px); }
  ${H} .tc { border-radius: 18px !important; aspect-ratio: auto; width: clamp(150px, 17vw, 196px); height: min(100%, clamp(200px, 50vh, 300px)); padding: 12px 12px 12px; gap: 2px; justify-content: flex-start;
    background: rgba(28,24,34,.78) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 30px rgba(0,0,0,.35) !important; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); transition: transform .18s, box-shadow .18s, background .18s; }
  ${H} .tc:hover { background: rgba(36,31,44,.86) !important; transform: translateY(-2px); }
  ${H} .tc.sel { background: rgba(44,37,52,.92) !important; box-shadow: inset 0 0 0 1.5px #e9bf6a, 0 0 0 4px rgba(233,191,106,.16), 0 14px 34px rgba(0,0,0,.45) !important; }
  ${H} .tc.sel::after { display: none; }
  ${H} .tc-spr { flex: 1; min-height: 0; width: 100%; border-radius: 12px !important; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 12px; box-sizing: border-box;
    background: radial-gradient(120% 80% at 50% 100%, rgba(255,255,255,.07), rgba(255,255,255,0) 60%), rgba(255,255,255,.03); overflow: hidden; }
  ${H} .tc.sel .tc-spr { background: radial-gradient(120% 80% at 50% 100%, rgba(233,191,106,.22), rgba(233,191,106,0) 62%), rgba(255,255,255,.04); }
  ${H} .tc-spr::before, ${H} .tc-spr::after { display: none !important; }
  ${H} .tc-body { position: relative; display: block; line-height: 0; }
  ${H} .tc-body::after { content: ''; position: absolute; left: 50%; bottom: -5px; width: var(--sh, 48px); height: 10px; transform: translateX(-50%); border-radius: 50% !important; background: radial-gradient(ellipse at center, rgba(0,0,0,.5), rgba(0,0,0,0) 70%); z-index: 0; }
  ${H} .tc-spr img { position: relative; z-index: 1; height: auto; max-height: none; image-rendering: pixelated; filter: none !important; opacity: 0; transition: opacity .15s; }
  ${H} .tc-spr img.fit { opacity: 1; }
  ${H} .tc:not(.sel) .tc-spr img.fit { filter: saturate(.75) brightness(.8) !important; }
  ${H} .tc-name { margin-top: 10px; font-size: 15px; font-weight: 700; color: #f3ece4; text-shadow: none; }
  ${H} .tc.sel .tc-name { color: #f3cf7e; text-shadow: none; }
  ${H} .tc-sub, ${H} .tc-ago { font-size: 11.5px; opacity: .6; }
  ${H} .tc-info { margin-top: 8px; align-self: stretch; display: flex; align-items: center; justify-content: center; gap: 6px; height: 30px; border-radius: 10px !important; font-size: 12px; font-weight: 600; color: #f3ece4; background: rgba(255,255,255,.08); box-shadow: inset 0 0 0 1px rgba(255,255,255,.1); cursor: pointer; transition: background .15s; }
  ${H} .tc-info:hover { background: rgba(255,255,255,.16); }
  ${H} .tc-info svg { width: 14px; height: 14px; }
  ${H} .tc.empty { justify-content: center; background: rgba(28,24,34,.45) !important; box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.12) !important; }
  ${H} .tc.empty .tc-spr { flex: none; height: 60px; background: none; padding: 0; align-items: center; }
  ${H} .tc.empty .tc-spr i { border-radius: 50% !important; width: 48px; height: 48px; background: rgba(255,255,255,.06) !important; }
  ${H} .tc.tc-add { cursor: pointer; } ${H} .tc.tc-add:hover { box-shadow: inset 0 0 0 1.5px rgba(233,191,106,.6) !important; } ${H} .tc.tc-add:hover .tc-spr i { background: rgba(233,191,106,.14) !important; color: #f3cf7e; }
  ${H} .tt-sel .tt-plus { display: none !important; }
  ${H} .tc.tc-born { animation: tcBorn .7s cubic-bezier(.2,1.4,.4,1) both; } @keyframes tcBorn { 0% { transform: scale(.82); opacity: 0; } 100% { transform: none; opacity: 1; } }
  ${H} .tc.empty.sel { box-shadow: inset 0 0 0 1.5px #e9bf6a, 0 0 0 4px rgba(233,191,106,.16) !important; }
  ${H} .tt-plus { border: 0 !important; background-image: none !important; border-radius: 50% !important; background: rgba(255,255,255,.1) !important; color: #f3ece4 !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14) !important; }
  ${H} .tt-plus:hover { background: rgba(255,255,255,.18) !important; }
  ${H} .tt-sel .tt-plus, ${H} .tt-sel .tt-plus:hover, ${H} .tt-sel .tt-plus:focus-visible, ${H} .tt-sel .tt-plus:active { width: 48px !important; height: 48px !important; background-image: none !important; background-color: rgba(255,255,255,.1) !important; transform: none; }
  ${H} .tt-sel .tt-plus:hover { background-color: rgba(255,255,255,.18) !important; }
  ${H} .tt-sel .tt-plus { border-radius: 50% !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.16), 0 6px 16px rgba(0,0,0,.3) !important; color: #f3ece4 !important; }
  ${H} .tt-sel img.pxi, ${H} .tt-new img.pxi, #tcp img.pxi { display: none !important; }
  ${H} .tt-sel svg[data-px], ${H} .tt-new svg[data-px], #tcp svg[data-px] { display: inline-block !important; }
  ${H} .tt-sel .tt-plus svg[data-px] { display: block !important; }
  ${H} .tt-sort { background: rgba(20,17,26,.72); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
  /* 새 캐릭터 창 */
  ${H} .tt-new { background: rgba(6,5,9,.6); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
  ${H} .tt-new .tt-new-box { background: #1c1822 !important; color: #f3ece4; border-radius: 20px !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 24px 60px rgba(0,0,0,.5) !important; }
  ${H} .tt-new .tt-new-box header { padding: 18px 20px 6px; } ${H} .tt-new .tt-new-box header b { font-size: 17px; }
  ${H} .tt-new .tt-close { border-radius: 50% !important; width: 32px; height: 32px; display: grid; place-items: center; background: rgba(255,255,255,.08); color: #f3ece4; }
  ${H} .tt-new .tt-new-body { padding: 4px 20px; } ${H} .tt-new .tt-new-body label, ${H} .tt-new #mode-pick .mp-lab { color: rgba(243,236,228,.6) !important; font-weight: 600; font-size: 12px; }
  ${H} .tt-new #title-name { border-radius: 12px !important; border: 0 !important; background: rgba(255,255,255,.07) !important; color: #f3ece4 !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.1) !important; }
  ${H} .tt-new #title-name::placeholder { color: rgba(243,236,228,.4); }
  ${H} .tt-new #title-name:focus { box-shadow: inset 0 0 0 1.5px #e9bf6a, 0 0 0 4px rgba(233,191,106,.15) !important; }
  ${H} .tt-new #mode-pick button { border-radius: 12px !important; border: 0 !important; background: rgba(255,255,255,.05) !important; color: #f3ece4 !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.09) !important; padding: 10px 12px; }
  ${H} .tt-new #mode-pick button.on { background: rgba(233,191,106,.12) !important; box-shadow: inset 0 0 0 1.5px #e9bf6a !important; }
  ${H} .tt-new .tt-new-box footer { padding: 14px 20px 18px; } ${H} .tt-new .tt-side { color: rgba(243,236,228,.7) !important; }
  ${H} .tt-sel .tt-plus svg { display: block !important; width: 20px; height: 20px; min-width: 0; min-height: 0; stroke-width: 2.2; }
  @media (max-height: 420px) { ${H} .tt-sel .tt-plus { width: 40px !important; height: 40px !important; } }
  ${H} .tt-go { margin: 4px; padding: 12px clamp(32px, 6vw, 64px) !important; font-size: 15px; letter-spacing: 0; }
  ${H} .tt-go:active { transform: translateY(1px); box-shadow: 0 3px 10px rgba(240,199,102,.25) !important; }
  ${H} .tt-new-box, ${H} .tt-new-box * { font-family: 'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', system-ui, sans-serif !important; }
  ${H} .tt-go { border-radius: 14px !important; background: #f0c766 !important; color: #1d1508 !important; text-shadow: none !important; box-shadow: 0 6px 18px rgba(240,199,102,.28) !important; font-weight: 700; }
  ${H} .tt-go:hover { background: #f6d27f !important; }
  ${H} .tt-x i { border-radius: 50% !important; background: rgba(255,255,255,.1) !important; color: #f3ece4 !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14) !important; }
  @media (max-height: 420px) { ${H} .tc { height: min(100%, 210px); width: 136px; padding: 8px; } ${H} .tc-info { height: 26px; margin-top: 5px; } ${H} .tc-name { margin-top: 6px; font-size: 13.5px; } ${H} .tc-ago { display: none; } }
  /* 진도 창 */
  #tcp { position: fixed; inset: 0; z-index: 130; display: none; align-items: center; justify-content: center; padding: 16px; background: rgba(6,5,9,.6); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); color: #f3ece4; }
  #tcp.on { display: flex; animation: tcpIn .2s ease-out both; }
  @keyframes tcpIn { from { opacity: 0; } }
  #tcp .p { width: min(640px, 100%); max-height: 100%; overflow: auto; border-radius: 20px; background: #1c1822; box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 24px 60px rgba(0,0,0,.5); padding: 20px; box-sizing: border-box; }
  #tcp header { display: flex; align-items: center; gap: 14px; }
  #tcp .av { width: 56px; height: 56px; border-radius: 14px; background: rgba(255,255,255,.06); display: grid; place-items: center; overflow: hidden; flex: none; }
  #tcp .av img { width: auto !important; height: auto !important; max-width: 86%; max-height: 86%; image-rendering: pixelated; }
  #tcp header b { display: block; font-size: 18px; font-weight: 700; } #tcp header small { font-size: 12px; opacity: .6; }
  #tcp .x { margin-left: auto; width: 34px; height: 34px; border: 0; border-radius: 50%; background: rgba(255,255,255,.08); color: #f3ece4; font-size: 16px; cursor: pointer; flex: none; }
  #tcp .x:hover { background: rgba(255,255,255,.16); }
  #tcp h4 { margin: 20px 0 10px; font-size: 12px; font-weight: 600; letter-spacing: .04em; opacity: .55; }
  #tcp .modes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  #tcp .md { border-radius: 14px; padding: 14px; background: rgba(255,255,255,.04); box-shadow: inset 0 0 0 1px rgba(255,255,255,.07); }
  #tcp .md .t { display: flex; align-items: baseline; justify-content: space-between; font-size: 13.5px; font-weight: 700; }
  #tcp .md .t em { font-style: normal; font-size: 22px; font-weight: 800; color: var(--c); }
  #tcp .bar { height: 6px; border-radius: 99px; background: rgba(255,255,255,.08); margin: 8px 0 10px; overflow: hidden; } #tcp .bar i { display: block; height: 100%; border-radius: 99px; background: var(--c); }
  #tcp .md dl { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; font-size: 12px; }
  #tcp .md dt { opacity: .55; } #tcp .md dd { margin: 0; font-weight: 600; text-align: right; }
  #tcp .md .none { font-size: 12.5px; opacity: .55; padding: 10px 0 4px; }
  #tcp .md .wh { margin-top: 10px; font-size: 11.5px; opacity: .55; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #tcp table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  #tcp th { font-weight: 600; text-align: left; opacity: .55; font-size: 11.5px; padding: 0 8px 6px; } #tcp th + th { text-align: center; }
  #tcp td { padding: 10px 8px; border-top: 1px solid rgba(255,255,255,.07); vertical-align: middle; }
  #tcp td b { display: block; font-weight: 700; } #tcp td small { opacity: .55; font-size: 11px; }
  #tcp td.c { width: 30%; }
  #tcp td.c .mini { display: flex; align-items: center; gap: 8px; } #tcp td.c .mini .bar { flex: 1; margin: 0; height: 5px; } #tcp td.c .mini span { font-weight: 700; font-size: 12px; min-width: 34px; text-align: right; }
  #tcp tr.lock td { opacity: .4; }
  @media (max-width: 560px), (max-height: 420px) { #tcp .p { padding: 14px; border-radius: 16px; } #tcp h4 { margin: 12px 0 8px; } #tcp .md { padding: 10px 12px; } #tcp .md dl { grid-template-columns: auto 1fr auto 1fr; } #tcp header .av { width: 44px; height: 44px; } }
  @media (max-width: 460px) { #tcp .modes { grid-template-columns: 1fr; } }`;
  document.head.appendChild(st);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const mkey = (i, m) => slotKey(i) + (m === 'normal' ? '_n' : '');
  const saveOf = (i, m) => { const s = J(mkey(i, m)); return s && s.v === 1 ? s : null; };

  // ---- 캐릭터 그림 맞추기: 같은 배율 · 발끝 정렬 · 그림자 폭
  let REF = null; // 기본 캐릭터 그림의 그림이 있는 범위 (가로 · 세로)
  function bbox(img) {
    const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data;
    let t = h, l = w, r = -1, b = -1;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 24) { if (yy < t) t = yy; if (yy > b) b = yy; if (xx < l) l = xx; if (xx > r) r = xx; }
    return r < 0 ? null : { c, t, l, r, b, w, h };
  }
  // 몸통 폭: 맨 아래(발) 쪽 1/3 높이에서 그림이 있는 가로 범위 → 날개 · 펫이 있어도 그림자는 발 밑에
  function feetSpan(bb) {
    const x = bb.c.getContext('2d'), y0 = Math.round(bb.b - (bb.b - bb.t) * .25), d = x.getImageData(0, y0, bb.w, bb.b - y0 + 1).data, rows = bb.b - y0 + 1;
    let l = bb.w, r = -1; for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < bb.w; xx++) if (d[(yy * bb.w + xx) * 4 + 3] > 24) { if (xx < l) l = xx; if (xx > r) r = xx; }
    return r < 0 ? [bb.l, bb.r] : [l, r];
  }
  function fit(img) {
    if (img.dataset.fit) return; img.dataset.fit = '1';
    const run = () => { try {
      const bb = bbox(img); if (!bb) { img.classList.add('fit'); return; }
      if (!REF) REF = { h: 32 * 3 }; // 기본 그림 키 (3배 스프라이트 32칸)
      const spr = img.closest('.tc-spr'), box = spr.getBoundingClientRect();
      const k = Math.max(.5, Math.min(2.2, (box.height - 18) * .95 / REF.h));
      const [fl, fr] = feetSpan(bb), cx = (fl + fr + 1) / 2;
      // 발 밑 빈칸을 잘라 내고, 발 가운데를 그림 가운데로
      const half = Math.max(cx - 0, bb.w - cx), W = Math.ceil(half * 2), Hh = bb.b + 1;
      const o = document.createElement('canvas'); o.width = W; o.height = Hh; o.getContext('2d').drawImage(bb.c, Math.round(W / 2 - cx), 0);
      const wrap = document.createElement('span'); wrap.className = 'tc-body'; img.replaceWith(wrap); wrap.appendChild(img);
      img.onload = null; img.src = o.toDataURL();
      img.style.width = Math.round(W * k) + 'px'; img.style.height = Math.round(Hh * k) + 'px';
      wrap.style.setProperty('--sh', Math.round(Math.max(30, (fr - fl + 1) * k * 1.25)) + 'px');
      img.classList.add('fit');
    } catch (e) { img.classList.add('fit'); } };
    if (img.complete && img.naturalWidth) run(); else img.addEventListener('load', run, { once: true });
  }
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>';
  function decorate() {
    const T = document.getElementById('title'); if (!T) return;
    T.querySelectorAll('.tt-cards .tc:not(.empty)').forEach(card => {
      if (!card.querySelector('.tc-info')) { const b = document.createElement('span'); b.className = 'tc-info'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.dataset.info = card.dataset.sel; b.innerHTML = ICON + '진도 보기'; card.appendChild(b); }
      const img = card.querySelector('.tc-spr img'); if (img) fit(img);
    });
  }
  if (typeof renderSlots === 'function') {
    const _r = renderSlots;
    window.renderSlots = renderSlots = function () { const r = _r.apply(this, arguments); try { decorate(); } catch (e) {} return r; };
  }
  addEventListener('resize', () => { const T = document.getElementById('title'); if (T && T.dataset.stage === 'select') try { renderSlots(); } catch (e) {} });

  // ---- 진도 창
  function modeCard(i, m) {
    const s = saveOf(i, m), name = m === 'normal' ? '일반 모드' : '확통 모드', c = m === 'normal' ? '#a99bd6' : '#e9bf6a';
    if (!s) return `<div class="md" style="--c:${c}"><div class="t">${name}<em>–</em></div><div class="bar"><i style="width:0"></i></div><div class="none">아직 시작하지 않았어요</div></div>`;
    const total = typeof LESSONS !== 'undefined' ? Object.keys(LESSONS).length : 0, signs = Object.keys(s.read || {}).length;
    const pct = total ? Math.round(signs / total * 100) : 0, gc = typeof gameClock === 'function' ? gameClock(s.time || 0) : null;
    const place = (typeof MAPS !== 'undefined' && MAPS[s.map] && MAPS[s.map].name) || '벨레스타';
    const rows = m === 'normal'
      ? [['표지판', signs + (total ? ' / ' + total : '')], ['업적', Object.keys(s.ach || {}).length], ['골드', s.gold || 0], ['모험', gc ? gc.ord + '일째' : '-']]
      : [['표지판', signs + (total ? ' / ' + total : '')], ['푼 문제', Object.keys(s.solvedQ || {}).length], ['업적', Object.keys(s.ach || {}).length], ['모험', gc ? gc.ord + '일째' : '-']];
    return `<div class="md" style="--c:${c}"><div class="t">${name}<em>${pct}%</em></div><div class="bar"><i style="width:${pct}%"></i></div>
      <dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <div class="wh">📍 ${esc(place)} · ${s.savedAt && typeof agoText === 'function' ? agoText(s.savedAt) : ''}</div></div>`;
  }
  function chapRows(i) {
    const CH = window.HUB_CHAPTERS || [{ id: 1, k: '챕터 1', t: '흔들리는 분포', part: '통계 7~10장', ready: true, achs: {} }, { id: 2, k: '챕터 2', t: '준비 중', part: '확률 4~6장', ready: false, achs: {} }];
    const total = typeof LESSONS !== 'undefined' ? Object.keys(LESSONS).length : 0;
    const cell = (ch, m) => {
      if (!ch.ready) return `<td class="c"><small>준비 중</small></td>`;
      const s = saveOf(i, m); if (!s) return `<td class="c"><small>시작 전</small></td>`;
      const pct = total ? Math.round(Object.keys(s.read || {}).length / total * 100) : 0, col = m === 'normal' ? '#a99bd6' : '#e9bf6a';
      const keys = Object.keys(ch.achs || {}), got = keys.filter(k => s.ach && s.ach[k]).length;
      return `<td class="c"><div class="mini"><div class="bar"><i style="width:${pct}%;background:${col}"></i></div><span>${pct}%</span></div>${keys.length ? `<small>업적 ${got} / ${keys.length}</small>` : ''}</td>`;
    };
    return CH.map(ch => `<tr class="${ch.ready ? '' : 'lock'}"><td><b>${esc(ch.k)} · ${esc(ch.t)}</b><small>${esc(ch.part || '')}</small></td>${cell(ch, 'stat')}${cell(ch, 'normal')}</tr>`).join('');
  }
  function openInfo(i) {
    const st = saveOf(i, 'stat') || saveOf(i, 'normal') || (typeof loadSlot === 'function' && loadSlot(i)); if (!st) return;
    let m = document.getElementById('tcp'); if (!m) { m = document.createElement('div'); m.id = 'tcp'; m.setAttribute('role', 'dialog'); document.body.appendChild(m); }
    const ci = document.querySelector(`#title .tc[data-sel="${i}"] img.fit`), face = ci ? ci.src : (typeof slotFaceURL === 'function' ? slotFaceURL(st) : '');
    m.innerHTML = `<div class="p"><header><div class="av">${face ? `<img alt="" src="${face}">` : ''}</div><div><b>${esc(st.name || '모험가')}</b><small>슬롯 ${i + 1} · 모드와 챕터별 진도</small></div><button type="button" class="x" aria-label="닫기">✕</button></header>
      <h4>모드별 진도</h4><div class="modes">${modeCard(i, 'stat')}${modeCard(i, 'normal')}</div>
      <h4>챕터별 진도</h4><table><thead><tr><th>챕터</th><th>확통 모드</th><th>일반 모드</th></tr></thead><tbody>${chapRows(i)}</tbody></table></div>`;
    m.classList.add('on');
    const close = () => { m.classList.remove('on'); removeEventListener('keydown', kd, true); };
    const kd = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    addEventListener('keydown', kd, true);
    m.onclick = e => { if (e.target === m || e.target.closest('.x')) close(); };
    try { AudioSys.sfx('open'); } catch (e) {}
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.tc-info'); if (!b) return; e.preventDefault(); e.stopPropagation(); openInfo(+b.dataset.info); }, true);
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#tcp, .tc-info')) e.stopPropagation(); }, true);
  window.belestaOpenProgress = openInfo;
})();
