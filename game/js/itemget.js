/* =====================================================================
 *  🎁 아이템 획득 알림 — 대화창 안의 한 줄과는 따로, 화면 위쪽에 「ITEM GET!」 카드가 튀어나온다
 *  · give() 를 감싸서 어떤 경로로 얻든(대화 보상 · 상점 · 상자 · 이벤트) 같은 연출
 *  · 같은 아이템을 짧은 사이에 여러 번 얻으면 한 장으로 합쳐 ×N
 *  · 여러 개면 차례로 쌓였다가 하나씩 사라진다 · 누르면 바로 닫힘
 * ===================================================================== */
(function () {
  if (typeof give !== 'function') return;
  const P = new URLSearchParams(location.search);
  if (P.has('room') || P.has('album') || P.has('quiz')) return;

  // ---- 도트 재료 ----
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return c.toDataURL(); };
  // 카드 판: 남보라 바탕 + 금테 (12×12, 조각 4px)
  const CARD = cv(12, 12, R => { R(1, 0, 10, 12, '#120c18'); R(0, 1, 12, 10, '#120c18'); R(1, 1, 10, 10, '#c9a55c'); R(2, 2, 8, 8, '#2a1f3d'); R(2, 2, 8, 1, '#3e2f58'); R(1, 1, 10, 1, '#ffe9a8'); R(1, 1, 1, 10, '#ffe9a8'); R(1, 10, 10, 1, '#7a5a2a'); R(10, 1, 1, 10, '#7a5a2a'); });
  // 아이템 칸: 밝은 크림 칸 (10×10, 조각 3px)
  const SLOT = cv(10, 10, R => { R(1, 0, 8, 10, '#120c18'); R(0, 1, 10, 8, '#120c18'); R(1, 1, 8, 8, '#7a5a2a'); R(2, 2, 6, 6, '#fff3d8'); R(2, 2, 6, 1, '#ffffff'); R(2, 7, 6, 1, '#e8d6b0'); });
  // 리본 (「ITEM GET」 띠)
  const RIB = cv(12, 8, R => { R(0, 1, 12, 6, '#120c18'); R(1, 0, 10, 8, '#120c18'); R(1, 1, 10, 6, '#e0284f'); R(1, 1, 10, 1, '#ff7a96'); R(1, 6, 10, 1, '#9a1636'); });

  const st = document.createElement('style');
  st.textContent = `
  #toast { transition: top .25s ease; }
  #iget-stack { position: fixed; left: 50%; top: calc(72px + env(safe-area-inset-top)); transform: translateX(-50%); z-index: 70; display: flex; flex-direction: column; align-items: center; gap: 26px; pointer-events: none; }
  .iget { position: relative; pointer-events: auto; cursor: pointer; display: flex; align-items: center; gap: 12px; width: min(310px, calc(100vw - 32px)); box-sizing: border-box;
    padding: 10px 18px 10px 10px; border: 12px solid transparent; border-image: url(${CARD}) 4 fill / 12px / 0 stretch; image-rendering: pixelated;
    font-family: 'Galmuri11', 'Pretendard', sans-serif; color: #fff3d8; filter: drop-shadow(0 6px 0 rgba(0,0,0,.35));
    animation: igetIn .42s cubic-bezier(.3,1.6,.5,1) both; }
  .iget.out { animation: igetOut .28s ease-in forwards; }
  @keyframes igetIn { 0% { opacity: 0; transform: translateY(-26px) scale(.7); } 100% { opacity: 1; transform: none; } }
  @keyframes igetOut { to { opacity: 0; transform: translateY(-14px) scale(.92); } }
  .iget .iget-rib { position: absolute; left: 50%; top: -24px; transform: translateX(-50%); padding: 3px 12px 2px; border: 6px solid transparent; border-image: url(${RIB}) 3 fill / 6px / 0 stretch; image-rendering: pixelated;
    font: 400 11px/1 'Galmuri11', sans-serif; letter-spacing: .12em; color: #fff; white-space: nowrap; text-shadow: 1px 1px 0 #6a0c22; }
  .iget .iget-slot { position: relative; flex: 0 0 52px; height: 52px; display: grid; place-items: center; border: 9px solid transparent; border-image: url(${SLOT}) 3 fill / 9px / 0 stretch; box-sizing: border-box; image-rendering: pixelated; }
  .iget .iget-slot::before { content: ''; position: absolute; inset: -16px; background: repeating-conic-gradient(from 0deg, rgba(255,226,122,.55) 0 12deg, transparent 12deg 30deg);
    -webkit-mask: radial-gradient(circle, #000 30%, transparent 70%); mask: radial-gradient(circle, #000 30%, transparent 70%); animation: igSpin 4s linear infinite; z-index: -1; }
  @keyframes igSpin { to { transform: rotate(360deg); } }
  .iget .iget-e { font-size: 26px; line-height: 1; animation: igPop .5s .12s cubic-bezier(.3,1.8,.5,1) both; }
  @keyframes igPop { 0% { transform: scale(0) rotate(-30deg); } 100% { transform: none; } }
  .iget .iget-t { min-width: 0; flex: 1; }
  .iget .iget-n { display: flex; align-items: baseline; gap: 6px; font: 400 15px/1.25 'Galmuri11', sans-serif; color: #ffe9a8; text-shadow: 1px 1px 0 #120c18; }
  .iget .iget-n b { font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .iget .iget-n i { font-style: normal; font-size: 13px; color: #7ae0ff; }
  .iget .iget-d { margin-top: 3px; font: 400 11px/1.45 'Galmuri11', sans-serif; color: #cfc2e8; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .iget .iget-bag { margin-top: 4px; font: 400 10px/1 'Galmuri11', sans-serif; color: #9a8ab8; }
  .iget .iget-spark { position: absolute; width: 4px; height: 4px; background: #ffe9a8; box-shadow: 0 0 0 1px #120c18; animation: igSp 1.1s steps(4) infinite; }
  @keyframes igSp { 0%, 100% { opacity: 0; transform: scale(.4); } 50% { opacity: 1; transform: scale(1); } }
  @media (max-width: 560px) { #iget-stack { top: calc(118px + env(safe-area-inset-top)); } .iget { min-width: 0; } }
  @media (prefers-reduced-motion: reduce) { .iget, .iget .iget-e { animation: none; } .iget .iget-slot::before { animation: none; } }
  `;
  document.head.appendChild(st);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const live = {}; // id → {el, n, t}
  function stack() { let s = document.getElementById('iget-stack'); if (!s) { s = document.createElement('div'); s.id = 'iget-stack'; document.body.appendChild(s); try { new MutationObserver(dodge).observe(s, { childList: true }); } catch (e) {} } return s; }
  // 🧾 ITEM GET 카드가 떠 있는 동안엔 위쪽 알림(토스트)을 카드 아래로 비켜 둔다 (겹쳐서 둘 다 안 읽히던 문제)
  let dodgeT = 0;
  function dodge() {
    const s = document.getElementById('iget-stack'), t = document.getElementById('toast'); if (!s || !t) return;
    clearTimeout(dodgeT);
    if (!s.children.length) { t.style.top = ''; return; }
    const fit = () => { if (!s.children.length) { t.style.top = ''; return; } const r = s.getBoundingClientRect(); if (r.height > 4) t.style.top = Math.round(r.bottom + 12) + 'px'; dodgeT = setTimeout(fit, 250); };
    fit();
  }
  function hide(id) { const L = live[id]; if (!L) return; delete live[id]; clearTimeout(L.t); L.el.classList.add('out'); setTimeout(() => L.el.remove(), 300); }
  function show(id, n) {
    const it = (typeof ITEMS !== 'undefined' && ITEMS[id]) || null; if (!it) return;
    if (live[id]) { const L = live[id]; L.n += n; L.el.querySelector('.iget-n i').textContent = '×' + L.n; clearTimeout(L.t); L.t = setTimeout(() => hide(id), 2800); L.el.querySelector('.iget-e').style.animation = 'none'; void L.el.offsetWidth; L.el.querySelector('.iget-e').style.animation = ''; return; }
    const s = stack();
    while (s.children.length >= 2) { const old = Object.keys(live)[0]; if (!old) break; hide(old); break; }
    const el = document.createElement('div'); el.className = 'iget';
    const have = (S && S.items && S.items[id]) || n;
    el.innerHTML = `<span class="iget-rib">ITEM GET!</span><div class="iget-slot"><span class="iget-e">${esc(it.e || '🎁')}</span></div>
      <div class="iget-t"><div class="iget-n"><b>${esc(it.n)}</b><i>×${n}</i></div>${it.d ? `<div class="iget-d">${esc(it.d)}</div>` : ''}<div class="iget-bag">🎒 가방에 넣었다 · 지금 ${have}개</div></div>
      <span class="iget-spark" style="left:8px;top:6px"></span><span class="iget-spark" style="right:10px;top:8px;animation-delay:.4s"></span><span class="iget-spark" style="right:30px;bottom:6px;animation-delay:.75s"></span>`;
    el.addEventListener('pointerdown', e => { e.stopPropagation(); hide(id); });
    s.appendChild(el);
    live[id] = { el, n, t: setTimeout(() => hide(id), 2800) };
    try { AudioSys.sfx('coin'); setTimeout(() => { try { AudioSys.sfx('select'); } catch (e) {} }, 120); } catch (e) {}
  }
  const ready = () => typeof started !== 'undefined' && started && typeof titleMode !== 'undefined' && !titleMode && typeof S !== 'undefined' && S;
  const _give = give;
  window.give = give = function (id, n = 1) {
    const r = _give.apply(this, arguments);
    try { if (ready() && n > 0) { const k = id, m = n; setTimeout(() => { try { show(k, m); } catch (e) {} }, 60); } } catch (e) {}
    return r;
  };
  window.belestaItemGet = show;
})();

