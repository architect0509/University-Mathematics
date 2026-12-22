/* =========================================================================
 * 벨레스타 연대기 — 로비 연결 (launch.js)
 *  로비(game/index.html)에서 넘어올 때 주소 뒤에 붙는 값을 읽는다.
 *   ?play=stat|normal&ch=1  → 타이틀을 건너뛰고 바로 시작
 *   ?room=1                 → 「내 방」: 따로 떨어진 중세풍 방(myroom.js). 옷장 · 「옷 갈아입기」로만 옷을 바꾼다
 *
 *  한 캐릭터 = 한 슬롯. 모드마다 진행도를 따로 저장한다.
 *   확통 모드 : belesta_save_v1(_sN)        (예전 저장 그대로)
 *   일반 모드 : belesta_save_v1(_sN)_n
 *   캐릭터 공통: belesta_char_N  { name, design, equip, wardrobe } — 이름 · 외모 · 치장품은 두 모드가 같이 쓴다
 *  로비가 읽는 정보
 *   hub_prog   : { 슬롯: { stat: {...}, normal: {...} } } 모드별 진행도 요약
 *   hub_face_N : 캐릭터 도트 (앞모습 3프레임)
 *   hub_achdefs: 게임 안의 업적 목록 · hub_meta: { lessons: 표지판 전체 수 }
 * ========================================================================= */
