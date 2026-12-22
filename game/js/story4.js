/* =========================================================================
 * 벨레스타 연대기 — 메인 퀘스트 마지막 장 「아직 오지 않은 날」 + 엔딩 (story4.js)
 *  설정: 환각의 날 = 312년 대분산 전쟁으로 마을 사람 모두가 몰살당한 미래. (claude/벨레스타_연대기_설정메모.md)
 *  흐름: 제3막을 마치면 에스티마가 DM으로 부른다
 *    ① 탑 2층 에스티마의 이야기를 듣는다(여러 번에 나눠서)
 *    ② 마을 사람 다섯(모아 할멈 · 브루노 · 마르타 · 민지 · 오웬)에게 「내일」을 묻는다
 *    ③ 신전의 종지기 노인과 새벽의 종을 울린다
 *    ④ 침대에서 잠든다 → 마지막 꿈(붉은 광장의 목소리에게 대답) → 아침 · 모두의 인사 → 크레딧 → 에필로그
 *  엔딩 뒤: 시간은 건너뛰지 않고 다음 날 아침으로 이어지며, 환각의 날은 더 이상 오지 않는다. 하지만 국경에서 전쟁의 전조가 보이고,
 *           주인공은 다가오는 대분산 전쟁을 막기로 결심한다 → 「챕터 1 끝」 (챕터 2로 이어짐). 계속 모험할 수 있다.
 *  ※ 인물 그림은 새로 그리지 않는다 (기존 초상화 · 도트만)
 * ========================================================================= */
