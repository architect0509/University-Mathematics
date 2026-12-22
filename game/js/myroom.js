/* =========================================================================
 * 벨레스타 연대기 — 내 방 (로비의 「내 방」에서만 들어오는 따로 떨어진 방)
 *  · 중세풍 돌벽 침실: 옷장 · 전신 거울 · 벽난로 · 닫집 침대 · 책장 · 갑옷 받침대 · 융단
 *  · 지도 칸은 부딪힘만 맡고(K = 보이지 않는 벽), 그림은 decor 'myroom' 한 장으로 직접 찍는다
 *  · 벽난로 불 · 촛불은 drawAnimTile 확장(Ψ 큰 불, ψ 촛불)으로 깜빡인다
 * ========================================================================= */
'use strict';

const MYROOM_ROWS = [
  '##############',
  '#KKKKKKKKKKKK#', // 뒷벽 (창문은 그림에 직접: windows.js의 자동 창문이 겹치지 않게 # 대신 K)
  '#KKKK_KK__KKK#',
  '#_________KK_#',
  '#_________KK_#',
  '#_________KK_#',
  '#KKKK_______K#',
  '#____________#',
  '#____________#',
  '#KK_________K#',
  '##############'
];
// 옷장 칸 (이 칸을 바라보고 E → 치장함)
const MYROOM_WARDROBE = new Set(['2,2', '3,2']);
// 그 밖의 가구: 바라보고 E → 대사창에 짧은 한 줄
const MYROOM_OBJ = (() => {
  const o = {}, put = (cells, v) => cells.forEach(c => { o[c] = v; });
  put(['1,2'], { t: '책장', i: 'book', d: '책장이다. 손때 묻은 모험 일지와 낡은 「확률 입문」이 꽂혀 있다.' });
  put(['4,2'], { t: '전신 거울', i: 'mirror', d: '전신 거울이다. 오늘도 꽤 괜찮아 보인다.' });
  put(['6,2', '7,2'], { t: '벽난로', i: 'fire', d: '벽난로다. 장작이 타닥타닥 타고 있다. 따뜻하다.' });
  put(['10,2', '11,2', '10,3', '11,3', '10,4', '11,4', '10,5', '11,5'], { t: '침대', i: 'bed', d: '침대다. 푹신해 보인다.' });
  put(['12,2'], { t: '머리맡 탁자', i: 'candle', d: '머리맡 탁자다. 촛불이 조용히 흔들린다.' });
  put(['1,6', '4,6'], { t: '의자', i: 'chair', d: '의자다. 빨간 방석이 깔려 있다.' });
  put(['2,6', '3,6'], { t: '탁자', i: 'table', d: '탁자다. 펼쳐 둔 지도와 읽다 만 책이 놓여 있다.' });
  put(['12,6'], { t: '갑옷 받침대', i: 'armor', d: '갑옷 받침대다. 반짝반짝 잘 닦여 있다.' });
  put(['1,9'], { t: '술통', i: 'barrel', d: '술통이다. 안은 텅 비어 있다.' });
  put(['2,9'], { t: '나무 상자', i: 'crate', d: '나무 상자다. 위에 편지 한 장이 올려져 있다. 아직 뜯지 않았다.' });
  put(['12,9'], { t: '화분', i: 'plant', d: '화분이다. 잘 자라고 있다.' });
  return o;
})();
function myroomTurn(x, y) {
  const v = MYROOM_OBJ[x + ',' + y]; if (!v) return null;
  return { title: v.t, obj: v.i, desc: v.d, choices: [{ t: '확인', kind: 'ignore', run: () => null }] };
}
// 대사창 왼쪽 그림 (내 방 가구)
if (typeof objectSVG === 'function') {
  const _os = objectSVG, O = '#2a1d2b', bg = '<rect width="200" height="240" rx="18" fill="#efe2c4"/>';
  const MY = {
    mirror: `<rect x="62" y="30" width="76" height="180" rx="36" fill="#b98a3e" stroke="${O}" stroke-width="4"/><rect x="74" y="44" width="52" height="152" rx="26" fill="#9fb3c8"/><path d="M86,60 V120" stroke="#e4eef8" stroke-width="8"/><rect x="70" y="208" width="60" height="14" fill="#6e4423" stroke="${O}" stroke-width="4"/>`,
    fire: `<rect x="24" y="60" width="152" height="150" fill="#7a6e64" stroke="${O}" stroke-width="4"/><rect x="16" y="50" width="168" height="20" fill="#9a8c7e" stroke="${O}" stroke-width="4"/><rect x="56" y="100" width="88" height="110" fill="#1a1010" stroke="${O}" stroke-width="4"/><path d="M70,206 Q72,150 92,128 Q90,160 104,150 Q100,120 120,104 Q130,150 132,206 Z" fill="#ff8a2a"/><path d="M88,206 Q92,170 104,160 Q112,180 116,206 Z" fill="#ffe28a"/>`,
    candle: `<rect x="40" y="150" width="120" height="60" fill="#6e4423" stroke="${O}" stroke-width="4"/><rect x="84" y="80" width="32" height="72" fill="#efe6cf" stroke="${O}" stroke-width="4"/><path d="M100,40 Q116,62 100,78 Q84,62 100,40 Z" fill="#ffcf5a" stroke="${O}" stroke-width="3"/>`,
    chair: `<rect x="60" y="40" width="80" height="90" fill="#8e2f2f" stroke="${O}" stroke-width="4"/><rect x="50" y="126" width="100" height="22" fill="#7a4a28" stroke="${O}" stroke-width="4"/><path d="M58,148 V214 M142,148 V214" stroke="${O}" stroke-width="10"/>`,
    table: `<ellipse cx="100" cy="110" rx="86" ry="34" fill="#a8733f" stroke="${O}" stroke-width="4"/><rect x="48" y="92" width="56" height="30" fill="#e8dcc0" stroke="${O}" stroke-width="3"/><rect x="116" y="94" width="40" height="26" fill="#34507e" stroke="${O}" stroke-width="3"/><path d="M60,140 V214 M140,140 V214" stroke="${O}" stroke-width="10"/>`,
    armor: `<path d="M70,70 Q100,50 130,70 L136,160 Q100,176 64,160 Z" fill="#a3aab6" stroke="${O}" stroke-width="4"/><rect x="80" y="20" width="40" height="44" rx="10" fill="#a3aab6" stroke="${O}" stroke-width="4"/><rect x="84" y="38" width="32" height="6" fill="${O}"/><path d="M100,176 V214 M70,214 H130" stroke="#4a2e18" stroke-width="8"/>`,
    barrel: `<rect x="50" y="50" width="100" height="160" rx="30" fill="#7a4a28" stroke="${O}" stroke-width="4"/><path d="M52,90 H148 M52,170 H148" stroke="#5a5f6a" stroke-width="10"/>`,
    crate: `<rect x="40" y="90" width="120" height="120" fill="#8a5a30" stroke="${O}" stroke-width="4"/><path d="M40,150 H160 M100,90 V210" stroke="#6e4423" stroke-width="6"/><rect x="62" y="60" width="76" height="40" fill="#e8dcc0" stroke="${O}" stroke-width="3"/>`,
    plant: `<path d="M70,150 H130 L122,214 H78 Z" fill="#a85a2a" stroke="${O}" stroke-width="4"/><path d="M100,150 Q60,110 70,60 Q96,90 100,150 Q104,80 132,56 Q140,110 100,150" fill="#4f8a48" stroke="${O}" stroke-width="4"/>`
  };
  objectSVG = function (kind) { if (MY[kind]) return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">${bg}${MY[kind]}</svg>`; return _os.apply(this, arguments); };
}

(function () {
  if (typeof MAPS === 'undefined' || typeof roomFromRows !== 'function') return;
  const m = roomFromRows('myroom', { name: '내 방', theme: 'interior', music: 'house', npcs: [], signs: [], rows: MYROOM_ROWS });
  m.seed = 5150; m.myroom = true; m.noEvents = true;
  m.decor = [{ kind: 'myroom', x: 0, y: 0 }];
  m.arrive = {};
  MAPS.myroom = m;
})();

// ---- 그림 ----
function drawMyRoom(ctx) {
  const R = (x, y, w, h, c) => P(ctx, x, y, w, h, c);
  const W = 14 * TS, H = 11 * TS, r = rng(9091);
  const O = '#21161a';
  // 바닥: 따뜻한 참나무 널
  R(16, 32, W - 32, H - 48, '#6b4529');
  for (let y = 32; y < H - 16; y += 5) {
    R(16, y, W - 32, 1, '#57361f');
    let x = 16 + ((y / 5) % 3) * 13;
    while (x < W - 16) { R(x, y + 1, 1, 4, '#57361f'); const n = 18 + (r() * 22 | 0); R(x + 2, y + 1, Math.min(n - 3, W - 18 - x), 1, '#7b5233'); x += n; }
  }
  for (let i = 0; i < 26; i++) R(18 + (r() * (W - 40) | 0), 34 + (r() * (H - 54) | 0), 2, 1, '#4f3019');
  // 벽 위 (천장 들보)
  R(0, 0, W, 8, '#1a1214'); R(0, 6, W, 2, '#3b2618');
  for (let x = 8; x < W; x += 40) R(x, 0, 6, 8, '#4a3020');
  // 돌벽
  R(0, 8, W, 24, '#4a4038');
  for (let row = 0; row < 4; row++) {
    const y = 8 + row * 6, off = row % 2 ? 6 : 0;
    R(0, y, W, 1, '#3a312b');
    for (let x = -off; x < W; x += 12) { R(x, y + 1, 1, 5, '#3a312b'); R(x + 1, y + 1, 10, 1, '#5b4f45'); if (r() < .25) R(x + 3 + (r() * 6 | 0), y + 3, 2, 1, '#41372f'); }
  }
  R(0, 30, W, 2, '#2c2420'); // 걸레받이 그림자
  // 옆벽 · 아래벽
  R(0, 8, 16, H - 8, '#2b211d'); R(14, 8, 2, H - 8, '#3d302a'); R(W - 16, 8, 16, H - 8, '#2b211d'); R(W - 16, 8, 2, H - 8, '#3d302a');
  R(0, H - 16, W, 16, '#2b211d'); R(16, H - 16, W - 32, 2, '#4a3d35'); R(16, H - 14, W - 32, 1, '#1e1714');
  // 융단 (자줏빛 바탕 · 금실 테두리)
  const rx = 5 * TS + 4, ry = 5 * TS + 2, rw = 5 * TS - 8, rh = 4 * TS - 4;
  R(rx, ry + 1, rw, rh, 'rgba(0,0,0,.25)');
  R(rx, ry, rw, rh, '#6d2430'); R(rx + 2, ry + 2, rw - 4, rh - 4, '#d9a441'); R(rx + 3, ry + 3, rw - 6, rh - 6, '#7f2b38');
  R(rx + 6, ry + 6, rw - 12, rh - 12, '#5a1d28'); R(rx + 7, ry + 7, rw - 14, rh - 14, '#7f2b38');
  const cx = rx + rw / 2 | 0, cy = ry + rh / 2 | 0;
  for (let i = 0; i < 7; i++) { R(cx - i, cy - 6 + i, i * 2 + 1, 1, '#c28a35'); R(cx - i, cy + 6 - i, i * 2 + 1, 1, '#c28a35'); }
  R(cx - 2, cy - 2, 5, 5, '#e8c46a'); R(cx - 1, cy - 1, 3, 3, '#7f2b38');
  for (let x = rx + 1; x < rx + rw - 1; x += 3) { R(x, ry - 2, 1, 2, '#d9a441'); R(x, ry + rh, 1, 2, '#d9a441'); }

  // 창문 2개 (아치 · 달빛)
  [[4 * TS + 6, 9], [8 * TS + 6, 9]].forEach(([x, y]) => {
    R(x - 1, y, 14, 19, O); R(x + 1, y - 2, 10, 2, O); R(x + 3, y - 3, 6, 1, O);
    R(x, y + 1, 12, 17, '#2a3550'); R(x + 2, y - 1, 8, 2, '#2a3550'); R(x + 4, y - 2, 4, 1, '#2a3550');
    R(x + 1, y + 2, 4, 6, '#40527a'); R(x + 7, y + 2, 4, 6, '#40527a'); R(x + 1, y + 10, 4, 7, '#36466a'); R(x + 7, y + 10, 4, 7, '#36466a');
    R(x + 5, y - 1, 2, 19, '#3b2618'); R(x, y + 9, 12, 1, '#3b2618');
    R(x + 8, y + 3, 2, 2, '#f3ecd0'); R(x + 2, y + 12, 1, 1, '#c9d6ff'); R(x + 9, y + 13, 1, 1, '#c9d6ff');
    R(x - 2, y + 18, 16, 2, '#6b5d50'); R(x - 2, y + 18, 16, 1, '#8a7a6a');
  });
  // 벽 장식: 벽난로 위 가문 깃발
  { const x = 6 * TS + 7, y = 7;
    R(x - 3, y, 24, 2, '#3b2618'); R(x - 4, y, 2, 2, '#d9a441'); R(x + 20, y, 2, 2, '#d9a441');
    R(x, y + 2, 18, 15, O); R(x + 1, y + 2, 16, 14, '#8e2f2f'); R(x + 1, y + 2, 2, 14, '#a8403a');
    R(x + 1, y + 16, 5, 3, O); R(x + 12, y + 16, 5, 3, O); R(x + 2, y + 16, 3, 2, '#8e2f2f'); R(x + 13, y + 16, 3, 2, '#8e2f2f'); R(x + 6, y + 16, 6, 1, '#8e2f2f');
    R(x + 6, y + 5, 6, 7, '#d9a441'); R(x + 7, y + 6, 4, 5, '#8e2f2f'); R(x + 8, y + 7, 2, 2, '#f0c860'); R(x + 7, y + 12, 4, 1, '#d9a441'); R(x + 8, y + 13, 2, 1, '#d9a441'); }
  // 벽 등잔 (양쪽)
  [[1 * TS + 6, 14], [12 * TS + 6, 14]].forEach(([x, y]) => { R(x, y + 4, 4, 6, '#5a5f6a'); R(x - 1, y + 4, 6, 1, '#8a909c'); R(x + 1, y + 10, 2, 3, '#3b3f48'); R(x + 1, y + 1, 2, 3, '#f7d070'); });

  // 책장 (1,2)
  { const x = 1 * TS, y = 13;
    R(x, y, 16, 37, O); R(x + 1, y + 1, 14, 35, '#5e3a1f'); R(x + 1, y + 1, 14, 2, '#7a4f2b');
    const books = ['#8e2f2f', '#34507e', '#3f6a3a', '#d9a441', '#6d4a8a', '#a85a2a', '#e8dcc0'];
    for (let s = 0; s < 4; s++) { const sy = y + 4 + s * 8; R(x + 1, sy + 6, 14, 2, '#3b2618'); let bx = x + 2; while (bx < x + 14) { const bw = 1 + (r() * 2 | 0), bh = 4 + (r() * 3 | 0); R(bx, sy + 6 - bh, bw, bh, books[r() * books.length | 0]); bx += bw + (r() < .2 ? 1 : 0); } }
    R(x, y + 37, 16, 2, 'rgba(0,0,0,.3)'); }
  // 옷장 (2~3, 2) — 앞에서 E
  { const x = 2 * TS + 1, y = 8;
    R(x, y + 2, 30, 42, O); R(x + 2, y, 26, 3, O);
    R(x + 1, y + 3, 28, 40, '#6e4423'); R(x + 3, y + 1, 24, 3, '#8a5a30'); R(x + 1, y + 3, 28, 3, '#8a5a30');
    R(x + 3, y + 8, 11, 31, '#7d4f2a'); R(x + 16, y + 8, 11, 31, '#7d4f2a'); R(x + 14, y + 8, 2, 31, '#4a2e18');
    R(x + 5, y + 10, 7, 12, '#6a411f'); R(x + 18, y + 10, 7, 12, '#6a411f'); R(x + 5, y + 25, 7, 12, '#6a411f'); R(x + 18, y + 25, 7, 12, '#6a411f');
    R(x + 5, y + 10, 7, 1, '#94643a'); R(x + 18, y + 10, 7, 1, '#94643a'); R(x + 5, y + 25, 7, 1, '#94643a'); R(x + 18, y + 25, 7, 1, '#94643a');
    R(x + 12, y + 22, 2, 3, '#d9a441'); R(x + 16, y + 22, 2, 3, '#d9a441');
    R(x + 3, y + 3, 24, 1, '#a06c3c'); R(x + 9, y - 1, 12, 2, '#d9a441'); R(x + 13, y - 3, 4, 2, '#d9a441');
    R(x + 1, y + 43, 4, 2, O); R(x + 25, y + 43, 4, 2, O); }
  // 전신 거울 (4,2)
  { const x = 4 * TS + 2, y = 14;
    R(x, y, 12, 34, O); R(x + 1, y + 1, 10, 32, '#b98a3e'); R(x + 2, y + 2, 8, 28, '#9fb3c8'); R(x + 3, y + 3, 2, 12, '#d8e6f2'); R(x + 6, y + 18, 1, 6, '#c7d7e6');
    R(x + 1, y + 1, 10, 1, '#e0b660'); R(x + 3, y + 33, 6, 2, O); R(x + 1, y + 35, 10, 2, '#6e4423'); }
  // 벽난로 (6~7, 1~2)
  { const x = 6 * TS - 2, y = 22;
    R(x, y, 36, 28, O); R(x + 1, y + 1, 34, 26, '#7a6e64'); R(x - 2, y, 40, 4, O); R(x - 1, y + 1, 38, 2, '#9a8c7e');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const bx = x + 2 + i * 7 + (j % 2) * 3; if (bx + 6 <= x + 35) R(bx, y + 5 + j * 6, 6, 5, j % 2 ? '#8a7d70' : '#857868'); }
    R(x + 8, y + 9, 20, 17, O); R(x + 9, y + 10, 18, 16, '#1a1010'); R(x + 10, y + 11, 16, 2, '#2a1a16');
    R(x + 11, y + 22, 14, 3, '#4a2e18'); R(x + 12, y + 21, 5, 2, '#6e4826'); R(x + 19, y + 21, 5, 2, '#6e4826');
    R(x + 2, y + 26, 32, 3, '#5a5048'); R(x + 13, y - 1, 2, 1, '#d9a441'); R(x + 21, y - 1, 2, 1, '#d9a441');
    R(x + 4, y - 4, 3, 4, '#e8dcc0'); R(x + 5, y - 5, 1, 1, '#f7d070'); R(x + 29, y - 4, 3, 4, '#e8dcc0'); R(x + 30, y - 5, 1, 1, '#f7d070'); }
  // 닫집 침대 (10~11, 2~5)
  { const x = 10 * TS - 1, y = 10;
    R(x, y, 3, 82, O); R(x + 31, y, 3, 82, O); R(x + 1, y + 1, 1, 80, '#6e4423'); R(x + 32, y + 1, 1, 80, '#6e4423');
    R(x - 1, y - 1, 36, 8, O); R(x, y, 34, 6, '#6d2430'); R(x, y, 34, 2, '#8e2f2f'); for (let i = 0; i < 34; i += 4) R(x + i, y + 6, 2, 2, '#d9a441');
    R(x + 3, y + 7, 3, 30, '#7f2b38'); R(x + 28, y + 7, 3, 30, '#7f2b38'); R(x + 3, y + 7, 1, 30, '#9a3a44'); R(x + 3, y + 36, 3, 2, '#d9a441'); R(x + 28, y + 36, 3, 2, '#d9a441');
    R(x + 5, y + 16, 24, 10, O); R(x + 6, y + 17, 22, 8, '#6e4423'); R(x + 13, y + 19, 8, 4, '#d9a441'); R(x + 15, y + 20, 4, 2, '#6e4423');
    R(x + 4, y + 26, 26, 52, O); R(x + 5, y + 27, 24, 50, '#e8dcc0');
    R(x + 7, y + 29, 9, 7, '#f6efdd'); R(x + 18, y + 29, 9, 7, '#f6efdd'); R(x + 7, y + 35, 9, 1, '#cbbd9c'); R(x + 18, y + 35, 9, 1, '#cbbd9c');
    R(x + 5, y + 40, 24, 37, '#34507e'); R(x + 5, y + 40, 24, 3, '#e8dcc0'); R(x + 5, y + 43, 24, 1, '#cbbd9c');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) R(x + 8 + i * 8, y + 47 + j * 8, 3, 3, '#4a6aa0');
    R(x + 5, y + 44, 1, 33, '#4a6aa0'); R(x + 28, y + 44, 1, 33, '#26395e'); R(x + 5, y + 76, 24, 1, '#26395e');
    R(x + 4, y + 77, 26, 4, '#6e4423'); R(x + 4, y + 77, 26, 1, '#8a5a30'); }
  // 머리맡 탁자 + 촛대 (12,2)
  { const x = 12 * TS + 1, y = 34; R(x, y, 14, 14, O); R(x + 1, y + 1, 12, 12, '#6e4423'); R(x + 1, y + 1, 12, 2, '#8a5a30'); R(x + 3, y + 6, 8, 1, '#4a2e18'); R(x + 6, y + 8, 2, 2, '#d9a441');
    R(x + 5, y - 2, 4, 3, '#b98a3e'); R(x + 6, y - 7, 2, 5, '#efe6cf'); }
  // 원탁 + 의자 (1~4, 6)
  { const y = 6 * TS - 4;
    const chair = (x, flip) => { R(x + 3, y + 2, 10, 15, O); R(x + 4, y + 3, 8, 13, '#7a4a28'); R(x + (flip ? 4 : 4), y - 6, 8, 9, O); R(x + 5, y - 5, 6, 8, '#8e2f2f'); R(x + 5, y - 5, 6, 1, '#a8403a'); R(x + 4, y + 9, 8, 2, '#5e3a1f'); };
    chair(1 * TS, false); chair(4 * TS, true);
    const x = 2 * TS; R(x, y + 2, 32, 16, O); R(x + 1, y + 3, 30, 12, '#8a5a30'); R(x + 1, y + 3, 30, 2, '#a8733f'); R(x + 3, y + 15, 3, 5, O); R(x + 26, y + 15, 3, 5, O); R(x + 2, y + 18, 28, 2, 'rgba(0,0,0,.25)');
    R(x + 4, y + 6, 12, 7, '#e8dcc0'); R(x + 5, y + 7, 4, 1, '#8a7a6a'); R(x + 5, y + 9, 6, 1, '#8a7a6a'); R(x + 10, y + 11, 3, 1, '#8e2f2f'); // 펼친 지도
    R(x + 19, y + 7, 7, 6, '#34507e'); R(x + 19, y + 7, 7, 1, '#4a6aa0'); R(x + 20, y + 8, 5, 4, '#e8dcc0'); // 책
    R(x + 27, y + 2, 3, 3, '#b98a3e'); R(x + 28, y - 3, 1, 5, '#efe6cf'); }
  // 갑옷 받침대 (12,6)
  { const x = 12 * TS, y = 6 * TS - 14;
    R(x + 7, y + 24, 2, 8, '#4a2e18'); R(x + 3, y + 31, 10, 2, '#4a2e18');
    R(x + 4, y + 8, 8, 14, O); R(x + 5, y + 9, 6, 12, '#8a909c'); R(x + 5, y + 9, 2, 12, '#b8c0cc'); R(x + 6, y + 13, 4, 1, '#5a5f6a');
    R(x + 2, y + 9, 3, 4, O); R(x + 11, y + 9, 3, 4, O); R(x + 2, y + 9, 2, 3, '#8a909c'); R(x + 12, y + 9, 2, 3, '#8a909c');
    R(x + 5, y + 1, 6, 7, O); R(x + 6, y + 2, 4, 5, '#a3aab6'); R(x + 6, y + 4, 4, 1, '#2a2d34'); R(x + 7, y - 1, 2, 2, '#8e2f2f');
    R(x + 5, y + 20, 6, 3, '#6d2430'); }
  // 술통 · 나무 상자 (1~2, 9)
  { const x = 1 * TS + 1, y = 9 * TS - 2;
    R(x, y, 14, 16, O); R(x + 1, y + 1, 12, 14, '#7a4a28'); R(x + 1, y + 3, 12, 1, '#5a5f6a'); R(x + 1, y + 11, 12, 1, '#5a5f6a'); R(x + 3, y + 1, 1, 14, '#8a5a30');
    const bx = 2 * TS + 1; R(bx, y + 2, 14, 14, O); R(bx + 1, y + 3, 12, 12, '#8a5a30'); R(bx + 1, y + 3, 12, 1, '#a8733f'); R(bx + 1, y + 8, 12, 1, '#6e4423'); R(bx + 6, y + 3, 1, 12, '#6e4423');
    R(bx + 3, y - 2, 9, 5, '#e8dcc0'); R(bx + 4, y - 1, 7, 1, '#cbbd9c'); }
  // 화분 (12,9)
  { const x = 12 * TS + 2, y = 9 * TS;
    R(x + 1, y + 7, 10, 8, O); R(x + 2, y + 8, 8, 6, '#a85a2a'); R(x + 2, y + 8, 8, 1, '#c97a4a');
    R(x + 3, y - 2, 6, 10, '#3f6a3a'); R(x + 1, y + 1, 4, 5, '#4f8a48'); R(x + 7, y, 4, 6, '#4f8a48'); R(x + 5, y - 4, 2, 3, '#4f8a48'); R(x + 4, y + 1, 1, 1, '#e8c46a'); }
}

