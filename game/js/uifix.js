/* =====================================================================
 *  작은 UI 손질
 *  1) 튜토리얼: 대화 · 컷씬 · 장면 전환이 끝난 뒤에만 뜬다 (첫 대화 도중에 끼어들지 않게)
 *  2) 벨폰 계산기(떠 있는 계산기): 위쪽 제목 줄을 끌어서 옮길 수 있다 · 옮긴 자리를 기억
 * ===================================================================== */
(function () {
  // ---- 1) 튜토리얼은 대화 · 컷씬 · 「한편…」 장면 · 이벤트가 다 끝난 뒤에 ----
  const busy = () => { try { return !!(dlgOpen || cutOpen || transitioning || window._elseOn || (typeof eventLocked === 'function' && eventLocked()) || document.querySelector('#elsewhere.on, #ui-confirm, #lb-ask, #cos-get, .sleep-fade')); } catch (e) { return false; } };
  if (typeof showTutorial === 'function') {
    const _st = showTutorial;
    let waiting = false;
    window.showTutorial = showTutorial = function (i) {
      const args = arguments, self = this;
      if ((i || 0) === 0 && !document.querySelector('#tut.open')) {
        if (waiting) return; waiting = true;
        let calm = 0; // 1초 넘게 조용할 때 연다
        const iv = setInterval(() => { calm = busy() ? 0 : calm + 1; if (calm < 4) return; clearInterval(iv); waiting = false; _st.apply(self, args); tutSame(false); }, 300);
        return;
      }
      const was = !!document.querySelector('#tut.open');
      const r = _st.apply(this, arguments); tutSame(was); return r;
    };
    // 모든 튜토리얼 창은 같은 크기 · 같은 배치 (첫 장에도 「이전」 자리를 비워 둔다)
    function tutSame(was) {
      const card = document.querySelector('#tut .tut-card'); if (card && was) card.classList.add('nopop'); // 장을 넘길 땐 창이 다시 튀어나오지 않게
      const nav = document.querySelector('#tut .tut-nav'); if (!nav || nav.querySelector('.tut-prev')) return;
      const ph = document.createElement('button'); ph.className = 'tut-prev tut-ph'; ph.tabIndex = -1; ph.setAttribute('aria-hidden', 'true'); ph.textContent = '◀ 이전';
      nav.insertBefore(ph, nav.querySelector('.tut-next'));
    }
    const ts = document.createElement('style');
    ts.textContent = `
      .tut-card.tut2 { height: min(390px, 100%); grid-template-rows: minmax(0, 1fr); }
      .tut-card.tut2.nopop { animation: none; }
      .tut2 .tut-ui { height: 100%; box-sizing: border-box; }
      .tut2 .tut-main { height: 100%; }
      .tut2 .tut-ui > * { max-width: 100%; box-sizing: border-box; }
      .tut2 .tut-nav .tut-ph { visibility: hidden; pointer-events: none; }
      .tut2 .tut-nav .tut-next { min-width: 96px; }
      @media (max-width: 640px) and (orientation: portrait) {
        .tut-card.tut2 { height: min(660px, 100%); grid-template-rows: 34vh minmax(0, 1fr); }
        .tut2 .tut-ui { height: 34vh; max-height: none; }
      }
      @media (max-height: 480px) { .tut-card.tut2 { height: 100%; } .tut2 .tut-nav .tut-next { min-width: 82px; } }`;
    document.head.appendChild(ts);
    // 튜토리얼이 떠 있는데 대화 · 장면이 끼어들면 잠깐 숨겼다가, 끝나면 다시 보여 준다
    let hidden = false;
    setInterval(() => {
      const t = document.getElementById('tut'); if (!t) return;
      if (!hidden && t.classList.contains('open') && busy()) { hidden = true; t.classList.remove('open'); window._tutOpen = false; }
      else if (hidden && !busy()) { hidden = false; t.classList.add('open'); window._tutOpen = true; }
    }, 250);
  }

  // ---- 2) 떠 있는 계산기 끌어 옮기기 ----
  const st = document.createElement('style');
  st.textContent = `
  #dlg-calc.cc-float .cc-h { cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none; }
  #dlg-calc.cc-float .cc-h::after { content: '⠿'; margin-left: auto; opacity: .45; font-size: 12px; padding: 0 4px; }
  #dlg-calc.cc-float.cc-drag { box-shadow: 0 16px 40px rgba(0,0,0,.65) !important; opacity: .96; }
  #dlg-calc.cc-float.cc-drag .cc-h { cursor: grabbing; }
  `;
  document.head.appendChild(st);
  let pos = null; try { pos = JSON.parse(localStorage.getItem('belesta_calc_pos') || 'null'); } catch (e) {}
  const PROPS = ['left', 'top', 'right', 'bottom'];
  const clamp = (el, x, y) => { const r = el.getBoundingClientRect(); return [Math.max(4, Math.min(innerWidth - Math.min(r.width, innerWidth) - 4, x)), Math.max(4, Math.min(innerHeight - 40, y))]; };
  function place(el, x, y) { [x, y] = clamp(el, x, y); el.style.setProperty('left', x + 'px', 'important'); el.style.setProperty('top', y + 'px', 'important'); el.style.setProperty('right', 'auto', 'important'); el.style.setProperty('bottom', 'auto', 'important'); return [x, y]; }
  function unplace(el) { PROPS.forEach(k => el.style.removeProperty(k)); }
  function hook(el) {
    if (el._dragHooked) return; el._dragHooked = true;
    new MutationObserver(() => {
      if (el.classList.contains('cc-float')) { if (pos && !el._placed) { el._placed = true; requestAnimationFrame(() => place(el, pos[0], pos[1])); } }
      else if (el._placed) { el._placed = false; unplace(el); }
    }).observe(el, { attributes: true, attributeFilter: ['class'] });
    el.addEventListener('pointerdown', e => {
      if (!el.classList.contains('cc-float')) return;
      const h = e.target.closest('.cc-h'); if (!h || e.target.closest('button')) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      el.classList.add('cc-drag');
      try { h.setPointerCapture(e.pointerId); } catch (er) {}
      const sx = e.clientX, sy = e.clientY; let moved = false;
      const mv = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; moved = true; el._placed = true; pos = place(el, ev.clientX - dx, ev.clientY - dy); };
      const up = () => { if (moved) { const stop = ce => { ce.stopPropagation(); ce.preventDefault(); }; el.addEventListener('click', stop, true); setTimeout(() => el.removeEventListener('click', stop, true), 0); } el.classList.remove('cc-drag'); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); if (moved) try { localStorage.setItem('belesta_calc_pos', JSON.stringify(pos)); } catch (er) {} };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    if (el.classList.contains('cc-float') && pos) { el._placed = true; place(el, pos[0], pos[1]); }
  }
  const find = () => { const el = document.getElementById('dlg-calc'); if (el) hook(el); };
  find(); new MutationObserver(find).observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', () => { const el = document.getElementById('dlg-calc'); if (el && el._placed && pos) pos = place(el, pos[0], pos[1]); });
})();