(function () {
  'use strict';
  if (typeof QUESTS === 'undefined') return;
  const FIVE = ['moa', 'bruno', 'marta', 'minji', 'owen'];
  QUESTS.main4 = { t: '마지막 장 · 아직 오지 않은 날', type: '메인', giver: '에스티마', steps: ['추정의 탑 2층, 에스티마의 이야기를 듣는다', '마을 사람 다섯에게 「내일」을 묻는다', '신전의 종지기 노인과 새벽의 종을 울린다', '남문의 브루노에게 국경 소식을 듣는다', '광장 게시판에서 오웬과 「내일 명단」을 적는다', '추정의 탑 2층, 에스티마에게 「변수」 이야기를 듣는다', '마지막 밤 — 침대에서 잠든다'] };
  const SLEEP = 6;
  // 예전 세이브(4단계 시절 「잠든다」=3단계)는 새 마지막 단계로 옮긴다
  setInterval(() => { try { const x = q(); if (x && !x.done && !S.flags.m4v2) { S.flags.m4v2 = 1; if (x.step === 3 && S.flags.m4_bell_done === undefined && !S.flags.m4_s3) x.step = SLEEP; save(); } } catch (e) {} }, 2000);
  if (typeof ACHS !== 'undefined') ACHS.true_end = ['아직 오지 않은 날', '붉은 날이 오지 않는 아침을 맞았다'];
  const q = () => S && S.quests && S.quests.main4;
  const step = () => { const x = q(); return x && !x.done ? x.step : -1; };
  const PN = () => (S && S.name) || '모험가';
  const asked = () => FIVE.filter(id => S.flags['tmr_' + id]).length;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // 시작: 제3막을 마친 뒤 조금 있다가 에스티마의 DM
  setInterval(() => {
    try {
      if (!S || !MAP || q() || dlgOpen || cutOpen || transitioning || window._dayCard) return;
      const m3 = S.quests.main3; if (!m3 || !m3.done) return;
      S.flags.m4_wait = (S.flags.m4_wait || 0) + 1; if (S.flags.m4_wait < 8) return; // 약 20초 뒤
      setQ('main4', 0); save();
      try { if (window.DM) DM.receive('estima', '…밤새 별을 셌네. 계산이 맞는다면, 아직 늦지 않았어. 탑으로 와 주게. 할 이야기가 있네.'); } catch (e) {}
      toast('📜 마지막 장 · 아직 오지 않은 날 — 에스티마가 부른다');
    } catch (e) {}
  }, 2500);

  // ① 에스티마의 이야기 (여러 번에 나눠서 · 「이해했어」로 이어 가기)
  const TALK = [
    '「와 주었군. 앉게. …아니, 서 있는 게 낫겠군. 이 이야기는 앉아서 들을 게 아니니.」',
    '「그대가 본 붉은 날. 그건 꿈이 아니라네. 312년, 이 마을에 「대분산 전쟁」이 닥친 뒤의 모습이야.」',
    '「…그날, 이 마을 사람들은 아무도 살아남지 못했네. 모아 할멈도, 브루노도, 여관의 마르타도. 그대가 들은 목소리들은 그날의 마지막 말이야.」',
    '「하지만 들어 보게. 미래는 아직 표본일세. 다 모이지 않은 표본으로는 결론을 내릴 수 없지. 결과는 아직 정해지지 않았어.」',
    '「마을 사람들에게 「내일」을 물어 주게. 내일 무엇을 하고 싶은지. 사람들의 내일이 모이면, 그게 이 마을이 버틸 이유가 되네.」',
    '「다섯이면 충분해. 모아 할멈, 브루노, 마르타, 민지, 오웬. …그리고 다 모이면 신전의 종을 울리게. 새벽을 알리는 종 말일세.」'
  ];
  const OK = ['(이해했어.)', '(…응. 계속해 줘.)', '(숨을 고른다)', '(그래서, 어떻게 하면 돼?)', '(고개를 끄덕인다)'];
  function estimaTalk(k) {
    const last = k === TALK.length - 1;
    return { who: 'estima', mood: k === 2 ? 'sad' : 'calm', noIgnore: true, noPage: true, _m4: true, title: '에스티마', sub: `마지막 장 · ${k + 1}/${TALK.length}`, desc: TALK[k],
      choices: last ? [{ t: '「알겠어요. 다섯 사람에게 물어볼게요.」', run: () => { setQ('main4', 1); save(); toast('📜 마을 사람 다섯에게 「내일」을 묻자 (0/5)'); return null; } }]
        : [{ t: OK[k % OK.length], run: () => estimaTalk(k + 1) }] };
  }
  // ② 다섯 사람의 「내일」
  const TMR = {
    moa: ['「내일? 아이고, 별걸 다 묻는구나.」', '「내일은… 분수 물을 갈아야지. 그리고 동네 꼬마들한테 꿀떡을 나눠 줄 거란다. 매일 하던 거야. 매일 하던 걸 내일도 하는 거, 그게 제일 좋은 거란다.」'],
    bruno: ['「…내일.」 경비대장이 한참 말이 없다.', '「남문 경비를 선다. 늘 그랬듯이. 그리고… 은퇴하면 텃밭을 하나 가꿔 보고 싶었다. 아무한테도 말한 적 없다. 너도 말하지 마라.」'],
    marta: ['「내일? 스튜 새로 끓여야지! 이번엔 감자를 두 배로 넣을 거야.」', '「…그리고 2층 객실 창문을 고칠 거야. 바람이 새거든. 손님이 따뜻하게 자야 여관이지. 내일도, 그다음 날도.」'],
    minji: ['「내일이요? 시험이요!! …아, 그런 거 말고요?」', '「음… 시험 끝나면 친구들이랑 광장 분수에서 사진 찍기로 했어요. 다 같이요. 한 명도 빠짐없이. 꼭이요.」'],
    owen: ['「내일 말인가요? 게시판에 새 의뢰를 붙여야죠.」', '「…사실 저는 매일 아침 게시판 맨 아래에 작게 적어요. 「오늘도 무사히」. 아무도 안 읽지만요. 내일도 적을 거예요. 내일이 오니까요.」']
  };
  if (typeof npcTurn === 'function') {
    const _nt = npcTurn;
    window.npcTurn = npcTurn = function (id) {
      const t = _nt.apply(this, arguments);
      try {
        if (t && step() === 0 && id === 'estima') return estimaTalk(0);
        if (t && step() === 1 && TMR[id] && !S.flags['tmr_' + id] && Array.isArray(t.choices)) {
          t.choices.unshift({ t: '「내일은 뭐 할 거예요?」', tag: '📜 마지막 장', run: () => ({ who: id, mood: 'smile', noPage: true, desc: TMR[id][0],
            choices: [{ t: '(가만히 듣는다)', run: () => { S.flags['tmr_' + id] = 1; const n = asked(); save();
              const done = n >= FIVE.length; if (done) setQ('main4', 2);
              return { who: id, mood: 'happy', noPage: true, desc: TMR[id][1] + `\n\n<span class="ex">📜 모은 「내일」 ${n}/${FIVE.length}${done ? ' — 다 모였다. 신전의 종지기 노인에게 가자.' : ''}</span>`, choices: [{ t: '「…꼭 그렇게 해요.」', run: () => null }] }; } }] }) });
        }
        if (t && step() === 2 && id === 'bellman' && Array.isArray(t.choices)) {
          t.choices.unshift({ t: '새벽의 종을 울린다', tag: '📜 마지막 장', run: () => bellTurn(0) });
        }
      } catch (e) { console.warn('[story4]', e); }
      return t;
    };
  }
  // ③ 새벽의 종
  const BELL = [
    '종지기 노인이 오래 당신을 바라본다. 「…다섯 사람의 내일을 들고 왔구먼. 눈에 다 보여.」',
    '「이 종은 원래 새벽을 알리는 종이었네. 언제부턴가 아무도 새벽을 기다리지 않게 돼서 멈췄지.」 노인이 굵은 밧줄을 당신 손에 쥐여 준다.',
    '당신이 밧줄을 당긴다.\n\n— 데엥.\n\n종소리가 마을 지붕을 넘어 숲까지 번진다. 분수 물이 잠깐 멈췄다가, 다시 흐른다.',
    '「됐네. 이제 집에 가서 푹 자게. 오늘 밤 꿈에서, 누군가 자네를 기다리고 있을 걸세.」'
  ];
  function bellTurn(k) {
    const last = k === BELL.length - 1;
    if (k === 2) { try { AudioSys.sfx('level'); } catch (e) {} try { if (typeof shake === 'function') shake(4); } catch (e) {} }
    return { who: 'bellman', obj: 'bell', noIgnore: true, noPage: true, title: '새벽의 종', sub: `${k + 1}/${BELL.length}`, desc: BELL[k],
      choices: last ? [{ t: '「…네.」', run: () => { S.flags.m4v2 = 1; S.flags.m4_s3 = 1; setQ('main4', 3); save(); setTimeout(() => { try { if (window.DM) DM.receive('bruno', '…종소리 들었다. 잠들기 전에 남문에 들러라. 보여 줄 게 있다.'); } catch (e) {} }, 1800); toast('📜 잠들기 전에 — 남문의 브루노가 부른다'); return null; } }] : [{ t: OK[(k + 1) % OK.length], run: () => bellTurn(k + 1) }] };
  }
  // ④ 잠들기 전에: 국경 소식 · 내일 명단 · 「변수」
  const SEQ = {
    bruno: { obj: null, title: '남문 · 브루노', lines: [
      '브루노가 성벽 너머를 턱으로 가리킨다. 「저기, 산등성이. 보이나. 불빛이 셋.」',
      '「국경 쪽 봉화다. 사흘 전부터 하나씩 늘고 있다. 왕국은 아직 아무 말도 없다.」',
      '「…종을 울렸다고 끝나는 게 아니다. 붉은 날은 결과일 뿐이다. 원인은 저쪽에서 오고 있다.」',
      '「난 경비대장이다. 성문은 지킨다. 하지만 성문만 지켜서는 전쟁을 못 막는다. 너는… 다른 걸 할 수 있겠지.」'
    ], next: 4, toast: '📜 광장 게시판의 오웬에게 가자' },
    owen: { title: '광장 게시판 · 오웬', lines: [
      '오웬이 새 종이 한 장을 게시판에 붙인다. 맨 위에 또박또박 적혀 있다. 「내일 명단」.',
      '「다섯 분이 말해 준 내일을 적었어요. 분수 물 갈기, 텃밭, 감자 두 배 스튜, 분수 앞 사진, 그리고 「오늘도 무사히」.」',
      '「연감에는 「312년 겨울, 전쟁」이라고 적혀 있대요. 하지만 이 명단은 그 연감에 없던 거예요. 연감이 계산하지 못한 숫자들이죠.」',
      '오웬이 깃펜을 건넨다. 「마지막 줄은 비워 뒀어요. 당신 이름을 적어 주세요.」\n\n당신은 명단 맨 아래에 이름을 적는다.'
    ], next: 5, toast: '📜 추정의 탑 2층, 에스티마에게 가자' },
    estima: { title: '에스티마 · 변수', lines: [
      '「명단을 적었다고? …그래, 그게 바로 내가 하려던 이야기일세.」 에스티마가 별 지도를 펼친다.',
      '「연감이 말하는 312년 겨울은 지금까지의 표본으로 그린 분포야. 같은 왕, 같은 장군, 같은 겁. 모두가 늘 하던 대로 움직인다면 결과도 늘 같지.」',
      '「하지만 분포를 바꾸는 방법이 하나 있네. 지금까지 없던 값, 계산에 들어가 있지 않던 「변수」가 하나 끼어드는 거야.」',
      '「그대는 이 마을에 없던 사람이었네. 연감 어디에도 그대 이름은 없어. …그러니 그대가 변수야. 그리고 그 명단에 이름을 적은 모두가 이제 변수지.」',
      '「붉은 날을 막은 건 한 사람의 내일이었어. 전쟁을 막으려면 더 많은 내일이 필요하네. 국경까지, 왕도까지. 이 길은 길어질 걸세.」',
      '「오늘은 자게. 마지막으로 그 꿈에 대답하고 오게. 그다음 아침부터는… 우리가 미래의 계산을 틀리게 만들 차례야.」'
    ], next: SLEEP, toast: '📜 마지막 밤 — 침대에서 잠들자' }
  };
  const SEQ_STEP = { bruno: 3, owen: 4, estima: 5 };
  function seqTurn(id, k) {
    const d = SEQ[id], last = k === d.lines.length - 1;
    return { who: id, mood: k === 2 ? 'serious' : 'calm', noIgnore: true, noPage: true, _m4: true, title: d.title, sub: `마지막 장 · ${k + 1}/${d.lines.length}`, desc: d.lines[k],
      choices: last ? [{ t: id === 'estima' ? '「…우리가 변수가 될게요.」' : id === 'owen' ? '(이름을 다 적고 펜을 돌려준다)' : '「제가 할 수 있는 걸 할게요.」', run: () => { setQ('main4', d.next); save(); toast(d.toast); return null; } }]
        : [{ t: OK[(k + 2) % OK.length], run: () => seqTurn(id, k + 1) }] };
  }
  if (typeof npcTurn === 'function') {
    const _nt2 = npcTurn;
    window.npcTurn = npcTurn = function (id) {
      const t = _nt2.apply(this, arguments);
      try { if (t && SEQ_STEP[id] !== undefined && step() === SEQ_STEP[id]) return seqTurn(id, 0); } catch (e) { console.warn('[story4]', e); }
      return t;
    };
  }
  // ⑤ 마지막 밤: 잠들면 엔딩
  if (typeof sleepTillMorning === 'function') {
    const _st = sleepTillMorning;
    window.sleepTillMorning = sleepTillMorning = function () {
      if (step() === SLEEP && !S.flags.true_end) { S.dayNext = 'none'; const args = arguments, self = this; setTimeout(() => ending(() => _st.apply(self, args)), 50); return; }
      return _st.apply(this, arguments);
    };
  }

  // 여관 2층 침대(마르타에게 방을 빌리는 쪽)는 sleepTillMorning을 거치지 않으므로 따로 연결
  if (typeof restTurn === 'function') {
    const _rt = restTurn;
    window.restTurn = restTurn = function () {
      const t = _rt.apply(this, arguments);
      try {
        if (step() === SLEEP && !S.flags.true_end && t && Array.isArray(t.choices) && t.choices[0]) {
          t.desc = '「방? 오늘은 그냥 쉬어. 공짜야. …얼굴이 꼭 먼 길 떠나는 사람 같네.」';
          t.choices[0] = { t: '하룻밤 묵는다', tag: '🌙 마지막 밤', run: () => { S.dayNext = 'none'; setTimeout(() => ending(() => { S.time = Math.ceil(S.time / DAY) * DAY + 10; S.hp = S.maxHp; S.focus = Math.max(S.focus || 0, 3); }), 50); return null; } };
        }
      } catch (e) { console.warn('[story4]', e); }
      return t;
    };
  }
  // ---------------------------------------------------------------- 엔딩 연출
  function el(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function ending(doSleep) {
    try { if (typeof closeDlg === 'function') closeDlg(); } catch (e) {}
    const ov = el(`<div id="endov"><div class="eo-ash"></div><div class="eo-box"></div><div class="eo-ch"></div></div>`); document.body.appendChild(ov);
    window._evtLock = Date.now() + 864e5; try { dlgOpen = true; } catch (e) {}
    try { AudioSys.hush(true); } catch (e) {} // 엔딩의 꿈 장면: 배경음악 없이 (효과음만)
    const box = ov.querySelector('.eo-box'), ch = ov.querySelector('.eo-ch');
    const line = async (txt, ms, cls) => { const p = el(`<p class="${cls || ''}">${txt}</p>`); box.appendChild(p); await wait(30); p.classList.add('on'); await wait(ms || 2200); };
    const choose = labels => new Promise(r => { ch.innerHTML = labels.map((l, i) => `<button type="button" data-i="${i}">${l}</button>`).join(''); ch.classList.add('on'); ch.querySelectorAll('button').forEach(b => b.onclick = () => { ch.classList.remove('on'); ch.innerHTML = ''; r(+b.dataset.i); }); });
    // 1. 마지막 붉은 꿈
    ov.classList.add('red'); await wait(1200);
    await line('붉은 광장. 잿가루가 소리 없이 내린다.', 2600);
    await line('아무도 없다. 분수도, 종탑도, 여관의 불빛도.', 2600);
    await line('…지키지 못해서 미안해.', 3000, 'v');
    await line('그 목소리가 이번엔 아주 가까이에서 들린다. 바로 등 뒤에서.', 2600);
    await choose(['「이번엔 지킬게.」', '「…괜찮아. 내가 왔어.」']);
    await line('잠깐의 정적.', 1800);
    await line('…연감에는 네 이름이 없었어.', 2600, 'v');
    await line('그러니까, 이번엔 결과가 달라질 수도 있겠네.', 2800, 'v');
    await choose(['「응. 내가 변수가 될게.」', '「나 혼자가 아니야. 명단에 다 적었어.」']);
    await line('…고마워.', 2600, 'v');
    ov.classList.remove('red'); ov.classList.add('white'); box.innerHTML = ''; await wait(1600);
    await line('붉은빛이 하얗게 바랜다. 목소리는 이상하게 익숙했다.', 2800);
    await line('아주 오래 들어 온 목소리처럼. 매일 아침 거울 앞에서 듣던 목소리처럼.', 3200);
    box.innerHTML = '';
    // 2. 아침
    try { doSleep(); } catch (e) { console.warn(e); }
    setFlagSafe('true_end');
    try { if (typeof doneQ === 'function') doneQ('main4'); } catch (e) {}
    try { ach('true_end'); } catch (e) {}
    try { AudioSys.hush(false); } catch (e) {}
    ov.classList.add('fadeout'); await wait(1400); ov.remove();
    try { dlgOpen = false; } catch (e) {} window._evtLock = 0;
    try { if (MAP && MAP.id !== 'town') warpTo('town'); } catch (e) {}
    await wait(1400);
    await morningTalk();
  }
  function setFlagSafe(k) { try { setFlag(k); } catch (e) { S.flags[k] = 1; } try { save(); } catch (e) {} }
  const MORNING = [
    ['moa', '「아이고, 일찍 일어났구나. 간밤에 종소리 들었니? 몇 년 만인지 몰라.」'],
    ['marta', '「아침 먹었어? 스튜 새로 끓였어. 감자 두 배야!」'],
    ['bruno', '「…밤새 아무 일도 없었다. 그게 제일 좋은 보고다.」'],
    ['minji', '「다들 분수 앞으로 모여요! 사진 찍게요! 한 명도 빠지면 안 돼요!」'],
    ['owen', '「게시판에 오늘 날짜를 적었어요. …오늘도 무사히.」'],
    ['estima', '「결과는 여전히 정해지지 않았네. 그러니 매일이 시험이지. …좋은 시험이야.」']
  ];
  function morningTalk(k = 0) {
    return new Promise(res => {
      const go = i => {
        if (i >= MORNING.length) { res(); setTimeout(lastScene, 500); return null; }
        const [who, d] = MORNING[i];
        return { who, mood: 'happy', noIgnore: true, noPage: true, title: (NPCS[who] && NPCS[who].n) || '', sub: '벨레스타의 아침', desc: d, choices: [{ t: i === MORNING.length - 1 ? '(분수 쪽을 바라본다)' : '(웃으며 고개를 끄덕인다)', run: () => go(i + 1) }] };
      };
      try { openTurn(go(k)); } catch (e) { res(); lastScene(); }
    });
  }
  // 크레딧 직전의 마지막 씬: 분수 앞 사진 한 장 → 천천히 어두워진다
  async function lastScene() {
    try { if (typeof closeDlg === 'function') closeDlg(); } catch (e) {}
    window._evtLock = Date.now() + 864e5; try { dlgOpen = true; } catch (e) {}
    const ov = el(`<div id="endls"><div class="ls-in"></div></div>`); document.body.appendChild(ov);
    const box = ov.querySelector('.ls-in');
    const show = async (h, ms, cls) => { const p = el(`<div class="ls-l ${cls || ''}">${h}</div>`); box.appendChild(p); await wait(40); p.classList.add('on'); await wait(ms); };
    await wait(60); ov.classList.add('black'); await wait(2300);
    try { await gatherAtFountain(); } catch (e) { console.warn('[story4] fountain', e); }
    ov.classList.remove('black'); ov.classList.add('dim'); await wait(2000);
    await show('분수 앞에 모두가 모였다. 민지가 「하나, 둘…」 하고 손을 든다.', 2800);
    ov.classList.add('flash'); setTimeout(() => ov.classList.remove('flash'), 260);
    try { AudioSys.sfx('tap'); } catch (e) {}
    await show('<span class="ls-flash">찰칵.</span>', 1600);
    try { AudioSys.sfx('msg'); } catch (e) {}
    await show('한 명도 빠짐없이.', 2600);
    await show('사진 뒷면에, 누군가 작게 적었다 — 「변수들」.', 3200);
    box.style.opacity = '0'; await wait(1400);
    ov.classList.add('black'); await wait(2200);
    credits(ov);
  }
  // 분수 앞 단체 사진: 주인공을 분수 바로 앞에 세우고, 여섯 사람을 양옆으로 한 줄로 (모두 화면 쪽을 본다)
  const PHOTO = ['moa', 'marta', 'bruno', 'minji', 'owen', 'estima'];
  async function gatherAtFountain() {
    const T = MAPS.town; if (!T) return;
    const f = (T.decor || []).find(d => d.kind === 'fountain'); if (!f) return;
    const px = f.x + 1, py = f.y + 3;
    if (!MAP || MAP.id !== 'town') { warpTo('town', px, py, 0); for (let i = 0; i < 30 && (transitioning || MAP.id !== 'town'); i++) await wait(100); await wait(300); }
    PLAYER.x = px; PLAYER.y = py; PLAYER.px = px * TS; PLAYER.py = py * TS; PLAYER.dir = 0; PLAYER.moving = 0; S.x = px; S.y = py;
    const spots = [[-1, 0], [1, 0], [-2, 0], [2, 0], [-3, 0], [3, 0]].map(([dx, dy]) => [px + dx, py + dy]);
    // 줄이 막혀 있으면 한 칸씩 옆으로
    PHOTO.forEach((id, i) => {
      if (!NPCS[id]) return;
      let [x, y] = spots[i]; if (typeof nearestFree === 'function' && SOLID.has((T.g[y] || [])[x])) [x, y] = nearestFree(x, y);
      let a = ACTORS.find(o => o.id === id && o !== PLAYER);
      if (!a) { a = { id, x, y, px: x * TS, py: y * TS, dir: 0, moving: 0, fr: 0, wander: 0, home: [x, y], t: 1e12, spr: SPR[id], big: false }; ACTORS.push(a); }
      a.x = x; a.y = y; a.px = x * TS; a.py = y * TS; a.dir = 0; a.moving = 0; a.wander = 0; a.t = 1e12; a.home = [x, y]; a.endPose = true; a.path = null;
    });
    try { if (typeof snapCam === 'function') snapCam(); } catch (e) {}
  }
  function credits(prev) {
    try { if (typeof closeDlg === 'function') closeDlg(); } catch (e) {}
    try { AudioSys.play('ending', false, true); } catch (e) {}
    const names = Object.keys(NPCS).filter(id => NPCS[id] && !NPCS[id].monster && NPCS[id].n && !/^g_|^dg_/.test(id)).map(id => `<li><b>${esc(NPCS[id].n)}</b><small>${esc(NPCS[id].title || '')}</small></li>`).join('');
    const ov = el(`<div id="endcr"><div class="cr-roll"><h1>벨레스타 연대기</h1><p class="cr-sub">챕터 1 · 흔들리는 분포</p>
      <h2>이 마을에 살았던, 그리고 살아갈 사람들</h2><ul>${names}</ul>
      <h2>그리고</h2><ul><li><b>${esc(PN())}</b><small>이 마을의 내일을 지킨 사람</small></li></ul>
      <p class="cr-last">미래는 아직 표본이다.<br>그리고 우리는, 그 계산에 없던 변수다.<br><br>플레이해 주셔서 고마워요.</p></div><button type="button" class="cr-skip">건너뛰기 ▸</button></div>`);
    ov.classList.add('pre'); document.body.appendChild(ov);
    window._evtLock = Date.now() + 864e5; try { dlgOpen = true; } catch (e) {}
    // 검은 화면에서 천천히 떠오른 뒤에 올라가기 시작한다
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.remove('pre')));
    if (prev) setTimeout(() => prev.remove(), 2600);
    const roll = ov.querySelector('.cr-roll'); const dur = Math.max(26, Math.min(60, Object.keys(NPCS).length * .5));
    roll.style.animationDuration = dur + 's';
    let done = false; const fin = () => { if (done) return; done = true; ov.classList.add('out'); setTimeout(() => { ov.remove(); epilogue(); }, 1200); };
    roll.addEventListener('animationend', fin); ov.querySelector('.cr-skip').onclick = fin;
  }
  async function epilogue() {
    // 시간은 건너뛰지 않는다: 엔딩 다음 날 아침 그대로 이어진다 (예전엔 312년 3월 1일로 1년 가까이 건너뛰었음)
    try { S.flags.end_day = gameClock().n; S.flags.end_tfix = 1; save(); } catch (e) {}
    try { if (window.DAY_DEFS && DAY_DEFS.halluc) DAY_DEFS.halluc.w = 0; } catch (e) {}
    const ov = el(`<div id="endep"><div class="ep-in"></div></div>`); document.body.appendChild(ov);
    const box = ov.querySelector('.ep-in');
    const show = async (h, ms, cls) => { const p = el(`<div class="ep-l ${cls || ''}">${h}</div>`); box.appendChild(p); await wait(40); p.classList.add('on'); await wait(ms); };
    await wait(900);
    await show(`<small>${esc(window.belDate ? belDate() : '그다음 날 아침')}</small>`, 2400);
    await show('분수는 오늘도 흐른다.', 2600);
    try { AudioSys.sfx('msg'); } catch (e) {}
    await show(`<div class="ep-dm"><span class="ep-av">${esc(PN().slice(0, 1))}</span><div><b>${esc(PN())}</b><p>고마워. 이번엔 지켜 줬구나.</p></div></div><small class="ep-note">✉ 보낸 사람: ${esc(PN())} · 보낸 날짜: 연감에 없는 어느 새벽</small>`, 4200);
    await wait(1200);
    // 전쟁의 전조 — 붉은 날은 막았지만, 전쟁은 아직 오고 있다
    box.style.opacity = '0'; await wait(1000); box.innerHTML = ''; box.style.opacity = ''; ov.classList.add('war');
    await show('<small>그날 오후 · 광장 게시판</small>', 2000);
    await show(`<div class="ep-post"><b>왕국 포고</b><p>국경 너머에 「분산 연합」의 군대가 모이고 있다.<br>각 마을은 성문을 손보고 겨울을 대비할 것.</p><small>— 왕국력 포고 제7호</small></div>`, 3600);
    await show('광장의 웃음소리가 조금 낮아진다. 누군가 종탑 쪽을 올려다본다.', 3000);
    await show(`<div class="ep-say"><b>에스티마</b><p>「붉은 날은 오지 않았네. 그건 결과 하나가 바뀐 것뿐이야.</p><p>전쟁이라는 분포는… 아직 그대로라네.」</p></div>`, 4200);
    await show('주머니 속 찢어진 연감 한 장. 「대분산 전쟁 · 312년 겨울」 — 그 글자만은 아직 지워지지 않았다.', 3800);
    const pick = await new Promise(r => { const c = el(`<div class="ep-l ep-ch"><button type="button" data-i="0">「정해진 미래라면, 우리가 변수가 되면 돼.」</button><button type="button" data-i="1">「겨울이 오기 전에. 계산을 틀리게 만들자.」</button></div>`); box.appendChild(c); setTimeout(() => c.classList.add('on'), 40); c.querySelectorAll('button').forEach(x => x.onclick = () => { c.querySelectorAll('button').forEach(y => y.disabled = true); x.classList.add('on'); r(+x.dataset.i); }); });
    setFlagSafe('war_vow'); try { S.flags.war_vow_line = pick; save(); } catch (e) {}
    await wait(900);
    box.style.opacity = '0'; await wait(1000); box.innerHTML = ''; box.style.opacity = ''; ov.classList.remove('war'); ov.classList.add('vow');
    await show(`${esc(PN() + (typeof josa === 'function' ? josa(PN(), '은', '는') : '은(는)'))} 분수 앞에서 주먹을 꼭 쥔다.`, 2600);
    await show('등 뒤로 발소리가 하나, 둘 모인다. 모아 할멈, 브루노, 마르타, 민지, 오웬. 그리고 탑 위의 에스티마.', 3400);
    await show('「연감이 틀렸다는 걸 보여 주자. 한 사람씩, 한 마을씩.」', 3200);
    await show('지켜 낸 아침이 있다. 이제 바꿔 낼 미래가 남았다.', 3000);
    await show('<span class="ep-big">벨레스타 연대기</span><small>챕터 1 「흔들리는 분포」 끝</small>', 3200, 'end');
    box.style.opacity = '0'; await wait(1200); box.innerHTML = ''; box.style.opacity = ''; ov.classList.remove('vow');
    await wait(600);
    await show('<span class="ep-next">챕터 2에서 계속</span><small>— 변수들의 행군 —</small>', 2600, 'next');
    const b = el('<button type="button" class="ep-go">계속 모험하기 ▸</button>'); box.appendChild(b); await wait(40); b.classList.add('on');
    b.onclick = () => { ov.classList.add('out'); setTimeout(() => { ov.remove(); try { dlgOpen = false; } catch (e) {} window._evtLock = 0; try { spawnActors(); save(); } catch (e) {} toast('🌅 붉은 날은 멈췄다. 하지만 전쟁은 아직 오고 있다.'); }, 1000); };
  }
  // 엔딩을 본 세이브: 환각의 날이 오지 않는다
  setInterval(() => { try { if (S && S.flags && S.flags.true_end && window.DAY_DEFS && DAY_DEFS.halluc) DAY_DEFS.halluc.w = 0; } catch (e) {} }, 5000);

  // 길안내
  if (typeof questGoal === 'function') {
    const _qg = questGoal;
    window.questGoal = questGoal = function (qid) {
      if (qid === 'main4' && S && S.quests.main4 && !S.quests.main4.done) {
        const s = S.quests.main4.step, home = id => { const p = npcHome(id); return p ? { map: NPCS[id].map, x: p[0], y: p[1], npc: id, label: `${NPCS[id].n} (${MAPS[NPCS[id].map].name})` } : null; };
        if (s === 0) return Object.assign(home('estima') || {}, { hint: '추정의 탑 2층(오른쪽 위 계단)의 에스티마에게 말을 걸자.' });
        if (s === 1) { const id = FIVE.find(x => !S.flags['tmr_' + x]); const g = id && home(id); if (g) return Object.assign(g, { hint: `${NPCS[id].n}에게 말을 걸어 「내일은 뭐 할 거예요?」를 고르자. (${asked()}/${FIVE.length})`, act: '내일은' }); }
        if (s === 2) return Object.assign(home('bellman') || {}, { hint: '스토카 신전의 종지기 노인에게 「새벽의 종을 울린다」를 고르자.', act: '새벽의 종' });
        if (s === 3) return Object.assign(home('bruno') || {}, { hint: '남문의 브루노에게 말을 걸어 국경 소식을 듣자.' });
        if (s === 4) return Object.assign(home('owen') || {}, { hint: '광장 게시판 옆 오웬에게 말을 걸어 「내일 명단」을 적자.' });
        if (s === 5) return Object.assign(home('estima') || {}, { hint: '추정의 탑 2층 에스티마에게 「변수」 이야기를 듣자.' });
        if (s === SLEEP) { const m = MAPS.innmy; for (let y = 0; m && y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.g[y][x] === 'Y') return { map: 'innmy', x, y, label: '여관 2층 내 방 침대', hint: '마지막 밤. 침대 앞에서 E — 잠들자.' }; }
      }
      return _qg.apply(this, arguments);
    };
  }
  // 자동 길안내: 제3막 · 마지막 장이 진행 중이면 그 안내를 가장 먼저 (엔딩까지 한 줄로 이어지게)
  if (typeof currentGoal === 'function') {
    const _cg = currentGoal;
    window.currentGoal = currentGoal = function () {
      try {
        const tr = (S && S.guide) || 'auto';
        if (tr === 'auto' || tr === 'main4' || tr === 'main3') {
          if (step() >= 0) { const g = questGoal('main4'); if (g) return g; }
          const m3 = S.quests.main3; if (m3 && !m3.done) { const g = questGoal('main3'); if (g) return g; }
        }
      } catch (e) {}
      return _cg.apply(this, arguments);
    };
  }
  window.STORY4 = { step, ending, lastScene, credits, epilogue, seqTurn };

  const st = document.createElement('style'); st.textContent = `
  #endov { position: fixed; inset: 0; z-index: 300; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 6vh 8vw; background: #000; color: #f3e6e0; transition: background 2.4s ease, opacity 1.4s ease; font-family: 'Galmuri11', serif; }
  #endov.red { background: radial-gradient(ellipse at 50% 60%, #5a0c10, #1a0204 75%); } #endov.white { background: #f4efe6; color: #3a2a22; } #endov.fadeout { opacity: 0; }
  #endov .eo-box { max-width: 640px; text-align: center; } #endov p { margin: 0 0 14px; font-size: clamp(14px, 2.2vw, 18px); line-height: 1.8; letter-spacing: .04em; opacity: 0; transform: translateY(6px); transition: opacity 1.6s ease, transform 1.6s ease, filter 1.6s ease; filter: blur(2px); }
  #endov p.on { opacity: 1; transform: none; filter: none; } #endov p.v { font-size: clamp(17px, 2.8vw, 24px); color: #ffd8d0; text-shadow: 0 0 14px rgba(255,60,60,.6); letter-spacing: .16em; } #endov.white p.v { color: #8a5a3a; text-shadow: none; }
  #endov .eo-ch { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; opacity: 0; transition: opacity 1s; } #endov .eo-ch.on { opacity: 1; }
  #endov .eo-ch button { padding: 10px 18px; border: 0; cursor: pointer; font: 700 14px 'Galmuri11', serif; color: #2a0806; background: #f2d6c8; box-shadow: 0 0 0 2px #2a0806, 0 0 0 4px #f2d6c8; }
  #endov.red .eo-ash { position: absolute; inset: 0; pointer-events: none; background-image: radial-gradient(1.5px 1.5px at 20% 30%, rgba(200,190,185,.7), transparent), radial-gradient(1px 1px at 70% 10%, rgba(200,190,185,.6), transparent), radial-gradient(2px 2px at 40% 70%, rgba(160,150,145,.6), transparent), radial-gradient(1px 1px at 85% 55%, rgba(220,210,200,.6), transparent); background-size: 220px 220px; animation: eoAsh 9s linear infinite; }
  @keyframes eoAsh { to { background-position: 40px 440px, -30px 440px, 20px 440px, -10px 440px; } }
  #endcr { position: fixed; inset: 0; z-index: 300; overflow: hidden; background: #0c0a10; color: #efe6d6; font-family: 'Galmuri11', serif; transition: opacity 1.2s; } #endcr.out { opacity: 0; }
  #endcr .cr-roll { position: absolute; left: 50%; top: 100%; width: min(560px, 90vw); transform: translateX(-50%); text-align: center; animation: crRoll 40s linear forwards; }
  @keyframes crRoll { to { transform: translate(-50%, calc(-100% - 100vh)); } }
  #endcr h1 { margin: 0; font-size: clamp(26px, 5vw, 40px); color: #f2c766; letter-spacing: .1em; } #endcr .cr-sub { margin: 6px 0 40vh; opacity: .7; letter-spacing: .4em; }
  #endcr h2 { margin: 48px 0 16px; font-size: 13px; letter-spacing: .3em; color: #c9a25a; } #endcr ul { list-style: none; margin: 0; padding: 0; } #endcr li { margin: 0 0 12px; } #endcr li b { display: block; font-size: 15px; } #endcr li small { font-size: 11px; opacity: .55; }
  #endcr .cr-last { margin: 30vh 0 40vh; font-size: 15px; opacity: .85; }
  #endcr .cr-skip { position: absolute; right: 18px; bottom: 16px; border: 0; background: rgba(255,255,255,.08); color: #ccc; padding: 6px 12px; font: 12px 'Galmuri11', serif; cursor: pointer; }
  #endep { position: fixed; inset: 0; z-index: 300; display: flex; align-items: center; justify-content: center; background: #08070a; color: #eee; font-family: 'Galmuri11', serif; transition: opacity 1s; } #endep.out { opacity: 0; }
  #endep .ep-in { display: flex; flex-direction: column; align-items: center; gap: 22px; padding: 0 8vw; text-align: center; }
  #endep .ep-l { opacity: 0; transition: opacity 1.8s ease; font-size: clamp(15px, 2.4vw, 20px); letter-spacing: .06em; } #endep .ep-l.on { opacity: 1; } #endep .ep-l small { font-size: 12px; opacity: .6; letter-spacing: .2em; }
  #endep .ep-dm { display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 12px 14px; border-radius: 14px; background: #1c1a22; box-shadow: 0 0 0 1px #2c2934; max-width: 340px; }
  #endep .ep-av { flex: none; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f2c766, #d08a3a); color: #2a1806; font-weight: 800; }
  #endep .ep-dm b { font-size: 12px; opacity: .8; } #endep .ep-dm p { margin: 4px 0 0; font-size: 14px; }
  #endep .ep-note { display: block; margin-top: 8px; } #endep .end { letter-spacing: .5em; opacity: .8; }
  #endep .ep-go { opacity: 0; transition: opacity 1.4s; padding: 8px 16px; border: 0; cursor: pointer; font: 700 13px 'Galmuri11', serif; color: #2a1806; background: #f2c766; box-shadow: 0 0 0 2px #2a1806, 0 0 0 4px #f2c766; } #endep .ep-go.on { opacity: 1; } #endep { transition: opacity 1s, background 2.4s ease; } #endep .ep-in { transition: opacity .9s; } #endep.war { background: radial-gradient(ellipse at 50% 70%, #2a1410, #0a0607 75%); } #endep.vow { background: radial-gradient(ellipse at 50% 60%, #1e1a10, #08070a 75%); }
  #endep .ep-post { max-width: 420px; padding: 14px 18px; background: #e9dcc0; color: #3a2414; box-shadow: 0 0 0 2px #5a3a20, 0 6px 0 #00000080; transform: rotate(-1deg); text-align: left; } #endep .ep-post b { display: block; font-size: 13px; letter-spacing: .3em; color: #8a2a18; margin-bottom: 6px; } #endep .ep-post p { margin: 0 0 6px; font-size: 15px; line-height: 1.7; } #endep .ep-post small { opacity: .7; letter-spacing: .05em; }
  #endep .ep-say { max-width: 620px; } #endep .ep-say b { display: block; font-size: 12px; color: #c9a25a; letter-spacing: .2em; margin-bottom: 6px; } #endep .ep-say p { margin: 0; line-height: 1.8; }
  #endep .ep-ch { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; } #endep .ep-ch button { padding: 10px 18px; border: 0; cursor: pointer; font: 700 14px 'Galmuri11', serif; color: #2a1806; background: #f2d6a8; box-shadow: 0 0 0 2px #2a1806, 0 0 0 4px #f2d6a8; transition: opacity .6s; } #endep .ep-ch button:disabled { opacity: .3; cursor: default; } #endep .ep-ch button.on { opacity: 1; background: #f2c766; }
  #endls { position: fixed; inset: 0; z-index: 300; display: flex; align-items: flex-end; justify-content: center; padding: 0 8vw 14vh; background: rgba(8,7,10,0); color: #f3ece0; font-family: 'Galmuri11', serif; transition: background 2.2s ease; pointer-events: all; }
  #endls.flash { background: rgba(255,250,235,.85) !important; transition: background .08s; }
  #endls.dim { background: linear-gradient(to top, rgba(8,7,10,.88) 0%, rgba(8,7,10,.35) 55%, rgba(8,7,10,.15) 100%); } #endls.black { background: #0c0a10; }
  #endls .ls-in { display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; transition: opacity 1.2s; }
  #endls .ls-l { opacity: 0; transform: translateY(6px); transition: opacity 1.6s ease, transform 1.6s ease; font-size: clamp(15px, 2.4vw, 20px); letter-spacing: .05em; line-height: 1.7; text-shadow: 0 2px 6px #000; } #endls .ls-l.on { opacity: 1; transform: none; }
  #endls .ls-flash { font-size: clamp(20px, 3.6vw, 30px); letter-spacing: .3em; color: #fff6d8; }
  #endcr.pre { opacity: 0; } #endcr { transition: opacity 2.4s ease; } #endcr.pre .cr-roll { animation-play-state: paused; } #endcr .cr-roll { animation-delay: 1.6s; }
  #endep .ep-next { display: block; font-size: clamp(22px, 4vw, 34px); color: #f2e2b8; letter-spacing: .24em; margin-bottom: 8px; text-shadow: 0 0 18px rgba(242,199,102,.35); } #endep .ep-l.next { transition-duration: 2.6s; } #endep .ep-l.next small { opacity: .6; letter-spacing: .3em; }
  #endep .ep-big { display: block; font-size: clamp(24px, 4.6vw, 38px); color: #f2c766; letter-spacing: .14em; margin-bottom: 8px; } #endep .ep-l.end small { opacity: .75; letter-spacing: .3em; }`;
  document.head.appendChild(st);
})();
