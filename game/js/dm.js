/* dm.js — 벨스타그램 DM (1:1 메시지)
 *  · 아래 메뉴 「✉ DM」: 나에게 개인적으로 온 메시지를 여기서 본다. 안 읽은 수가 뜬다
 *  · 친구(만난 사람)에게 말 칩을 골라 DM을 보내면, 그 사람 말투로 시간 차를 두고 답장이 온다(쓰는 중… 표시)
 *  · 친구들이 먼저 DM을 보내기도 한다(안부 · 고마움 · 약속 · 고민 · 비밀). 알림에도 남는다
 *  · 벨폰을 얻기 전 · 환각의 날 · 퍼즐 · 컷씬 중에는 오지 않는다
 */
(function () {
  'use strict';
  const H = () => window.MSGR_H;
  const D = () => { S.msgr = S.msgr || {}; const m = S.msgr; m.dm = m.dm || {}; m.dmU = m.dmU || {}; m.dmP = m.dmP || []; return m; };
  const hs = s => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pick = (a, seed) => a[hs(seed) % a.length];
  // 말투
  const REG_P = ['owen', 'elise', 'confi', 'categoria', 'pair', 'repair', 'hassan', 'serena', 'luna', 'sigma', 'vivian', 'beta', 'alpha', 'kiara', 'neil', 'gregory', 'pielle', 'elena', 'edgar', 'park', 'leon', 'hypo'];
  const REG_T = ['bruno', 'grim', 'volkan', 'aegis', 'barg', 'ch_kage', 'null', 'veil', 'log', 'thaniya', 'gamli', 'troll', 'outlier', 'bf_mio', 'woodcutter', 'nobody'];
  const reg = id => REG_P.includes(id) ? 1 : REG_T.includes(id) ? 2 : 0;
  const ANIMAL = { pigeon: ['구구.', '구구구! (날개를 퍼덕인다)', '구. (고개를 갸웃)'], nurungji: ['냐아.', '냥! (발도장 꾹)'], pivalu: ['냐…', '냥냥!'], pebble: ['…………. (돌이다)'], bf_dodo: ['🌰'] };
  // 내가 보낼 수 있는 말 → [반말, 존댓말, 무뚝뚝] 답장
  const MINE = [
    ['안녕하세요! 👋', [['오 안녕! 웬일이야 ㅎㅎ', '안녕~ DM 반갑다!'], ['안녕하세요! 연락 주셔서 반가워요.'], ['…그래. 안녕.']], '인사'],
    ['뭐 하고 있어요?', [['그냥 뒹굴뒹굴 중 ㅋㅋ 너는?', '일하는 중! 곧 끝나'], ['지금 잠깐 쉬는 중이에요. 무슨 일 있으세요?'], ['일한다.']], '일상'],
    ['오늘 고마웠어요', [['에이 뭘~ 나도 고마웠어!', '언제든지! 또 불러'], ['별말씀을요. 저도 즐거웠어요.'], ['…됐다. 고맙단 말은.']], '마음'],
    ['밥 먹었어요?', [['응! 여관 스튜 먹었어. 너는?', '아직… 같이 먹을래?'], ['네, 먹었어요. 챙겨 주셔서 고마워요.'], ['먹었다.']], '음식'],
    ['내일 시간 돼요?', [['응 오후는 괜찮아! 분수 앞에서 보자', '내일? 아침만 빼고 다 돼'], ['내일 오후라면 괜찮아요. 분수 앞에서 뵐까요?'], ['…오후. 늦지 마라.']], '약속'],
    ['요즘 힘든 일 없어요?', [['음… 사실 조금 있었는데 너랑 얘기하니까 나아졌어', '괜찮아! 걱정해 줘서 고마워'], ['조금 지쳤지만 괜찮아요. 물어봐 주셔서 고마워요.'], ['…없다. 너나 챙겨.']], '마음'],
    ['붉은 날 소문 들었어요?', [['헉… 그 얘기 하지 마. 무섭단 말이야', '들었어… 하늘이 붉어지는 날이라며?'], ['네… 들은 적은 있어요. 그냥 소문이겠죠?'], ['…괴담이다. 신경 쓰지 마.']], '일상'],
    ['ㅋㅋㅋ 아까 그거 봤어요?', [['봤어 ㅋㅋㅋ 아직도 웃겨', '뭐? 뭔데뭔데'], ['ㅎㅎ 봤어요. 정말 웃겼죠?'], ['못 봤다.']], '장난'],
    ['잘 자요 🌙', [['너도 잘 자! 좋은 꿈 꿔', '굿나잇~ 🌙'], ['네, 좋은 꿈 꾸세요 🌙'], ['…잘 자라.']], '인사'],
    ['부탁 하나 해도 돼요?', [['뭔데? 할 수 있는 거면 해 줄게', '오 뭐든 말해 봐!'], ['네, 제가 도울 수 있는 일이라면요.'], ['…말해 봐.']], '일상'],
    ['선물 줄게요 🎁', [['헉 진짜? 뭐야뭐야!', '감동… 나 울어도 돼?'], ['어머, 정말요? 고마워요!'], ['…필요 없다. 그래도… 고맙다.']], '마음'],
    ['요즘 재밌는 일 있어요?', [['어제 고드릭이 분수에 빠졌어 ㅋㅋㅋ', '음… 너랑 DM하는 거?'], ['요즘은 도서관에 자주 가요. 조용해서 좋아요.'], ['없다. 평화롭다.']], '일상'],
    ['보고 싶어요', [['헉 갑자기?! 나도 ㅎㅎ', '그럼 지금 광장으로 와!'], ['어머… 저도요. 곧 만나요.'], ['…그래.']], '마음'],
    ['혹시 화났어요?', [['아니 전혀! 왜 그렇게 생각해?', '조금…? 농담이야 ㅋㅋ'], ['아니에요, 전혀요. 걱정하지 마세요.'], ['화 안 났다.']], '마음'],
    ['좋아요 눌렀어요!', [['봤어 봤어 ㅋㅋ 고마워!', '역시 1등 팬'], ['감사해요! 덕분에 기분 좋아요.'], ['…봤다.']], '장난'],
    ['비밀 하나 알려 줄까요?', [['뭔데?! 궁금해 죽겠어', '나 입 무거워. 말해 봐'], ['비밀이요? 지켜 드릴게요.'], ['…말해. 안 퍼뜨린다.']], '장난'],
    // ---- 더 늘린 말 (카테고리별)
    ['좋은 아침이에요 ☀️', [['굿모닝! 일찍 일어났네?', '좋은 아침~ 오늘도 화이팅'], ['좋은 아침이에요! 오늘 하루도 힘내세요.'], ['…아침이군.']], '인사'],
    ['오랜만이에요!', [['헐 진짜 오랜만! 잘 지냈어?', '보고 싶었잖아 ㅋㅋ'], ['정말 오랜만이에요! 잘 지내셨죠?'], ['…살아 있었군.']], '인사'],
    ['오늘 날씨 좋죠?', [['완전! 산책 가고 싶다', '이런 날은 광장 벤치가 최고야'], ['네, 오늘 날씨가 정말 좋네요.'], ['나쁘지 않다.']], '인사'],
    ['난 여관 스튜 먹을 거예요 🍲', [['오 스튜 좋지! 마르타 스튜는 진리야', '나도 그거 먹을래 ㅋㅋ'], ['여관 스튜 맛있죠! 맛있게 드세요.'], ['…스튜는 괜찮다.']], '음식'],
    ['빵집 크루아상 먹었어요 🥐', [['헉 부럽다… 하나만 남겨 주지', '거기 크루아상 겉바속촉이지!'], ['그 빵집 크루아상 정말 맛있죠.'], ['빵은 배가 금방 꺼진다.']], '음식'],
    ['같이 밥 먹으러 갈래요?', [['콜! 어디로 갈까?', '좋아! 지금 바로 나갈게'], ['좋아요, 같이 가요!'], ['…어디로.']], '음식'],
    ['아직 못 정했어요… 추천해 줘요', [['여관 스튜 아니면 장터 꼬치! 둘 다 실패 없어', '오늘은 따뜻한 국물이지'], ['장터 꼬치를 추천드려요. 오늘 같은 날엔 딱이에요.'], ['고기.']], '음식'],
    ['배고프면 제가 간식 사 갈게요', [['진짜?! 너 최고야 🥹', '나 꿀빵 좋아해… 그냥 그렇다고 ㅋㅋ'], ['어머, 그래 주시면 정말 고마워요!'], ['…꿀빵.']], '음식'],
    ['오늘은 굶었어요 ㅠ', [['헉 왜?! 당장 뭐라도 먹어', '내가 빵 하나 줄게 얼른 와'], ['어머, 그러면 안 돼요. 꼭 챙겨 드세요!'], ['…먹어라. 쓰러진다.']], '음식'],
    ['광장 분수 앞에서 봐요', [['오케이! 분수 앞에서 손 흔들게', '분수 앞 ㅇㅋ 늦지 마~'], ['네, 분수 앞에서 뵐게요!'], ['…알았다.']], '약속'],
    ['같이 던전 갈래요?', [['던전?! 무섭지만… 너랑이면 갈게', '좋아! 포션은 챙겨 와'], ['조금 무섭지만 같이라면 괜찮을 것 같아요.'], ['앞장서라. 뒤는 내가 본다.']], '약속'],
    ['오늘 저녁 어때요?', [['저녁 좋아! 몇 시?', '오늘은 좀 바쁜데… 내일은 어때?'], ['오늘 저녁 괜찮아요. 어디서 만날까요?'], ['…해 지기 전에.']], '약속'],
    ['항상 응원해요 💪', [['헉 감동… 나도 너 응원해!', '그 말 들으니까 힘 난다 💪'], ['응원해 주셔서 정말 고마워요.'], ['…고맙다.']], '마음'],
    ['덕분에 힘났어요', [['진짜? 그럼 나도 기뻐!', '언제든 기대도 돼'], ['도움이 됐다니 다행이에요.'], ['…다행이군.']], '마음'],
    ['오늘 표지판 하나 더 읽었어요 📘', [['오 성실하다! 뭐 써 있었어?', '도감 채우는 중이구나 ㅋㅋ'], ['꾸준하시네요! 대단해요.'], ['계속 읽어라.']], '일상'],
    ['시험 공부 중이에요… 살려 줘요', [['힘내! 끝나면 맛있는 거 먹자', '모르는 거 있으면 물어봐!'], ['조금만 더 힘내세요. 응원할게요!'], ['…살 수 있다. 계속해.']], '일상'],
    ['동전 두 번 던져서 둘 다 앞면일 확률은? 🪙', [['음… 1/4! 맞지?', '갑자기 퀴즈?! 1/2 × 1/2 = 1/4 ㅋㅋ'], ['1/4 아닐까요? 반씩 두 번이니까요.'], ['1/4. 쉽다.']], '장난'],
    ['이거 보면 1분 안에 답장하기 ㅋㅋ', [['ㅋㅋㅋ 1분 지남. 벌칙은 뭐야?', '방금 봤어! 세이프?'], ['ㅎㅎ 늦었네요. 죄송해요!'], ['…안 한다.']], '장난'],
    // ---- 받은 말에 대답하기
    ['네 좋아요!', [['오 진짜? 신난다!', '그럼 그렇게 하자 ㅎㅎ'], ['좋아요! 그럼 그렇게 해요.'], ['…그래.']], '답장'],
    ['음… 생각해 볼게요', [['천천히 생각해 봐!', '앗 거절 각인가 ㅋㅋ'], ['네, 편하게 생각해 보세요.'], ['…알아서 해.']], '답장'],
    ['미안해요, 그땐 좀 바빠요', [['괜찮아! 다음에 하자', '아쉽다… 그럼 다른 날!'], ['괜찮아요. 다음에 시간 맞춰 봐요.'], ['…다음에.']], '답장'],
    ['무슨 고민인데요? 다 들을게요', [['고마워… 사실 요즘 잠을 잘 못 자', '말하니까 벌써 좀 나아진 것 같아'], ['들어 주신다니 마음이 놓여요. 다음에 만나서 얘기해요.'], ['…다음에 말하지. 고맙다.']], '답장'],
    ['저도 봤어요! 진짜 예뻤죠', [['그치?! 같이 봤으면 좋았을 텐데', '내일도 볼 수 있을까?'], ['같은 걸 보셨다니 반가워요.'], ['…그래, 예뻤다.']], '답장'],
    ['저도 요즘 이상한 꿈 꿔요…', [['헐 너도?? 무슨 꿈인데', '…우리 둘 다 이상해진 건가'], ['어머, 그러세요? 무슨 꿈인지 궁금해요.'], ['…조심해라.']], '답장'],
    ['잘 지내요! 당신은요?', [['나도 잘 지내! 연락 줘서 기뻐', '그럭저럭~ 너 덕분에 좋아졌어'], ['저도 잘 지내요. 물어봐 주셔서 고마워요.'], ['…그럭저럭.']], '답장'],
    ['천만에요, 언제든지요', [['역시 믿음직해!', '그 말 저장해 둔다 ㅋㅋ'], ['든든해요. 고마워요!'], ['…기억해 두지.']], '답장'],
    ['조심할게요. 알려 줘서 고마워요', [['응 꼭 조심해!', '무슨 일 있으면 바로 연락해'], ['네, 꼭 조심하세요.'], ['…그래야지.']], '답장'],
    ['무슨 말인데요? 궁금해요', [['다음에 만나서 직접 말해 줄게', '비밀이니까 아무한테도 말하지 마?'], ['다음에 뵈면 말씀드릴게요.'], ['…만나서.']], '답장']
  ];
  const TIC = { godric: [null, ' 딸꾹.'], ch_jei: [null, ' ㄹㅇ'], ch_kage: ['크큭… ', null], skelly: [null, ' (딸깍)'], fairy: [null, ' ✨'], moa: ['아이고, ', null], bayes: ['허허, ', null], stokas: ['짐이 말하노니, ', null], minji: [null, ' ㅋㅋ'], lyra: [null, ' ♪'], bf_kong: ['멍! ', null], pinyang: [null, ' 냥'] };
  function voice(id, s) { const t = TIC[id]; if (!t || Math.random() < .35) return s; if (t[0] && !/^…/.test(s)) s = t[0] + s; if (t[1]) s = s.replace(/[.!]$/, '') + t[1]; return s; }
  function replyTo(id, k) { if (ANIMAL[id]) return pick(ANIMAL[id], id + k + Date.now()); const row = MINE[k][1], r = reg(id); return voice(id, pick(row[r] && row[r].length ? row[r] : row[0], id + k + Math.floor(Date.now() / 1000))); }
  // 친구가 먼저 보내는 DM
  const FIRST = [
    [['야 오늘 광장에서 봤는데 왜 그냥 갔어 ㅋㅋ', '아까 고마웠어! 덕분에 살았다', '혹시 내일 시간 돼? 같이 장터 가자', '나 요즘 고민 있는데… 들어 줄래?', '너한테만 말하는 건데, 나 요즘 밤마다 이상한 꿈 꿔', '오늘 하늘 봤어? 노을 진짜 예뻤어', '배고프다… 너 뭐 먹어?', '잘 지내? 요즘 통 못 본 것 같아서'],
     ['오늘 광장에서 뵀는데 인사를 못 드렸네요.', '지난번엔 정말 고마웠어요.', '혹시 내일 잠깐 시간 괜찮으세요?', '요즘 잘 지내고 계시죠? 문득 생각나서요.', '혹시 붉은 날 이야기 들어 보셨어요? 요즘 자꾸 마음에 걸려서요.', '좋은 하루 보내세요. 그냥 그 말 하고 싶었어요.'],
     ['…잘 지내나.', '어제 일, 고맙다.', '밤길 조심해라.', '…할 말이 있다. 다음에 보자.', '요즘 성문 밖이 수상하다. 조심해.']]
  ];
  const ANIMAL_FIRST = ['(사진 한 장이 왔다. 빵 부스러기가 찍혀 있다.)', '(발자국 이모티콘만 잔뜩 왔다 🐾🐾🐾)'];
  // ---- 데이터
  const unread = () => { if (!S || !S.msgr || !S.msgr.dmU) return 0; return Object.values(S.msgr.dmU).reduce((a, b) => a + (b || 0), 0); };
  function add(id, who, text) { const m = D(); m.dm[id] = m.dm[id] || []; const st = H() ? H().stamp() : {}; m.dm[id].push(Object.assign({ who, text, at: Date.now() }, st)); if (m.dm[id].length > 80) m.dm[id].splice(0, m.dm[id].length - 80); }
  function viewing(id) { const l = document.querySelector('#phone.on .ph-list.mg-host .dm-thread'); return l && l.dataset.id === id; }
  function receive(id, text) { if (window._noPhone) return;
    add(id, id, text); const m = D();
    if (viewing(id)) { openThread(id); return; }
    m.dmU[id] = (m.dmU[id] || 0) + 1;
    try { H() && H().popup(id, text); } catch (e) {}
    try { save(); } catch (e) {}
  }
  // ---- 화면
  const CATS = ['답장', '인사', '일상', '음식', '약속', '마음', '장난'], CAT_IC = { 답장: '↩', 인사: '👋', 일상: '☕', 음식: '🍲', 약속: '📍', 마음: '💗', 장난: '😜' }, CAT_SEL = {};
  function openInbox() {
    const h = H(); if (!h) return; const list = h.subOpen('📸 벨스타그램 · DM'); if (!list) return;
    const m = D(), ids = h.contacts();
    const rows = ids.map(id => ({ id, last: (m.dm[id] || []).slice(-1)[0] })).sort((a, b) => (b.last ? b.last.at : 0) - (a.last ? a.last.at : 0));
    list.innerHTML = h.shell('dm', `<div class="ig-sec">메시지</div><div class="ig-flist dm-list">${rows.map(({ id, last }) => `<button type="button" class="ig-frow dm-row${m.dmU[id] ? ' new' : ''}" data-dm="${id}">${h.ring(id, 40, !!m.dmU[id])}<span><b>${h.esc(h.nm(id))}${m.dmU[id] ? ` <i class="dm-n">${m.dmU[id]}</i>` : ''}</b><small>${last ? h.esc((last.who === 'me' ? '나: ' : '') + last.text) + ' · ' + h.esc(h.when(last)) : '대화를 시작해 보세요'}</small></span></button>`).join('') || '<div class="ig-empty sm">아직 만난 친구가 없어요.</div>'}</div>`);
    h.wire(list);
    list.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => { try { AudioSys.sfx('tap'); } catch (e) {} openThread(b.dataset.dm); });
  }
  function typing(id) { return D().dmP.some(x => x.id === id && x.due - Date.now() < 7000); }
  function openThread(id) {
    const h = H(); if (!h) return; const list = h.subOpen('📸 벨스타그램 · DM'); if (!list) return;
    const m = D(); m.dmU[id] = 0; const msgs = m.dm[id] || [];
    // 💬 말 칩: 카테고리 탭 (받은 말에 맞는 탭을 먼저 연다)
    const last = msgs.slice(-1)[0], lt = last && last.who !== 'me' ? String(last.text) : '';
    const auto = !lt ? '인사' : /먹|배고|밥|간식|빵|스튜/.test(lt) ? '음식' : /시간 돼|가자|보자|만나|장터/.test(lt) ? '약속' : '답장';
    if (!CAT_SEL[id] || CAT_SEL[id].t !== (last && last.at)) CAT_SEL[id] = { c: auto, t: last && last.at };
    const cat = CAT_SEL[id].c;
    const ch = MINE.map((_, k) => k).filter(k => (MINE[k][2] || '일상') === cat);
    const bub = msgs.map(x => x.who === 'me' ? `<div class="dm-b me"><p>${h.esc(x.text)}</p><small>${h.esc(h.when(x))}</small></div>` : `<div class="dm-b">${h.avatar(id, 26)}<div><p>${h.esc(x.text)}</p><small>${h.esc(h.when(x))}</small></div></div>`).join('');
    list.innerHTML = h.shell('dm', `<div class="dm-thread" data-id="${id}">${bub || `<div class="ig-empty sm">${h.esc(h.nm(id))}님과 아직 나눈 메시지가 없어요.</div>`}${typing(id) ? `<div class="dm-b typing">${h.avatar(id, 26)}<div><p>…</p></div></div>` : ''}</div>`, `<button type="button" class="ig-back">‹</button><b class="ig-hname">${h.esc(h.nm(id))}</b>`);
    list.querySelector('.ig').insertAdjacentHTML('beforeend', `<div class="ig-input">${h.avatarMe()}<div class="ig-inbox"><div class="ig-tabs">${CATS.map(c => `<button type="button" class="ig-tab${c === cat ? ' on' : ''}" data-cat="${c}">${CAT_IC[c]} ${c}</button>`).join('')}</div><div class="ig-chips wrap">${ch.map(k => `<button type="button" class="ig-chip" data-k="${k}">${h.esc(MINE[k][0])}</button>`).join('')}</div></div></div>`);
    const nav = list.querySelector('.ig-nav'); nav.parentNode.insertBefore(list.querySelector('.ig-input'), nav);
    h.wire(list);
    list.querySelector('.ig-back').onclick = () => { try { AudioSys.sfx('back'); } catch (e) {} openInbox(); };
    list.querySelectorAll('.ig-tab').forEach(t => t.onclick = () => { CAT_SEL[id] = { c: t.dataset.cat, t: last && last.at }; try { AudioSys.sfx('tap'); } catch (e) {} openThread(id); });
    list.querySelectorAll('.ig-chip:not(.ig-more-chip)').forEach(b => b.onclick = () => {
      const k = +b.dataset.k; try { AudioSys.sfx('tap'); } catch (e) {}
      add(id, 'me', MINE[k][0]);
      const r = Math.random(), ms = r < .4 ? 2500 + Math.random() * 8000 : r < .8 ? 20000 + Math.random() * 90000 : 150000 + Math.random() * 300000;
      D().dmP.push({ id, text: replyTo(id, k), due: Date.now() + ms });
      if (S.aff && NPCS[id]) S.aff[id] = (S.aff[id] !== undefined ? S.aff[id] : (NPCS[id].aff || 0)) + (Math.random() < .5 ? 1 : 0);
      try { save(); } catch (e) {} openThread(id);
    });
    const sc = list.querySelector('.ig-scroll'); if (sc) sc.scrollTop = sc.scrollHeight;
    try { save(); } catch (e) {}
  }
  function open(id) { if (id) openThread(id); else openInbox(); }
  window.DM = { open, unread, receive };
  // ---- 답장 · 먼저 오는 DM
  let nextFirst = Date.now() + 120000 + Math.random() * 120000;
  setInterval(() => {
    try {
      if (!S || !S.msgr || !H()) return;
      const m = D(), now = Date.now(), keep = [];
      for (const x of m.dmP) { if (now >= x.due && !(H().blocked() && !viewing(x.id))) receive(x.id, x.text); else keep.push(x); }
      if (keep.length !== m.dmP.length) { m.dmP = keep; try { save(); } catch (e) {} }
      // 쓰는 중 표시 새로 고침
      const th = document.querySelector('#phone.on .dm-thread'); if (th && typing(th.dataset.id) && !th.querySelector('.typing')) openThread(th.dataset.id);
      if (now > nextFirst && !H().blocked() && !(typeof dlgOpen !== 'undefined' && dlgOpen)) {
        nextFirst = now + 240000 + Math.random() * 300000;
        const ids = H().contacts(); if (!ids.length) return;
        const id = ids[Math.floor(Math.random() * ids.length)];
        const text = ANIMAL[id] ? pick(ANIMAL_FIRST, id + now) : pick(FIRST[0][reg(id)], id + now);
        receive(id, text);
      }
    } catch (e) {}
  }, 2000);
  const st = document.createElement('style'); st.textContent = `
  #phone .ig-dmb { display: inline-block; min-width: 14px; padding: 0 4px; margin-left: 2px; border-radius: 8px; background: #ff3b5c; color: #fff; font: 800 9px/14px sans-serif; text-align: center; }
  #phone .dm-row.new b { color: #111; } #phone .dm-n { display: inline-block; min-width: 16px; padding: 0 5px; border-radius: 8px; background: #3b82f6; color: #fff; font: 800 10px/16px sans-serif; font-style: normal; text-align: center; }
  #phone .dm-thread { display: flex; flex-direction: column; gap: 8px; padding: 10px 10px 14px; }
  #phone .dm-b { display: flex; align-items: flex-end; gap: 6px; max-width: 86%; } #phone .dm-b > div { min-width: 0; }
  #phone .dm-b p { margin: 0; padding: 7px 11px; border-radius: 16px 16px 16px 4px; background: #efefef; color: #111; font-size: 12.5px; line-height: 1.45; word-break: keep-all; overflow-wrap: anywhere; }
  #phone .dm-b small { display: block; margin: 2px 6px 0; font-size: 9.5px; color: #999; }
  #phone .dm-b.me { align-self: flex-end; flex-direction: column; align-items: flex-end; } #phone .dm-b.me p { border-radius: 16px 16px 4px 16px; background: linear-gradient(135deg, #6a5cff, #b04aff); color: #fff; }
  #phone .dm-b.typing p { letter-spacing: 2px; animation: dmT 1s steps(3) infinite; } @keyframes dmT { 50% { opacity: .4; } }`;
  document.head.appendChild(st);
})();