/* 3) 모바일: 「현재 위치」 글자(#lx-loc · #banner)가 떠 있는 동안 위쪽 UI 버튼을 잠깐 숨긴다 */
(function () {
  const st = document.createElement('style');
  st.textContent = `
  @media (max-width: 900px), (max-height: 560px) {
    #hud .topbar .icons, #hud .topbar .locbox, #hud .fs-goal, #hud .qtrack, #fs-btn { transition: opacity .35s ease; }
    body.loc-show #hud .topbar .icons, body.loc-show #hud .topbar .locbox, body.loc-show #hud .fs-goal, body.loc-show #hud .qtrack, body.loc-show #fs-btn { opacity: 0 !important; pointer-events: none !important; }
  }`;
  document.head.appendChild(st);
  let until = 0, t = null;
  const bump = ms => { until = Math.max(until, Date.now() + ms); document.body.classList.add('loc-show'); clearTimeout(t); const tick = () => { const lx = document.getElementById('lx-loc'); if (Date.now() < until || (lx && lx.classList.contains('on'))) { t = setTimeout(tick, 200); return; } document.body.classList.remove('loc-show'); }; t = setTimeout(tick, 200); };
  const watch = el => { if (!el || el._locW) return; el._locW = true; new MutationObserver(() => { if (el.classList.contains('on')) bump(el.id === 'banner' ? 2400 : 400); }).observe(el, { attributes: true, attributeFilter: ['class'] }); if (el.classList.contains('on') && el.id === 'lx-loc') bump(400); };
  const scan = () => { watch(document.getElementById('banner')); watch(document.getElementById('lx-loc')); };
  scan(); new MutationObserver(scan).observe(document.body, { childList: true });
})();

// ---- 휴대폰 조이스틱: 처음부터 왼쪽 아래 제자리에 (불러오는 동안 영역 크기가 0이라 위로 올라가 있던 문제) ----
(function () {
  const fix = () => {
    const z = document.getElementById('joyzone'), j = document.getElementById('joy'); if (!z || !j || j.classList.contains('on')) return;
    const w = z.offsetWidth, h = z.offsetHeight; if (!w || !h) return;
    j.style.left = Math.min(110, w * .5) + 'px'; j.style.top = (h - 110) + 'px';
  };
  const z = document.getElementById('joyzone');
  if (z && 'ResizeObserver' in window) new ResizeObserver(fix).observe(z);
  [0, 300, 1000, 2500, 5000].forEach(t => setTimeout(fix, t));
})();

