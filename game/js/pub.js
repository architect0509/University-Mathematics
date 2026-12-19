/* =========================================================================
 * 벨레스타 연대기 — 선술집 「p = 0.049」 + 선술집의 진검승부 (pub.js)
 *  · 마을 광장 근처 민가 하나가 넓은 선술집이 된다. 게임 안에서도 들어갈 수 있지만 딱히 할 일은 없다
 *    (사회자 피존 3세와 고드릭 형이 한마디씩 할 뿐)
 *  · 로비의 「선술집의 진검승부」(play.html?quiz=1)로 들어오면: 밖으로 못 나가는 선술집 (다른 UI 없음).
 *    이것저것 조사할 수 있고, 고드릭 형 옆 빈 의자에 앉으면 컷씬 → 파트 선택(전부 / 7~10장) →
 *    ⭐ 별문제(finals.js)를 연달아 풀며 고드릭 형과 점수 대결 (launch.js 가 openPub · PUB_DUEL 사용)
 *  · 진검승부에서 푼 문제는 저장에 남지 않는다 (최고 점수만 hub_quizshow 에)
 * ========================================================================= */
'use strict';
(function () {
  if (typeof NPCS === 'undefined' || typeof MAPS === 'undefined') return;
  const PUB_NAME = '선술집 「p = 0.049」';
  const ROWS = [
    '#########################',
    '#########################',
    '#k_H_B_q___________q_B_k#',
    '#_____QQQQQQQQQQQQQ_____#',
    '#_______________________#',
    '#_th_th___rrrrr___th_th_#',
    '#_________rr0rr_________#',
    '#_th_th___rrrrr___th_th_#',
    '#_______________________#',
    '#H___th___th1___th__th_H#',
    '#X______________________#',
    '#n_H______________H____n#',
    '###########D#############'];
  const SEAT = [11, 9];  // 진검승부 자리 (고드릭 형 바로 왼쪽 빈 의자)
  window.PUB_SEAT = SEAT;

  const copy = o => JSON.parse(JSON.stringify(o || {}));
  const pick2 = a => a[Math.floor(Math.random() * a.length)];
  const pl = (NPCS.pigeon && NPCS.pigeon.look) || { kind: 'pigeon' };
  const gl = (NPCS.godric && NPCS.godric.look) || {};
  // 🙅 진검승부 밖에서 문제를 내 달라고 하면 다들 저마다의 이유로 거절한다
  const NOQ = {
    qs_rival: '「문제를? 내가? 내가 문제를 낼 수 있었으면 13연패를 했겠냐?」\n고드릭 형이 잔을 들어 얼굴을 가린다.',
    p_bard: '「문제 대신 노래는 어때? 라~ 정규분포~」\n「…싫어? 그럼 문제도 없어. 예술가는 상처받았어.」',
    p_dice: '「문제? 주사위 굴려서 6 나오면 내 줄게.」\n(데구르르) …3이다.\n「봐, 운명이 안 된대.」',
    p_mage: '「건배 중에는 마법도 문제도 안 나와! 규칙이야!」\n「…방금 만든 규칙이지만 유의미해.」',
    p_arm: '「나한테 팔씨름으로 이기면 내 줄게.」\n(손을 잡자마자 테이블에 붙었다.)\n「다음 기회에.」',
    p_merch: '「문제 한 개에 5G. …외상은 안 돼. 고드릭 형 때문에 외상 장부가 꽉 찼거든.」',
    p_cheer: '「나는 응원 담당이야! 문제는 출제 담당한테! …출제 담당은 오늘 기분이 안 좋대!」',
    p_knight: '「입에 닭다리가 있어서 문제를 낼 수가 없다. 기사도란 그런 것이다.」 (냠냠)',
    p_gran: '「문제? 우리 손주가 그러는데 할미가 내는 문제는 표본이 너무 오래됐대. 호호호.」',
    p_nerd: '「문제를 내려면 먼저 표본을 30개 이상 모아야 해. 지금 27개야.」\n「…28개. 아니 27개. 하나 쏟았어.」',
    p_pigeon: '「문제는 피존 3세 담당이야. 근데 오늘 그 녀석 기분이 별로래. 나한테도 안 내 줘.」\n「…구구.」',
    p_sleepy: '「지금 테이블 두드리느라 바빠! 쿵! 쿵! 문제는 내일! 쿵!」',
    p_poet: '「문제라니… 내 인생 자체가 풀리지 않는 문제인걸…」\n(시인이 창밖을 본다. 창밖은 벽이다.)'
  };
  const askAct = id => ({ t: '문제 하나 내 달라고 한다', go: () => ({ _pub: true, who: id, mood: 'happy', desc: NOQ[id], choices: [] }) });
  NPCS.qs_host = { n: '피존 3세', title: '진검승부 사회자 · 피존 2세의 사촌', map: 'pub', pic: 'pigeon', look: Object.assign(copy(pl), { cloth: '#c8403a', crown: true }), mood: 'happy', aff: 0, noQuiz: true,
    intro: '무대 위 비둘기가 실크해트를 고쳐 쓴다. 「구구! 어서 오시오. 여기는 「선술집의 진검승부」가 열리는 곳이오. …오늘은 쉬는 날이오.」',
    again: ['「구구. 진검승부가 없는 날엔 나도 그냥 비둘기요. 빵 있소?」', '「사촌 피존 2세보다 내가 모자가 0.049cm 더 크오. 유의미하오.」', '피존 3세가 마이크 대신 옥수수를 들고 발성 연습을 한다. 「아- 아- 구구-」'],
    topic: '진검승부의 규칙은 하나요. 먼저 맞히면 이기오. 늦게 맞히면 덜 이기오. 틀리면… 고드릭 형이 웃소.',
    acts: [{ t: '문제 하나 내 달라고 한다', go: () => ({ _pub: true, who: 'qs_host', mood: 'sad', desc: pick2(['피존 3세가 고개를 홱 돌린다.\n「구구. 오늘은 그럴 기분이 아니오.」\n(…모자 깃털이 축 처져 있다.)', '「구구… 오늘은 그럴 기분이 아니오.」\n피존 3세가 옥수수 알갱이를 하나씩 세기 시작한다. 세다가 한숨을 쉰다.\n「기분의 p값이 너무 크오. 기각할 수가 없소.」', '「문제? 오늘은 그럴 기분이 아니오. 구구.」\n「내일 다시 오시오. 내일의 기분은… 독립 시행이니까.」']), choices: [] }) }, LEAVE] };
  NPCS.qs_rival = { n: '고드릭 형', title: '고드릭의 쌍둥이 형 · 진검승부 13연패', map: 'pub', pic: 'godric', look: Object.assign(copy(gl), { cloth: '#3a5a8a' }), mood: 'happy', aff: 0, noQuiz: true,
    intro: '고드릭과 똑같이 생긴 아저씨가 잔을 내려놓는다. 「동생 놈 아니다. 형이다. 3분 먼저 태어났지. 그러니까 내가 3분만큼 더 똑똑하다!」',
    again: ['「진검승부 13연패? 그건 표본이 작아서 그래. 30연패는 해 봐야 알지.」', '「신뢰구간? 난 내 자신을 100% 신뢰한다. 구간 따위 없어!」', '고드릭 형이 맥주 거품으로 정규분포를 그린다. 꼬리가 길다. 아주 길다.'],
    topic: '내가 왜 지냐고? 문제가 나보다 어려워서 그래. 간단하지?',
    acts: [askAct('qs_rival'), LEAVE] };

  // 북적북적한 단골손님들 (의자에 앉거나 카운터 앞을 서성인다)
  const PATRONS = [
    ['p_bard', '술 취한 음유시인', 'owen', '#7a3a8a', ['「라~ 정규분포~ 종 모양~ 내 마음도~ 종 모양~」', '「한 곡 더? 앵콜은 유의수준 5%에서 기각이야.」']],
    ['p_dice', '주사위 도박꾼', 'godric', '#3a6a3a', ['「여섯 번 연속 6이 나왔어. 다음엔 6이 안 나올 차례야!」 (도박사의 오류다)', '「확률? 그런 건 지는 놈들이나 따지는 거지.」']],
    ['p_mage', '건배 마법사', 'toby', '#3a4a8a', ['「건배! 표본평균의 분산은 σ²/n! 그러니까 많이 모일수록 덜 흔들린다! 오늘처럼!」', '「내 잔에 마법을 걸었어. 비워도 비워도 기댓값만큼 다시 찬다!」']],
    ['p_arm', '팔씨름 챔피언', 'bruno', '#8a3a2a', ['「팔씨름 할래? 내 승률은 95% 신뢰구간으로 [0.93, 0.97]이다.」', '「고드릭 형? 걔는 팔씨름도 13연패야.」']],
    ['p_merch', '외상 장부 상인', 'gregory', '#6a5a2a', ['「고드릭 형 외상이 이번 달에만 49G야. 유의미하게 많아.」', '「장사의 비결? 표본을 크게 받고 이윤을 작게 남기는 거지.」']],
    ['p_cheer', '진검승부 응원단장', 'minji', '#c84a6a', ['「도전자 파이팅~! 고드릭 형은… 음… 건강 파이팅~!」', '「응원 구호 연습 중! 기각! 기각! 귀무가설 기각!」']],
    ['p_knight', '야식 먹는 기사', 'leon', '#5a5a6a', ['「이 닭다리… 표본으로 하나 더 시켜야겠어.」', '「기사도의 첫째 조건: 야식은 나눠 먹지 않는다.」']],
    ['p_gran', '수다쟁이 할머니', 'marta', '#6a3a5a', ['「우리 손주가 그러는데, p값이 작으면 좋은 거라더라. 우리 손주 키도 작은데.」', '「옛날엔 표준편차 대신 눈대중을 썼지. 다 맞았어. 아마도.」']],
    ['p_nerd', '통계 덕후', 'hans', '#2a5a7a', ['「여기 손님 수를 세 봤어. 평균 17.3명, 표준편차 2.1명. 오늘은 이상치야!」', '「맥주 거품 높이 분포를 조사 중이야. 정규분포가 아니야. 흥미로워.」']],
    ['p_pigeon', '비둘기 조련사', 'elena', '#4a7a5a', ['「피존 3세는 내가 키웠어. 사회 보는 건 독학이야.」', '「구구. …아 미안, 직업병.」']],
    ['p_sleepy', '테이블 두드리는 손님', 'hans', '#5a4a3a', ['「쿵! 쿵! 진검승부! 진검승부! 오늘은 고드릭 형이 이긴다에 1G!」', '「배당률? 내 계산으론 49 대 1이야. 그래도 건다! 낭만이니까!」']],
    ['p_poet', '한숨 쉬는 시인', 'elena', '#8a6a9a', ['「신뢰구간 밖에 있는 너… 그게 바로 나야…」', '「나의 사랑은 이상치. 아무도 이해하지 못해.」']]
  ];
  (function addPatrons() {
    const chairs = []; ROWS.forEach((r, y) => r.split('').forEach((c, x) => { if (c === 'h' && !(x === SEAT[0] && y === SEAT[1])) chairs.push([x, y]); }));
    const stand = [[4, 4], [9, 4], [15, 4], [20, 4], [6, 11], [17, 10]];
    PATRONS.forEach(([id, title, from, cloth, lines], i) => {
      const src = NPCS[from] && NPCS[from].look ? copy(NPCS[from].look) : {};
      const pos = i < chairs.length - 2 ? chairs[(i * 5) % chairs.length] : stand[i % stand.length];
      NPCS[id] = { n: title, title: '선술집 단골', map: 'pub', look: Object.assign(src, { cloth }), mood: 'happy', aff: 0, noQuiz: true, at: pos, wander: i >= chairs.length - 2 ? 1 : 0,
        intro: lines[0], again: lines, topic: lines[lines.length - 1], acts: [askAct(id), LEAVE] };
    });
    // 의자 자리가 겹치지 않게
    const used = new Set(); PATRONS.forEach(([id]) => { const n = NPCS[id]; let k = 0; while (used.has(n.at.join(',')) && k < chairs.length) { n.at = chairs[(chairs.indexOf(n.at) + 1 + k) % chairs.length] || n.at; k++; } used.add(n.at.join(',')); });
  })();
  // 선술집은 밤이면 촛불 · 벽난로만 빛나는 아늑한 어둠 (실내지만 밤을 탄다)
  if (typeof nightAmount === 'function') {
    const _na = nightAmount;
    window.nightAmount = nightAmount = function () {
      if (MAP && MAP.pub) { const p = typeof dayPhase === 'function' ? dayPhase() : .3; if (window._pubDuel) return .52; if (p < .55 || p >= .95) return 0; return p < .65 ? (p - .55) / .1 * .5 : .5; }
      return _na.apply(this, arguments);
    };
  }

  // 마을 민가 하나(광장에서 두 번째로 가까운 집)를 선술집으로
  let PUB_DOOR = null;
  if (typeof buildHomes === 'function') {
    const _bh = buildHomes;
    window.buildHomes = buildHomes = function () {
      const r = _bh.apply(this, arguments);
      try { makePub(); } catch (e) { console.warn('[pub]', e); }
      return r;
    };
  }
  function makePub() {
    const T = MAPS.town; if (!T) return;
    const doors = [];
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) if (T.g[y][x] === 'E') doors.push([x, y]);
    const d2 = ([x, y]) => (x - T.cx) ** 2 + (y - T.cy) ** 2;
    const bad = d => (typeof ONSEN_DOOR !== 'undefined' && ONSEN_DOOR && d[0] === ONSEN_DOOR[0] && d[1] === ONSEN_DOOR[1]) || (typeof SEO_DOOR !== 'undefined' && SEO_DOOR && d[0] === SEO_DOOR[0] && d[1] === SEO_DOOR[1]);
    PUB_DOOR = doors.filter(d => !bad(d)).sort((a, b) => d2(a) - d2(b))[0];
    if (!PUB_DOOR) return;
    const [x, y] = PUB_DOOR;
    delete MAPS[`home_${x}_${y}`]; if (T.arrive) delete T.arrive[`home_${x}_${y}`];
    const m = roomFromRows('pub', { name: PUB_NAME, theme: 'interior', music: 'pub', npcs: ['qs_host', 'qs_rival'], signs: [], rows: ROWS });
    let dx = 0, dy = 0; for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.g[j][i] === 'D') { dx = i; dy = j; }
    m.arrive = { town: [dx, dy - 1, 3] }; m.exitTo = 'town'; m.homeDoor = [x, y]; m.seed = 4900; m.pub = true; m.fit = 17;
    m.desc = '왁자지껄한 선술집. 가운데 무대에 「선술집의 진검승부」 현수막이 걸려 있다. 오늘은 승부가 없는 날이라 다들 그냥 마신다.';
    MAPS.pub = m;
    (T.arrive = T.arrive || {}).pub = [x, y + 1, 0];
    (T.labels = T.labels || []).push({ x, y: y - 1, text: '🍺 ' + PUB_NAME });
  }
  if (typeof enterHome === 'function') {
    const _eh = enterHome;
    window.enterHome = enterHome = function (x, y) {
      if (PUB_DOOR && x === PUB_DOOR[0] && y === PUB_DOOR[1] && MAPS.pub) {
        warpTo('pub', null, null);
        if (!flag('visit_pub')) setTimeout(() => { if (MAP && MAP.id === 'pub') toast('🍺 ' + MAPS.pub.desc); }, 800);
        return true;
      }
      return _eh.apply(this, arguments);
    };
  }

  // 선술집 가구 한마디 (게임 안 · 진검승부 둘 다)
  const OBJ = {
    Q: ['바 카운터', 'table', ['끈적하다. 무엇이 쏟아졌는지는 묻지 않기로 한다.', '카운터에 새겨진 낙서: 「고드릭 형 바보」. 그 아래: 「고드릭 형이 씀」.', '메뉴판: 맥주 5G · 우유 5G · 「p값 0.049 칵테일」 49G (유의미하게 비쌈)']],
    t: ['탁자', 'table', ['탁자 위에 누군가 정규분포를 그려 놓았다. 맥주 거품으로.', '탁자가 살짝 기운다. 기울기 b₁ = 0.03. 유의하지 않다.', '탁자에 동전 하나가 붙어 있다. 앞면이다. 떼어지지 않는다.']],
    h: ['의자', 'chair', ['평범한 의자다. 앉으면 엉덩이가 따뜻하다. 방금 누가 앉아 있었다.', '의자 다리 하나가 짧다. 표본오차다.']],
    n: ['긴 의자', 'chair', ['긴 의자. 고드릭 형이 여기서 자다가 떨어진 자국이 있다.']],
    H: ['술통', 'barrel', ['술통이다. 「표본 1번」이라고 적혀 있다. 표본 2번은 고드릭 형이 마셨다.', '귀를 대 보니 찰랑찰랑. 반쯤 찬 것 같다. 반쯤 빈 것 같기도 하다.']],
    X: ['나무 상자', 'crate', ['상자에 「깨지기 쉬움 · 귀무가설」이라고 적혀 있다.', '상자 안에서 구구 소리가 난다. …열지 않기로 한다.']],
    k: ['술병 선반', 'cauldron', ['색색의 술병. 라벨: 「카이제곱 증류주 · 자유도 4」.', '「이 병은 장식용입니다 (진짜로)」라는 쪽지.']],
    B: ['책장', 'book', ['「술 마시며 배우는 회귀분석」, 「맥주 거품의 중심극한정리」… 다 술 얘기다.', '책 사이에 영수증이 끼어 있다. 고드릭 형 외상 49G.']],
    q: ['벽난로', 'fire', ['타닥타닥. 불꽃이 정규분포처럼 위아래로 흔들린다.', '벽난로 앞이 제일 명당이다. 비둘기 깃털이 몇 개 떨어져 있다.']],
    r: ['무대 융단', 'table', ['진검승부 무대다. 「도전자 대기석은 고드릭 형 옆」이라는 팻말이 있다.']]
  };
  window.pubObjTurn = function (c, x, y) {
    const o = OBJ[c]; if (!o) return null;
    const k = (x * 7 + y * 13 + ((window._pubPoke = (window._pubPoke || 0) + 1))) % o[2].length;
    return { _pub: true, title: o[0], obj: o[1], desc: o[2][k], choices: [{ t: '확인', kind: 'ignore', run: () => null }] };
  };
  if (typeof interact === 'function') {
    const _in = interact;
    window.interact = interact = function () {
      try {
        if (MAP && MAP.id === 'pub' && !dlgOpen && !panelOpen && !(window.PUB_DUEL && PUB_DUEL.busy())) {
          const t = findTarget();
          if (!t || (t.tile && t.minor)) { const [fx, fy] = frontTile(); const c = MAP.g[fy] && MAP.g[fy][fx]; const tn = window.pubObjTurn(c, fx, fy); if (tn) { sfx('tap'); openTurn(tn); return; } }
        }
      } catch (e) {}
      return _in.apply(this, arguments);
    };
  }

  // 진검승부 모드: 빈 의자 위에 반짝이는 표시 (월드 좌표, 매 프레임)
  if (typeof drawOnsenSteam === 'function') {
    const _ds = drawOnsenSteam;
    window.drawOnsenSteam = drawOnsenSteam = function (ctx, t) {
      const r = _ds.apply(this, arguments);
      try { if (MAP && MAP.pub && MAP.lights && !MAP.lights._pub) { MAP.lights._pub = 1; for (let y = 0; y < MAP.h; y++) for (let x = 0; x < MAP.w; x++) if (MAP.g[y][x] === 't' && (x + y) % 2 === 0) MAP.lights.push([x, y, 'q']); MAP.lights.push([12, 6, 'F']); } } catch (e) {}
      try {
        if (window._pubDuel && MAP && MAP.id === 'pub' && !(window.PUB_DUEL && PUB_DUEL.busy())) {
          const [x, y] = SEAT, bob = Math.round(Math.sin(t / 260) * 2), px = x * 16, py = y * 16;
          const a = .35 + .25 * Math.sin(t / 300);
          ctx.fillStyle = `rgba(255,214,106,${a})`; ctx.fillRect(px + 1, py + 1, 14, 14);
          ctx.fillStyle = '#2a1a10'; ctx.fillRect(px + 5, py - 15 + bob, 7, 9); ctx.fillRect(px + 6, py - 5 + bob, 5, 2);
          ctx.fillStyle = '#ffd36a'; ctx.fillRect(px + 6, py - 14 + bob, 5, 7); ctx.fillRect(px + 7, py - 4 + bob, 3, 1);
          ctx.fillStyle = '#2a1a10'; ctx.fillRect(px + 8, py - 13 + bob, 1, 4); ctx.fillRect(px + 8, py - 8 + bob, 1, 1);
        }
      } catch (e) {}
      return r;
    };
  }

  // =======================================================================
  // 선술집의 진검승부 (로비 전용)
  // =======================================================================
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sfx = n => { try { AudioSys.sfx(n); } catch (e) {} };
  const PN = () => (typeof S !== 'undefined' && S && S.name) || '모험가';
  const TIME = 30; // 문제당 초
  const L = {
    hello: ['구구! 신사 숙녀 여러분, 그리고 비둘기 여러분! 「선술집의 진검승부」에 오신 걸 환영하오!', '오늘의 도전자는 ${P}! 그리고… 13연패의 사나이, 고드릭 형이오!', '규칙은 간단하오. 별문제를 풀고, 먼저 맞히면 보너스, 연속으로 맞히면 더 보너스요. 틀리면 고드릭 형이 웃소.'],
    rivalHello: ['「오늘은 이긴다. 어젯밤 꿈에서 모든 답이 3번이었거든!」', '「잘 봐 둬라. 14연패를 막는 남자의 얼굴이다.」', '「나 오늘 맥주 대신 우유 마셨다. 뇌가 하얘졌어. 좋은 뜻으로!」'],
    qIntro: ['다음 문제요! 구구!', '이번 문제는 교수님들이 시험에 꼭 낸다는 그 문제요.', '자, 숨 고르시오. 고드릭 형은 숨 고르지 마시오.', '이 문제를 맞히면 옥수수 한 알을 드리오. 비유적으로.', '별이 반짝이는 문제요. 반짝인다고 쉬운 건 아니오.', '방청객 여러분, 조용! …비둘기들도 조용!'],
    rivalBuzz: ['띵!! 「알았다! 아마도!」', '띵! 「이건 감이야. 감은 틀린 적 없어. 오늘 처음 틀릴 수도.」', '띵—! 「동생한테 물어보고 왔다!」', '띵! 「눈 감고 찍었다. 근데 눈을 떠 보니 정답 같아!」', '띵! 「자유도가 날 불렀어.」'],
    rivalOk: ['「봤냐! 이게 형의 품격이다!」', '「크하하! 맞았다! 나도 놀랐다!」', '「역시 꿈에서 본 그 번호야!」 …꿈이 유의미했소.', '고드릭 형이 맥주잔으로 건배한다. 혼자.'],
    rivalNg: ['「…문제가 틀렸어.」', '「잠깐, 이거 몇 번까지 있었지?」', '「난 원래 대립가설 편이야.」', '고드릭 형이 테이블에 이마를 박는다. 쿵. 신뢰도 100%의 소리다.', '「42! …아, 보기에 없구나.」'],
    meOk: ['정답이오! 방청객 비둘기들이 날개를 퍼덕이오!', '정확하오! 고드릭 형의 얼굴이 정규분포처럼 하얘지오.', '훌륭하오! p값이 0.049처럼 짜릿하오!', '정답! 피존 3세가 실크해트를 벗어 던지오. 다시 주우오.'],
    meNg: ['땡! …하지만 실패도 데이터요.', '아쉽소! 고드릭 형이 너무 크게 웃어서 의자에서 떨어지오.', '틀렸소! 그래도 표본이 하나 늘었소.', '오답이오! 방청석에서 동정의 구구 소리가 들리오.'],
    timeout: ['시간 끝! 시계가 기다려 주지 않았소. 시계는 비정하오.', '시간 초과요! 고민은 유의미했으나 늦었소.'],
    streak: ['${N}연속 정답! 연속 보너스요!', '${N}연속! 고드릭 형의 맥주가 미지근해지오!', '${N}연속이오! 이건 우연이 아니오. 기각하시오, 우연을!'],
    win: ['우승자는 ${P}! 고드릭 형은 14연패요! 축하 축하 구구!', '고드릭 형: 「…다음 판은 표본을 늘려서 다시 하자.」'],
    lose: ['우승자는… 고드릭 형?! 진검승부 역사상 처음이오! 비둘기들이 기절하오!', '고드릭 형: 「봤냐 동생아!!! 형이 이겼다!!!」 (동생은 여관에서 자고 있다)'],
    draw: ['동점이오! 이런 일은 p = 0.049의 확률로 일어나오!', '고드릭 형: 「무승부는 진 게 아니다. 그러니까 내가 이긴 거다.」']
  };
  const fill = (s, o) => s.replace(/\$\{P\}/g, esc(PN())).replace(/\$\{N\}/g, o && o.n || '');

  function starQs() {
    const qs = (typeof QUIZ !== 'undefined' ? QUIZ : []).filter(q => q.star && q.a && q.w && q.w.length);
    return qs.map(q => ({ id: q.id, ch: q.ch, q: q.q, a: q.a, w: q.w.slice(0, 2), lab: q.lab || '', s: (typeof QUIZ_HELP !== 'undefined' && QUIZ_HELP[q.id] && QUIZ_HELP[q.id].s) || [q.ex || ''] }));
  }
  const REC = 'hub_quizshow';
  const rec = () => { try { return JSON.parse(localStorage.getItem(REC) || 'null') || { best: 0, plays: 0, wins: 0 }; } catch (e) { return { best: 0, plays: 0, wins: 0 }; } };
  const setRec = r => { try { localStorage.setItem(REC, JSON.stringify(r)); } catch (e) {} };

  let G = null; // 지금 판
  let onLeave = null, PART = 0;
  const PARTS = [[0, '전부', '7~10장 별문제 전부'], [7, '7장', '추정 · 신뢰구간'], [8, '8장', '가설검정'], [9, '9장', '범주형 자료분석'], [10, '10장', '회귀분석']];
  // 자리에 앉으면: 컷씬 → 파트 고르기 → 대결
  window.PUB_DUEL = {
    busy: () => !!document.getElementById('qs') || !!document.getElementById('duel-cut'),
    start(opt) {
      onLeave = (opt && opt.onLeave) || null;
      css();
      cutscene(() => { build(); partSelect(); });
    }
  };
  function leave() {
    stopTimer(); removeEventListener('keydown', onKey, true);
    const ov = document.getElementById('qs'); if (ov) ov.remove();
    G = null; sfx('back');
    if (onLeave) onLeave();
  }
  function build() {
    let ov = document.getElementById('qs'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'qs';
    ov.innerHTML = `
      <div class="qs-top">
        <div class="qs-title"><b>선술집의 진검승부</b><span id="qs-round">별문제 대결</span></div>
        <div class="qs-score">
          <div class="qme"><small>${esc(PN())}</small><b class="num" id="qs-me">0</b><em id="qs-streak"></em></div>
          <i>VS</i>
          <div class="qrv"><small>고드릭 형</small><b class="num" id="qs-rv">0</b><em id="qs-rstreak"></em></div>
        </div>
        <button type="button" class="qs-x" id="qs-x">자리에서 일어나기</button>
      </div>
      <div class="qs-host"><img class="qs-pic" src="assets/portraits/cut/pigeon.webp" alt=""><div class="qs-say"><small>사회자 · 피존 3세</small><p id="qs-host"></p></div></div>
      <div class="qs-rival"><div class="qs-say r"><small>옆자리 · 고드릭 형</small><p id="qs-rtalk"></p></div><img class="qs-pic" src="assets/portraits/cut/godric.webp" alt=""></div>
      <div class="qs-card" id="qs-card"></div>`;
    document.body.appendChild(ov);
    ov.querySelector('#qs-x').onclick = leave;
    removeEventListener('keydown', onKey, true); addEventListener('keydown', onKey, true);
    G = { qs: [], i: -1, me: 0, rv: 0, st: 0, rst: 0, ok: 0, rok: 0, phase: 'part' };
    paintScore();
  }
  // ---- 컷씬: 불이 꺼지고 스포트라이트, 사회자 등장, 고드릭 형의 도발
  function cutscene(done) {
    const pg = (typeof playerGender === 'function' ? playerGender() : 'm');
    const ME = `assets/portraits/player_${pg}_cut.webp`;
    const lines = [
      [null, '', '빈 의자에 앉자, 선술집의 등불이 하나둘 꺼진다.'],
      [null, '', '쿵. 쿵. 무대 쪽에서 북소리. 손님들이 일제히 잔을 내려놓는다.'],
      ['assets/portraits/cut/pigeon.webp', '피존 3세', '구구!! 신사 숙녀, 그리고 비둘기 여러분! 오늘 밤도 열리오. 「선술집의 진검승부」!!'],
      ['assets/portraits/cut/godric.webp', '고드릭 형', '…또 왔냐, 꼬맹이. 그 의자에 앉았다는 건 각오는 됐다는 거지? (잔을 쾅 내려놓는다)'],
      [ME, PN(), '…저, 맥주 말고 우유 주세요.'],
      ['assets/portraits/cut/pigeon.webp', '피존 3세', '도전자가 우유를 주문했소!! 이건 명백한 선전포고요!!'],
      ['assets/portraits/cut/godric.webp', '고드릭 형', '크윽… 우유라니… 뼈까지 강해질 셈이냐…! 좋다, 덤벼라!!'],
      [null, '', '스포트라이트가 두 사람을 비춘다. 진검승부가 시작된다.']
    ];
    const ov = document.createElement('div'); ov.id = 'duel-cut';
    ov.innerHTML = '<i class="bar t"></i><i class="bar b"></i><div class="dc-spot"></div><div class="dc-box"><img alt=""><div><small></small><p></p></div><span class="dc-k">클릭 · Enter ▸</span></div><button type="button" class="dc-skip">건너뛰기 ▸▸</button>';
    document.body.appendChild(ov);
    try { if (typeof cam !== 'undefined') cam.target = Math.min(cam.target * 1.35, 9); } catch (e) {}
    sfx('door');
    let i = -1, busy = false;
    const box = ov.querySelector('.dc-box'), img = box.querySelector('img'), nm = box.querySelector('small'), tx = box.querySelector('p');
    const end = () => {
      if (!ov.isConnected) return;
      removeEventListener('keydown', kd, true);
      ov.classList.add('out'); try { if (typeof cam !== 'undefined' && typeof targetZoom === 'function') cam.target = targetZoom(); } catch (e) {}
      setTimeout(() => { ov.remove(); done(); }, 500);
    };
    const step = () => {
      if (busy) return; i++;
      if (i >= lines.length) return end();
      const [pic, who, t] = lines[i];
      if (i === 2) { ov.classList.add('lit'); sfx('level'); }
      box.classList.toggle('nar', !pic); img.style.display = pic ? '' : 'none'; if (pic) { img.src = pic; img.onerror = () => { img.style.display = 'none'; }; }
      nm.textContent = who; tx.textContent = t; box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
      sfx(pic ? 'blip' : 'tap'); busy = true; setTimeout(() => { busy = false; }, 250);
    };
    const kd = e => { if (['Enter', ' ', 'e', 'E', 'z', 'Z'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); step(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(); } else e.stopImmediatePropagation(); };
    addEventListener('keydown', kd, true);
    ov.addEventListener('click', e => { if (e.target.closest('.dc-skip')) return end(); step(); });
    setTimeout(step, 700);
  }
  // ---- 파트 고르기
  function partSelect() {
    const all = starQs();
    G.phase = 'part'; G.me = G.rv = G.st = G.rst = G.ok = G.rok = 0; paintScore();
    $q('#qs-round').textContent = '파트를 고르시오';
    host('구구! 어느 파트로 붙겠소? 전부 고르면 별문제 ' + all.length + '개 마라톤이오!'); rtalk(pick(L.rivalHello));
    const r = rec();
    card(`<div class="qs-intro"><h3>⚔ 어느 파트로 붙을까?</h3>
      <div class="qs-parts">${PARTS.map(([ch, n, d], k) => { const c = all.filter(q => !ch || q.ch === ch).length; return `<button type="button" data-ch="${ch}" ${c ? '' : 'disabled'}><kbd>${k + 1}</kbd><b>${n}</b><span>${d}</span><em>${c}문제</em></button>`; }).join('')}</div>
      <ul><li>맞히면 <b>+100</b> · 고드릭 형보다 먼저 맞히면 <b>+50</b> · 연속 정답 보너스</li><li>문제당 ${TIME}초 · 숫자키 1~3으로 답하기</li></ul>
      <small class="qs-k">최고 점수 ${r.best} · ${r.plays}판 ${r.wins}승</small></div>`);
    $q('#qs-card').querySelectorAll('.qs-parts button').forEach(b => b.onclick = () => { sfx('select'); begin(+b.dataset.ch); });
    setTimeout(() => { try { $q('.qs-parts button').focus(); } catch (e) {} }, 60);
  }
  function begin(ch) {
    PART = ch;
    G = Object.assign(G, { qs: shuffle(starQs().filter(q => !ch || q.ch === ch)), i: -1, me: 0, rv: 0, st: 0, rst: 0, ok: 0, rok: 0, phase: 'intro' });
    paintScore();
    host(fill(L.hello[1])); rtalk(pick(L.rivalHello));
    setTimeout(() => { if (G && G.phase === 'intro') next(); }, 1200);
    card(`<div class="qs-intro"><h3>${ch ? ch + '장' : '전부'} · 별문제 ${G.qs.length}개</h3><p>${esc(PN())} <b>VS</b> 고드릭 형</p><p class="qs-k">곧 첫 문제가 나와요…</p></div>`);
  }
  function next() {
    G.i++;
    if (G.i >= G.qs.length) return finish();
    const Q = G.qs[G.i];
    G.phase = 'q'; G.pick = null; G.rpick = null; G.rAt = null; G.t0 = performance.now();
    G.opts = shuffle([Q.a].concat(Q.w));
    // 고드릭 형: 대략 반쯤 맞힌다. 버저는 5~20초 사이
    G.rCorrect = Math.random() < 0.5; G.rTime = 5 + Math.random() * 15;
    $q('#qs-round').textContent = `별문제 ${G.i + 1} / ${G.qs.length}`;
    host(pick(L.qIntro)); rtalk(pick(['「이번 건 쉽다. 내 눈엔 그래 보여.」', '(꿀꺽꿀꺽)', '「잠깐 화장실… 아니다, 문제부터.」', '「…』 (문제를 거꾸로 들고 읽는 중)', '「너 이거 알아? 난 알 것 같기도 하고.」']));
    card(`<div class="qs-q"><div class="qs-lab">⭐ ${esc(Q.lab)}</div><p>${esc(Q.q)}</p>
      <div class="qs-opts">${G.opts.map((o, i) => `<button type="button" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span><i class="rvmark">고드릭 형</i></button>`).join('')}</div>
      <div class="qs-timer"><i id="qs-bar"></i></div><div class="qs-buzz" id="qs-buzz"></div></div>`);
    $q('#qs-card').querySelectorAll('.qs-opts button').forEach(b => b.onclick = () => answer(+b.dataset.i));
    startTimer();
  }
  function startTimer() {
    stopTimer();
    const bar = $q('#qs-bar');
    G.tm = setInterval(() => {
      if (!G || G.phase !== 'q') return stopTimer();
      const t = (performance.now() - G.t0) / 1000;
      if (bar) bar.style.width = Math.max(0, 100 - t / TIME * 100) + '%';
      if (bar) bar.classList.toggle('hurry', t > TIME - 8);
      if (G.rAt == null && t >= G.rTime) rivalBuzz(t);
      if (t >= TIME) answer(-1);
    }, 100);
  }
  function stopTimer() { if (G && G.tm) { clearInterval(G.tm); G.tm = null; } }
  function rivalBuzz(t) {
    G.rAt = t;
    const Q = G.qs[G.i];
    const wrongs = G.opts.map((o, i) => i).filter(i => G.opts[i] !== Q.a);
    G.rpick = G.rCorrect ? G.opts.indexOf(Q.a) : pick(wrongs);
    sfx('blip'); rtalk(pick(L.rivalBuzz));
    const bz = $q('#qs-buzz'); if (bz) { bz.textContent = '🔔 고드릭 형이 버저를 눌렀다! (답은 비밀)'; bz.classList.add('on'); }
  }
  function answer(i) {
    if (!G || G.phase !== 'q') return;
    stopTimer();
    const t = (performance.now() - G.t0) / 1000;
    if (G.rAt == null) { // 내가 먼저 골랐으면 형은 그 뒤에 허둥지둥 고른다
      const Q = G.qs[G.i]; const wrongs = G.opts.map((o, k) => k).filter(k => G.opts[k] !== Q.a);
      G.rpick = G.rCorrect ? G.opts.indexOf(Q.a) : pick(wrongs); G.rAt = t + .5;
    }
    G.phase = 'r'; G.pick = i;
    const Q = G.qs[G.i], ai = G.opts.indexOf(Q.a);
    const meOk = i === ai, rvOk = G.rpick === ai;
    const meFirst = meOk && (!rvOk || t <= G.rAt), rvFirst = rvOk && (!meOk || G.rAt < t);
    let gm = 0, gr = 0;
    if (meOk) { G.st++; G.ok++; gm = 100 + (meFirst ? 50 : 0) + Math.min(5, G.st - 1) * 20; } else G.st = 0;
    if (rvOk) { G.rst++; G.rok++; gr = 100 + (rvFirst ? 50 : 0) + Math.min(5, G.rst - 1) * 20; } else G.rst = 0;
    G.me += gm; G.rv += gr;
    // 보기 표시
    $q('#qs-card').querySelectorAll('.qs-opts button').forEach((b, k) => {
      b.disabled = true;
      if (k === ai) b.classList.add('ans');
      if (k === i && !meOk) b.classList.add('no');
      if (k === i) b.classList.add('mine');
      if (k === G.rpick) b.classList.add('rv');
    });
    sfx(meOk ? 'ok' : 'fail');
    if (i < 0) host(pick(L.timeout));
    else if (meOk && G.st >= 3) host(fill(pick(L.streak), { n: G.st }));
    else host(pick(meOk ? L.meOk : L.meNg));
    rtalk(pick(rvOk ? L.rivalOk : L.rivalNg));
    paintScore(gm, gr);
    const bz = $q('#qs-buzz'); if (bz) bz.classList.remove('on');
    const tag = (ok, g, first) => ok ? `<b class="ok">+${g}</b>${first ? '<small>먼저!</small>' : ''}` : '<b class="ng">+0</b>';
    const res = document.createElement('div'); res.className = 'qs-res';
    res.innerHTML = `<div class="qs-pts"><span>${esc(PN())} ${tag(meOk, gm, meFirst)}</span><span>고드릭 형 ${tag(rvOk, gr, rvFirst)}</span></div>
      ${meOk ? '' : `<div class="qs-sol"><b>풀이</b><ol>${Q.s.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`}
      <button type="button" class="qs-go" id="qs-next">${G.i + 1 >= G.qs.length ? '결과 보기 ▸' : '다음 문제 ▸'}</button><small class="qs-k">Enter</small>`;
    $q('.qs-q').appendChild(res);
    $q('#qs-next').onclick = () => { sfx('select'); next(); };
    setTimeout(() => { try { $q('#qs-next').focus({ preventScroll: true }); res.scrollIntoView({ block: 'nearest' }); } catch (e) {} }, 60);
  }
  function finish() {
    G.phase = 'end'; stopTimer();
    const r = rec(); r.plays++; const win = G.me > G.rv; if (win) r.wins++; const newBest = G.me > r.best; if (newBest) r.best = G.me; setRec(r);
    const lines = win ? L.win : G.me < G.rv ? L.lose : L.draw;
    host(fill(lines[0])); rtalk(lines[1].replace(/^고드릭 형: /, ''));
    sfx(win ? 'level' : 'fail');
    $q('#qs-round').textContent = '최종 결과';
    card(`<div class="qs-end ${win ? 'win' : ''}"><h3>${win ? '🏆 우승!' : G.me < G.rv ? '🍺 고드릭 형 우승?!' : '🤝 무승부'}</h3>
      <div class="qs-fin"><div><small>${esc(PN())}</small><b class="num">${G.me}</b><span>정답 ${G.ok} / ${G.qs.length}</span></div><i>VS</i><div><small>고드릭 형</small><b class="num">${G.rv}</b><span>정답 ${G.rok} / ${G.qs.length}</span></div></div>
      <p class="qs-best">${newBest ? '✨ 새 최고 점수!' : `최고 점수 ${r.best}`} · 지금까지 ${r.plays}판 · ${r.wins}승</p>
      <div class="qs-btns"><button type="button" class="qs-go" id="qs-again">한 판 더 ▸</button><button type="button" class="qs-out" id="qs-out">자리에서 일어나기</button></div></div>`);
    $q('#qs-again').onclick = () => { sfx('select'); partSelect(); };
    $q('#qs-out').onclick = leave;
    setTimeout(() => { try { $q('#qs-again').focus(); } catch (e) {} }, 60);
  }
  function onKey(e) {
    if (!document.getElementById('qs') || !G) return;
    const k = e.key;
    if (G.phase === 'q' && /^[1-3]$/.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); answer(+k - 1); return; }
    if (G.phase === 'part' && /^[1-5]$/.test(k)) { const b = document.querySelectorAll('#qs .qs-parts button')[+k - 1]; e.preventDefault(); e.stopImmediatePropagation(); if (b && !b.disabled) b.click(); return; }
    if (k === 'Enter' || k === ' ') {
      const b = G.phase === 'r' ? $q('#qs-next') : G.phase === 'end' ? $q('#qs-again') : G.phase === 'part' ? document.activeElement && document.activeElement.closest && document.activeElement.closest('.qs-parts button') : null;
      if (b && document.activeElement !== b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
      else if (b) e.stopImmediatePropagation();
      return;
    }
    if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); leave(); return; }
    e.stopImmediatePropagation(); // 이동 · 단축키는 막는다 (자리에 앉아 있다)
  }
  const $q = s => document.querySelector('#qs ' + s) || document.querySelector(s);
  function host(t) { const p = $q('#qs-host'); if (!p) return; p.classList.remove('on'); void p.offsetWidth; p.innerHTML = t; p.classList.add('on'); }
  function rtalk(t) { const p = $q('#qs-rtalk'); if (!p) return; p.classList.remove('on'); void p.offsetWidth; p.innerHTML = esc(t); p.classList.add('on'); }
  function card(h) { const c = $q('#qs-card'); c.innerHTML = h; c.scrollTop = 0; }
  function paintScore(gm, gr) {
    const pop = (id, v, g) => { const el = $q(id); el.textContent = v; if (g) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } };
    pop('#qs-me', G.me, gm); pop('#qs-rv', G.rv, gr);
    $q('#qs-streak').textContent = G.st >= 2 ? `🔥 ${G.st}연속` : '';
    $q('#qs-rstreak').textContent = G.rst >= 2 ? `🍺 ${G.rst}연속` : '';
  }
  function css() {
    if (document.getElementById('qs-css')) return;
    const st = document.createElement('style'); st.id = 'qs-css';
    st.textContent = `
  #qs { position: fixed; inset: 0; z-index: 70; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); gap: 10px 14px; padding: 12px 16px 14px; font-family: 'Galmuri11', sans-serif; color: #2a1a10; pointer-events: none;
    background: linear-gradient(180deg, rgba(20,12,8,.55), rgba(20,12,8,.1) 30%, rgba(20,12,8,.35) 60%, rgba(20,12,8,.8)); }
  #qs > * { pointer-events: auto; }
  #qs .num { font-variant-numeric: tabular-nums; }
  #qs .qs-top { grid-column: 1 / -1; display: flex; align-items: center; gap: 14px; padding: 8px 14px; background: #2a1a12; color: #f3e3c3; box-shadow: 0 0 0 2px #120a06, 0 0 0 4px #c99a5b, 0 6px 0 4px rgba(0,0,0,.35); }
  #qs .qs-title b { display: block; font-size: 18px; color: #ffd36a; letter-spacing: .08em; text-shadow: 2px 2px 0 #7a3a12; }
  #qs .qs-title span { font-size: 11px; color: #c8b08a; }
  #qs .qs-score { margin: 0 auto; display: flex; align-items: center; gap: 14px; }
  #qs .qs-score > div { min-width: 120px; text-align: center; padding: 4px 12px; background: #3a2618; box-shadow: inset 0 0 0 2px #5a3a22; position: relative; }
  #qs .qs-score .qme { box-shadow: inset 0 0 0 2px #ffd36a; } #qs .qs-score .qrv { box-shadow: inset 0 0 0 2px #7aa0e8; }
  #qs .qs-score small { display: block; margin: 0 auto; font-size: 11px; color: #c8b08a; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #qs .qs-score b { font-size: 22px; color: #fff3d0; display: inline-block; } #qs .qs-score b.pop { animation: qsPop .5s ease; }
  #qs .qs-score em { position: absolute; left: 50%; bottom: -16px; transform: translateX(-50%); font-style: normal; font-size: 11px; color: #ffb24a; white-space: nowrap; text-shadow: 1px 1px 0 #000; }
  #qs .qs-score i { font-style: normal; font-weight: 700; color: #ff7a5a; font-size: 16px; text-shadow: 2px 2px 0 #4a1a0a; }
  #qs .qs-x { padding: 6px 12px; border: 0; cursor: pointer; font: 700 12px 'Galmuri11', sans-serif; color: #f3e3c3; background: #5a3a2a; box-shadow: 0 0 0 2px #120a06; }
  #qs .qs-host, #qs .qs-rival { display: flex; align-items: flex-end; gap: 8px; min-width: 0; }
  #qs .qs-rival { justify-content: flex-end; }
  #qs .qs-pic { width: 78px; height: 78px; object-fit: cover; object-position: top; background: #f4e6c8; box-shadow: 0 0 0 2px #2a1a10, 0 0 0 4px #c99a5b; image-rendering: auto; flex: none; }
  #qs .qs-say { position: relative; max-width: 440px; padding: 8px 12px; background: #fff7e6; box-shadow: 0 0 0 2px #2a1a10, 3px 3px 0 2px rgba(0,0,0,.3); }
  #qs .qs-say.r { background: #e8f0ff; }
  #qs .qs-say small { display: block; font-size: 10px; color: #8a6a4a; margin-bottom: 2px; } #qs .qs-say.r small { color: #4a5a8a; }
  #qs .qs-say p { margin: 0; font-size: 13px; line-height: 1.55; } #qs .qs-say p.on { animation: qsIn .35s ease; }
  #qs .qs-card { grid-column: 1 / -1; align-self: end; justify-self: center; width: min(860px, 100%); max-height: 100%; overflow-y: auto; padding: 14px 18px 16px; background: #fbf1dc; box-shadow: 0 0 0 2px #2a1a10, 0 0 0 5px #c99a5b, 0 0 0 7px #2a1a10, 0 10px 0 6px rgba(0,0,0,.35); }
  #qs .qs-lab { display: inline-block; font-size: 11px; padding: 2px 8px; background: #2a1a12; color: #ffd36a; margin-bottom: 8px; }
  #qs .qs-q > p { margin: 0 0 10px; font-size: 15px; line-height: 1.7; }
  #qs .qs-opts { display: grid; gap: 6px; }
  #qs .qs-opts button { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 9px 12px; border: 0; cursor: pointer; font: 14px 'Galmuri11', sans-serif; color: #2a1a10; background: #fff; box-shadow: 0 0 0 2px #2a1a10, 0 3px 0 2px #c9b08a; transition: transform .08s; }
  #qs .qs-opts button:not(:disabled):hover { background: #fff3c4; transform: translateY(-1px); }
  #qs .qs-opts kbd { flex: none; width: 22px; height: 22px; display: grid; place-items: center; font: 700 12px 'Galmuri11', sans-serif; background: #2a1a12; color: #ffd36a; }
  #qs .qs-opts .rvmark { display: none; margin-left: auto; font-style: normal; font-size: 11px; padding: 2px 6px; background: #7aa0e8; color: #0a1a3a; }
  #qs .qs-opts button.rv .rvmark { display: inline-block; }
  #qs .qs-opts button.ans { background: #c8f0b0; box-shadow: 0 0 0 2px #1a4a12, 0 3px 0 2px #5aa84a; }
  #qs .qs-opts button.no { background: #ffd0c4; box-shadow: 0 0 0 2px #6a1a0a, 0 3px 0 2px #d86a4a; }
  #qs .qs-opts button.mine::after { content: '내 답'; position: absolute; left: -8px; top: -8px; font-size: 10px; padding: 1px 5px; background: #ffd36a; color: #2a1a10; box-shadow: 0 0 0 1px #2a1a10; }
  #qs .qs-opts button:disabled { cursor: default; }
  #qs .qs-timer { margin-top: 10px; height: 8px; background: #e0d0b0; box-shadow: 0 0 0 2px #2a1a10; } #qs .qs-timer i { display: block; height: 100%; width: 100%; background: #f2b43a; transition: width .1s linear; } #qs .qs-timer i.hurry { background: #e8503a; animation: qsBlink .5s steps(2) infinite; }
  #qs .qs-buzz { height: 0; overflow: hidden; font-size: 12px; color: #2a4a9a; transition: height .2s; } #qs .qs-buzz.on { height: 20px; margin-top: 6px; animation: qsIn .3s ease; }
  #qs .qs-res { margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
  #qs .qs-pts { display: flex; gap: 16px; font-size: 13px; margin-right: auto; } #qs .qs-pts b.ok { color: #2a8a1a; } #qs .qs-pts b.ng { color: #aa3a2a; } #qs .qs-pts small { margin-left: 4px; font-size: 10px; padding: 1px 4px; background: #ffd36a; }
  #qs .qs-sol { flex-basis: 100%; order: 3; padding: 8px 12px; background: #fff; box-shadow: inset 0 0 0 2px #e0c890; font-size: 12.5px; } #qs .qs-sol b { color: #7a3a12; } #qs .qs-sol ol { margin: 4px 0 0 18px; padding: 0; line-height: 1.7; }
  #qs .qs-go { padding: 10px 18px; border: 0; cursor: pointer; font: 700 14px 'Galmuri11', sans-serif; color: #2a1806; background: #f2c766; box-shadow: 0 0 0 2px #2a1806, 0 4px 0 2px #a87a2a; }
  #qs .qs-go:hover { background: #ffd77a; } #qs .qs-go:active { transform: translateY(2px); box-shadow: 0 0 0 2px #2a1806, 0 2px 0 2px #a87a2a; }
  #qs .qs-out { padding: 10px 16px; border: 0; cursor: pointer; font: 700 14px 'Galmuri11', sans-serif; color: #f3e3c3; background: #5a3a2a; box-shadow: 0 0 0 2px #120a06, 0 4px 0 2px #2a1a12; }
  #qs .qs-k { font-size: 10px; color: #8a6a4a; }
  #qs .qs-intro { text-align: center; } #qs .qs-intro h3, #qs .qs-end h3 { margin: 0 0 6px; font-size: 20px; color: #7a3a12; } #qs .qs-intro p { margin: 0 0 8px; font-size: 15px; } #qs .qs-intro p b { color: #e8503a; }
  #qs .qs-intro ul { display: inline-block; margin: 0 0 12px; padding: 0 0 0 18px; text-align: left; font-size: 13px; line-height: 1.8; }
  #qs .qs-intro .qs-go { display: block; margin: 0 auto 4px; }
  #qs .qs-end { text-align: center; } #qs .qs-end.win h3 { color: #c88a12; text-shadow: 2px 2px 0 #fff0b0; animation: qsPop .7s ease; }
  #qs .qs-fin { display: flex; justify-content: center; align-items: center; gap: 18px; margin: 8px 0; } #qs .qs-fin > div { min-width: 140px; padding: 8px 12px; background: #fff; box-shadow: 0 0 0 2px #2a1a10; }
  #qs .qs-fin small { display: block; font-size: 11px; color: #8a6a4a; } #qs .qs-fin b { display: block; font-size: 28px; } #qs .qs-fin span { font-size: 11px; color: #6a5a4a; } #qs .qs-fin i { font-style: normal; color: #e8503a; font-weight: 700; }
  #qs .qs-best { margin: 6px 0 12px; font-size: 13px; color: #7a3a12; }
  #qs .qs-btns { display: flex; justify-content: center; gap: 10px; }
  #qs ::-webkit-scrollbar-thumb { background: #c99a5b; border: 2px solid #4a2f22; border-radius: 0; }
  #qs .qs-parts { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin: 6px 0 12px; text-align: left; }
  #qs .qs-parts button { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto auto; column-gap: 8px; padding: 10px 12px; border: 0; cursor: pointer; font: 13px 'Galmuri11', sans-serif; color: #2a1a10; background: #fff; box-shadow: 0 0 0 2px #2a1a10, 0 4px 0 2px #c9b08a; }
  #qs .qs-parts button:first-child { background: #ffe9a8; }
  #qs .qs-parts button:not(:disabled):hover, #qs .qs-parts button:focus-visible { background: #fff3c4; transform: translateY(-1px); outline: none; box-shadow: 0 0 0 2px #2a1a10, 0 4px 0 2px #f2b43a; }
  #qs .qs-parts button:disabled { opacity: .4; cursor: default; }
  #qs .qs-parts kbd { grid-row: 1 / 4; align-self: center; width: 22px; height: 22px; display: grid; place-items: center; font: 700 12px 'Galmuri11', sans-serif; background: #2a1a12; color: #ffd36a; }
  #qs .qs-parts b { font-size: 15px; } #qs .qs-parts span { font-size: 11px; color: #6a5a4a; } #qs .qs-parts em { font-style: normal; font-size: 11px; color: #c86a1a; }
  #duel-cut { position: fixed; inset: 0; z-index: 80; cursor: pointer; font-family: 'Galmuri11', sans-serif; background: rgba(6,3,2,.55); transition: background 1.2s, opacity .5s; }
  #duel-cut.lit { background: radial-gradient(ellipse 26% 38% at 50% 44%, rgba(255,230,160,.12), rgba(6,3,2,.78) 70%); }
  #duel-cut.out { opacity: 0; }
  #duel-cut .bar { position: absolute; left: 0; right: 0; height: 11vh; background: #000; animation: dcBar .6s ease both; } #duel-cut .bar.t { top: 0; } #duel-cut .bar.b { bottom: 0; transform-origin: bottom; }
  #duel-cut .dc-box { position: absolute; left: 0; right: 0; margin: 0 auto; bottom: calc(11vh + 16px); width: min(760px, 92vw); box-sizing: border-box; display: flex; gap: 14px; align-items: center; padding: 12px 16px; background: #fbf1dc; color: #2a1a10; box-shadow: 0 0 0 2px #2a1a10, 0 0 0 5px #c99a5b, 0 0 0 7px #2a1a10; opacity: 0; }
  #duel-cut .dc-box.on { animation: qsIn .35s ease both; }
  #duel-cut .dc-box.nar { background: rgba(20,12,8,.92); color: #f3e3c3; box-shadow: 0 0 0 2px #c99a5b; justify-content: center; text-align: center; }
  #duel-cut .dc-box img { width: 84px; height: 84px; object-fit: cover; object-position: top; background: #f4e6c8; box-shadow: 0 0 0 2px #2a1a10; flex: none; }
  #duel-cut .dc-box small { display: block; font-size: 12px; color: #a85a1a; margin-bottom: 4px; } #duel-cut .dc-box.nar small { display: none; }
  #duel-cut .dc-box p { margin: 0; font-size: 15px; line-height: 1.7; }
  #duel-cut .dc-k { position: absolute; right: 10px; bottom: -22px; font-size: 11px; color: #c8b08a; }
  #duel-cut .dc-skip { position: absolute; right: 16px; top: calc(11vh + 12px); border: 0; padding: 6px 12px; cursor: pointer; font: 12px 'Galmuri11', sans-serif; color: #f3e3c3; background: rgba(255,255,255,.12); }
  @keyframes dcBar { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  @keyframes qsIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @keyframes qsPop { 0% { transform: scale(1); } 40% { transform: scale(1.35); color: #ffd36a; } 100% { transform: scale(1); } }
  @keyframes qsBlink { 50% { opacity: .5; } }
  @media (max-height: 560px) { #qs { gap: 6px 10px; padding: 6px 10px 8px; } #qs .qs-pic { width: 52px; height: 52px; } #qs .qs-say p { font-size: 12px; } #qs .qs-q > p { font-size: 13.5px; } #qs .qs-opts button { padding: 6px 10px; font-size: 13px; } #qs .qs-top { padding: 4px 10px; } #qs .qs-score b { font-size: 18px; } }
  @media (max-width: 700px) { #qs .qs-say { max-width: none; } #qs .qs-score > div { min-width: 90px; } #qs .qs-title span { display: none; } }`;
    document.head.appendChild(st);
  }
})();

