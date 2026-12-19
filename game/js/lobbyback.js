/* =====================================================================
 *  🏠 로비로 돌아가기
 *  - 상단 버튼 줄, 「전체」 팻말 왼쪽에 도트 「로비」 팻말
 *  - 누르면 나무 액자 같은 확인 창 「로비로 돌아가시겠습니까?」
 *  - 돌아갈 때: 카메라가 내 캐릭터로 다가가며 원이 닫히고 → 로비에서는 같은 원이
 *    로비 캐릭터를 중심으로 열린다 (sessionStorage hub_back → game/index.html)
 * ===================================================================== */
(function () {
  const P = new URLSearchParams(location.search);
  const inFrame = (() => { try { return window.parent !== window; } catch (e) { return true; } })();
  if (inFrame || P.has('room') || P.has('album') || P.has('quiz') || P.has('select')) return;

  // ---- 도트 그림 (24×24 집) ----
  function houseGlyph() {
    const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const O = '#120c18';
    // 지붕 (계단식 삼각형)
    for (let i = 0; i < 8; i++) { R(11 - i, 3 + i, 2 + i * 2, 1, i === 0 ? '#ffe08a' : '#e0604a'); }
    for (let i = 0; i < 8; i++) { R(11 - i - 1, 3 + i, 1, 1, O); R(12 + i + 1, 3 + i, 1, 1, O); }
    R(11, 2, 2, 1, O); R(3, 11, 18, 1, '#a83a2a');
    // 벽
    R(5, 12, 14, 8, '#fff3d8'); R(5, 12, 14, 1, '#e8d6b0');
    R(4, 11, 1, 10, O); R(19, 11, 1, 10, O); R(4, 20, 16, 1, O);
    // 문
    R(10, 14, 4, 6, '#9a6232'); R(10, 14, 4, 1, '#c88a4a'); R(13, 17, 1, 1, '#ffe08a'); R(9, 14, 1, 6, O); R(14, 14, 1, 6, O); R(9, 13, 6, 1, O);
    // 창문
    R(6, 14, 3, 3, '#7ac0ff'); R(6, 14, 1, 1, '#ffffff'); R(15, 14, 3, 3, '#7ac0ff'); R(15, 14, 1, 1, '#ffffff');
    // 굴뚝 · 연기
    R(16, 4, 2, 4, '#7a4a26'); R(15, 3, 4, 1, O); R(17, 1, 1, 1, '#e8e0d0'); R(18, 0, 1, 1, '#c8c0b8');
    return c.toDataURL();
  }
  // 9칸 나무 액자 (16×16, 조각 5px)
  function frame() {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    R(1, 0, 14, 16, '#120c18'); R(0, 1, 16, 14, '#120c18'); R(1, 1, 14, 14, '#6a4022'); R(2, 2, 12, 12, '#9a6232');
    R(2, 2, 12, 1, '#c88a4a'); R(2, 2, 1, 12, '#b07840'); R(2, 13, 12, 1, '#5a3418'); R(13, 2, 1, 12, '#5a3418');
    R(4, 4, 8, 8, '#fff3d8'); R(4, 4, 8, 1, '#e8d6b0'); R(3, 3, 10, 1, '#3a2418'); R(3, 12, 10, 1, '#3a2418'); R(3, 3, 1, 10, '#3a2418'); R(12, 3, 1, 10, '#3a2418');
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => R(x, y, 1, 1, '#ffe08a'));
    return c.toDataURL();
  }
  // 도트 버튼 (12×12, 조각 4px)
  function btn(face, hi, lo) {
    const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d');
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    R(1, 0, 10, 12, '#120c18'); R(0, 1, 12, 10, '#120c18'); R(1, 1, 10, 10, face); R(1, 1, 10, 1, hi); R(1, 1, 1, 9, hi); R(1, 10, 10, 1, lo); R(10, 2, 1, 9, lo);
    return c.toDataURL();
  }
  const V = { house: houseGlyph(), frame: frame(), gold: btn('#f0c454', '#fff0a8', '#a87a2a'), goldH: btn('#ffd56e', '#fff6c8', '#b8862e'), wood: btn('#9a6232', '#c88a4a', '#5a3418'), woodH: btn('#a86e3a', '#d89a5a', '#5a3418') };

  const st = document.createElement('style');
  st.textContent = `
  #hud .topbar .icons > .ib.ib-lobby { order: 8; }
  #hud .topbar .icons .ib.ib-lobby > i { --glyph: url(${V.house}); display: grid !important; place-items: center; }
  body[data-hudv="wood"] #hud .topbar .icons .ib.ib-lobby { width: 62px !important; padding-top: 0 !important; }
  @media (max-width: 760px), (max-height: 480px) { body[data-hudv="wood"] #hud .topbar .icons .ib.ib-lobby { width: 50px !important; } }
  @media (max-width: 560px) { body[data-hudv="wood"] #hud .topbar .icons .ib.ib-lobby { width: 47px !important; } }

  #lb-ask { position: fixed; inset: 0; z-index: 120; display: grid; place-items: center; background: rgba(10,6,16,0); transition: background .22s; font-family: 'Galmuri11', 'Pretendard', sans-serif; }
  #lb-ask.on { background: rgba(10,6,16,.62); }
  #lb-ask .lb-card { position: relative; width: min(390px, calc(100vw - 40px)); box-sizing: border-box; padding: 26px 22px 20px; text-align: center; color: #3a2418;
    border: 20px solid transparent; border-image: url(${V.frame}) 5 fill / 20px / 0 stretch; image-rendering: pixelated;
    transform: translateY(14px) scale(.94); opacity: 0; transition: transform .26s cubic-bezier(.3,1.5,.5,1), opacity .2s; }
  #lb-ask.on .lb-card { transform: none; opacity: 1; }
  #lb-ask .lb-ic { position: absolute; left: 50%; top: -52px; width: 56px; height: 56px; margin-left: -28px; background: url(${V.frame}) center / 56px 56px no-repeat; image-rendering: pixelated; display: grid; place-items: center; }
  #lb-ask .lb-ic i { width: 36px; height: 36px; background: url(${V.house}) center / 36px 36px no-repeat; image-rendering: pixelated; animation: lbBob 1.2s steps(2) infinite; }
  @keyframes lbBob { 50% { transform: translateY(-2px); } }
  #lb-ask h3 { margin: 6px 0 8px; font: 400 17px/1.4 'Galmuri11', sans-serif; color: #3a2418; letter-spacing: .01em; }
  #lb-ask p { margin: 0 0 16px; font: 400 12px/1.6 'Galmuri11', sans-serif; color: #7a5a3a; white-space: pre-line; }
  #lb-ask .lb-row { display: flex; gap: 10px; justify-content: center; }
  #lb-ask button { flex: 1; height: 42px; padding: 0 10px; border: 12px solid transparent; border-image: url(${V.wood}) 4 fill / 12px / 0 stretch; image-rendering: pixelated; background: none;
    font: 400 13px/1 'Galmuri11', sans-serif; color: #fff3d8; cursor: pointer; white-space: nowrap; display: flex; align-items: center; justify-content: center;
    text-shadow: 1px 0 0 #3a2418, -1px 0 0 #3a2418, 0 1px 0 #3a2418, 0 -1px 0 #3a2418; }
  #lb-ask button:hover { border-image-source: url(${V.woodH}); }
  #lb-ask button.yes { border-image-source: url(${V.gold}); color: #3a2410; text-shadow: none; }
  #lb-ask button.yes:hover { border-image-source: url(${V.goldH}); }
  #lb-ask button:active { transform: translateY(1px); }
  #lb-ask button.sel { outline: 2px dashed rgba(58,36,24,.55); outline-offset: 2px; }
  #lb-ask kbd { font: inherit; opacity: .6; margin-left: 6px; font-size: 10px; }
  #lb-iris { position: fixed; inset: 0; z-index: 130; pointer-events: all; }
  `;
  document.head.appendChild(st);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tap = n => { try { AudioSys.sfx(n); } catch (e) {} };

  function ask() {
    if (document.getElementById('lb-ask') || leaving) return;
    let place = ''; try { place = MAP && MAP.name; } catch (e) {}
    const w = document.createElement('div'); w.id = 'lb-ask';
    w.innerHTML = `<div class="lb-card" role="dialog" aria-modal="true"><div class="lb-ic"><i></i></div>
      <h3>로비로 돌아가시겠습니까?</h3>
      <p>지금까지의 모험은 자동으로 저장돼요.${place ? `\n다음엔 「${esc(place)}」에서 이어서 시작해요.` : ''}</p>
      <div class="lb-row"><button type="button" class="no">계속 모험하기</button><button type="button" class="yes sel">로비로 돌아가기</button></div></div>`;
    document.body.appendChild(w); tap('open');
    requestAnimationFrame(() => w.classList.add('on'));
    const close = v => {
      document.removeEventListener('keydown', key, true); w.classList.remove('on'); setTimeout(() => w.remove(), 220);
      if (v) { tap('select'); goLobby(); } else tap('close');
    };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(false); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); close(!w.querySelector('.no.sel')); }
      else if (/^(ArrowLeft|ArrowRight|a|d|A|D|Tab)$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); w.querySelectorAll('button').forEach(b => b.classList.toggle('sel')); tap('blip'); }
      else { e.stopImmediatePropagation(); }
    };
    document.addEventListener('keydown', key, true);
    w.querySelector('.no').onclick = () => close(false);
    w.querySelector('.yes').onclick = () => close(true);
    w.addEventListener('pointerdown', e => { if (e.target === w) close(false); });
  }

  // ---- 게임 → 로비: 카메라가 캐릭터로 다가가고, 캐릭터를 중심으로 원이 닫힌다 ----
  let leaving = false;
  function goLobby() {
    if (leaving) return; leaving = true;
    try { if (typeof save === 'function') save(); } catch (e) {}
    try { sessionStorage.setItem('hub_back', '1'); } catch (e) {}
    let keepVol = () => {};
    const go = () => { try { keepVol(); window.onbeforeunload = null; } catch (e) {} location.href = './index.html'; };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
    try { if (typeof closePanel === 'function') closePanel(); } catch (e) {}
    // 배경음악을 천천히 줄인다 (저장된 음량은 그대로 둔다)
    let v0 = null; try { v0 = AudioSys.vol.music; const t0 = performance.now(); const fi = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 900); try { AudioSys.setMusic(v0 * (1 - k)); } catch (e) {} if (k >= 1) clearInterval(fi); }, 40); } catch (e) {}
    keepVol = () => { if (v0 == null) return; try { AudioSys.vol.music = v0; localStorage.setItem('belesta_audio', JSON.stringify(AudioSys.vol)); } catch (e) {} };
    try { cam.target = Math.min((cam.zoom || 3) * 1.7, 9); } catch (e) {}
    const ov = document.createElement('div'); ov.id = 'lb-iris'; document.body.appendChild(ov);
    const cv = document.getElementById('game') || document.querySelector('canvas');
    const R0 = Math.hypot(innerWidth, innerHeight), t0 = performance.now(), D = 1050;
    const tick = now => {
      const k = Math.min(1, (now - t0) / D), e = k < .25 ? 0 : (k - .25) / .75, s = e * e * (3 - 2 * e);
      let x = innerWidth / 2, y = innerHeight / 2;
      try { const r = cv.getBoundingClientRect(); x = r.left + (PLAYER.px + 8 - cam.x) * cam.zoom; y = r.top + (PLAYER.py + 4 - cam.y) * cam.zoom; } catch (er) {}
      const R = Math.max(0, R0 * (1 - s));
      ov.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.max(0, R - 1)}px, #000 ${R}px)`;
      if (k < 1) requestAnimationFrame(tick); else setTimeout(go, 120);
    };
    requestAnimationFrame(tick);
  }
  // 게임 화면을 떠나면(어떤 길로든) 다음 로비 음악은 처음부터
  addEventListener('pagehide', () => { try { sessionStorage.setItem('hub_fresh', '1'); } catch (e) {} });
  window.belestaGoLobby = goLobby; window.belestaAskLobby = ask;
  addEventListener('pageshow', e => { if (e.persisted) { leaving = false; const o = document.getElementById('lb-iris'); if (o) o.remove(); } });

  // ---- 팻말 버튼 붙이기 (HUD가 만들어진 뒤) ----
  function mount() {
    const row = document.querySelector('#hud .topbar .icons'); if (!row) return false;
    if (row.querySelector('.ib-lobby')) return true;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ib ib-lobby'; b.title = '로비로 돌아가기'; b.setAttribute('aria-label', '로비로 돌아가기');
    b.innerHTML = '<i></i><span class="ib-l">로비</span>';
    b.addEventListener('click', e => { e.stopPropagation(); tap('tap'); ask(); });
    const fs = row.querySelector('.ib-fs'); if (fs) row.insertBefore(b, fs); else row.appendChild(b);
    return true;
  }
  let n = 0; const iv = setInterval(() => { if ((mount() && document.querySelector('#hud .topbar .icons .ib-fs')) || ++n > 80) clearInterval(iv); }, 250);

  // 설정 창의 「로비로」 버튼도 같은 연출로
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#set-hub'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); goLobby();
  }, true);
})();