// ---- 계단 표시: 바닥과 색이 비슷해 잘 안 보이던 계단 위에 깜빡이는 테두리와 통통 튀는 화살표 · 「올라가기 / 내려가기」 ----
(function () {
  if (typeof drawPuzzles !== 'function') return;
  const cache = {};
  const stairs = m => {
    if (cache[m.id]) return cache[m.id];
    const out = []; (m.g || []).forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '^' || row[x] === 'v') out.push([x, y, row[x] === '^']); });
    return (cache[m.id] = out);
  };
  function draw(ctx, t) {
    if (typeof MAP === 'undefined' || !MAP) return;
    stairs(MAP).forEach(([x, y, up]) => {
      const X = x * 16, Y = y * 16, k = .5 + .5 * Math.sin(t / 260);
      ctx.save();
      // 계단 자체를 또렷하게: 위로 갈수록 좁아지고 어두워지는 디딤판 (올라가기) · 어두운 구멍과 디딤판 (내려가기)
      ctx.fillStyle = '#2b1a24'; ctx.fillRect(X, Y, 16, 16);
      if (up) for (let i = 0; i < 4; i++) { const inset = i, yy = Y + 12 - i * 4; ctx.fillStyle = ['#e8c48a', '#cfa468', '#b0844e', '#8a6238'][i]; ctx.fillRect(X + 1 + inset, yy, 14 - inset * 2, 3); ctx.fillStyle = '#5a3b26'; ctx.fillRect(X + 1 + inset, yy + 3, 14 - inset * 2, 1); }
      else for (let i = 0; i < 4; i++) { const yy = Y + 1 + i * 4; ctx.fillStyle = ['#b0844e', '#8a6238', '#634528', '#3e2a1a'][i]; ctx.fillRect(X + 1 + i, yy, 14 - i * 2, 3); }
      ctx.strokeStyle = `rgba(255,216,77,${.55 + .45 * k})`; ctx.lineWidth = 1; ctx.strokeRect(X + .5, Y + .5, 15, 15);
      // 화살표 (계단 위에서 통통)
      const b = Math.round(Math.sin(t / 220) * 1.5), ax = X + 8, ay = Y - 5 + b;
      const tri = (c, o) => { ctx.fillStyle = c; for (let i = 0; i < 4 + o; i++) { const w = 2 * i + 1; ctx.fillRect(ax - i, up ? ay - 3 + i - o : ay + 1 - i + o, w, 1); } };
      tri('#2b1a24', 1); tri('#ffd84d', 0);
      // 이름표
      const lb = up ? '올라가기' : '내려가기';
      ctx.font = "bold 5px 'Galmuri11', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(lb).width + 4, ly = ay - 9;
      ctx.fillStyle = 'rgba(43,26,36,.85)'; ctx.fillRect(Math.round(ax - w / 2), ly - 3, Math.ceil(w), 7);
      ctx.fillStyle = '#ffd84d'; ctx.fillText(lb, ax, ly + .5);
      ctx.restore();
    });
  }
  const _dp = drawPuzzles;
  window.drawPuzzles = drawPuzzles = function (ctx, t) { const r = _dp.apply(this, arguments); try { draw(ctx, t); } catch (e) {} return r; };
})();

