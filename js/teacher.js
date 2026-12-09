// 교사용 화면: 유형을 골라 입장 코드와 QR을 만든다.
import { MATH_TYPES } from './math.js';
import { encodeRoom, decodeRoom, formatCode, joinLink, studentBase, TYPE_ORDER } from './room.js';

const KEY = 'duck-pool-teacher-v1';
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const label = new Map(MATH_TYPES.map(t => [t.id, t.label]));
const GRADES = [1, 2, 3, 4, 5, 6];
const DUCK = '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="1" y="1" width="58" height="58" rx="18" fill="#edf0df"/><path d="M12 40C6 28 13 28 18 31C17 20 23 12 32 14C43 16 42 27 38 31C46 36 41 47 28 47C20 47 15 44 12 40" fill="#edc35d"/><path d="M38 25L49 28L39 31Z" fill="#e79b4c"/><circle cx="33" cy="23" r="2.2" fill="#344c40"/><path d="M9 49Q17 46 24 49T39 49T52 49" fill="none" stroke="#9dc4af" stroke-width="2"/></svg>';

let grade = 5, picked = new Set(), rules = {}, room = null, recent = [];
let root, showLayer;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (GRADES.includes(s.grade)) grade = s.grade;
    picked = new Set((s.types || []).filter(id => label.has(id)));
    rules = s.rules && typeof s.rules === 'object' ? s.rules : {};
    if (s.room && decodeRoom(s.room)) room = s.room;
    recent = (Array.isArray(s.recent) ? s.recent : []).filter(r => r && decodeRoom(r.code)).slice(0, 8);
  } catch (_) { /* 저장 공간이 없어도 화면은 동작한다 */ }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ grade, types: [...picked], rules, room, recent })); } catch (_) {}
}

const selection = () => ({ types: [...picked], rules });
const currentCode = () => (picked.size ? encodeRoom(selection()) : null);
const gradesOf = ids => [...new Set(ids.map(id => Number(id[1])))].sort();

function summaryHtml(dec) {
  return gradesOf(dec.types).map(g => {
    const ids = dec.types.filter(id => id.startsWith(`g${g}_`));
    const r = dec.rules[g] || {}, extra = [r.mixed && '대분수로 답', r.reduced && '기약분수로 답'].filter(Boolean);
    return `<div class="t-sum"><b>${g}학년</b><ul>${ids.map(id => `<li>${h(label.get(id))}</li>`).join('')}</ul>${extra.length ? `<small>분수 정답 규칙: ${h(extra.join(', '))}</small>` : ''}</div>`;
  }).join('');
}
function shortSummary(dec) {
  const first = label.get(dec.types[0]) || '';
  return `${gradesOf(dec.types).join('·')}학년 · ${first}${dec.types.length > 1 ? ` 외 ${dec.types.length - 1}가지` : ''}`;
}

// QR 라이브러리는 교사 화면에서만 공식 배포본(qrcode-generator 1.4.4, MIT)을 불러온다.
const QR_SRC = './vendor/qrcode.js'; // qrcode-generator 1.4.4 (MIT), 함께 실음
let qrState = 'idle';
function loadQr() {
  if (qrState !== 'idle') return;
  qrState = 'loading';
  const tag = document.createElement('script'); tag.src = QR_SRC; tag.async = true;
  tag.onload = () => { qrState = window.qrcode ? 'ready' : 'failed'; renderRoom(); if (!showLayer.hidden) showBig(); };
  tag.onerror = () => { qrState = 'failed'; renderRoom(); if (!showLayer.hidden) showBig(); };
  document.head.append(tag);
}
function qrSvg(text) {
  if (!window.qrcode) return `<div class="t-qr-wait">${qrState === 'failed' ? 'QR을 불러오지 못했어요.<br>입장 코드나 링크로 들어오게 해 주세요.' : 'QR 준비 중…'}</div>`;
  const qr = window.qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), m = 3; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="입장 QR 코드" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#173d34"/></svg>`;
}