// 옷장 · 침대 등 위로 튀어나오는 그림은 decor 한 장에 들어 있어서 따로 정렬하지 않는다
if (typeof drawDecor === 'function') {
  const _dd = drawDecor;
  drawDecor = function (ctx, d) { if (d && d.kind === 'myroom') return drawMyRoom(ctx); return _dd.apply(this, arguments); };
}
// 불꽃 (Ψ: 벽난로, ψ: 촛불)
if (typeof drawAnimTile === 'function') {
  const _da = drawAnimTile;
  drawAnimTile = function (ctx, ch, px, py, t, x, y) {
    if (ch === 'Ψ') {
      const k = Math.floor(t / 140) % 6, f = ['#ff8a2a', '#ffcf5a', '#e8562a', '#ffe28a'];
      for (let i = 0; i < 7; i++) { const h = 5 + ((k + i * 2) % 5) + (i > 1 && i < 5 ? 3 : 0); P(ctx, px + 1 + i * 2, py + 14 - h, 2, h, f[(k + i) % 4]); }
      P(ctx, px + 5, py + 11 - (k % 2), 6, 3, '#fff0b0');
      return;
    }
    if (ch === 'ψ') { const k = Math.floor(t / 180 + x) % 3; P(ctx, px, py - (k === 1 ? 1 : 0), 2, 3, ['#ffcf5a', '#ffe28a', '#ff9a3a'][k]); P(ctx, px, py + 1, 1, 1, '#fff6d0'); return; }
    return _da.apply(this, arguments);
  };
}
// 지도를 불러온 뒤 불꽃 · 불빛 자리를 넣는다
function myroomFx() {
  if (!MAP || (MAP.id !== 'myroom' && MAP.id !== 'innmy')) return;
  MAP.anim = [[6.5, 2, 'Ψ'], [1.4375, 0.875, 'ψ'], [12.4375, 0.875, 'ψ'], [6.1875, 0.9375, 'ψ'], [7.8125, 0.9375, 'ψ'], [12.4375, 1.5, 'ψ'], [3.75, 5.375, 'ψ']];
  MAP.lights = [[7, 2, 'q'], [12, 2, 'q'], [3, 5, 'q'], [1, 1, 'L'], [12, 1, 'L']];
}