// 🍺 선술집은 밤에도 전용 곡(tavern.mp3)
(function () {
  const _mb = mapBgm;
  window.mapBgm = mapBgm = function () { if (MAP && MAP.pub) return 'pub'; return _mb.apply(this, arguments); };
})();

// 🍻 선술집 수다: 손님들 머리 위로 짧은 말풍선이 번갈아 떠오른다
(function () {
  const CHAT = {
    p_bard: ['라~ 종 모양~ ♪', '앵콜! 앵콜!', '한 곡 더 간다!'], p_dice: ['6이다!! …아니 1이다', '이번엔 진짜 와!', '한 판 더!'],
    p_mage: ['건배!!', 'σ²/n 을 위하여!', '잔이 또 찼다!'], p_arm: ['다음 도전자!', '으랏차!', '하하하하!'],
    p_merch: ['외상은 안 돼!', '49G 갚아!', '오늘은 대박이야'], p_cheer: ['기각! 기각!', '파이팅~!', '와아아!'],
    p_knight: ['닭다리 하나 더!', '냠냠', '이건 내 거야'], p_gran: ['우리 손주가 말이야~', '호호호', '그 얘기 들었어?'],
    p_nerd: ['오늘 손님 이상치!', '흥미로워!', '데이터다!'], p_pigeon: ['구구!', '피존 3세 화이팅!', '구구구~'],
    p_sleepy: ['쿵! 쿵! 진검승부!', '1G 건다!', '낭만이다!'], p_poet: ['아아, 이상치여…', '건배… 사랑에…', '한 잔 더…'],
    qs_rival: ['오늘은 이긴다!', '13연패는 표본이 작아서야', '한 잔 더!'], qs_host: ['구구.', '…', '(한숨)']
  };
  const live = {}; let nextAt = 0;
  if (typeof drawCinemaScreen !== 'function') return;
  const _dc = drawCinemaScreen;
  window.drawCinemaScreen = drawCinemaScreen = function (ctx, toScreen, W, H, t, dpr) {
    const r = _dc.apply(this, arguments);
    try {
      if (!MAP || !MAP.pub || (window.PUB_DUEL && PUB_DUEL.busy())) return r;
      const now = performance.now();
      Object.keys(live).forEach(k => { if (now > live[k].until) delete live[k]; });
      if (now > nextAt && Object.keys(live).length < 5) {
        const pool = ACTORS.filter(a => CHAT[a.id] && !live[a.id]);
        if (pool.length) { const a = pool[Math.floor(Math.random() * pool.length)], L = CHAT[a.id]; live[a.id] = { txt: L[Math.floor(Math.random() * L.length)], at: now, until: now + 2600 + Math.random() * 1400 }; }
        nextAt = now + 450 + Math.random() * 700;
      }
      const fs = Math.round(10 * dpr);
      ctx.save(); ctx.font = `800 ${fs}px "Pretendard","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      Object.keys(live).forEach(id => {
        const a = ACTORS.find(x => x.id === id); if (!a) return; const L = live[id];
        const h = a.spr ? a.spr[0][0].height / (a.spr[0][0].hd || 1) : 26;
        const [x, y0] = toScreen(a.px + 8, a.py + 16 - h - 2); if (x < -100 || x > W + 100 || y0 < -60 || y0 > H + 60) return;
        const age = now - L.at, pop = Math.min(1, age / 160), fade = Math.min(1, (L.until - now) / 300);
        const y = y0 - 30 * dpr - (1 - pop) * 4 * dpr, w = ctx.measureText(L.txt).width + 12 * dpr, hh = fs + 9 * dpr;
        ctx.globalAlpha = Math.max(0, Math.min(pop, fade));
        ctx.fillStyle = '#fff8e8'; ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 1.5 * dpr;
        roundRect(ctx, x - w / 2, y - hh / 2, w, hh, 7 * dpr); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 4 * dpr, y + hh / 2 - .5); ctx.lineTo(x, y + hh / 2 + 5 * dpr); ctx.lineTo(x + 4 * dpr, y + hh / 2 - .5); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 4 * dpr, y + hh / 2); ctx.lineTo(x, y + hh / 2 + 5 * dpr); ctx.lineTo(x + 4 * dpr, y + hh / 2); ctx.stroke();
        ctx.fillStyle = '#3a2418'; ctx.fillText(L.txt, x, y + .5 * dpr);
      });
      ctx.restore();
    } catch (e) {}
    return r;
  };
})();