// ---- 휴대폰: 코인 팻말을 작게 줄여 전체화면 버튼 바로 아래로 · 왼쪽 진행도(길안내) 글씨 크게 ----
(function () {
  const mq = matchMedia('(max-width: 900px), (max-height: 520px)');
  const st = document.createElement('style');
  st.textContent = `
  #gold-m { position: fixed; z-index: 21; pointer-events: auto; display: none; }
  #gold-m.on { display: block; }
  #gold-m .goldbox { position: relative !important; left: auto !important; top: auto !important; transform: none !important; margin: 0 !important;
    height: 26px !important; min-width: 0 !important; width: auto !important; padding: 0 9px 0 28px !important; display: flex !important; align-items: center; justify-content: flex-end;
    font-size: 12.5px !important; line-height: 1 !important; color: #fff6dc !important; text-shadow: 1px 1px 0 #2b1a24;
    background: #6b4528 !important; border: 0 !important; border-radius: 0 !important; box-shadow: 0 0 0 2px #2b1a24, inset 2px 2px 0 #9a6a3e, inset -2px -2px 0 #4a2e1a !important; }
  #gold-m .goldbox > svg { display: none !important; }
  #gold-m .goldbox::before { content: '' !important; position: absolute !important; left: 4px !important; top: 50% !important; width: 20px !important; height: 20px !important; margin-top: -10px !important; background-size: 20px 20px !important; }
  #gold-m .goldbox::after { display: none !important; }
  body.loc-show #gold-m, body.get-on #gold-m { opacity: 0; pointer-events: none; transition: opacity .25s; }
  @media (max-width: 900px), (max-height: 520px) {
    #hud .locbox .hx-q { zoom: 1.22; }
  }`;
  document.head.appendChild(st);
  let home = null, wrap = null;
  function sync() {
    const g = document.querySelector('.goldbox'); if (!g) return;
    const fs = document.querySelector('#hud .topbar .icons .ib.ib-fs');
    const want = mq.matches && fs && fs.offsetParent !== null && document.body.dataset.hudv === 'wood';
    if (want) {
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'gold-m'; document.body.appendChild(wrap); }
      if (g.parentElement !== wrap) {
        const bi = getComputedStyle(g, '::before').backgroundImage;
        home = { p: g.parentElement, n: g.nextSibling };
        ['top', 'left', 'transform', 'position'].forEach(k => g.style.removeProperty(k));
        wrap.appendChild(g); if (bi && bi !== 'none') wrap.style.setProperty('--coin', bi);
        g.style.setProperty('--coin-img', bi);
      }
      const r = fs.getBoundingClientRect();
      wrap.style.top = Math.round(r.bottom + 12) + 'px'; wrap.style.right = Math.max(4, Math.round(innerWidth - r.right)) + 'px';
      wrap.classList.add('on');
    } else if (wrap && g.parentElement === wrap && home) {
      home.p.insertBefore(g, home.n && home.n.parentElement === home.p ? home.n : null); wrap.classList.remove('on');
    }
  }
  const cs = document.createElement('style'); cs.textContent = '#gold-m .goldbox::before { background-image: var(--coin) !important; background-repeat: no-repeat !important; background-position: center !important; }'; document.head.appendChild(cs);
  setInterval(sync, 400); addEventListener('resize', () => setTimeout(sync, 60)); setTimeout(sync, 300);
})();

// ---- 아이템 · 치장품을 얻는 동안 다른 UI 숨기기 ----
(function () {
  const st = document.createElement('style');
  st.textContent = `
  body.get-on #hud .topbar, body.get-on #joyzone, body.get-on .abtns, body.get-on .zoombox, body.get-on #fs-btn, body.get-on .side-btns, body.get-on #minimap-mini { opacity: 0 !important; pointer-events: none !important; transition: opacity .25s; }`;
  document.head.appendChild(st);
  setInterval(() => {
    const on = !!(document.querySelector('#iget-stack .iget:not(.out)') || document.getElementById('cos-get'));
    document.body.classList.toggle('get-on', on);
  }, 150);
})();

// ---- 휴대폰 오른쪽 아래 행동 버튼: 동그랗게 · 살짝 투명하게 ----
(function () {
  const st = document.createElement('style');
  st.textContent = `
  #hud .abtns .rb, #hud .abtns .rb::before, #hud .abtns .rb::after { border-radius: 50% !important; }
  #hud .abtns .rb { opacity: .72; box-shadow: 0 0 0 3px var(--dk-o, #120a16), 0 4px 0 3px rgba(0,0,0,.3), inset 0 3px 0 var(--dk-hl, #4d3c56), inset 0 -3px 0 var(--dk-sh, #0b070e) !important; }
  #hud .abtns .rb:active, #hud .abtns .rb.pulse { opacity: .95; }`;
  document.head.appendChild(st);
})();

// ---- 내 방(옷 갈아입기) · 선술집의 진검승부: 설정 버튼 하나만 왼쪽 위에 ----
(function () {
  const st = document.createElement('style');
  st.textContent = `
  html.lx-room:not(.lx-album) #hud .topbar { display: block !important; position: fixed !important; left: calc(10px + env(safe-area-inset-left)) !important; top: calc(10px + env(safe-area-inset-top)) !important; right: auto !important; width: auto !important; height: auto !important; padding: 0 !important; background: none !important; pointer-events: none; }
  html.lx-room:not(.lx-album) #hud .topbar > *:not(.icons) { display: none !important; }
  html.lx-room:not(.lx-album) #hud .topbar .icons { display: flex !important; position: static !important; margin: 0 !important; zoom: 1 !important; transform: none !important; pointer-events: auto; }
  html.lx-room:not(.lx-album) #hud .topbar .icons > *:not([data-panel="settings"]) { display: none !important; }
  html.lx-room #gold-m { display: none !important; }
  html.lx-room:not(.lx-album):has(.rm-exit) #hud .topbar { top: calc(58px + env(safe-area-inset-top)) !important; }
  /* 창 안에서는 로비 · 캐릭터 바꾸기 · 진행도 초기화를 숨긴다 (창 속에 로비가 또 열리지 않게) */
  html.lx-room .set-acts .sa-2, html.lx-room .set-acts .sa-foot { display: none !important; }`;
  document.head.appendChild(st);
})();