/* =========================================================================
 * 🛏 인게임 여관 2층: 복도(inn2) → 「내 방」(innmy, 로비의 내 방과 같은 방) / 「베일의 방」(innveil, 어두운 방)
 * ========================================================================= */
(function () {
  if (typeof buildAllMaps !== 'function') return;
  const _ba = buildAllMaps;
  window.buildAllMaps = buildAllMaps = function () {
    const r = _ba.apply(this, arguments);
    try { innRooms(); } catch (e) { console.warn('[innrooms]', e); }
    return r;
  };
  function innRooms() {
    const hall = MAPS.inn2, veil = MAPS.innveil; if (!hall) return;
    // 내 방: 로비 「내 방」과 같은 그림 · 같은 가구. 침대 칸은 Y(잠자기), 아래 벽 가운데에 문
    const rows = MYROOM_ROWS.map(r => r.split(''));
    [[10, 2], [11, 2], [10, 3], [11, 3], [10, 4], [11, 4], [10, 5], [11, 5]].forEach(([x, y]) => { rows[y][x] = 'Y'; });
    rows[10][7] = 'D';
    const m = roomFromRows('innmy', { name: '여관 2층 · 내 방', theme: 'interior', music: 'innroom', npcs: [], signs: [], rows: rows.map(r => r.join('')) });
    m.seed = 5150; m.decor = [{ kind: 'myroom', x: 0, y: 0 }, { kind: 'innmydoor', x: 7, y: 10 }];
    m.exitTo = 'inn2'; m.arrive = { inn2: [7, 9, 3] }; m.innmy = true; m.noEvents = true; // 내 방: 돌발 이벤트 · 편향단 · 길거리 문제 · 회상이 뜨지 않는다
    m.desc = '여관 2층의 내 방. 벽난로가 타닥타닥 타고, 옷장에는 내 옷이 걸려 있다.';
    MAPS.innmy = m;
    // 복도의 문 두 개
    hall.doors = Object.assign(hall.doors || {}, { '2,1': 'innveil', '10,1': 'innmy' });
    hall.arrive = Object.assign(hall.arrive || {}, { innveil: [2, 2, 0], innmy: [10, 2, 0] });
    hall.decor = (hall.decor || []).concat([{ kind: 'innmydoor', x: 2, y: 1, wall: true, tint: '#3a2a4a' }, { kind: 'innmydoor', x: 10, y: 1, wall: true }]);
    hall.labels = (hall.labels || []).concat([{ x: 2, y: 0, text: '🕯 베일의 방' }, { x: 10, y: 0, text: '🛏 내 방' }]);
    if (veil) {
      veil.exitTo = 'inn2'; veil.arrive = Object.assign(veil.arrive || {}, { inn2: [5, 6, 3] }); veil.innveil = true;
      veil.desc = '커튼을 친 어두운 방. 촛불 하나와 은은한 향 냄새. 베일이 머무는 방이다.';
    }
  }
  // 문 그림 (아래 벽에 나무 문)
  if (typeof drawDecor === 'function') {
    const _dd2 = drawDecor;
    drawDecor = function (ctx, d) {
      if (d && d.kind === 'innmydoor') {
        const px = d.x * TS, py = d.y * TS, R = (x, y, w, h, c) => P(ctx, x, y, w, h, c);
        if (d.wall) { R(px - 1, py - 3, 18, 19, '#3a2418'); R(px, py - 2, 16, 18, '#6e4423'); }
        R(px, py, 16, 16, '#1e1714'); R(px + 1, py, 14, 16, '#5a3418'); R(px + 2, py + 1, 12, 15, d.tint || '#8a5a30');
        for (let i = 0; i < 3; i++) R(px + 2 + i * 4, py + 1, 1, 15, '#6e4423');
        R(px + 11, py + 8, 2, 2, '#ffd36a'); R(px + 2, py + 1, 12, 1, '#a8733f');
        return;
      }
      return _dd2.apply(this, arguments);
    };
  }
  // 불꽃 · 불빛, 베일의 방 촛불
  if (typeof loadMap === 'function') {
    const _lm = loadMap;
    window.loadMap = loadMap = function () {
      const r = _lm.apply(this, arguments);
      try {
        if (MAP && MAP.id === 'innmy') myroomFx();
        if (MAP && MAP.id === 'innveil') { MAP.lights = (MAP.lights || []).filter(l => l[2] !== 'L'); }
      } catch (e) {}
      return r;
    };
  }
  // 베일의 방: 커튼을 친 듯 늘 어둡다 (촛불만 빛남)
  if (typeof nightAmount === 'function') {
    const _na = nightAmount;
    window.nightAmount = nightAmount = function () {
      if (typeof MAP !== 'undefined' && MAP && MAP.innveil) return .62;
      return _na.apply(this, arguments);
    };
  }
  // 내 방 가구: 옷장(E) → 옷장 창, 그 밖의 가구 → 한 줄 대사
  if (typeof interact === 'function') {
    const _it = interact;
    window.interact = interact = function () {
      try {
        if (MAP && MAP.id === 'innmy' && !dlgOpen && !panelOpen) {
          const [fx, fy] = frontTile();
          if (MYROOM_WARDROBE.has(fx + ',' + fy)) { try { AudioSys.sfx('open'); } catch (e) {} openPanel('wardrobe'); const t = document.getElementById('panel-title'); if (t) t.textContent = t.textContent.replace('치장함', '옷장'); return; }
          if (MAP.g[fy] && MAP.g[fy][fx] === 'K') { const t = myroomTurn(fx, fy); if (t) { try { AudioSys.sfx('tap'); } catch (e) {} return openTurn(t); } }
        }
      } catch (e) {}
      return _it.apply(this, arguments);
    };
  }
})();