function renderPicker() {
  const list = TYPE_ORDER[grade];
  root.querySelector('#t-grades').innerHTML = GRADES.map(g => {
    const n = TYPE_ORDER[g].filter(id => picked.has(id)).length;
    return `<button role="tab" aria-selected="${g === grade}" data-t="grade" data-g="${g}">${g}학년${n ? `<i>${n}</i>` : ''}</button>`;
  }).join('');
  const n = list.filter(id => picked.has(id)).length;
  root.querySelector('#t-grade-count').textContent = `${grade}학년 ${n} / ${list.length}개 선택`;
  root.querySelector('#t-types').innerHTML = list.map(id => `<label class="t-type"><input type="checkbox" data-type="${h(id)}" ${picked.has(id) ? 'checked' : ''}><span>${h(label.get(id))}</span></label>`).join('');
  const r = rules[grade] || {};
  const box = root.querySelector('#t-rules');
  box.hidden = grade < 3;
  box.innerHTML = grade < 3 ? '' : `<legend>${grade}학년 분수 정답 규칙</legend><label><input type="checkbox" data-rule="mixed" ${r.mixed ? 'checked' : ''}>가분수 정답은 대분수로 써야 정답</label><label><input type="checkbox" data-rule="reduced" ${r.reduced ? 'checked' : ''}>기약분수로 약분해야 정답</label>`;
}

function renderRoom() {
  const el = root.querySelector('#t-room');
  const code = currentCode(), changed = !!room && code !== room;
  const step = '<div class="t-step"><span>2</span>학생 입장</div>';
  if (!room) {
    el.innerHTML = `${step}<div class="t-empty">${DUCK}<p>${picked.size ? `고른 문제 <b>${picked.size}가지</b>로 방을 만들 준비가 됐어요.` : '왼쪽에서 오늘 풀 문제 유형을 골라 주세요.'}</p><button class="primary" data-t="create" ${picked.size ? '' : 'disabled'}>이 문제로 방 만들기</button></div>`;
    return;
  }
  const dec = decodeRoom(room), link = joinLink(room), long = room.length > 8;
  el.innerHTML = `${step}${changed ? `<div class="t-changed"><span>${picked.size ? '고른 문제가 바뀌었어요. 지금 열린 방은 이전 선택이에요.' : '고른 문제를 모두 해제했어요. 지금 열린 방은 그대로예요.'}</span>${picked.size ? '<button class="primary" data-t="create">바뀐 문제로 새 방 만들기</button>' : ''}</div>` : ''}
    <div class="t-open">
      <div class="t-code-wrap"><small>입장 코드</small><output class="t-code${long ? ' long' : ''}">${h(formatCode(room))}</output>${long ? '<p class="t-note">학년을 섞어서 코드가 길어요. QR이나 입장 링크로 들어오게 해 주세요.</p>' : ''}</div>
      <div class="t-qr">${qrSvg(link)}</div>
    </div>
    <p class="t-how">학생은 태블릿 카메라로 QR을 찍으면 바로 시작해요.<br>학생 링크로 들어온 경우에는 코드 ${long ? '' : '8자리'}를 입력하면 돼요.</p>
    <div class="t-actions"><button class="primary" data-t="show">크게 띄우기</button><button class="secondary" data-t="copy" data-text="${h(link)}">입장 링크 복사</button><button class="secondary" data-t="copy" data-text="${h(studentBase())}">학생 주소 복사</button><a class="secondary" href="${h(link)}" target="_blank" rel="noopener">학생 화면 열어 보기</a></div>
    <div class="t-copy-fallback" hidden><input readonly aria-label="복사할 주소"><small>자동 복사가 막혔어요. 위 칸을 길게 눌러 복사해 주세요.</small></div>
    <details class="t-detail" ${changed ? '' : 'open'}><summary>이 방에서 풀 문제 (${dec.types.length}가지)</summary>${summaryHtml(dec)}</details>
    <p class="t-limit">이 방은 서버 없이 코드에 문제 설정을 담는 방식이에요. 같은 문제를 고르면 언제나 같은 코드가 나오고, 코드는 만료되지 않아요. 누가 들어왔는지는 이 화면에 나오지 않아요.</p>`;
}

function renderRecent() {
  const el = root.querySelector('#t-recent');
  const items = recent.filter(r => r.code !== room);
  el.hidden = !items.length;
  el.innerHTML = items.length ? `<h2>최근 만든 방</h2><div class="t-recent-list">${items.map(r => { const dec = decodeRoom(r.code); return `<article><output>${h(formatCode(r.code))}</output><span>${h(shortSummary(dec))}</span><button class="secondary" data-t="reopen" data-code="${h(r.code)}">다시 열기</button></article>`; }).join('')}</div>` : '';
}