/* =====================================================================
 *  🎀 치장 상자 열기: 대화창 대신 전용 「획득」 창
 *   빛줄기 뒤로 상자가 열리며 치장품이 튀어나오고, 이름 · 설명 · 수집 수 · 버튼 두 개
 * ===================================================================== */
(function () {
  if (typeof costumeCheck !== 'function' || typeof COSTUME_BOXES === 'undefined') return;
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return c.toDataURL(); };
  const FRAME = cv(16, 16, R => { R(1, 0, 14, 16, '#120c18'); R(0, 1, 16, 14, '#120c18'); R(1, 1, 14, 14, '#ffd36a'); R(2, 2, 12, 12, '#c9a55c'); R(3, 3, 10, 10, '#fff6e2'); R(3, 3, 10, 1, '#ffffff'); R(3, 12, 10, 1, '#f0dcb4'); [[1, 1], [14, 1], [1, 14], [14, 14]].forEach(([x, y]) => R(x, y, 1, 1, '#120c18')); R(2, 2, 1, 1, '#fff3c0'); R(13, 2, 1, 1, '#fff3c0'); R(2, 13, 1, 1, '#a8803a'); R(13, 13, 1, 1, '#a8803a'); });
  const BTN = (f, hi, lo) => cv(12, 12, R => { R(1, 0, 10, 12, '#120c18'); R(0, 1, 12, 10, '#120c18'); R(1, 1, 10, 10, f); R(1, 1, 10, 1, hi); R(1, 1, 1, 9, hi); R(1, 10, 10, 1, lo); R(10, 2, 1, 9, lo); });
  const PINK = BTN('#ff7aa8', '#ffc4d8', '#b8366a'), PINKH = BTN('#ff94ba', '#ffd8e6', '#b8366a'), CREAM = BTN('#efe2c4', '#ffffff', '#a8906a'), CREAMH = BTN('#f8eed6', '#ffffff', '#a8906a');
  const st = document.createElement('style');
  st.textContent = `
  #cos-get { position: fixed; inset: 0; z-index: 110; display: grid; place-items: center; background: rgba(12,6,20,0); transition: background .3s; font-family: 'Galmuri11', 'Pretendard', sans-serif; }
  #cos-get.on { background: rgba(12,6,20,.72); }
  #cos-get .cg-rays { position: absolute; left: 50%; top: 50%; width: 900px; height: 900px; margin: -450px 0 0 -450px; pointer-events: none; opacity: 0; transition: opacity .5s .1s;
    background: repeating-conic-gradient(from 0deg, rgba(255,214,120,.22) 0 9deg, transparent 9deg 22deg); -webkit-mask: radial-gradient(circle, #000 10%, transparent 62%); mask: radial-gradient(circle, #000 10%, transparent 62%); animation: cgSpin 18s linear infinite; }
  #cos-get.on .cg-rays { opacity: 1; }
  @keyframes cgSpin { to { transform: rotate(360deg); } }
  #cos-get .cg-card { position: relative; width: min(340px, calc(100vw - 36px)); box-sizing: border-box; padding: 54px 20px 18px; text-align: center; color: #3a2418;
    border: 20px solid transparent; border-image: url(${FRAME}) 5 fill / 20px / 0 stretch; image-rendering: pixelated; transform: scale(.6) translateY(30px); opacity: 0; transition: transform .45s cubic-bezier(.3,1.6,.5,1), opacity .25s; }
  #cos-get.on .cg-card { transform: none; opacity: 1; }
  #cos-get .cg-new { position: absolute; left: 50%; top: -34px; transform: translateX(-50%); padding: 5px 14px 4px; background: #e0284f; color: #fff; font: 400 12px/1 'Galmuri11', sans-serif; letter-spacing: .14em; white-space: nowrap;
    box-shadow: 0 0 0 2px #120c18, 3px 3px 0 2px rgba(18,12,24,.5); }
  #cos-get .cg-new::before, #cos-get .cg-new::after { content: ''; position: absolute; top: 4px; width: 10px; height: 100%; background: #9a1636; box-shadow: 0 0 0 2px #120c18; z-index: -1; }
  #cos-get .cg-new::before { left: -10px; } #cos-get .cg-new::after { right: -10px; }
  #cos-get .cg-art { position: absolute; left: 50%; top: -6px; width: 104px; height: 104px; margin-left: -52px; display: grid; place-items: center; animation: cgPop .6s .25s cubic-bezier(.3,1.8,.5,1) both; }
  #cos-get .cg-art::before { content: ''; position: absolute; inset: 6px; border-radius: 50%; background: radial-gradient(circle, #fff8d8 0 40%, rgba(255,214,120,.0) 72%); }
  #cos-get .cg-art .cos-prev { position: relative; width: 96px; height: 96px; display: grid; place-items: center; background: none !important; border: 0 !important; box-shadow: none !important; }
  #cos-get .cg-art .cos-prev img { max-width: 92px; max-height: 92px; image-rendering: pixelated; }
  #cos-get .cg-art .cos-big { font-size: 58px; line-height: 1; filter: drop-shadow(2px 3px 0 rgba(18,12,24,.35)); }
  @keyframes cgPop { 0% { transform: translateY(40px) scale(.2) rotate(-20deg); opacity: 0; } 100% { transform: none; opacity: 1; } }
  #cos-get .cg-k { margin-top: 44px; font: 400 11px/1 'Galmuri11', sans-serif; color: #b8366a; letter-spacing: .06em; }
  #cos-get h3 { margin: 6px 0 6px; font: 400 19px/1.3 'Galmuri11', sans-serif; color: #3a2418; }
  #cos-get h3 .cos-tag { vertical-align: 3px; margin-left: 6px; font-size: 10px; padding: 2px 6px; background: #ff7aa8; color: #fff; }
  #cos-get p { margin: 0 0 10px; font: 400 12px/1.6 'Galmuri11', sans-serif; color: #7a5a3a; }
  #cos-get .cg-cnt { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 14px; font: 400 11px/1 'Galmuri11', sans-serif; color: #8a6a4a; }
  #cos-get .cg-cnt i { display: block; width: 110px; height: 8px; background: #e8d6b0; box-shadow: 0 0 0 2px #3a2418; }
  #cos-get .cg-cnt i b { display: block; height: 100%; background: #ff7aa8; }
  #cos-get .cg-row { display: flex; gap: 10px; }
  #cos-get button { flex: 1; height: 44px; border: 12px solid transparent; border-image: url(${CREAM}) 4 fill / 12px / 0 stretch; image-rendering: pixelated; background: none; cursor: pointer;
    font: 400 13px/1 'Galmuri11', sans-serif; color: #3a2418; white-space: nowrap; display: flex; align-items: center; justify-content: center; }
  #cos-get button:hover { border-image-source: url(${CREAMH}); }
  #cos-get button.yes { border-image-source: url(${PINK}); color: #fff; text-shadow: 1px 1px 0 #8a1a46; } #cos-get button.yes:hover { border-image-source: url(${PINKH}); }
  #cos-get button:active { transform: translateY(1px); }
  #cos-get .cg-conf { position: absolute; width: 6px; height: 6px; pointer-events: none; animation: cgConf 1.4s ease-out forwards; }
  @keyframes cgConf { 0% { transform: translate(0, 0) rotate(0); opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) rotate(540deg); opacity: 0; } }
  `;
  document.head.appendChild(st);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function reveal(c, owned) {
    const old = document.getElementById('cos-get'); if (old) old.remove();
    const total = COSTUMES.length, type = COS_TYPE[c.type] || '치장';
    const yesT = c.type === 'hat' ? '바로 써 본다' : c.type === 'pet' ? '데리고 다닌다' : '바로 둘러 본다';
    const w = document.createElement('div'); w.id = 'cos-get';
    w.innerHTML = `<div class="cg-rays"></div><div class="cg-card" role="dialog" aria-modal="true"><span class="cg-new">NEW! 치장 획득</span>
      <div class="cg-art">${typeof cosPreviewHTML === 'function' ? cosPreviewHTML(c) : `<span class="cos-big">${esc(c.e)}</span>`}</div>
      <div class="cg-k">치장 상자 · ${esc(type)}</div>
      <h3>${esc(c.n)}${c.silly ? '<span class="cos-tag">이상한</span>' : ''}</h3>
      <p>${esc(c.d || '')}</p>
      <div class="cg-cnt"><i><b style="width:${Math.round(owned / total * 100)}%"></b></i><span>수집 ${owned} / ${total}</span></div>
      <div class="cg-row"><button type="button" class="no">가방에 넣어 둔다</button><button type="button" class="yes">${esc(yesT)}</button></div></div>`;
    document.body.appendChild(w);
    try { dlgOpen = true; } catch (e) {}
    const card = w.querySelector('.cg-card');
    const cols = ['#ff7aa8', '#ffd36a', '#7ae0ff', '#a8f07a', '#ffffff'];
    setTimeout(() => { for (let i = 0; i < 22; i++) { const d = document.createElement('i'); d.className = 'cg-conf'; const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 120; d.style.cssText = `left:50%;top:30px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r - 40}px;animation-delay:${Math.random() * .15}s`; card.appendChild(d); setTimeout(() => d.remove(), 1700); } }, 320);
    requestAnimationFrame(() => w.classList.add('on'));
    try { AudioSys.sfx('open'); setTimeout(() => { try { AudioSys.sfx('secret'); } catch (e) {} }, 300); } catch (e) {}
    const done = wear => {
      document.removeEventListener('keydown', key, true);
      w.classList.remove('on'); setTimeout(() => { w.remove(); try { dlgOpen = false; } catch (e) {} if (wear) { try { wearCostume(c.id); } catch (e) {} } }, 260);
      try { AudioSys.sfx(wear ? 'select' : 'close'); } catch (e) {}
    };
    const key = e => {
      if (e.key === 'Escape' || e.key === '1' && false) { e.preventDefault(); e.stopImmediatePropagation(); done(false); }
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); e.stopImmediatePropagation(); done(true); }
      else if (e.key === '1') { e.preventDefault(); e.stopImmediatePropagation(); done(false); }
      else if (e.key === '2') { e.preventDefault(); e.stopImmediatePropagation(); done(true); }
      else e.stopImmediatePropagation();
    };
    document.addEventListener('keydown', key, true);
    w.querySelector('.no').onclick = () => done(false);
    w.querySelector('.yes').onclick = () => done(true);
  }
  window.costumeCheck = costumeCheck = function () {
    if (!S || !MAP) return;
    const spots = boxSpots(MAP.id);
    for (const b of COSTUME_BOXES) {
      if (b.map !== MAP.id || (S.boxes && S.boxes[b.id])) continue;
      const p = spots[b.id]; if (!p || p[0] !== PLAYER.x || p[1] !== PLAYER.y) continue;
      S.boxes = S.boxes || {}; S.boxes[b.id] = true; wardrobe()[b.costume] = true; save();
      const c = COSTUME_BY[b.costume]; try { AudioSys.sfx('coin'); } catch (e) {} ach('dress1');
      if (COSTUMES.every(k => wardrobe()[k.id])) ach('dressAll');
      const owned = COSTUMES.filter(k => wardrobe()[k.id]).length;
      setTimeout(() => reveal(c, owned), 300);
      return;
    }
  };
  window.belestaCostumeGet = id => { const c = COSTUME_BY[id]; if (c) reveal(c, COSTUMES.filter(k => wardrobe()[k.id]).length); };
})();