'use strict';
(function () {
  const P = new URLSearchParams(location.search);
  const PLAY = ['stat', 'normal'].includes(P.get('play')) ? P.get('play') : null;
  const CH = +(P.get('ch') || 1);
  const ALBUM = (P.get('album') || '').split(',').filter(Boolean); // 로비 「회상 앨범」에서 다시 보기 (쉼표로 여러 장면 → 몰아보기)
  const QUIZ = P.has('quiz'); // 로비 「선술집의 진검승부」
  const ROOM = P.has('room') || ALBUM.length > 0 || QUIZ;
  if (ROOM) window._noPhone = true; // 내 방 · 진검승부 · 회상: 벨스타그램 DM · 게시글 · 알림이 오지 않게
  const IN_FRAME = (() => { try { return window.parent !== window; } catch (e) { return true; } })();
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
    json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  };
  const SHARED = ['design', 'equip', 'wardrobe'];
  const modeKey = (i, m) => slotKey(i) + (m === 'normal' ? '_n' : '');
  const charKey = i => 'belesta_char_' + i;
  const readSave = k => { const s = LS.json(k); return s && s.v === 1 ? s : null; };
  const modeSave = (i, m) => readSave(modeKey(i, m));
  window.belestaModeKey = modeKey;
  // 캐릭터 지우기 (타이틀의 「캐릭터 삭제」): 두 모드 진행도와 공통 정보를 함께
  window.belestaDeleteChar = i => { ['stat', 'normal'].forEach(m => { LS.del(modeKey(i, m)); LS.del(modeKey(i, m) + '_cp'); }); LS.del(charKey(i)); LS.del('hub_face_' + i); const all = LS.json('hub_prog'); if (all) { delete all[i]; LS.set('hub_prog', JSON.stringify(all)); } };
  function writeChar(i, st) { const c = { name: st.name || '모험가', at: Date.now() }; SHARED.forEach(k => { if (st[k]) c[k] = st[k]; }); LS.set(charKey(i), JSON.stringify(c)); }
  const charOf = i => LS.json(charKey(i));
  const hasChar = i => !!(charOf(i) || modeSave(i, 'stat') || modeSave(i, 'normal'));

  // ---- 예전 저장 옮기기: 일반 모드였던 슬롯은 _n 으로, 캐릭터 공통 정보 만들기
  for (let i = 0; i < SLOT_N; i++) {
    const s = readSave(slotKey(i));
    if (s && s.mode === 'normal' && !modeSave(i, 'normal')) { LS.set(modeKey(i, 'normal'), JSON.stringify(s)); LS.del(slotKey(i)); }
    if (!charOf(i)) { const any = readSave(slotKey(i)) || modeSave(i, 'normal'); if (any) writeChar(i, any); }
  }

  // 타이틀의 캐릭터 카드: 확통 저장이 없으면 일반 모드 저장으로 보여 준다
  if (typeof loadSlot === 'function') { const _ls = loadSlot; window.loadSlot = loadSlot = function (i) {
    const s = _ls(i) || modeSave(i, 'normal'); if (s) return s;
    // 선택 화면에서 막 만든 캐릭터(아직 어느 모드도 시작 전): 카드에 보이도록 이름 · 외모만 담은 임시 판
    const c = charOf(i); if (!c) return null;
    const st = { v: 1, _charOnly: true, name: c.name || '모험가', savedAt: c.at || 0, time: 0, read: {} }; SHARED.forEach(k => { if (c[k]) st[k] = c[k]; }); return st;
  }; }
  // 어떤 길로 시작하든 그 모드의 칸에 저장되게
  if (typeof startGame === 'function') {
    const _sg = startGame;
    window.startGame = startGame = function (state, fresh) {
      if (state) {
        state.mode = state.mode || 'stat'; SAVE_KEY = modeKey(CUR_SLOT, state.mode);
        const c = charOf(CUR_SLOT);
        if (c && fresh && PLAY) { SHARED.forEach(k => { if (c[k] && !state[k]) state[k] = c[k]; }); if (c.name && (!state.name || state.name === '모험가')) state.name = c.name; }
      }
      return _sg.apply(this, arguments);
    };
  }
  if (PLAY) LS.set('belesta_mode', PLAY);
  // 내 방(옷 갈아입기): 처음부터 배경음악을 틀지 않는다 (효과음만)
  if (ROOM && !QUIZ) { try { AudioSys.play = function () {}; } catch (e) {} }
  if (PLAY || ROOM) {
    document.documentElement.classList.add(ROOM ? 'lx-room' : 'lx-quick'); if (ALBUM.length) document.documentElement.classList.add('lx-album'); if (QUIZ) document.documentElement.classList.add('lx-pub');
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  if (typeof newState === 'function') {
    const _ns = newState;
    window.newState = newState = function () { const st = _ns.apply(this, arguments); if (PLAY) st.mode = PLAY; st.chapter = 1; return st; };
  }

  // ---- 로비에 보여 줄 정보
  function progOf(st) {
    const m = typeof slotSummary === 'function' ? slotSummary(st) : { pct: 0, place: '' };
    const gc = typeof gameClock === 'function' ? gameClock(st.time || 0) : null;
    return { pct: m.pct || 0, mq: m.mq || '', mqStep: m.mqStep || '', place: m.place || '', signs: Object.keys(st.read || {}).length, solved: Object.keys(st.solvedQ || {}).length,
      gold: st.gold || 0, day: gc ? gc.ord : 1, ach: Object.keys(st.ach || {}).length, at: st.savedAt || Date.now() };
  }
  let faceKey = '';
  function writeFace(i) {
    try { const look = playerLook(), k = JSON.stringify(look); if (k === faceKey || typeof spriteURL !== 'function') return; faceKey = k; LS.set('hub_face_' + i, JSON.stringify([0, 1, 2].map(f => spriteURL(look, 0, f, 0, 192)))); } catch (e) {}
  }
  function writeProfile() {
    if (typeof S === 'undefined' || !S || !S.v) return;
    if (!ROOM && typeof titleMode !== 'undefined' && titleMode) return;
    try {
      const i = CUR_SLOT, mode = S.mode || 'stat';
      writeChar(i, S);
      if (!ROOM) { const all = LS.json('hub_prog') || {}; all[i] = all[i] || {}; all[i][mode] = progOf(S); LS.set('hub_prog', JSON.stringify(all)); }
      writeFace(i);
    } catch (e) { console.warn('[launch] profile', e); }
  }
  function writeMeta() {
    try { if (typeof ACHS !== 'undefined') LS.set('hub_achdefs', JSON.stringify(ACHS)); } catch (e) {}
    try { // 회상 앨범 목록 (로비 「회상 앨범」 창이 읽는다) — 챕터 1
      if (window.ELSEWHERE_SCENES) { const M = window.ELSEWHERE_META || {}; LS.set('hub_albumdefs', JSON.stringify({ 1: window.ELSEWHERE_SCENES.map(sc => { const m = M[sc.id] || []; return { id: sc.id, cap: sc.cap, past: !!sc.past, when: m[0] || '', where: m[1] || '', sum: m[2] || '', cast: (sc.cast || []).map(c => (typeof NPCS !== 'undefined' && NPCS[c[0]] && NPCS[c[0]].n) || '') }; }) })); }
    } catch (e) {}
    try { if (typeof LESSONS !== 'undefined') LS.set('hub_meta', JSON.stringify({ lessons: Object.keys(LESSONS).length, mainq: (typeof MAIN_QS !== 'undefined' ? MAIN_QS : []).filter(id => QUESTS[id]).map(id => ({ id, t: QUESTS[id].t, steps: QUESTS[id].steps })) })); } catch (e) {}
  }
  if (typeof save === 'function') {
    const _sv = save;
    window.save = save = function () {
      if (ROOM) return roomSave();
      const r = _sv.apply(this, arguments); clearTimeout(writeProfile._t); writeProfile._t = setTimeout(writeProfile, 400);
      try { checkpoint(); } catch (e) {}
      return r;
    };
  }
  // ---- 이전 지점(체크포인트): 메인 퀘스트의 새 단계에 들어설 때마다 그 순간의 저장을 따로 남긴다
  //   로비 진행도 카드의 「이전 지점부터」 창에서 골라 그 지점부터 다시 시작할 수 있다 (키: 모드 저장 키 + '_cp')
  const CP_MAX = 14, MAINS = ['main', 'main2', 'main3', 'main4'];
  function milestone(st) {
    if (!st || !st.quests || typeof QUESTS === 'undefined') return null;
    let last = null;
    MAINS.forEach(id => { const q = st.quests[id]; if (q && QUESTS[id]) last = { id, q }; });
    if (!last) return { k: 'start', label: '모험의 시작', sub: '첫날 아침' };
    const Q = QUESTS[last.id], n = Q.steps.length;
    if (last.q.done) return { k: last.id + ':done', label: Q.t + ' · 완료', sub: '다음 이야기를 기다리는 중' };
    const st2 = Math.min(last.q.step, n - 1);
    return { k: last.id + ':' + last.q.step, label: Q.t, sub: `${st2 + 1}/${n} · ${Q.steps[st2]}` };
  }
  function checkpoint() {
    if (ROOM || typeof S === 'undefined' || !S || !S.v || (typeof titleMode !== 'undefined' && titleMode)) return;
    const ms = milestone(S); if (!ms) return;
    const key = modeKey(CUR_SLOT, S.mode || 'stat') + '_cp';
    let list = LS.json(key) || [];
    if (list.some(c => c.k === ms.k)) return;
    const gc = typeof gameClock === 'function' ? gameClock(S.time || 0) : null;
    const data = LS.get(SAVE_KEY); if (!data) return;
    list.push({ k: ms.k, label: ms.label, sub: ms.sub, day: gc ? gc.ord : 1, place: (MAPS[S.map] && MAPS[S.map].name) || '', at: Date.now(), s: data });
    const keepFirst = l => l.length > CP_MAX ? [l[0]].concat(l.slice(l.length - CP_MAX + 1)) : l;
    list = keepFirst(list);
    for (let tries = 0; tries < 6; tries++) {
      try { localStorage.setItem(key, JSON.stringify(list)); return; } catch (e) { if (list.length <= 1) return; list.splice(1, 1); }
    }
  }
  window.belestaCheckpoint = checkpoint;
  // ---- 엔딩 시간 되돌리기: 예전 엔딩은 312년 3월 1일(약 1년 뒤)로 시간을 건너뛰었다.
  //   이미 건너뛴 저장은 마지막 장 체크포인트의 날짜 + 1일 아침으로 한 번만 되돌린다.
  const endFixIv = setInterval(function endTimeFix() {
    try {
      if (ROOM) { clearInterval(endFixIv); return; }
      if (typeof S === 'undefined' || !S || !S.flags || !S.v || (typeof titleMode !== 'undefined' && titleMode) || typeof MAP === 'undefined' || !MAP) return;
      if (!S.flags.true_end || S.flags.end_tfix) return;
      S.flags.end_tfix = 1;
      const M = typeof GAME_MONTH_DAYS !== 'undefined' ? GAME_MONTH_DAYS : 30, n = gameClock(S.time).n;
      if (n < 12 * M - 1) { save(); return; }
      const list = LS.json(modeKey(CUR_SLOT, S.mode || 'stat') + '_cp') || [];
      const days = list.filter(c => /^main4:/.test(c.k) && c.day && c.day < 12 * M - 1).map(c => c.day);
      if (!days.length) { save(); return; }
      const back = Math.max.apply(null, days);       // ord = n+1 → 엔딩 다음 날 아침의 n
      S.time = back * DAY + Math.round(DAY * .38);
      S.flags.end_day = back; save();
      try { if (typeof syncHUD === 'function') syncHUD(); } catch (e) {}
      try { toast(`🕰 엔딩 뒤 시간이 건너뛰던 문제를 고쳐, DAY ${back + 1}로 되돌렸어요`); } catch (e) {}
    } catch (e) { console.warn('[endTimeFix]', e); }
  }, 3000);
  addEventListener('pagehide', writeProfile);
  document.addEventListener('visibilitychange', () => { if (document.hidden) writeProfile(); });

  // ---- 로딩이 끝나 타이틀이 뜨면
  function whenReady(fn) {
    const t0 = Date.now();
    const iv = setInterval(() => {
      const ld = document.getElementById('loading');
      if ((ld && ld.classList.contains('done') && typeof S !== 'undefined' && S) || Date.now() - t0 > 60000) { clearInterval(iv); setTimeout(fn, 60); }
    }, 80);
  }
  whenReady(() => {
    writeMeta();
    if (QUIZ) return openPub();
    if (ALBUM.length) { openRoom(); return playAlbum(); }
    if (ROOM) return openRoom();
    if (PLAY) return quickStart();
  });

  // ---- 바로 시작: 지금 캐릭터(마지막으로 고른 슬롯)의 그 모드 진행도로
  function quickStart() {
    if (CH !== 1) { toast('챕터 2는 아직 준비 중이에요'); document.documentElement.classList.remove('lx-quick'); return; }
    const unlockAudio = () => { try { AudioSys.resume(); } catch (e) {} };
    addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
    addEventListener('keydown', unlockAudio, { once: true, capture: true });
    unlockAudio();
    let i = hasChar(CUR_SLOT) ? CUR_SLOT : null;
    if (i == null) for (let k = 0; k <= SLOT_N; k++) if (!hasChar(k)) { i = k; break; }
    if (i == null) {
      document.documentElement.classList.remove('lx-quick');
      const T = document.getElementById('title'); if (T) T.dataset.stage = 'select'; try { renderSlots(); } catch (e) {}
      toast('빈 슬롯이 없어요. 캐릭터를 골라 주세요');
      return;
    }
    useSlot(i);
    const saved = modeSave(i, PLAY);
    if (saved) startGame(saved, false);
    else {
      const c = charOf(i);
      if (c && c.design && typeof openDesigner === 'function') { // 이미 꾸민 캐릭터면 꾸미기 창을 건너뛴다
        const _od = openDesigner; window.openDesigner = openDesigner = function (cb) { window.openDesigner = openDesigner = _od; if (cb) setTimeout(cb, 50); };
      }
      startGame(newState((c && c.name) || LS.get('hub_name') || ''), true);
    }
    setTimeout(() => document.documentElement.classList.remove('lx-quick'), 300);
    setTimeout(writeProfile, 1500);
  }

  // ---- 내 방: 로비에서만 들어오는 따로 떨어진 중세풍 방 (myroom.js)
  //   상단 UI · 다른 상호작용 · 이벤트 없음. 옷장(E)이나 「옷 갈아입기」 버튼으로만 옷을 바꾼다.
  //   바꾼 외모 · 치장품은 캐릭터 공통 정보와 두 모드 저장에 같이 들어가고, 방 안에서 생긴 다른 변화는 저장하지 않는다.
  let roomSlot = null;
  function roomSave() {
    if (!S || roomSlot == null) return;
    const i = roomSlot;
    writeChar(i, S);
    ['stat', 'normal'].forEach(m => { const k = modeKey(i, m), o = readSave(k); if (!o) return; SHARED.forEach(f => { if (S[f]) o[f] = S[f]; }); if (S.name) o.name = S.name; LS.set(k, JSON.stringify(o)); });
    writeFace(i);
  }
  function roomClose() {
    try { roomSave(); } catch (e) {}
    try { if (IN_FRAME) { window.parent.postMessage({ hub: 'room-close' }, '*'); return; } } catch (e) {}
    location.href = './index.html';
  }
  function openRoom() {
    let i = hasChar(CUR_SLOT) ? CUR_SLOT : null;
    if (i == null) for (let k = 0; k < SLOT_N; k++) if (hasChar(k)) { i = k; break; }
    if (i == null) for (let k = 0; k <= SLOT_N; k++) if (!hasChar(k)) { i = k; break; }
    useSlot(i); roomSlot = i;
    const st = modeSave(i, 'stat') || modeSave(i, 'normal'), c = charOf(i);
    const base = st ? JSON.parse(JSON.stringify(st)) : newState((c && c.name) || LS.get('hub_name') || '');
    if (c) { SHARED.forEach(k => { if (c[k]) base[k] = c[k]; }); if (c.name) base.name = c.name; }
    if (!MAPS.myroom) { toast('내 방을 불러오지 못했어요'); return; }
    base.map = 'myroom'; base.x = 7; base.y = 6; base.dir = 0;
    // 방 안에서는 대화 · 컷씬 · 돌발 이벤트를 막는다
    const _ot = openTurn; // 내 방 가구 한 줄 대사만 이것으로 연다
    window.openTurn = openTurn = function (turn) { if (!turn || turn._myroom) return _ot.apply(this, arguments); };
    if (typeof playCut === 'function') window.playCut = playCut = function () {};
    if (typeof toast === 'function') { const _t = toast; window.toast = toast = function () { if (panelOpen || document.querySelector('#designer.open')) return _t.apply(this, arguments); }; }
    if (typeof interact === 'function') window.interact = interact = function () {
      if (panelOpen || dlgOpen) return;
      const [fx, fy] = frontTile();
      if (MYROOM_WARDROBE.has(fx + ',' + fy)) return openWardrobe();
      const t = typeof myroomTurn === 'function' && myroomTurn(fx, fy);
      if (t) { t._myroom = true; try { AudioSys.sfx('tap'); } catch (e) {} openTurn(t); }
    };
    try { AudioSys.play = function () {}; } catch (e) {} // 내 방(옷 갈아입기)에서는 배경음악 없음 (효과음만)
    startGame(base, false);
    try { myroomFx(); } catch (e) {}
    try { AudioSys.resume(); } catch (e) {}
    const ui = document.createElement('div'); ui.id = 'lx-rm';
    const exitBtn = IN_FRAME ? '' : '<button type="button" class="rm-exit" data-r="close" aria-label="로비로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg><span>로비로</span></button>';
    ui.innerHTML = `${exitBtn}
      <div class="rm-bar"><span class="rm-tip" id="rm-tip">옷장 앞에서 <kbd>E</kbd> 를 눌러도 옷을 갈아입어요</span><button type="button" class="rm-dress" data-r="dress"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 3 4 2-2 4-2-1v10H8V11l-2 1-2-4 4-2z"/></svg><span>옷 갈아입기</span></button></div>`;
    document.body.appendChild(ui);
    ui.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      try { AudioSys.resume(); AudioSys.sfx('tap'); } catch (er) {}
      if (b.dataset.r === 'close') roomClose(); else openWardrobe();
    });
    // 옷장 앞에 서면 안내가 밝아진다
    setInterval(() => { try { const [fx, fy] = frontTile(); ui.classList.toggle('near', MYROOM_WARDROBE.has(fx + ',' + fy)); ui.classList.toggle('busy', !!(panelOpen || dlgOpen || document.querySelector('#designer.open'))); } catch (e) {} }, 150);
    // 이동 · 상호작용 · Esc 말고 다른 단축키(퀘스트 · 지도 · 가방 …)는 막는다
    const OK = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'Shift', 'e', 'E', ' ', 'Enter']);
    addEventListener('keydown', e => {
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
      if (dlgOpen) return; // 대사창: 원래 키(닫기 · 선택지)를 그대로
      if (e.key === 'Escape') { if (panelOpen || document.querySelector('#designer.open')) return; e.stopImmediatePropagation(); e.preventDefault(); roomClose(); return; }
      if (panelOpen || document.querySelector('#designer.open')) return;
      if (!OK.has(e.key)) { e.stopImmediatePropagation(); }
    }, true);
    addEventListener('pagehide', () => { try { roomSave(); } catch (e) {} });
  }
  // ---- 선술집의 진검승부 (pub.js): 밖으로 못 나가는 선술집. 이것저것 조사할 수 있고, 다른 UI는 없다.
  //   고드릭 형 옆 빈 의자(PUB_SEAT)에 앉으면 컷씬 → 파트 고르기 → 별문제 대결
  function pubClose() {
    try { roomSave(); } catch (e) {}
    try { if (IN_FRAME) { window.parent.postMessage({ hub: 'quiz-close' }, '*'); return; } } catch (e) {}
    location.href = './index.html';
  }
  function openPub() {
    let i = hasChar(CUR_SLOT) ? CUR_SLOT : null;
    if (i == null) for (let k = 0; k < SLOT_N; k++) if (hasChar(k)) { i = k; break; }
    if (i == null) for (let k = 0; k <= SLOT_N; k++) if (!hasChar(k)) { i = k; break; }
    useSlot(i); roomSlot = i;
    const st = modeSave(i, 'stat') || modeSave(i, 'normal'), c = charOf(i);
    const base = st ? JSON.parse(JSON.stringify(st)) : newState((c && c.name) || LS.get('hub_name') || '');
    if (c) { SHARED.forEach(k => { if (c[k]) base[k] = c[k]; }); if (c.name) base.name = c.name; }
    const M = MAPS.pub; if (!M || !window.PUB_DUEL) { toast('선술집을 불러오지 못했어요'); return; }
    // 문을 막는다 (밖으로 나갈 수 없다)
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (M.g[y][x] === 'D') M.g[y][x] = '#';
    const SEAT = window.PUB_SEAT || [11, 9];
    base.map = 'pub'; base.x = 12; base.y = 11; base.dir = 3;
    try { base.time = Math.floor((base.time || 0) / DAY) * DAY + DAY * .66; } catch (e) {} // 진검승부는 언제나 밤 (밤 10시 무렵)
    let allow = false;
    const _ot = openTurn;
    window.openTurn = openTurn = function (turn) { if (!turn || allow || turn._pub) return _ot.apply(this, arguments); };
    if (typeof playCut === 'function') window.playCut = playCut = function () {};
    if (typeof toast === 'function') { const _t = toast; window.toast = toast = function () { if (panelOpen) return _t.apply(this, arguments); }; }
    let standUntil = 0;
    const sit = () => {
      if (PUB_DUEL.busy() || panelOpen || dlgOpen) return;
      try { PLAYER.x = SEAT[0]; PLAYER.y = SEAT[1]; PLAYER.px = SEAT[0] * TS; PLAYER.py = SEAT[1] * TS; PLAYER.dir = 3; PLAYER.moving = 0; } catch (e) {}
      try { clearHeld(); } catch (e) {}
      try { AudioSys.sfx('select'); } catch (e) {}
      PUB_DUEL.start({ onLeave: () => {
        try { PLAYER.x = SEAT[0]; PLAYER.y = SEAT[1] + 1; PLAYER.px = PLAYER.x * TS; PLAYER.py = PLAYER.y * TS; PLAYER.dir = 0; } catch (e) {}
        standUntil = Date.now() + 600;
        try { cam.target = targetZoom(); } catch (e) {}
      } });
    };
    if (typeof interact === 'function') { const _in = interact; window.interact = interact = function () {
      if (panelOpen || dlgOpen || PUB_DUEL.busy()) return;
      const [fx, fy] = frontTile();
      if (fx === SEAT[0] && fy === SEAT[1]) return sit();
      allow = true; try { return _in.apply(this, arguments); } finally { allow = false; }
    }; }
    // 의자 위로 걸어 올라가도 앉는다
    setInterval(() => { try { if (MAP && MAP.id === 'pub' && PLAYER.x === SEAT[0] && PLAYER.y === SEAT[1] && Date.now() > standUntil && !PUB_DUEL.busy() && !dlgOpen && !panelOpen) sit(); } catch (e) {} }, 150);
    window._pubDuel = true;
    startGame(base, false);
    try { AudioSys.resume(); } catch (e) {}
    const OK = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'Shift', 'e', 'E', ' ', 'Enter', 'z', 'Z']);
    addEventListener('keydown', e => {
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
      if (dlgOpen || PUB_DUEL.busy()) return;
      if (e.key === 'Escape') { if (panelOpen) return; e.stopImmediatePropagation(); e.preventDefault(); pubClose(); return; }
      if (panelOpen) return;
      if (!OK.has(e.key)) e.stopImmediatePropagation();
    }, true);
    addEventListener('pagehide', () => { try { roomSave(); } catch (e) {} });
  }
  // ---- 회상 앨범 다시 보기: 내 방을 뒤에 깔고(가려 둔다) 고른 장면을 차례로 튼다. 다 보면 로비 창을 닫는다
  function playAlbum() {
    const cov = document.createElement('div'); cov.id = 'lx-alb'; cov.innerHTML = '<b>회상 앨범</b><span id="lx-alb-n"></span>'; document.body.appendChild(cov);
    let k = -1;
    const fin = () => { try { if (IN_FRAME) { window.parent.postMessage({ hub: 'album-close' }, '*'); return; } } catch (e) {} location.href = './index.html'; };
    const next = () => {
      k++;
      if (k >= ALBUM.length) {
        if (ALBUM.length > 1) return setTimeout(fin, 500);
        // 단일 보기: 끝나면 「다시 보기」 · 「닫기」
        const end = document.createElement('div'); end.className = 'alb-end';
        end.innerHTML = '<p>장면이 끝났어요</p><div><button type="button" class="again"><svg class="no-pxe" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>다시 보기</button><button type="button" class="close">닫기</button></div>';
        cov.appendChild(end);
        const again = () => { end.remove(); k = -1; next(); };
        end.querySelector('.again').onclick = again; end.querySelector('.close').onclick = fin;
        const kd = e => { if (!document.body.contains(end)) { removeEventListener('keydown', kd, true); return; } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); removeEventListener('keydown', kd, true); again(); } else if (e.key === 'Escape') { e.preventDefault(); removeEventListener('keydown', kd, true); fin(); } };
        addEventListener('keydown', kd, true);
        setTimeout(() => { try { end.querySelector('.again').focus(); } catch (e) {} }, 50);
        return;
      }
      document.getElementById('lx-alb-n').textContent = ALBUM.length > 1 ? `${k + 1} / ${ALBUM.length}` : '';
      let ok = false; try { ok = window.playElsewhere(ALBUM[k]); } catch (e) { console.warn('[album]', e); }
      if (!ok) return next();
      const iv = setInterval(() => { if (!window._elseOn) { clearInterval(iv); setTimeout(next, 700); } }, 120);
    };
    setTimeout(next, 400);
  }
  function openWardrobe() {
    if (dlgOpen) return;
    try { AudioSys.sfx('open'); } catch (e) {}
    openPanel('wardrobe');
    const t = document.getElementById('panel-title'); if (t) t.textContent = t.textContent.replace('치장함', '옷장');
  }

  // ---- 타이틀의 캐릭터 선택: 이미 있는 캐릭터를 고르면 로비(메인 화면)로
  if (typeof startGame === 'function') {
    const _sg2 = startGame;
    window.startGame = startGame = function (state, fresh) {
      if (!fresh && !PLAY && !ROOM && typeof titleMode !== 'undefined' && titleMode) {
        try { localStorage.setItem('belesta_slot', String(CUR_SLOT)); sessionStorage.setItem('hub_picked', '1'); } catch (e) {}
        if (window.selToLobby) selToLobby(); else location.href = './index.html'; return;
      }
      // 선택 창에서 새 캐릭터를 만들어도 바로 시작하지 않고 로비로 (외모는 처음 플레이할 때 꾸밈)
      if (fresh && !PLAY && !ROOM && typeof titleMode !== 'undefined' && titleMode) {
        const i = CUR_SLOT; window.belestaDeleteChar(i);
        LS.set(charKey(i), JSON.stringify({ name: (state && state.name) || '모험가', at: Date.now() }));
        try { localStorage.setItem('belesta_slot', String(i)); if (state && state.mode) localStorage.setItem('belesta_mode', state.mode); } catch (e) {}
        // 새 슬롯을 만들면 로비로 가지 않고 선택 화면에 남아 새 카드를 골라 둔다
        SLOT_N = Math.max(SLOT_N, i + 1); SEL_SLOT = i;
        try { renderSlots(); const card = document.querySelector(`#title .tc[data-sel="${i}"]`); if (card) { card.classList.add('tc-born'); setTimeout(() => card.classList.remove('tc-born'), 900); } AudioSys.sfx('select'); } catch (e) {}
        return;
      }
      if (!ROOM) { try { sessionStorage.setItem('hub_picked', '1'); } catch (e) {} }
      return _sg2.apply(this, arguments);
    };
  }
  // ?select=1 → 「아무 키나 누르세요」를 건너뛰고 바로 캐릭터 선택
  if (P.has('select')) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    whenReady(() => setTimeout(() => { try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } catch (e) {} }, 120));
  }

  // ---- 게임 시작 연출: 크게 당겨진 화면에서 천천히 줌아웃 → 화면 위쪽에 지금 위치가 딱 뜬다
  if (typeof startGame === 'function') {
    const _sg3 = startGame;
    window.startGame = startGame = function (state, fresh) {
      const r = _sg3.apply(this, arguments);
      if (!ROOM && typeof titleMode !== 'undefined' && !titleMode && typeof cam !== 'undefined' && MAP) { try { playIntro(); } catch (e) { console.warn('[launch] intro', e); } }
      return r;
    };
  }
  // 연출 중에 뜨려는 창 · 대화 · 알림은 연출이 끝난 뒤로 미룬다
  let introBusy = false; const introQ = [];
  function deferDuringIntro(name) {
    const f = window[name]; if (typeof f !== 'function') return;
    const w = function () { if (introBusy) { const args = arguments; introQ.push(() => f.apply(window, args)); return; } return f.apply(this, arguments); };
    window[name] = w; try { if (name === 'openPanel') openPanel = w; else if (name === 'openTurn') openTurn = w; else if (name === 'toast') toast = w; } catch (e) {}
  }
  function playIntro() {
    if (!playIntro._wrapped) { playIntro._wrapped = true; ['openPanel', 'openTurn', 'toast'].forEach(deferDuringIntro); }
    introBusy = true;
    const tutPrev = window._tutOpen; window._tutOpen = true; // 출석 창 같은 자동 창도 연출 뒤로
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hud = document.getElementById('hud'), bn = document.getElementById('banner');
    if (bn) bn.classList.remove('on'); // 엔진의 가운데 배너 대신 위쪽 위치 표시
    // 멀리서(맵이 거의 다 보이게 축소) 시작해 플레이어 쪽으로 줌인
    const T = cam.target, FIT = (() => { try { return Math.min(CW / (MAP.w * TS), CH / (MAP.h * TS)); } catch (e) { return T * .3; } })();
    const Z0 = Math.min(T * .72, Math.max(T * .45, FIT)), DUR = reduce ? 0 : 2300, t0 = performance.now();
    const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    if (hud) { hud.style.transition = 'none'; hud.style.opacity = '0'; }
    let shown = false;
    const step = now => {
      const k = DUR ? Math.min(1, (now - t0) / DUR) : 1;
      const z = Z0 * Math.pow(T / Z0, ease(k)); // 배율을 로그로 보간해 줌인 속도가 고르게
      cam.zoom = cam.target = z; try { snapCam(); } catch (e) {}
      if (!shown && k >= .45) { shown = true; showLoc(MAP.name); }
      if (k < 1) requestAnimationFrame(step);
      else {
        cam.target = typeof targetZoom === 'function' ? targetZoom() : T; if (hud) { hud.style.transition = 'opacity .5s'; hud.style.opacity = ''; setTimeout(() => { hud.style.transition = ''; }, 600); }
        setTimeout(() => { introBusy = false; if (window._tutOpen === true) window._tutOpen = tutPrev || false; introQ.splice(0).forEach((fn, i) => setTimeout(() => { try { fn(); } catch (e) {} }, i * 250)); }, 900);
      }
    };
    cam.zoom = cam.target = Z0; try { snapCam(); } catch (e) {}
    requestAnimationFrame(step);
    // 로비에서 넘어왔으면: 로비 캐릭터를 중심으로 닫혔던 원이, 게임 속 내 캐릭터를 중심으로 다시 열린다
    let iris = false; try { iris = sessionStorage.getItem('hub_iris') === '1'; sessionStorage.removeItem('hub_iris'); } catch (e) {}
    if (iris && !reduce) {
      const ov = document.createElement('div'); ov.id = 'lx-iris'; ov.style.cssText = 'position:fixed;inset:0;z-index:95;pointer-events:none;background:#000'; document.body.appendChild(ov);
      const cv = document.getElementById('game') || document.querySelector('canvas');
      const R1 = Math.hypot(innerWidth, innerHeight), i0 = performance.now(), ID = 1000;
      const it = now => {
        const k = Math.min(1, (now - i0) / ID), e = k * k * (3 - 2 * k);
        let x = innerWidth / 2, y = innerHeight / 2;
        try { const r = cv.getBoundingClientRect(); x = r.left + (PLAYER.px + 8 - cam.x) * cam.zoom; y = r.top + (PLAYER.py + 4 - cam.y) * cam.zoom; } catch (er) {}
        const R = 26 + (R1 - 26) * e;
        ov.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${R}px, #000 ${R + 1}px)`;
        if (k < 1) requestAnimationFrame(it); else ov.remove();
      };
      ov.style.background = '#000';
      setTimeout(() => requestAnimationFrame(it), 180);
    }
  }
  function showLoc(name) {
    let el = document.getElementById('lx-loc');
    if (!el) { el = document.createElement('div'); el.id = 'lx-loc'; document.body.appendChild(el); }
    const day = (() => { try { const g = typeof gameClock === 'function' ? gameClock() : null; return g && g.ord ? `${g.ord}일째` : ''; } catch (e) { return ''; } })();
    el.innerHTML = `<small>${day ? esc(day) + ' · ' : ''}현재 위치</small><b>${esc(name || '')}</b><i></i>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3200);
  }

  // ---- 설정 창 버튼 정리
  const SI = {
    pad: '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 12h4M8 10v4"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="13" r="1"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
    disk: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3"/><rect x="8" y="13" width="8" height="5"/>',
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'
  };
  const sic = k => `<svg class="no-pxe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${SI[k]}</svg>`;
  if (typeof openPanel === 'function') {
    const _op = openPanel;
    window.openPanel = openPanel = function (kind) {
      const r = _op.apply(this, arguments);
      if (kind !== 'settings') return r;
      try {
        const row = document.querySelector('#panel-body .row.btns'); if (!row || row.dataset.lx) return r;
        row.dataset.lx = '1';
        const get = id => row.querySelector('#' + id);
        const mode = (S && S.mode) || 'stat', mname = mode === 'normal' ? '일반 모드' : '확통 모드';
        const box = document.createElement('div'); box.className = 'set-acts';
        const mk = (b, icon, label, cls) => { if (!b) return null; b.innerHTML = `${sic(icon)}<span>${label}</span>`; b.className = cls || ''; return b; };
        const g1 = document.createElement('div'); g1.className = 'sa-row sa-3';
        [mk(get('set-ctl'), 'pad', '조작 버튼'), mk(get('set-tut'), 'book', '튜토리얼'), mk(get('set-save'), 'disk', '저장')].forEach(b => b && g1.appendChild(b));
        const g2 = document.createElement('div'); g2.className = 'sa-row sa-2';
        const hub = mk(get('set-hub'), 'home', '로비로', 'sa-pri'), slot = mk(get('set-slot'), 'user', '캐릭터 바꾸기');
        [hub, slot].forEach(b => b && g2.appendChild(b));
        const rs = get('set-reset');
        const g3 = document.createElement('div'); g3.className = 'sa-foot';
        g3.innerHTML = `<span>지금 캐릭터 · ${esc(S.name || '모험가')} · ${mname} · 슬롯 ${CUR_SLOT + 1} · 자동 저장됨</span>`;
        if (rs) { mk(rs, 'reset', `${mname} 진행도 초기화`, 'sa-danger'); g3.appendChild(rs); }
        const jf = get('set-joyfix'); let gj = null; if (jf) { gj = document.createElement('div'); gj.className = 'sa-row'; gj.style.gridTemplateColumns = '1fr'; gj.appendChild(jf); }
        box.append(...[g1, gj, g2, g3].filter(Boolean));
        row.replaceWith(box);
        const info = [...document.querySelectorAll('#panel-body .row small.muted')].find(x => /현재 저장 슬롯/.test(x.textContent)); if (info) info.closest('.row').remove();
        if (hub) hub.onclick = () => { save(); location.href = './index.html'; };
        if (slot) slot.onclick = () => { save(); location.href = './play.html?select=1'; };
        if (rs) rs.onclick = async () => {
          if (!(await uiConfirm({ icon: 'reset', title: `${mname} 진행도 초기화`, msg: `${S.name || '모험가'}의 ${mname} 진행도를 지우고 처음부터 시작할까요?\n다른 모드 진행도와 외모 · 치장품은 그대로 남아요.`, ok: '초기화', danger: true }))) return;
          LS.del(SAVE_KEY); const all = LS.json('hub_prog'); if (all && all[CUR_SLOT]) { delete all[CUR_SLOT][mode]; LS.set('hub_prog', JSON.stringify(all)); }
          window.onbeforeunload = null; S = null; location.href = './index.html';
        };
      } catch (e) { console.warn('[launch] settings', e); }
      return r;
    };
  }

  // ---- 스타일 (로비와 같은 색: 차콜 · 머스타드 · 헤어라인)
  const st = document.createElement('style');
  st.textContent = `
  html.lx-quick #title, html.lx-room #title { visibility: hidden !important; }
  html.lx-room #hud .topbar, html.lx-room #hud .zoombox, html.lx-room #btn-q, html.lx-room .kbhint, html.lx-room #banner, html.lx-room #fs-btn { display: none !important; }
  html.lx-room #panel-body .cc-back { display: none !important; }
  html.lx-album #lx-rm, html.lx-album #hud, html.lx-album #joy { display: none !important; }
  #lx-alb { position: fixed; inset: 0; z-index: 55; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: radial-gradient(circle at 50% 45%, #2a2016, #0c0a0e 75%); color: #c9a25a; font-family: 'Galmuri11', serif; letter-spacing: .3em; }
  #lx-alb .alb-end { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-top: 18px; letter-spacing: .05em; animation: albEnd .5s ease both; }
  #lx-alb .alb-end p { margin: 0; font-size: 13px; color: #b8a888; }
  #lx-alb .alb-end div { display: flex; gap: 10px; }
  #lx-alb .alb-end button { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border: 0; cursor: pointer; font: 700 14px 'Galmuri11', serif; color: #2a1806; background: #f2c766; box-shadow: 0 0 0 2px #2a1806, 0 0 0 4px #f2c766; }
  #lx-alb .alb-end button.close { background: #3a3242; color: #e8dcc8; box-shadow: 0 0 0 2px #120e16, 0 0 0 4px #5a4e66; }
  #lx-alb .alb-end svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  @keyframes albEnd { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  #lx-alb b { font-size: 14px; } #lx-alb span { font-size: 12px; color: #8a7a6a; letter-spacing: .1em; }
  /* 게임 시작 위치 표시 (화면 위쪽) */
  #lx-loc { position: fixed; top: max(9vh, 64px); left: 50%; z-index: 30; transform: translate(-50%, -14px); opacity: 0; pointer-events: none; text-align: center; transition: opacity .45s ease, transform .45s cubic-bezier(.2,.8,.2,1); }
  #lx-loc.on { opacity: 1; transform: translate(-50%, 0); }
  #lx-loc small { display: block; font-size: 12px; letter-spacing: .18em; color: #e8d5a8; text-shadow: 2px 2px 0 #2a1d2b; opacity: .9; }
  #lx-loc b { display: block; margin-top: 6px; font-size: clamp(22px, 3.6vw, 34px); font-weight: 900; color: #ffe9a8; letter-spacing: .04em; white-space: nowrap; text-shadow: 3px 3px 0 #2a1d2b, 0 0 18px rgba(255,216,77,.35); }
  #lx-loc i { display: block; width: 0; height: 2px; margin: 10px auto 0; background: linear-gradient(90deg, transparent, #ffd84d, transparent); transition: width .7s .15s ease; }
  #lx-loc.on i { width: min(320px, 60vw); }
  /* 게임 안 스크롤바: 종이 패널에 맞춘 도트풍 (네모 막대 · 갈색 테두리) */
  @supports not selector(::-webkit-scrollbar) { html * { scrollbar-width: thin; scrollbar-color: #b88a4e rgba(74,47,34,.12); } }
  html ::-webkit-scrollbar { width: 12px; height: 12px; }
  html ::-webkit-scrollbar-track { background: rgba(74,47,34,.10); border-left: 2px solid rgba(74,47,34,.12); }
  html ::-webkit-scrollbar-thumb { background: #c99a5b; border: 2px solid #4a2f22; border-radius: 0; box-shadow: inset 2px 2px 0 #e8c48a, inset -2px -2px 0 #9a6a3a; min-height: 36px; }
  html ::-webkit-scrollbar-thumb:hover { background: #d8ab6a; }
  html ::-webkit-scrollbar-corner, html ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
  html.lx-room #dlg .freerow, html.lx-room #dlg .dlg-tools, html.lx-room #dlg .stat-sec, html.lx-room #dlg #dlg-help { display: none !important; }
  @media (hover: hover) and (pointer: fine) { html.lx-room #joy, html.lx-room #hud .abtns { display: none !important; } }
  #lx-rm { position: fixed; inset: 0; z-index: 40; pointer-events: none; font-family: 'Pretendard Variable', Pretendard, system-ui, sans-serif; }
  #lx-rm button { pointer-events: auto; cursor: pointer; font: inherit; }
  #lx-rm svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }
  #lx-rm .rm-exit { position: absolute; top: max(14px, env(safe-area-inset-top)); left: max(14px, env(safe-area-inset-left)); display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px 0 10px; border-radius: 6px;
    background: rgba(18,19,22,.72); border: 1px solid rgba(236,228,210,.14); color: #ECE6DA; font-size: 13.5px; font-weight: 600; backdrop-filter: blur(6px); }
  #lx-rm .rm-exit:hover { background: rgba(18,19,22,.9); }
  #lx-rm .rm-bar { position: absolute; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); display: flex; align-items: center; gap: 12px; padding: 6px 6px 6px 16px; border-radius: 8px;
    background: rgba(18,19,22,.78); border: 1px solid rgba(236,228,210,.12); backdrop-filter: blur(6px); white-space: nowrap; transition: opacity .2s; }
  #lx-rm .rm-tip { font-size: 12.5px; color: #A7A196; transition: color .2s; }
  #lx-rm .rm-tip kbd { display: inline-block; min-width: 18px; padding: 1px 5px; margin: 0 2px; border-radius: 3px; border: 1px solid rgba(236,228,210,.25); font: 600 11px/16px inherit; color: #ECE6DA; text-align: center; }
  #lx-rm.near .rm-tip { color: #E8C46A; }
  #lx-rm .rm-dress { display: flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px; border-radius: 6px; border: 0; background: #C9A24A; color: #1A1508; font-size: 14px; font-weight: 700; }
  #lx-rm .rm-dress:hover { background: #D3AE58; }
  #lx-rm.busy { opacity: 0; pointer-events: none; } #lx-rm.busy button { pointer-events: none; }
  @media (hover: none), (max-width: 760px) { #lx-rm .rm-tip { display: none; } #lx-rm .rm-bar { padding: 5px; } }
  /* 설정 창 버튼 */
  #panel #panel-body .set-acts { margin-top: 14px; display: flex; flex-direction: column; gap: 10px; }
  #panel #panel-body .set-acts .sa-row { display: grid; gap: 10px; }
  #panel #panel-body .set-acts .sa-3 { grid-template-columns: repeat(3, 1fr); }
  #panel #panel-body .set-acts .sa-2 { grid-template-columns: 1.4fr 1fr; }
  #panel #panel-body .set-acts .sa-row button { display: flex !important; align-items: center; justify-content: center; gap: 7px; height: 42px; padding: 0 10px !important; margin: 0 !important; font-size: 13px !important; line-height: 1 !important; white-space: nowrap; min-width: 0; flex: none !important; border-radius: 0 !important; }
  #panel #panel-body .set-acts button svg { width: 17px; height: 17px; flex-shrink: 0; stroke-width: 2.2; fill: none !important; }
  #panel #panel-body .set-acts button svg * { fill: none !important; stroke: currentColor !important; }
  #panel #panel-body .set-acts button span { overflow: hidden; text-overflow: ellipsis; }
  #panel #panel-body .set-acts .sa-row button:hover { background: #fff6e0 !important; }
  #panel #panel-body .set-acts button.sa-pri { background: #f0c454 !important; color: #3a2410 !important; font-weight: 700 !important; }
  #panel #panel-body .set-acts button.sa-pri:hover { background: #ffd56e !important; }
  #panel #panel-body .set-acts .sa-foot { display: flex; align-items: center; gap: 10px; padding-top: 10px; border-top: 2px dashed rgba(90,60,40,.18); }
  #panel #panel-body .set-acts .sa-foot > span { flex: 1; min-width: 0; font-size: 11.5px; opacity: .7; }
  #panel #panel-body .set-acts button.sa-danger { display: inline-flex !important; align-items: center; gap: 5px; height: 30px; padding: 0 10px !important; margin: 0 !important; font-size: 11.5px !important; white-space: nowrap; flex: none !important;
    background: #fff0ec !important; color: #a8402e !important; border-radius: 0 !important;
    box-shadow: 0 -2px 0 0 #a8402e, 0 2px 0 0 #a8402e, -2px 0 0 0 #a8402e, 2px 0 0 0 #a8402e !important; }
  #panel #panel-body .set-acts button.sa-danger:hover { background: #ffdcd3 !important; }
  #panel #panel-body .set-acts button.sa-danger svg { width: 12px; height: 12px; }
  @media (max-width: 760px), (max-height: 480px) { #panel #panel-body .set-acts .sa-row button { height: 36px; font-size: 12px !important; gap: 5px; } #panel #panel-body .set-acts .sa-foot { flex-wrap: wrap; } }

  `;
  document.head.appendChild(st);
})();