function renderAll() { renderPicker(); renderRoom(); renderRecent(); }

function openRoom(code) {
  room = code;
  recent = [{ code, at: Date.now() }, ...recent.filter(r => r.code !== code)].slice(0, 8);
  save(); renderAll();
}

function showBig() {
  if (!room) return;
  const link = joinLink(room);
  showLayer.innerHTML = `<button class="t-show-x" data-t="hide" aria-label="닫기">닫기 ×</button><div class="t-show-in"><div class="t-show-text"><small>꽥! 수학 수영장</small><h2>입장 코드</h2><output class="${room.length > 8 ? 'long' : ''}">${h(formatCode(room))}</output><p>QR을 찍거나 학생 링크에서 코드를 입력하세요</p></div><div class="t-show-qr">${qrSvg(link)}</div></div>`;
  showLayer.hidden = false;
  document.documentElement.requestFullscreen?.().catch(() => {});
}
function hideBig() {
  showLayer.hidden = true;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    const old = button.textContent; button.textContent = '복사했어요 ✓'; setTimeout(() => { button.textContent = old; }, 1600);
  } catch (_) {
    const box = root.querySelector('.t-copy-fallback'); box.hidden = false;
    const input = box.querySelector('input'); input.value = text; input.focus(); input.select();
  }
}

export function startTeacher() {
  document.body.classList.add('teacher-mode');
  document.title = '꽥! 수학 수영장 · 교사용';
  load();
  root = document.createElement('section');
  root.className = 'teacher'; root.id = 'teacher';
  root.innerHTML = `<div class="t-top"><div class="t-brand">${DUCK}<div><small>교사용 · 방 만들기</small><h1>꽥! 수학 수영장</h1></div></div><p class="t-warn">이 화면 주소는 선생님만 쓰세요. 학생에게는 QR과 입장 코드만 보여 주세요.</p></div>
  <div class="t-grid"><section class="t-card t-pick"><div class="t-step"><span>1</span>오늘 풀 문제 고르기</div><div class="t-grades" id="t-grades" role="tablist" aria-label="학년"></div><div class="t-tools"><b id="t-grade-count"></b><span><button class="linkbtn" data-t="grade-all">이 학년 전체 선택</button><button class="linkbtn" data-t="grade-none">이 학년 해제</button><button class="linkbtn" data-t="all-none">모두 해제</button></span></div><div class="t-types" id="t-types"></div><fieldset class="t-rules" id="t-rules"></fieldset><p class="t-hint">여러 학년을 섞어 고를 수도 있어요. 한 학년 안에서 고르면 입장 코드가 8자리예요.</p></section>
  <section class="t-card t-room" id="t-room" aria-live="polite"></section></div>
  <section class="t-card t-recent" id="t-recent"></section>`;
  showLayer = document.createElement('div'); showLayer.className = 't-show'; showLayer.hidden = true;
  document.body.append(root, showLayer);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
    const t = b.dataset.t;
    if (t === 'grade') { grade = Number(b.dataset.g); save(); renderPicker(); }
    else if (t === 'grade-all' || t === 'grade-none') { for (const id of TYPE_ORDER[grade]) t === 'grade-all' ? picked.add(id) : picked.delete(id); save(); renderAll(); }
    else if (t === 'all-none') { picked.clear(); save(); renderAll(); }
    else if (t === 'create') { const code = currentCode(); if (code) openRoom(code); }
    else if (t === 'reopen') { const code = b.dataset.code, dec = decodeRoom(code); if (!dec) return; picked = new Set(dec.types); rules = dec.rules; grade = dec.grades[0]; openRoom(code); root.scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (t === 'show') showBig();
    else if (t === 'hide') hideBig();
    else if (t === 'copy') copy(b.dataset.text, b);
  });
  document.addEventListener('change', e => {
    const box = e.target;
    if (box.dataset.type) { box.checked ? picked.add(box.dataset.type) : picked.delete(box.dataset.type); save(); renderPicker(); renderRoom(); }
    if (box.dataset.rule) { rules[grade] = { ...(rules[grade] || {}), [box.dataset.rule]: box.checked }; save(); renderRoom(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !showLayer.hidden) hideBig(); });
  renderAll();
  loadQr();
}
