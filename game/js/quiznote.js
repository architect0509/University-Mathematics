/* =========================================================================
 * 벨레스타 연대기 — 문제 노트 (quiznote.js)
 *  · 문제 창 도구 줄의 「노트」 버튼(또는 N 키)으로 화면을 꽉 채우는 필기 노트를 연다
 *  · 위쪽에는 지금 문제와 선택지가 그대로 보인다 (선택지를 누르면 노트를 닫고 그 답을 고른다)
 *  · 펜 · 지우개 · 영역 선택(이동 · 삭제) · 색 · 굵기 · Ctrl+Z 되돌리기 · Ctrl+Y 다시 하기
 *  · 펜 태블릿(XP-Pen 등)의 필압을 읽어 굵기가 바뀐다 (Pointer Events)
 *  · 같은 문제를 다시 열면 쓰던 노트가 그대로 남아 있다 (다른 문제로 넘어가면 새 노트)
 * ========================================================================= */
'use strict';
(function () {
  const COLORS = ['#1f2430', '#e03b3b', '#2f6fe0', '#1f9d55', '#f08c1a', '#8a4fd8', '#d6338a', '#ffffff'];
  const IC = {
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    eraser: '<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l9.6-9.6a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    select: '<path d="M5 3a2 2 0 0 0-2 2"/><path d="M19 3a2 2 0 0 1 2 2"/><path d="M21 19a2 2 0 0 1-2 2"/><path d="M5 21a2 2 0 0 1-2-2"/><path d="M9 3h1"/><path d="M9 21h1"/><path d="M14 3h1"/><path d="M14 21h1"/><path d="M3 9v1"/><path d="M21 9v1"/><path d="M3 14v1"/><path d="M21 14v1"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    del: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    clear: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z"/><path d="m18 9-6 6"/><path d="m12 9 6 6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    note: '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.6"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.4 5.6a2.1 2.1 0 1 0-3-3l-5 5L13 11l3.4-.4Z"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
  if (typeof TOOL_IC !== 'undefined') TOOL_IC.note = IC.note;

  const css = document.createElement('style');
  css.textContent = `
  #qnote { position: fixed; inset: 0; z-index: 9000; display: none; flex-direction: column; background: #f4f1ea; font-family: 'Pretendard Variable', Pretendard, system-ui, sans-serif; color: #1f2430; }
  #qnote.on { display: flex; }
  #qnote .qn-q { flex: none; max-height: 30vh; overflow: auto; padding: 12px 16px 10px; background: #fffdf7; border-bottom: 1px solid #e2dccd; }
  #qnote .qn-q.min .qn-desc, #qnote .qn-q.min .qn-ch { display: none; }
  #qnote .qn-qh { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; color: #8a7f6a; letter-spacing: .02em; }
  #qnote .qn-qh button { margin-left: auto; border: 0; background: none; color: #8a7f6a; padding: 2px 4px; cursor: pointer; display: flex; align-items: center; gap: 2px; font: inherit; }
  #qnote .qn-qh svg { width: 16px; height: 16px; transition: transform .15s; } #qnote .qn-q.min .qn-qh svg { transform: rotate(180deg); }
  #qnote .qn-desc { margin-top: 6px; font-size: 15px; line-height: 1.6; white-space: pre-wrap; word-break: keep-all; }
  #qnote .qn-desc .ex { display: block; color: #6a6252; font-size: 13px; }
  #qnote .qn-ch { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  #qnote .qn-ch button { border: 1px solid #d8d0bd; background: #fff; border-radius: 10px; padding: 6px 11px; font: inherit; font-size: 14px; color: #1f2430; cursor: pointer; text-align: left; }
  #qnote .qn-ch button:hover { border-color: #2f6fe0; background: #eef4ff; }
  #qnote .qn-ch button b { color: #2f6fe0; margin-right: 6px; }
  #qnote .qn-bar { flex: none; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 7px 12px; background: #2a2d36; color: #e8e6e0; user-select: none; }
  #qnote .qn-g { display: flex; align-items: center; gap: 4px; padding-right: 8px; margin-right: 2px; border-right: 1px solid #454956; }
  #qnote .qn-g:last-child { border: 0; margin-left: auto; padding-right: 0; }
  #qnote .qn-b { width: 36px; height: 36px; border: 0; border-radius: 9px; background: transparent; color: inherit; display: grid; place-items: center; cursor: pointer; }
  #qnote .qn-b svg { width: 20px; height: 20px; }
  #qnote .qn-b:hover { background: #3a3e4a; } #qnote .qn-b.on { background: #f0c24a; color: #2a2d36; } #qnote .qn-b:disabled { opacity: .35; cursor: default; background: transparent; }
  #qnote .qn-sw { width: 24px; height: 24px; border-radius: 50%; border: 2px solid #2a2d36; box-shadow: 0 0 0 1px #5a5e6a; cursor: pointer; padding: 0; }
  #qnote .qn-sw.on { box-shadow: 0 0 0 2px #f0c24a; }
  #qnote .qn-cc { width: 28px; height: 28px; border: 0; padding: 0; background: none; cursor: pointer; }
  #qnote .qn-sz { display: flex; align-items: center; gap: 6px; font-size: 12px; }
  #qnote .qn-sz input { width: 110px; accent-color: #f0c24a; }
  #qnote .qn-dot { width: 26px; height: 26px; display: grid; place-items: center; } #qnote .qn-dot i { display: block; border-radius: 50%; background: currentColor; }
  #qnote .qn-close { height: 36px; border: 0; border-radius: 9px; background: #f0c24a; color: #2a2d36; font: inherit; font-weight: 800; font-size: 14px; padding: 0 14px; display: flex; align-items: center; gap: 4px; cursor: pointer; }
  #qnote .qn-close svg { width: 18px; height: 18px; }
  #qnote .qn-pad { position: relative; flex: 1; min-height: 0; overflow: hidden; background: #fff; background-image: linear-gradient(#e9eef6 1px, transparent 1px); background-size: 100% 32px; touch-action: none; }
  #qnote .qn-pad canvas { position: absolute; left: 0; top: 0; touch-action: none; }
  #qnote .qn-pad.t-pen, #qnote .qn-pad.t-eraser { cursor: crosshair; } #qnote .qn-pad.t-select { cursor: default; }
  #qnote .qn-tip { position: absolute; right: 12px; bottom: 10px; font-size: 11px; color: #9a9384; pointer-events: none; }
  #dlg-help .tool.qnote-btn { background: #f2ecff; }
  /* 📱 휴대폰은 도구 버튼 글자를 숨기는데, 노트는 알아보기 쉽게 글자를 남긴다 */
  @media (max-width: 760px), (max-height: 560px) { #dlg .dlg-tools button.qnote-btn { padding-right: 8px !important; } #dlg .dlg-tools button.qnote-btn .tl { display: inline !important; } }
  @media (max-width: 760px) { #qnote .qn-sz input { width: 70px; } #qnote .qn-b { width: 32px; height: 32px; } #qnote .qn-desc { font-size: 14px; } #qnote .qn-tip { display: none; } }`;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- 화면 만들기
  const root = document.createElement('div'); root.id = 'qnote'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '문제 노트');
  root.innerHTML = `<div class="qn-q"><div class="qn-qh"><span>문제</span><button type="button" class="qn-fold" title="문제 접기 · 펴기">${svg('up')}</button></div><div class="qn-desc"></div><div class="qn-ch"></div></div>
  <div class="qn-bar">
    <div class="qn-g"><button type="button" class="qn-b" data-t="pen" title="펜 (B)">${svg('pen')}</button><button type="button" class="qn-b" data-t="eraser" title="지우개 (E)">${svg('eraser')}</button><button type="button" class="qn-b" data-t="select" title="영역 선택 · 이동 (S)">${svg('select')}</button></div>
    <div class="qn-g qn-cols">${COLORS.map(c => `<button type="button" class="qn-sw" data-c="${c}" style="background:${c}" title="색"></button>`).join('')}<input type="color" class="qn-cc" value="#2f6fe0" title="다른 색 고르기"></div>
    <div class="qn-g qn-sz"><span class="qn-dot"><i></i></span><input type="range" min="1" max="40" value="3" title="굵기 ([ ])"></div>
    <div class="qn-g"><button type="button" class="qn-b" data-a="undo" title="되돌리기 (Ctrl+Z)">${svg('undo')}</button><button type="button" class="qn-b" data-a="redo" title="다시 하기 (Ctrl+Y)">${svg('redo')}</button><button type="button" class="qn-b" data-a="del" title="선택 영역 지우기 (Delete)">${svg('del')}</button><button type="button" class="qn-b" data-a="clear" title="노트 전부 지우기">${svg('clear')}</button></div>
    <div class="qn-g"><button type="button" class="qn-close" title="노트 닫기 (Esc)">${svg('x')}닫기</button></div>
  </div>
  <div class="qn-pad t-pen"><canvas class="qn-cv"></canvas><canvas class="qn-ov"></canvas><div class="qn-tip">Ctrl+Z 되돌리기 · Ctrl+Y 다시 하기 · S 영역 선택 · Delete 선택 지우기</div></div>`;
  const mount = () => { if (!root.isConnected) document.body.appendChild(root); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  const $q = s => root.querySelector(s);
  const pad = $q('.qn-pad'), cv = $q('.qn-cv'), ov = $q('.qn-ov'), cx = cv.getContext('2d'), ox = ov.getContext('2d');
  const size = $q('.qn-sz input'), dot = $q('.qn-dot i');

  const ST = { tool: 'pen', color: COLORS[0], w: 3, ewMul: 4, key: null, open: false };
  try { const s = JSON.parse(localStorage.getItem('belesta_qnote') || 'null'); if (s) { ST.color = s.color || ST.color; ST.w = +s.w || ST.w; } } catch (e) {}
  const keepPrefs = () => { try { localStorage.setItem('belesta_qnote', JSON.stringify({ color: ST.color, w: ST.w })); } catch (e) {} };
  let DPR = 1, W = 0, H = 0;

  function resize() {
    const r = pad.getBoundingClientRect(); if (!r.width || !r.height) return;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const nw = Math.max(W, Math.ceil(r.width)), nh = Math.max(H, Math.ceil(r.height));
    if (nw !== W || nh !== H || cv.width !== Math.round(nw * DPR)) {
      // 커지기만 한다 (써 둔 글씨가 잘리지 않게)
      const keep = document.createElement('canvas'); keep.width = cv.width; keep.height = cv.height; if (cv.width) keep.getContext('2d').drawImage(cv, 0, 0);
      W = nw; H = nh;
      for (const c of [cv, ov]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.width = W + 'px'; c.style.height = H + 'px'; }
      cx.setTransform(1, 0, 0, 1, 0, 0); if (keep.width) cx.drawImage(keep, 0, 0);
      cx.setTransform(DPR, 0, 0, DPR, 0, 0); ox.setTransform(DPR, 0, 0, DPR, 0, 0);
      drawOverlay();
    }
  }
  addEventListener('resize', () => { if (ST.open) resize(); });

  // ---------------------------------------------------------------- 되돌리기 (바뀐 영역만 저장)
  const UNDO = [], REDO = [];
  const snap = document.createElement('canvas'), sx = snap.getContext('2d');
  function takeSnap() { snap.width = cv.width; snap.height = cv.height; sx.drawImage(cv, 0, 0); }
  function devRect(r) {
    const x = Math.max(0, Math.floor(r.x * DPR) - 2), y = Math.max(0, Math.floor(r.y * DPR) - 2);
    const x2 = Math.min(cv.width, Math.ceil((r.x + r.w) * DPR) + 2), y2 = Math.min(cv.height, Math.ceil((r.y + r.h) * DPR) + 2);
    return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null;
  }
  function commitOp(r) {
    const d = devRect(r); if (!d) return;
    const before = sx.getImageData(d.x, d.y, d.w, d.h), after = cx.getImageData(d.x, d.y, d.w, d.h);
    UNDO.push({ d, before, after }); if (UNDO.length > 80) UNDO.shift(); REDO.length = 0; syncBtns();
  }
  function put(img, d) { cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.putImageData(img, d.x, d.y); cx.restore(); }
  function undo() { dropSel(); const o = UNDO.pop(); if (!o) return; put(o.before, o.d); REDO.push(o); syncBtns(); }
  function redo() { dropSel(); const o = REDO.pop(); if (!o) return; put(o.after, o.d); UNDO.push(o); syncBtns(); }
  function syncBtns() {
    $q('[data-a="undo"]').disabled = !UNDO.length; $q('[data-a="redo"]').disabled = !REDO.length; $q('[data-a="del"]').disabled = !SEL;
  }

  // ---------------------------------------------------------------- 펜 · 지우개
  let drawing = null;
  const ptOf = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pointerType === 'pen' ? (e.pressure || .5) : (e.pointerType === 'touch' && e.pressure > 0 && e.pressure !== .5 ? e.pressure : .5) }; };
  const widthAt = (p, er) => er ? ST.w * ST.ewMul + 4 : Math.max(.6, ST.w * (.35 + p * 1.3));
  function startStroke(e) {
    takeSnap();
    const pt = ptOf(e), er = ST.tool === 'eraser' || e.button === 5 || (e.buttons & 32);
    drawing = { er, last: pt, mid: pt, bb: { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, m: 0 } };
    dot1(pt, er);
  }
  function grow(bb, x, y, w) { bb.x1 = Math.min(bb.x1, x); bb.y1 = Math.min(bb.y1, y); bb.x2 = Math.max(bb.x2, x); bb.y2 = Math.max(bb.y2, y); bb.m = Math.max(bb.m, w); }
  function style(er, w) {
    cx.globalCompositeOperation = er ? 'destination-out' : 'source-over';
    cx.strokeStyle = cx.fillStyle = er ? '#000' : ST.color; cx.lineWidth = w; cx.lineCap = 'round'; cx.lineJoin = 'round';
  }
  function dot1(pt, er) {
    const w = widthAt(pt.p, er); style(er, w);
    cx.beginPath(); cx.arc(pt.x, pt.y, w / 2, 0, Math.PI * 2); cx.fill(); grow(drawing.bb, pt.x, pt.y, w);
    cx.globalCompositeOperation = 'source-over';
  }
  function moveStroke(e) {
    const evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const pt = ptOf(ev), d = drawing, mid = { x: (d.last.x + pt.x) / 2, y: (d.last.y + pt.y) / 2, p: (d.last.p + pt.p) / 2 };
      const w = widthAt(mid.p, d.er); style(d.er, w);
      cx.beginPath(); cx.moveTo(d.mid.x, d.mid.y); cx.quadraticCurveTo(d.last.x, d.last.y, mid.x, mid.y); cx.stroke();
      grow(d.bb, pt.x, pt.y, w); d.last = pt; d.mid = mid;
    }
    cx.globalCompositeOperation = 'source-over';
  }
  function endStroke() {
    const d = drawing; if (!d) return; drawing = null;
    style(d.er, widthAt(d.last.p, d.er)); cx.beginPath(); cx.moveTo(d.mid.x, d.mid.y); cx.lineTo(d.last.x, d.last.y); cx.stroke(); cx.globalCompositeOperation = 'source-over';
    const m = d.bb.m / 2 + 2; commitOp({ x: d.bb.x1 - m, y: d.bb.y1 - m, w: d.bb.x2 - d.bb.x1 + m * 2, h: d.bb.y2 - d.bb.y1 + m * 2 });
  }

  // ---------------------------------------------------------------- 영역 선택 · 이동 · 삭제
  let SEL = null;      // { x, y, w, h, float: canvas | null, sx, sy (들어 올린 자리) }
  let selDrag = null;  // { mode: 'new' | 'move', ox, oy, x0, y0 }
  const inSel = p => SEL && p.x >= SEL.x && p.x <= SEL.x + SEL.w && p.y >= SEL.y && p.y <= SEL.y + SEL.h;
  function lift() {
    if (!SEL || SEL.float) return;
    takeSnap();
    const d = devRect(SEL); if (!d) return;
    const f = document.createElement('canvas'); f.width = d.w; f.height = d.h; f.getContext('2d').drawImage(cv, d.x, d.y, d.w, d.h, 0, 0, d.w, d.h);
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(d.x, d.y, d.w, d.h); cx.restore();
    SEL.float = f; SEL.fd = d; SEL.sx = SEL.x; SEL.sy = SEL.y;
  }
  function dropSel() {
    if (!SEL) return;
    if (SEL.float) {
      const dx = (SEL.x - SEL.sx) * DPR, dy = (SEL.y - SEL.sy) * DPR;
      cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(SEL.float, Math.round(SEL.fd.x + dx), Math.round(SEL.fd.y + dy)); cx.restore();
      const a = { x: SEL.sx, y: SEL.sy, w: SEL.w, h: SEL.h }, b = { x: SEL.x, y: SEL.y, w: SEL.w, h: SEL.h };
      const x1 = Math.min(a.x, b.x), y1 = Math.min(a.y, b.y); commitOp({ x: x1, y: y1, w: Math.max(a.x + a.w, b.x + b.w) - x1, h: Math.max(a.y + a.h, b.y + b.h) - y1 });
    }
    SEL = null; drawOverlay(); syncBtns();
  }
  function deleteSel() {
    if (!SEL) return;
    if (!SEL.float) { takeSnap(); const d = devRect(SEL); if (d) { cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(d.x, d.y, d.w, d.h); cx.restore(); } commitOp(SEL); }
    else { // 들어 올린 조각을 버린다: 원래 자리는 이미 비어 있다
      const r = { x: SEL.sx, y: SEL.sy, w: SEL.w, h: SEL.h }; commitOp(r);
    }
    SEL = null; drawOverlay(); syncBtns();
  }
  let ant = 0;
  function drawOverlay() {
    ox.clearRect(0, 0, W, H);
    if (SEL && SEL.float) { ox.save(); ox.setTransform(1, 0, 0, 1, 0, 0); ox.drawImage(SEL.float, Math.round(SEL.fd.x + (SEL.x - SEL.sx) * DPR), Math.round(SEL.fd.y + (SEL.y - SEL.sy) * DPR)); ox.restore(); }
    if (SEL && SEL.w > 0) {
      ox.save(); ox.lineWidth = 1; ox.setLineDash([5, 4]);
      ox.strokeStyle = '#fff'; ox.lineDashOffset = ant; ox.strokeRect(SEL.x + .5, SEL.y + .5, SEL.w, SEL.h);
      ox.strokeStyle = '#2f6fe0'; ox.lineDashOffset = ant + 4.5; ox.strokeRect(SEL.x + .5, SEL.y + .5, SEL.w, SEL.h);
      ox.restore();
    }
  }
  setInterval(() => { if (ST.open && SEL) { ant = (ant + 1) % 9; drawOverlay(); } }, 90);

  // ---------------------------------------------------------------- 포인터
  let pid = null;
  pad.addEventListener('pointerdown', e => {
    if (pid !== null || (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 5)) return;
    e.preventDefault(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (er) {}
    const pt = ptOf(e);
    if (ST.tool === 'select') {
      if (inSel(pt)) { lift(); selDrag = { mode: 'move', ox: pt.x - SEL.x, oy: pt.y - SEL.y }; }
      else { dropSel(); SEL = { x: pt.x, y: pt.y, w: 0, h: 0, float: null }; selDrag = { mode: 'new', x0: pt.x, y0: pt.y }; }
      drawOverlay(); return;
    }
    dropSel(); startStroke(e);
  });
  pad.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) { if (ST.tool === 'select' && pid === null) pad.style.cursor = inSel(ptOf(e)) ? 'move' : ''; return; }
    e.preventDefault();
    if (drawing) return moveStroke(e);
    if (selDrag) {
      const pt = ptOf(e);
      if (selDrag.mode === 'new') { SEL.x = Math.min(pt.x, selDrag.x0); SEL.y = Math.min(pt.y, selDrag.y0); SEL.w = Math.abs(pt.x - selDrag.x0); SEL.h = Math.abs(pt.y - selDrag.y0); }
      else { SEL.x = pt.x - selDrag.ox; SEL.y = pt.y - selDrag.oy; }
      drawOverlay();
    }
  });
  const up = e => {
    if (e.pointerId !== pid) return; pid = null;
    if (drawing) endStroke();
    if (selDrag) { if (selDrag.mode === 'new' && (SEL.w < 3 || SEL.h < 3)) SEL = null; selDrag = null; drawOverlay(); syncBtns(); }
  };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  pad.addEventListener('contextmenu', e => e.preventDefault());

  // ---------------------------------------------------------------- 도구 줄
  function setTool(t) {
    if (t !== 'select') dropSel();
    ST.tool = t; pad.className = 'qn-pad t-' + t; pad.style.cursor = '';
    root.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  }
  function setColor(c) {
    ST.color = c; keepPrefs();
    root.querySelectorAll('.qn-sw').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === c.toLowerCase()));
    dot.style.background = c; if (ST.tool === 'eraser' || ST.tool === 'select') setTool('pen');
  }
  function setSize(v) { ST.w = Math.max(1, Math.min(40, +v || 3)); size.value = ST.w; const s = Math.max(3, Math.min(24, ST.w)); dot.style.width = dot.style.height = s + 'px'; keepPrefs(); }
  root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTool(b.dataset.t));
  root.querySelectorAll('.qn-sw').forEach(b => b.onclick = () => setColor(b.dataset.c));
  $q('.qn-cc').oninput = e => setColor(e.target.value);
  size.oninput = () => setSize(size.value);
  $q('[data-a="undo"]').onclick = undo; $q('[data-a="redo"]').onclick = redo; $q('[data-a="del"]').onclick = deleteSel;
  $q('[data-a="clear"]').onclick = () => { dropSel(); takeSnap(); cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.restore(); commitOp({ x: 0, y: 0, w: W, h: H }); };
  $q('.qn-close').onclick = () => close();
  $q('.qn-fold').onclick = () => { $q('.qn-q').classList.toggle('min'); setTimeout(resize, 0); };

  // ---------------------------------------------------------------- 키보드 (노트가 열려 있는 동안 게임으로 넘기지 않는다)
  addEventListener('keydown', e => {
    if (!ST.open) return;
    const t = e.target; if (t && t.matches && t.matches('input[type="color"]')) return;
    e.stopImmediatePropagation();
    const k = e.key, c = e.ctrlKey || e.metaKey;
    if (c && (k === 'z' || k === 'Z')) { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
    if (c && (k === 'y' || k === 'Y')) { e.preventDefault(); return redo(); }
    if (k === 'Delete' || k === 'Backspace') { if (SEL) { e.preventDefault(); deleteSel(); } return; }
    if (k === 'Escape') { e.preventDefault(); if (SEL) dropSel(); else close(); return; }
    if (k === 'Enter' && SEL) { e.preventDefault(); return dropSel(); }
    if (c) return;
    if (k === 'b' || k === 'B' || k === 'p' || k === 'P') setTool('pen');
    else if (k === 'e' || k === 'E') setTool('eraser');
    else if (k === 's' || k === 'S' || k === 'm' || k === 'M') setTool('select');
    else if (k === '[') setSize(ST.w - 1); else if (k === ']') setSize(ST.w + 1);
    else if (k === 'n' || k === 'N') close();
  }, true);
  addEventListener('keyup', e => { if (ST.open) e.stopImmediatePropagation(); }, true);

  // ---------------------------------------------------------------- 문제 · 선택지 보여 주기
  function fillQuestion() {
    const t = typeof curTurn !== 'undefined' ? curTurn : null;
    const desc = $q('.qn-desc'), ch = $q('.qn-ch');
    desc.innerHTML = t && t.desc ? String(t.desc) : ((document.getElementById('dlg-desc') || {}).innerHTML || '');
    desc.querySelectorAll('.sol, button, script').forEach(n => n.remove());
    ch.innerHTML = '';
    const btns = [...document.querySelectorAll('#dlg-choices .choice')].filter(b => b.offsetParent !== null || b.getClientRects().length);
    btns.forEach((b, i) => {
      const lab = (b.querySelector('.ct, .c-t, .txt') || b).textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, '');
      if (!lab) return;
      const x = document.createElement('button'); x.type = 'button';
      const n = document.createElement('b'); n.textContent = (i + 1) + ''; x.appendChild(n); x.appendChild(document.createTextNode(lab));
      x.title = '노트를 닫고 이 선택지를 고른다';
      x.onclick = () => { close(); setTimeout(() => { try { b.click(); } catch (er) {} }, 60); };
      ch.appendChild(x);
    });
    const inp = document.getElementById('dlg-input');
    if (inp && inp.offsetParent !== null) {
      const x = document.createElement('button'); x.type = 'button'; x.textContent = '✍ 노트를 닫고 답 쓰기';
      x.onclick = () => { close(); setTimeout(() => { try { inp.focus(); } catch (er) {} }, 60); }; ch.appendChild(x);
    }
  }
  const qKey = () => { const t = typeof curTurn !== 'undefined' ? curTurn : null; const q = t && t.help && t.help.q; return q ? (q.id || q.q || q.text || JSON.stringify(q).slice(0, 200)) : (t && t.desc || '').slice(0, 200); };

  function open() {
    mount(); fillQuestion();
    const k = qKey();
    if (k !== ST.key) { // 다른 문제: 새 노트
      ST.key = k; UNDO.length = 0; REDO.length = 0; SEL = null;
      if (cv.width) { cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.restore(); }
    }
    root.classList.add('on'); ST.open = true; window._noteOpen = true;
    try { if (typeof clearHeld === 'function') clearHeld(); } catch (e) {}
    requestAnimationFrame(() => { resize(); drawOverlay(); syncBtns(); });
    try { AudioSys.sfx('tap'); } catch (e) {}
  }
  function close() { if (!ST.open) return; dropSel(); root.classList.remove('on'); ST.open = false; window._noteOpen = false; }
  setTool('pen'); setColor(ST.color); setSize(ST.w); syncBtns();
  window.QUIZ_NOTE = { open, close, isOpen: () => ST.open };

  // ---------------------------------------------------------------- 문제 창에 「노트」 버튼
  function addBtn(turn) {
    const help = document.getElementById('dlg-help'); if (!help) return;
    const old = help.querySelector('.qnote-btn');
    const dd = document.getElementById('dlg'); const isQ = !!(turn && (turn.isQuiz || (turn.help && turn.help.q && !turn.help.after) || turn.calc || (dd && dd.classList.contains('with-calc'))));
    if (!isQ) { if (old) old.remove(); return; }
    if (old) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tool qnote-btn';
    b.innerHTML = typeof toolBtnHTML === 'function' ? toolBtnHTML('note', '노트', 'N') : '📝 노트';
    b.title = '화면 가득 필기 노트 열기 (N)';
    b.onclick = e => { e.stopPropagation(); open(); };
    help.appendChild(b);
    if (typeof fitDlg === 'function') try { fitDlg(); } catch (e) {}
  }
  if (typeof quizToolsSync === 'function') {
    const f = quizToolsSync;
    window.quizToolsSync = quizToolsSync = function (turn) { const r = f.apply(this, arguments); try { addBtn(turn); } catch (e) { console.warn('[note]', e); } return r; };
  }
  // N 키: 문제 창이 떠 있을 때 노트 열기 (글자를 쓰는 중이 아닐 때)
  addEventListener('keydown', e => {
    if (ST.open || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'n' && e.key !== 'N')) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (!document.querySelector('#dlg-help .qnote-btn')) return;
    e.preventDefault(); e.stopImmediatePropagation(); open();
  }, true);
})();
