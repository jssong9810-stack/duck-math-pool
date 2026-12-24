import { WORLDS, FACILITIES, EVENTS, SPECIALS, SAVE_KEY, MOODS, LOVE_STEPS, SNACK_PRICE, SHOW_PRICE, DUCK_TOTAL } from './data.js';
import { newState, sanitizeState, progress, answerCorrect, buyFacility, chooseTarget, availableEvents, discover, isWorldUnlocked, ARRIVAL_CHANCES, STAMP_GOAL, STAMP_REWARDS, PLAN_DAYS, DAILY_LIMIT, loveLevel, feedDuck, buyShow, chooseMood, DROPS, COMPLETE_BONUS } from './state.js';
import { MATH_TYPES, generateQuestion, gradeAnswer, formatAnswer } from './math.js';
import { AudioEngine } from './audio.js';
import { PoolScene } from './scene.js';
import { CanvasPoolScene } from './scene-fallback.js';
import { readHash, decodeRoom, formatCode, cleanCodeInput } from './room.js';
import { startTeacher } from './teacher.js';

const $ = selector => document.querySelector(selector);
const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const typeMap = new Map(MATH_TYPES.map(t => [t.id, t]));
const panel = $('#panel'), modalBack = $('#modal-back'), modal = $('#modal'), viewport = $('#viewport');
const audio = new AudioEngine();
let readError = false, saveWarning = false, saveWarningShown = false;

function cleanState(raw) {
  const s = sanitizeState(raw);
  s.settings.grade = clamp(Math.round(Number(s.settings.grade) || 3), 1, 6);
  const allowed = MATH_TYPES.map(t => t.id);
  s.settings.types = [...new Set(s.settings.types.filter(id => allowed.includes(id)))];
  if (!s.settings.types.length) s.settings.types = s.settings.grade === 3 ? ['g3_add', 'g3_mul', 'g3_div'] : [allowed[0]];
  const volume = Number(raw?.settings?.volume);
  s.settings.volume = Number.isFinite(volume) ? clamp(volume, 0, 1) : .55;
  s.settings.muted = raw?.settings?.muted === true;
  s.discoveries = s.discoveries.filter(id => EVENTS.find(e => e.id === id)?.ids.every(n => s.owned.includes(n)));
  const roomCode = typeof raw?.room?.code === 'string' ? cleanCodeInput(raw.room.code) : '';
  s.room = roomCode && decodeRoom(roomCode) ? { code: roomCode, joinedAt: Number(raw.room.joinedAt) || Date.now() } : null;
  return s;
}

function readSaved() {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    return text ? cleanState(JSON.parse(text)) : newState();
  } catch (_) { readError = true; return newState(); }
}

let state = readSaved();
audio.setMuted(state.settings.muted); audio.setVolume(state.settings.volume);
let tab = 'math', question = null, answered = false, currentInput = '', attempts = 0, hintShown = false;
let feedback = '', feedbackKind = '', lastCorrectAt = 0, previousPrompt = '', typeDeck = [];
let scene = null, sceneReady = Promise.resolve(), sceneQueue = Promise.resolve(), sceneGeneration = 0;
let pendingSceneOps = 0, eventRunning = false, eventTimer = 0, nextEventAt = performance.now() + 6000;
let observeMode = false, selectedDuck = null, modalKind = '', modalOrigin = null, settingsDraft = null, settingsStart = false;
let pendingRestore = null, catalog = [], catalogMap = new Map(), catalogFailed = false;
let thumbnailBusy = false, thumbnailFlight = Promise.resolve(), thumbnailTimer = 0;
const thumbnails = new Map(), thumbnailQueued = new Set(), thumbnailTasks = [];
const unreadDiscoveries = new Set(), sceneErrors = new Set();

function duckName(id) { return state.names[id] || catalogMap.get(Number(id))?.name || (Number(id) === 1 ? '기본 꽥꽥이' : `오리 ${id}`); }
function originalName(id) { return catalogMap.get(Number(id))?.name || (Number(id) === 1 ? '기본 꽥꽥이' : `오리 ${id}`); }

function toast(title, detail = '', kind = '', duration = 4700) {
  const node = document.createElement('div'); node.className = `toast ${kind}`.trim();
  const b = document.createElement('b'); b.textContent = title; node.append(b);
  if (detail) { const small = document.createElement('small'); small.textContent = detail; node.append(small); }
  $('#toasts').append(node);
  while ($('#toasts').children.length > 4) $('#toasts').firstElementChild.remove();
  setTimeout(() => node.remove(), duration);
}

function save() {
  state.lastSaved = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state)); saveWarning = false;
  } catch (_) {
    saveWarning = true;
    if (!saveWarningShown) {
      saveWarningShown = true;
      toast('자동 저장을 하지 못했어요', '설정(⚙)에서 기록을 백업해 두면 기록을 지킬 수 있어요.', '', 8500);
    }
  }
}

function updateHeader() {
  $('#drops').textContent = state.drops.toLocaleString();
  $('#owned').textContent = `${state.owned.length} / ${DUCK_TOTAL}`;
  $('#correct-total').textContent = state.total.toLocaleString();
  const p = progress(state), complete = state.owned.length === DUCK_TOTAL;
  $('#arrival-title').textContent = complete ? '마흔세 마리, 모두 만났어요!' : p.capped ? '오늘의 오리를 다 만났어요' : `오리 등장 확률 ${p.percent}%`;
  $('#arrival-number').textContent = complete ? `${DUCK_TOTAL} / ${DUCK_TOTAL}` : DAILY_LIMIT ? `오늘 ${p.todayDucks} / ${p.allowance}` : `${String(state.owned.length).padStart(2, '0')} → ${String(Math.min(DUCK_TOTAL, state.owned.length + 1)).padStart(2, '0')}`;
  $('#gauge-fill').style.width = `${complete ? 100 : p.percent}%`;
  const gauge = $('.gauge'); gauge.setAttribute('aria-valuemin', '0'); gauge.setAttribute('aria-valuemax', '100'); gauge.setAttribute('aria-valuenow', String(complete ? 100 : p.percent)); gauge.setAttribute('aria-label', complete ? '오리 수집 완료' : '다음 정답의 오리 등장 확률'); gauge.setAttribute('aria-valuetext', complete ? `${DUCK_TOTAL}종 수집 완료` : `${p.percent}%`);
  $('#gauge-text').textContent = complete ? `누적 정답 ${state.total}개` : p.capped ? '다음 시간에 새 오리가 기다려요' : '정답을 맞히면 이 확률로 추첨!';
  $('#gauge-left').textContent = complete ? '물놀이와 문제 풀기는 계속!' : p.capped ? '물방울과 도장은 계속 모여요' : p.percent === 100 ? '다음 정답에는 확정 등장!' : `미등장 ${p.misses}회 · 실패하면 확률 UP`;
  $('#target-label').classList.toggle('hidden', !state.target || complete);
  $('#target-label').textContent = state.target && !complete ? `⚑ ${originalName(state.target)} 초대 중 · 당첨되면 등장` : '';
  const world = WORLDS.find(w => w.id === state.world) || WORLDS[0];
  $('#world-name').textContent = world.name; $('#world-description').textContent = world.description;
  $('#world').classList.toggle('night', ['rooftop', 'space'].includes(world.id));
  const sound = $('#sound-toggle'); sound.textContent = state.settings.muted ? '♪̸' : '♫';
  sound.setAttribute('aria-label', state.settings.muted ? '소리 켜기' : '소리 끄기'); sound.setAttribute('aria-pressed', String(!state.settings.muted)); sound.title = state.settings.muted ? '소리 켜기' : '소리 끄기';
  $('#new-discovery-dot').classList.toggle('hidden', !unreadDiscoveries.size && !availableEvents(state).length);
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
}

function fractionMarkup(n, d) { return `<span class="fraction" aria-label="${h(n)} 나누기 ${h(d)}"><span class="numerator">${h(n)}</span><span class="denominator">${h(d)}</span></span>`; }
function mathText(text) {
  const tokens = String(text).split(/(\d+\/\d+)/g);
  return tokens.map(t => /^\d+\/\d+$/.test(t) ? fractionMarkup(...t.split('/')) : h(t)).join('');
}
function questionVisual(q) {
  const v = q.visual; if (!v) return '';
  let html = '';
  const svg = (body,w=300,height=170,label='문제 그림') => `<svg viewBox="0 0 ${w} ${height}" role="img" aria-label="${h(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  if (v.type === 'clock') {
    const cx=120, cy=120;
    const hand=(angle,len,color,width)=>{const r=(angle-90)*Math.PI/180;return `<line x1="${cx}" y1="${cy}" x2="${cx+Math.cos(r)*len}" y2="${cy+Math.sin(r)*len}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;};
    html=svg(`<circle cx="120" cy="120" r="106" fill="#fffef6" stroke="#b6c8a5" stroke-width="4"/>${Array.from({length:60},(_,i)=>{const r=(i*6-90)*Math.PI/180,l=i%5===0?92:98;return `<line x1="${120+Math.cos(r)*l}" y1="${120+Math.sin(r)*l}" x2="${120+Math.cos(r)*102}" y2="${120+Math.sin(r)*102}" stroke="#7e9772" stroke-width="${i%5===0?2:1}"/>`;}).join('')}${Array.from({length:12},(_,i)=>{const n=i+1,r=(n*30-90)*Math.PI/180;return `<text x="${120+Math.cos(r)*78}" y="${120+Math.sin(r)*78+6}" text-anchor="middle" font-size="19" fill="#315545">${n}</text>`;}).join('')}${hand((v.hour%12)*30+v.minute*.5,52,'#315545',7)}${hand(v.minute*6,72,'#c08c38',4)}<circle cx="120" cy="120" r="6" fill="#315545"/>`,240,240,`아날로그 시계: 짧은 바늘은 시, 긴 바늘은 분을 나타냅니다. 시각 ${v.hour}시 ${v.minute}분`);
  } else if (v.type === 'objects' || v.type === 'shapes') {
    const items=v.items||[], rows=Math.max(1,Math.ceil(items.length/5));
    html=svg(items.length ? items.map((item,i)=>{const x=12+(i%5)*57,y=12+Math.floor(i/5)*51;let shape='';
      if(item==='triangle')shape='<path d="M23 4 L43 39 L3 39Z" fill="#d7a759"/>';
      else if(item==='square')shape='<rect x="5" y="6" width="35" height="35" rx="2" fill="#80ae9b"/>';
      else if(item==='circle')shape='<circle cx="23" cy="23" r="19" fill="#98acd5"/>';
      else shape='<path d="M3 26 Q9 17 17 23 Q12 5 26 5 Q41 5 36 23 Q46 24 44 33 Q39 43 19 42 Q5 40 3 26" fill="#e9c55d"/><path d="M35 14 L46 18 L35 22Z" fill="#dc9141"/><circle cx="30" cy="13" r="2" fill="#315545"/>';
      return `<g transform="translate(${x},${y})">${shape}</g>`;}).join(''):'<text x="150" y="35" text-anchor="middle" fill="#6a8464" font-size="16">물건이 없어요</text>',300,rows*51+15,items.length ? `그림: ${items.map(x=>({triangle:'세모',square:'네모',circle:'동그라미',duck:'오리'}[x]||x)).join(', ')}`:'물건 없음');
  } else if (v.type === 'bundles') {
    const pieces=[];for(let i=0;i<v.bundles;i++){const x=8+(i%5)*58,y=8+Math.floor(i/5)*62;pieces.push(`<g transform="translate(${x},${y})">${Array.from({length:10},(_,j)=>`<rect x="${(j%5)*9}" y="${Math.floor(j/5)*20}" width="6" height="17" rx="2" fill="#8eae70"/>`).join('')}<path d="M-2 19H44" stroke="#c29a50" stroke-width="3"/></g>`);}
    const y=Math.ceil(v.bundles/5)*62+12;for(let i=0;i<v.ones;i++)pieces.push(`<rect x="${12+i*28}" y="${y}" width="7" height="23" rx="2" fill="#8eae70"/>`);
    html=svg(pieces.join(''),300,y+34,`10개씩 묶음 ${v.bundles}개, 낱개 ${v.ones}개`);
  } else if(v.type === 'table') {
    html=`<table><thead><tr>${v.headers.map(x=>`<th scope="col">${h(x)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(row=>`<tr>${row.map(x=>`<td>${h(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  } else if(v.type === 'bar') {
    const max=Math.max(...v.values,1), width=280, count=v.values.length, slot=220/count;
    html=svg(`<line x1="32" y1="125" x2="275" y2="125" stroke="#9aaf8f"/>${v.values.map((value,i)=>{const barH=value/max*90,x=42+i*slot;return `<rect x="${x}" y="${125-barH}" width="${slot*.6}" height="${barH}" rx="3" fill="#89ad7b"/><text x="${x+slot*.3}" y="${116-barH}" font-size="14" text-anchor="middle" fill="#315545">${value}</text><text x="${x+slot*.3}" y="149" font-size="12" text-anchor="middle" fill="#315545">${h(v.labels[i])}</text>`;}).join('')}`,width,165,`막대그래프: ${v.labels.map((l,i)=>`${l} ${v.values[i]}`).join(', ')}`);
  } else if(v.type === 'strip') {
    let x=0;const sum=v.segments.reduce((n,s)=>n+s.value,0), colors=['#8db78c','#dfbd72','#8cb8c7','#bcabd2'];
    html=svg(v.segments.map((s,i)=>{const width=280*s.value/sum,rect=`<rect x="${10+x}" y="20" width="${width}" height="40" fill="${colors[i%4]}"/><text x="${10+x+width/2}" y="44" font-size="12" text-anchor="middle" fill="#244f49">${s.value}%</text><text x="${10+x+width/2}" y="83" font-size="12" text-anchor="middle" fill="#244f49">${h(s.label)}</text>`;x+=width;return rect;}).join(''),300,100,`띠그래프: ${v.segments.map(s=>`${s.label} ${s.value}%`).join(', ')}`);
  }
  return html ? `<div class="question-visual visual-${h(v.type)}">${html}</div>` : '';
}


function questionMarkup(q) {
  return q.display.map(t => t.type === 'mixed' ? `<span class="mixed-number">${h(t.whole)} ${fractionMarkup(t.numerator,t.denominator)}</span>` : t.type === 'fraction' ? fractionMarkup(t.numerator, t.denominator) : `<span${t.type === 'operator' ? ' class="op"' : ''}>${t.type === 'text' ? mathText(t.text) : h(t.text)}</span>`).join('');
}

function renderWelcome() {
  panel.innerHTML = `<div class="eyebrow">A LITTLE POOL OF POSSIBILITIES</div><h2>한 문제를 풀면,<br>새 친구가 가까워져요.</h2><p>노란 오리 한 마리로 시작해요.<br>문제를 풀고, 수영장을 꾸미고,<br>오리들 사이의 작은 사건을 찾아보세요.</p><div class="welcome-duck" aria-hidden="true"><svg viewBox="0 0 150 115"><ellipse cx="75" cy="95" rx="58" ry="9" fill="#dce8d2"/><path d="M25 79C12 55 22 58 37 65C33 44 43 14 70 18C97 20 99 49 89 62C118 70 113 98 76 98C48 98 31 92 25 79" fill="#edc86b"/><path d="M91 43Q113 44 117 53Q107 62 91 56Z" fill="#e6a15a"/><circle cx="79" cy="42" r="4" fill="#3e5545"/><path d="M31 72Q46 73 50 86" stroke="#ddbb62" fill="none" stroke-width="7" stroke-linecap="round"/></svg></div><button class="primary" data-action="enter-code">입장 코드 넣고 시작하기</button><p style="text-align:center"><span class="tiny-pill">시간제한 없어요</span> <span class="tiny-pill">수업마다 새 오리와 도장</span></p><p class="qfooter">틀려도 괜찮아요. 힌트를 보고 다시 풀면 돼요.<br>기록은 이 브라우저에 자동으로 저장됩니다.</p>`;
}

function ensureQuestion() {
  if (question) return;
  nextQuestion(false);
}

function nextQuestion(focus = true) {
  const allowed = state.settings.types.filter(id => typeMap.has(id));
  if (!allowed.length) { state.settings.types = ['g3_add']; state.settings.grade = 3; }
  if (!typeDeck.length || typeDeck.some(id => !state.settings.types.includes(id))) {
    typeDeck = [...state.settings.types];
    for (let i = typeDeck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [typeDeck[i], typeDeck[j]] = [typeDeck[j], typeDeck[i]]; }
  }
  const type = typeDeck.pop() || state.settings.types[0];
  for (let tries = 0; tries < 6; tries++) { question = generateQuestion(type); if (question.prompt !== previousPrompt) break; }
  previousPrompt = question.prompt; answered = false; attempts = 0; hintShown = false; feedback = ''; feedbackKind = ''; currentInput = '';
  if (tab === 'math' && state.started) renderMath();
  if (focus) focusAnswer();
}

function focusAnswer() {
  if (observeMode || !modalBack.hidden || tab !== 'math' || entryVisible()) return;
  if (window.matchMedia('(pointer: fine)').matches) requestAnimationFrame(() => $('#answer-input')?.focus({ preventScroll: true }));
}

function renderMath() {
  if (!state.started) { renderWelcome(); return; }
  if (!question) { ensureQuestion(); return; }
  const q = question, type = typeMap.get(q.typeId);
  const inputHint = q.answerHint || (q.inputKind === 'fraction' ? '예: 3/4, 1 1/2 또는 2' : q.inputKind === 'decimal' ? '소수점도 입력할 수 있어요' : '계산한 수를 써 주세요');
  const rules = state.settings.fractionRules?.[q.grade] || {};
  const formatRules = q.inputKind === 'fraction' ? [q.requiredForm === 'improper' ? '가분수로 쓰세요.' : q.requiredForm === 'mixed' ? '대분수로 쓰세요.' : rules.mixed ? '가분수인 답은 대분수로 쓰세요.' : '', rules.reduced || q.requireReduced || q.requiredForm === 'reduced' ? '기약분수로 약분하세요.' : ''].filter(Boolean).join(' ') : '';
  panel.innerHTML = `<div class="qhead"><span class="qtype">${h(type?.label || '수학 문제')}</span><span class="qnumber">QUESTION ${String(state.total + (answered ? 0 : 1)).padStart(3, '0')}</span></div><div class="eyebrow">ONE ANSWER, ONE STEP CLOSER</div><h3>${answered ? '잘했어요, 한 걸음 더!' : '빈칸에 들어갈 수는?'}</h3>${questionVisual(q)}<div class="question${q.display.some(t => (t.text || '').length > 12) ? ' word-question' : ''}" aria-label="${h(q.prompt)}">${questionMarkup(q)}</div><form id="answer-form" novalidate><label class="answer-label" for="answer-input">나의 답</label><input class="answer${answered ? ' good' : ''}" id="answer-input" name="answer" type="text" inputmode="${['fraction','pair','time','comparison','remainder'].includes(q.inputKind) ? 'text' : q.inputKind === 'decimal' ? 'decimal' : 'numeric'}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" value="${h(currentInput)}" ${answered ? 'readonly' : ''} aria-describedby="answer-guide feedback"><div class="answer-row"><span id="answer-guide">${h(inputHint)}</span><button type="button" class="linkbtn" data-action="hint">힌트 보기</button></div>${formatRules ? `<div class="answer-format-rule">${h(formatRules)} 자연수가 답이면 자연수만 써도 돼요.</div>` : ''}<div id="feedback" class="feedback ${h(feedbackKind)}" role="status">${h(feedback)}</div><div id="hint-slot">${hintShown && !answered ? `<div class="hint-box">${h(q.hint)}</div>` : ''}${answered ? `<div class="hint-box">${mathText(q.explanation)}<br>정답: ${mathText(formatAnswer(q, state.settings.fractionRules?.[q.grade] || {}))}</div>` : ''}</div>${answered ? '<button class="primary" type="button" data-action="next">다음 문제 풀기 →</button>' : '<button class="primary" type="submit">정답 확인</button>'}</form><div class="qfooter">${state.owned.length === DUCK_TOTAL ? '모든 오리를 만났어요! 물방울을 모아 수영장을 더 꾸며 보세요.' : `정답마다 물방울 ${DROPS}개를 받아요.<br>오리는 중복 없이 새 친구로 찾아와요.`}<br>${(() => { const sp = progress(state); return `<span class="stamp-line">${sp.stamped ? '오늘의 도장 완료 ✓' : `오늘의 도장까지 정답 ${Math.max(0, STAMP_GOAL - sp.todayCorrect)}개`} · <button data-action="stamps">도장판 ${state.stamps.length} / ${PLAN_DAYS}</button></span><br>`; })()}${state.room ? `<span class="room-chip">입장 코드 ${h(formatCode(state.room.code))}</span> · ${[...new Set(state.settings.types.map(id => typeMap.get(id)?.grade))].sort().join(', ')}학년 ${state.settings.types.length}가지 유형<br>` : ''}<button data-action="enter-code">${state.room ? '다른 입장 코드 넣기' : '입장 코드 넣기'}</button>${saveWarning ? '<br>자동 저장이 어려워요. 설정(⚙)에서 기록을 백업해 주세요.' : ''}</div>`;
}

const hearts = id => { const n = loveLevel(state, id); return `<span class="hearts" role="img" aria-label="친밀도 ${n}단계">${'♥'.repeat(n)}<i>${'♥'.repeat(5 - n)}</i></span>`; };
const syncBest = view => view?.setBest?.(state.owned.filter(id => loveLevel(state, id) >= 5));
function shopExtras() {
  const short = price => `물방울 ${price - state.drops}개 더 모으기`;
  const moodGroup = (kind, title) => `<article class="item"><h4>${title}</h4><div class="mood-list"><button class="mood${state.mood[kind] ? '' : ' on'}" data-action="mood" data-kind="${kind}" data-id="">원래대로</button>${MOODS.filter(m => m.kind === kind).map(m => { const own = state.moods.includes(m.id), on = state.mood[kind] === m.id; return `<button class="mood${on ? ' on' : ''}" data-action="mood" data-kind="${kind}" data-id="${m.id}" ${!own && state.drops < m.price ? 'disabled' : ''}>${m.icon} ${h(m.name)}<small>${on ? '지금 사용 중' : own ? '바꾸기' : `물방울 ${m.price}개`}</small></button>`; }).join('')}</div></article>`;
  return `<article class="item"><div class="item-top"><span class="item-icon" aria-hidden="true">🎆</span><div class="item-name"><h4>깜짝 쇼</h4><span class="price">물방울 ${SHOW_PRICE}개</span></div></div><p>10초 동안 불꽃놀이와 비눗방울, 무지개가 펼쳐져요. 몇 번이든 열 수 있어요.</p><button class="buy" data-action="show" ${state.drops < SHOW_PRICE ? 'disabled' : ''}>${state.drops < SHOW_PRICE ? short(SHOW_PRICE) : '쇼 시작하기'}</button></article><article class="item"><h4>♥ 오리 간식</h4><p>오리를 누르면 물방울 ${SNACK_PRICE}개로 간식을 줄 수 있어요. 하트 5개를 채우면 빙글빙글 특별한 춤을 춰요.</p></article>${moodGroup('sky', '하늘 바꾸기')}${moodGroup('water', '물빛 바꾸기')}`;
}

function renderShop() {
  panel.innerHTML = `<div class="eyebrow">MAKE THEIR DAY A LITTLE DIFFERENT</div><h3>놀거리가 늘어나는 수영장</h3><p>설치한 시설은 오리들이 직접 이용해요.<br>공간을 옮겨도 구입한 시설은 함께 갑니다.</p>${FACILITIES.map(f => {
    const owned = state.facilities.includes(f.id), locked = state.total < f.need, affordable = state.drops >= f.price;
    return `<article class="item"><div class="item-top"><span class="item-icon" aria-hidden="true">${h(f.icon)}</span><div class="item-name"><h4>${h(f.name)}</h4><span class="${owned ? 'installed' : 'price'}">${owned ? '✓ 설치했어요' : `물방울 ${f.price}개`}</span></div></div><p>${h(f.description)}</p>${owned && f.id === 'camera' ? '<button class="buy" data-action="photo">지금 수영장 사진 남기기</button>' : `<button class="buy" data-action="buy" data-id="${h(f.id)}" ${owned || locked || !affordable ? 'disabled' : ''}>${owned ? '오리들이 이용하고 있어요' : locked ? `누적 정답 ${f.need}개에 열려요` : !affordable ? `물방울 ${f.price - state.drops}개 더 모으기` : '수영장에 설치하기'}</button>`}</article>`;
  }).join('')}${shopExtras()}`;
}

function renderCollection() {
  panel.innerHTML = `<div class="collection-top"><h3>우리 수영장의 친구들</h3><span>${state.owned.length} / ${DUCK_TOTAL}종</span></div><p>만난 오리를 누르면 가까이 볼 수 있어요.<br>이름도 새로 붙여 줄 수 있습니다.</p><div class="collection">${Array.from({ length: DUCK_TOTAL }, (_, i) => i + 1).map(id => {
    const owned = state.owned.includes(id), thumbnail = thumbnails.get(id);
    return `<button class="duckcard${owned ? '' : ' locked'}" data-action="select-duck" data-id="${id}" ${owned ? `aria-label="${h(duckName(id))} 자세히 보기"` : 'disabled aria-label="아직 만나지 못한 오리"'}><small>${String(id).padStart(2, '0')}</small>${owned && thumbnail ? `<img src="${h(thumbnail)}" alt="${h(originalName(id))}">` : `<div class="ghost" data-thumbnail="${id}">${owned ? '· ·' : '?'}</div>`}<strong>${owned ? h(duckName(id)) : '아직 만나지 못했어요'}</strong>${owned ? hearts(id) : ''}</button>`;
  }).join('')}</div>`;
  for (const id of state.owned) requestThumbnail(id);
}

function renderPanel() {
  updateHeader();
  if (tab === 'math') renderMath(); else if (tab === 'shop') renderShop(); else renderCollection();
}
function refreshSide() { updateHeader(); if (tab !== 'math') renderPanel(); }

function requestThumbnail(id) {
  if (thumbnails.has(id) || thumbnailQueued.has(id)) return;
  thumbnailQueued.add(id); thumbnailTasks.push(id); pumpThumbnails();
}
function pumpThumbnails() {
  clearTimeout(thumbnailTimer);
  if (!thumbnailTasks.length || thumbnailBusy) return;
  if (!scene || eventRunning || pendingSceneOps || scene.isBusy) { thumbnailTimer = setTimeout(pumpThumbnails, 500); return; }
  const id = thumbnailTasks.shift(), generation = sceneGeneration;
  thumbnailBusy = true;
  thumbnailFlight = Promise.resolve(sceneReady).then(() => scene.thumbnail(id)).then(url => {
    if (typeof url !== 'string' || !url.startsWith('data:image/')) return;
    thumbnails.set(id, url);
    if (generation !== sceneGeneration || tab !== 'collection') return;
    const placeholder = panel.querySelector(`[data-thumbnail="${id}"]`);
    if (placeholder) { const img = document.createElement('img'); img.src = url; img.alt = originalName(id); placeholder.replaceWith(img); }
  }).catch(() => {}).finally(() => {
    thumbnailQueued.delete(id); thumbnailBusy = false; thumbnailTimer = setTimeout(pumpThumbnails, 40);
  });
}

function openModal(kind, html) {
  modalOrigin = document.activeElement;
  modalKind = kind; modal.classList.toggle('math-settings', kind === 'settings'); modal.innerHTML = html; modalBack.hidden = false;
  const title = modal.querySelector('h2'); modal.setAttribute('aria-label', title?.textContent || '수영장 메뉴');
  if (window.matchMedia('(pointer: fine)').matches) requestAnimationFrame(() => (modal.querySelector('input:not([type=checkbox]):not([type=range]),button') || modal).focus({ preventScroll: true }));
}
function modalHead(title) { return `<div class="modal-head"><h2>${h(title)}</h2><button class="x" data-action="close-modal" aria-label="닫기">×</button></div>`; }
function closeModal() {
  modalBack.hidden = true; modalKind = ''; settingsDraft = null; pendingRestore = null;
  if (modalOrigin?.isConnected && typeof modalOrigin.focus === 'function' && window.matchMedia('(pointer: fine)').matches) modalOrigin.focus({ preventScroll: true });
  scheduleEvents(600);
}

function openSettings(starting = false) {
  settingsStart = starting;
  settingsDraft = { grade: state.settings.grade, types: new Set(state.settings.types), muted: state.settings.muted, volume: state.settings.volume, fractionRules: structuredClone(state.settings.fractionRules || {}), collapsed: new Set() };
  renderSettings();
}
function renderSettings(error = '') {
  const draft = settingsDraft;
  if (!draft) return;
  const html = `${modalHead(settingsStart ? '어떤 문제를 풀까요?' : '문제와 게임 설정')}
    <p class="selection-intro">1~6학년 98개 유형 중 여러 학년의 문제를 함께 고를 수 있어요.</p>
    <div class="selection-toolbar"><b id="selection-total">선택한 문제 ${draft.types.size}개</b><div><button data-action="select-all" class="linkbtn">전체 선택</button><button data-action="select-none" class="linkbtn">전체 해제</button></div></div>
    <div class="grade-sections">${[1,2,3,4,5,6].map(g => {
      const types = MATH_TYPES.filter(t => t.grade === g), count = types.filter(t => draft.types.has(t.id)).length;
      const rules = draft.fractionRules[g] || {}, collapsed = draft.collapsed.has(g);
      return `<section class="grade-section"><div class="grade-heading"><button class="grade-toggle" data-action="collapse-grade" data-grade="${g}" aria-expanded="${!collapsed}" aria-controls="grade-body-${g}"><strong>${g}학년</strong><span id="grade-count-${g}">${count} / ${types.length} 선택</span><span class="chevron" aria-hidden="true">${collapsed ? '⌄' : '⌃'}</span></button><button class="secondary" data-action="select-grade" data-grade="${g}">이 학년 전체 선택</button></div>
      <div id="grade-body-${g}" class="grade-body" ${collapsed ? 'hidden' : ''}><div class="type-list">${types.map(t => `<label class="type-option"><input type="checkbox" data-type="${h(t.id)}" ${draft.types.has(t.id) ? 'checked' : ''}><span>${h(t.label)}</span></label>`).join('')}</div>
      ${g >= 3 ? `<fieldset class="fraction-settings"><legend>분수 정답 설정</legend><p>${g}학년 분수 문제에 적용돼요.${g === 3 ? ' 분수 바꾸기는 문제에서 요구한 모양으로 답해요.' : ''}</p><div class="fraction-rule-grid"><label><input type="checkbox" data-rule="mixed" data-grade="${g}" ${rules.mixed ? 'checked' : ''}>가분수 정답은 대분수로 나타내야 정답 인정</label><label><input type="checkbox" data-rule="reduced" data-grade="${g}" ${rules.reduced ? 'checked' : ''}>기약분수로 약분해야 정답 인정</label></div></fieldset>` : ''}</div></section>`;
    }).join('')}</div>
    <p class="curriculum-note">2022 개정 수학 교육과정의 1~2·3~4·5~6학년군 학습 내용을 바탕으로 구성했어요. 학년별 목록은 제공된 사진을 따르며, 심화·연계 연습도 포함합니다.</p>
    <details class="game-settings"><summary>소리와 저장 기록 설정</summary><div class="modal-line"><label for="volume-control">소리 크기</label><input id="volume-control" data-setting="volume" type="range" min="0" max="1" step="0.05" value="${draft.volume}" aria-label="소리 크기"><button class="secondary" data-action="settings-mute">${draft.muted ? '소리 켜기' : '소리 끄기'}</button></div><div class="help">시간제한은 없어요. 틀려도 보상은 줄어들지 않아요.<br>정답마다 오리 등장 추첨! 못 만나면 바로 다음 정답에는 반드시 만나요.<br>수업 날마다 정답 12개를 맞히면 도장 하나! 도장마다 보너스 물방울이 있고, 4·8·12번째는 더 커요.</div><div class="modal-line"><button class="secondary" data-action="backup">기록 백업하기</button><button class="secondary" data-action="restore">백업 불러오기</button><button class="danger" data-action="reset-request">처음부터 다시</button></div></details>
    <div class="selection-bottom"><div id="settings-error" class="feedback error" role="status">${h(error)}</div><button class="primary" data-action="apply-settings">${settingsStart ? '선택한 문제로 수영장 출발!' : '선택한 유형으로 풀기'} <span id="selection-button-count">(${draft.types.size}개)</span></button></div>`;
  const scroll = modal.scrollTop;
  if (modalKind === 'settings' && !modalBack.hidden) { modal.innerHTML = html; modal.scrollTop = scroll; }
  else openModal('settings', html);
}
function openStudentSettings() {
  const types = state.settings.types.filter(id => typeMap.has(id));
  const grades = [...new Set(types.map(id => typeMap.get(id).grade))].sort();
  const room = state.room ? `<div class="help"><b>입장 코드 <span class="room-chip">${h(formatCode(state.room.code))}</span></b><br>${grades.map(g => `${g}학년: ${types.filter(id => typeMap.get(id).grade === g).map(id => h(typeMap.get(id).label)).join(', ')}`).join('<br>')}</div>` : '<div class="help">아직 방에 들어가지 않았어요.</div>';
  openModal('student-settings', `${modalHead('게임 설정')}
    <p>푸는 문제는 선생님이 정한 방에 따라 정해져요.</p>${room}
    <div class="modal-line"><button class="secondary" data-action="enter-code">${state.room ? '다른 입장 코드 넣기' : '입장 코드 넣기'}</button></div>
    <div class="modal-line"><label for="volume-control">소리 크기</label><input id="volume-control" data-setting="volume-live" type="range" min="0" max="1" step="0.05" value="${state.settings.volume}" aria-label="소리 크기"><button class="secondary" data-action="student-mute">${state.settings.muted ? '소리 켜기' : '소리 끄기'}</button></div>
    <div class="help">시간제한은 없어요. 틀려도 보상은 줄어들지 않아요.<br>정답마다 오리 등장 추첨! 못 만나면 바로 다음 정답에는 반드시 만나요.<br>수업 날마다 정답 12개를 맞히면 도장 하나! 도장마다 보너스 물방울이 있고, 4·8·12번째는 더 커요.</div>
    <div class="modal-line"><button class="secondary" data-action="backup">기록 백업하기</button><button class="secondary" data-action="restore">백업 불러오기</button><button class="danger" data-action="reset-request">처음부터 다시</button></div>`);
}

function showStamps() {
  const slots = Array.from({ length: PLAN_DAYS }, (_, i) => {
    const d = state.stamps[i], reward = STAMP_REWARDS[i + 1];
    const label = d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : String(i + 1);
    return `<div class="stamp-slot${d ? ' on' : ''}${reward ? ' bonus' : ''}"><span class="stamp-mark" aria-hidden="true">${d ? '꽥' : ''}</span><small>${h(label)}</small>${reward ? `<em>+${reward}</em>` : ''}</div>`;
  }).join('');
  const p = progress(state);
  openModal('stamps', `${modalHead('수업 도장판')}<p>수업 날마다 정답 ${STAMP_GOAL}개를 맞히면 도장 하나를 받아요.<br>도장마다 보너스 물방울이 있고, 4·8·12번째는 더 커요.</p><div class="stamp-grid" role="list" aria-label="도장 ${state.stamps.length}개 / ${PLAN_DAYS}칸">${slots}</div><div class="help">${p.stamped ? '오늘의 도장을 이미 받았어요.' : `오늘 정답 ${p.todayCorrect} / ${STAMP_GOAL}개`} · 모은 도장 ${state.stamps.length} / ${PLAN_DAYS}</div>`);
}

function updateSelectionCounts() {
  if (!settingsDraft) return;
  $('#selection-total').textContent = `선택한 문제 ${settingsDraft.types.size}개`;
  $('#selection-button-count').textContent = `(${settingsDraft.types.size}개)`;
  for (let g=1;g<=6;g++) {
    const types=MATH_TYPES.filter(t=>t.grade===g);
    $(`#grade-count-${g}`).textContent = `${types.filter(t=>settingsDraft.types.has(t.id)).length} / ${types.length} 선택`;
  }
  $('#settings-error').textContent = '';
}

function applySettings() {
  if (!settingsDraft) return;
  const selected = [...settingsDraft.types].filter(id => typeMap.has(id));
  if (!selected.length) { $('#settings-error').textContent = '문제 유형을 한 가지 이상 골라 주세요.'; return; }
  state.settings = { grade: settingsDraft.grade, types: selected, muted: settingsDraft.muted, volume: settingsDraft.volume, fractionRules: structuredClone(settingsDraft.fractionRules) };
  state.started = true; audio.setMuted(state.settings.muted); audio.setVolume(state.settings.volume); audio.unlock().catch(() => {}); audio.setScene(state.world);
  typeDeck = []; question = null; tab = 'math'; save(); closeModal(); if (observeMode) setObserve(false); ensureQuestion(); renderPanel(); focusAnswer(); scheduleEvents(6000);
}

function showWorlds() {
  openModal('worlds', `${modalHead('새로운 풍경으로')}<p>정답과 오리를 모으면 새로운 공간이 열려요.<br>지금까지 모은 친구와 시설도 함께 갑니다.</p>${WORLDS.map(w => {
    const open = isWorldUnlocked(state, w.id), current = state.world === w.id;
    return `<button class="worldcard${current ? ' active' : ''}" data-action="world" data-id="${h(w.id)}" ${open ? '' : 'disabled'}><span class="world-emoji">${h(w.icon)}</span><b>${h(w.name)}${current ? ' · 지금 여기' : ''}</b><small>${h(w.description)}<br>${open ? current ? '오리들이 놀고 있어요.' : '이 공간으로 이동하기 →' : `정답 ${state.total} / ${w.answers}개 · 오리 ${state.owned.length} / ${w.ducks}종`}</small></button>`;
  }).join('')}`);
}

function showDiscoveries() {
  unreadDiscoveries.clear(); updateHeader();
  openModal('discoveries', `${modalHead('오리들의 작은 사건')}<p>${state.discoveries.length} / ${EVENTS.length}가지 장면을 발견했어요.<br>친구들이 모이면, 물 위에서 뜻밖의 일이 생깁니다.</p>${EVENTS.map(e => {
    const found = state.discoveries.includes(e.id), ready = e.ids.every(id => state.owned.includes(id));
    const chips = e.kind === 'finale' ? `<span class="chip${ready ? '' : ' missing'}">오리 ${e.ids.length}종 모두 · ${Math.min(e.ids.length, state.owned.length)} / ${e.ids.length}</span>` : e.ids.map(id => `<span class="chip${state.owned.includes(id) ? '' : ' missing'}">${state.owned.includes(id) ? h(duckName(id)) : `? 오리 ${String(id).padStart(2, '0')}`}</span>`).join('');
    return `<article class="eventcard${found ? '' : ' locked'}"><h4>${found ? `✧ ${h(e.name)}` : ready ? '✧ 곧 새로운 장면이 생겨요' : '? 아직 발견하지 못한 장면'}</h4><div class="chips">${chips}</div><p>${found ? h(e.description) : ready ? '메뉴를 닫고 친구들을 잠시 지켜봐 주세요.' : '이 친구들이 한자리에 모이면 어떤 일이 생길까요?'}</p>${found ? `<button class="secondary" data-action="replay" data-id="${h(e.id)}" ${eventRunning ? 'disabled' : ''}>다시 구경하기</button>` : ''}</article>`;
  }).join('')}`);
}

function showChallenges() {
  const p = progress(state);
  openModal('challenges', `${modalHead('특별한 친구에게 초대장')}<p>만나고 싶은 오리를 골라 초대해요.<br>오리 등장 추첨에 당첨되면 선택한 친구가 찾아옵니다.</p>${state.target ? `<div class="help">지금은 ${h(originalName(state.target))}에게 초대장을 보냈어요.<br>현재 등장 확률은 ${p.percent}%예요. <button class="linkbtn" data-action="clear-target">초대 취소</button></div>` : ''}${SPECIALS.map(s => {
    const owned = state.owned.includes(s.id), open = state.total >= s.need, target = state.target === s.id;
    return `<article class="challenge"><span class="item-icon">${owned ? '✓' : target ? '⚑' : '✧'}</span><div class="body"><b>${h(originalName(s.id))}</b><small>${owned ? '우리 수영장에 살고 있어요.' : !open ? `누적 정답 ${s.need}개부터 도전할 수 있어요.` : target ? `현재 등장 확률 ${p.percent}%` : `다음 당첨 때 이 친구가 와요`}</small></div><button data-action="target" data-id="${s.id}" ${owned || !open || target ? 'disabled' : ''}>${owned ? '만났어요' : target ? '도전 중' : open ? '초대하기' : '아직 잠겨요'}</button></article>`;
  }).join('')}<p>특별 초대도 같은 등장 확률을 사용해요.<br>초대를 바꾸어도 올라간 확률은 유지되고, 이미 만난 오리는 중복으로 나오지 않아요.</p>`);
}

function showDuck(id, focus = true) {
  id = Number(id); if (!state.owned.includes(id)) return;
  selectedDuck = id; const item = catalogMap.get(id);
  const box = $('#duck-info'); box.hidden = false;
  box.innerHTML = `<button class="close" data-action="close-duck" aria-label="오리 정보 닫기">×</button><small>DUCK ${String(id).padStart(2, '0')}</small><h3>${h(duckName(id))}</h3>${state.names[id] ? `<p>${h(originalName(id))}</p>` : ''}<p>${h(item?.subtitle || '우리 수영장에 온 친구예요.')}</p><p>${h(item?.traits?.join(' · ') || '')}</p><p>${hearts(id)} ${loveLevel(state, id) >= 5 ? '최고의 단짝이에요!' : `다음 하트까지 간식 ${LOVE_STEPS[loveLevel(state, id)] - (state.snacks[id] || 0)}개`}</p>${loveLevel(state, id) >= 5 ? '' : `<button class="rename" data-action="feed" data-id="${id}" ${state.drops < SNACK_PRICE ? 'disabled' : ''}>간식 주기 · 물방울 ${SNACK_PRICE}개</button> `}<button class="rename" data-action="rename" data-id="${id}">이름 붙여 주기</button>${state.facilities.includes('camera') ? ' <button class="rename" data-action="photo">사진 남기기</button>' : ''}`;
  if (focus && scene) scene.focusDuck(id);
}
function renameDuck(id) {
  if (!state.owned.includes(id)) return;
  openModal('rename', `${modalHead('어떤 이름을 붙여 줄까요?')}<p>${h(originalName(id))}에게 새로운 이름을 지어 주세요.<br>16자까지 쓸 수 있어요. 비우면 원래 이름으로 돌아가요.</p><form id="rename-form" data-id="${id}"><label class="answer-label" for="duck-nickname">친구의 이름</label><input id="duck-nickname" class="answer" type="text" maxlength="16" autocomplete="off" value="${h(state.names[id] || '')}"><div class="feedback" id="rename-help"></div><button class="primary" type="submit">이 이름으로 부르기</button></form>`);
}

function sceneError(message) {
  const text = typeof message === 'string' ? message : '일부 풍경을 불러오지 못했어요.';
  console.warn('[Pool scene]', message);
  if (sceneErrors.has(text)) return;
  sceneErrors.add(text);
  if (sceneErrors.size <= 2) toast('풍경을 불러오는 중이에요', '문제 풀기와 기록 저장은 계속 사용할 수 있어요. 필요하면 새로고침해 주세요.', '', 7000);
}

function buildScene() {
  const generation = ++sceneGeneration;
  try { scene?.dispose(); } catch (_) {}
  scene = null; viewport.replaceChildren(); pendingSceneOps = 0; eventRunning = false; sceneQueue = Promise.resolve(); nextEventAt = performance.now() + 6000;
  $('#load-status').classList.remove('hidden'); $('#load-status').textContent = '오리들의 수영장을 준비하고 있어요…';
  sceneReady = catalogReady.then(async () => {
    if (generation !== sceneGeneration) return;
    if (catalogFailed) throw new Error('오리 목록을 불러오지 못했어요.');
    const callbacks = {
      onDuckSelect: id => { if (generation === sceneGeneration) { if(id == null) { selectedDuck = null; $('#duck-info').hidden = true; } else { showDuck(id, false); audio.play('quack'); } } },
      onActivity: text => { if (generation === sceneGeneration && !observeMode) $('#scene-note').textContent = String(text || '오리를 누르면 이름을 붙여 줄 수 있어요.'); },
      onCameraChange: view => { if (generation === sceneGeneration) { const value = $('#zoom-value'); value.textContent = `${view.percent}%`; value.title = `현재 확대 ${view.percent}%`; value.dataset.radius = String(view.radius); } },
      onSound: name => { if (generation === sceneGeneration) audio.play(name); },
      onLoadError: message => { if (generation === sceneGeneration) sceneError(message); },
    };
    let created;
    try { created = new PoolScene(viewport, callbacks, catalog); }
    catch (error) {
      viewport.replaceChildren();
      created = new CanvasPoolScene(viewport, callbacks, catalog);
      console.info('3D graphics acceleration unavailable; using renders of the same models.');
    }
    scene = created; created.mood = { ...state.mood }; syncBest(created);
    await created.init(state.world, [...state.owned], [...state.facilities]);
    if (generation !== sceneGeneration) { created.dispose(); return; }
    $('#load-status').classList.add('hidden'); audio.setScene(state.world); scheduleEvents(6000); pumpThumbnails();
    return created;
  }).catch(error => {
    if (generation !== sceneGeneration) return;
    $('#load-status').textContent = `풍경을 불러오지 못했어요. 새로고침하면 다시 시도해요. (${String(error?.message || error || '').slice(0, 90)})`;
    sceneError(error?.message); throw error;
  });
  sceneReady.catch(() => {});
}

function enqueueScene(task) {
  const generation = sceneGeneration;
  pendingSceneOps++;
  const result = sceneQueue.catch(() => {}).then(async () => {
    await sceneReady;
    await thumbnailFlight.catch(() => {});
    if (generation !== sceneGeneration || !scene) return;
    await task(scene, generation);
  }).catch(error => { if (generation === sceneGeneration) sceneError(error?.message); }).finally(() => {
    if (generation === sceneGeneration) { pendingSceneOps = Math.max(0, pendingSceneOps - 1); pumpThumbnails(); scheduleEvents(350); }
  });
  sceneQueue = result; return result;
}

function submitAnswer() {
  if (!state.started || !question || answered) return;
  const input = $('#answer-input'); currentInput = input ? input.value : currentInput;
  if (!currentInput.trim()) { feedback = '먼저 답을 써 주세요.'; feedbackKind = 'error'; updateFeedback(); return; }
  const verdict = gradeAnswer(question, currentInput, state.settings.fractionRules?.[question.grade] || {});
  if (!verdict.correct) {
    attempts++; hintShown = true; feedbackKind = 'error'; feedback = verdict.reason || '힌트를 보고 천천히 다시 계산해 보세요.';
    input?.setAttribute('aria-invalid', 'true'); updateFeedback(); return;
  }
  // The guard is set before any state mutation or asynchronous work.
  answered = true; lastCorrectAt = performance.now(); feedbackKind = 'success';
  const beforeWorlds = new Set(WORLDS.filter(w => isWorldUnlocked(state, w.id)).map(w => w.id));
  const result = answerCorrect(state); feedback = `정답이에요! 물방울 ${result.drops}개를 받았어요.`;
  if (!result.justCompleted && state.owned.length < DUCK_TOTAL) feedback += result.duck ? (result.capped ? ' 새 오리 등장! 오늘 만날 오리는 다 만났어요. 다음 시간에 또 만나요!' : ` 새 오리 등장! 다음 확률은 ${progress(state).percent}%예요.`) : result.rolledChance === 0 ? ' 오늘의 오리는 다 만났어요. 물방울과 도장은 계속 모여요!' : ` 이번에는 아쉽게 지나갔어요. 다음 등장 확률 ${progress(state).percent}%!`;
  if (result.stamp) { feedback += ' 오늘의 도장 쾅!'; setTimeout(() => toast(`도장 쾅! 도장 ${result.stamp.count} / ${PLAN_DAYS}`, result.stamp.reward ? `보너스 물방울 ${result.stamp.reward}개를 받았어요.` : '다음 수업에도 도장을 모아요.', 'arrival', 6500), 600); }
  save(); audio.play('correct'); updateHeader(); renderMath();
  if (result.duck) {
    const id = result.duck; nextEventAt = Math.max(nextEventAt, performance.now() + 2500);
    enqueueScene(async (view, generation) => {
      await view.addDuck(id, true);
      if (generation !== sceneGeneration) return;
      nextEventAt = Math.max(nextEventAt, performance.now() + 2500);
      toast(`${duckName(id)} 등장!`, catalogMap.get(id)?.subtitle || '새로운 친구가 수영장에 왔어요.', 'arrival', 6500);
      if (tab === 'collection') renderCollection();
    });
  }
  for (const w of WORLDS) if (!beforeWorlds.has(w.id) && isWorldUnlocked(state, w.id)) toast(`${w.name}이 열렸어요!`, '아래의 공간 메뉴에서 새로운 풍경으로 이동해 보세요.', 'arrival', 7500);
  if (result.justCompleted) toast('마흔세 마리, 모두 만났어요!', `완주 선물 물방울 ${COMPLETE_BONUS}개! 이제 친구들의 마지막 축제를 기다려 보세요.`, 'arrival', 9500);
  scheduleEvents(result.duck ? 3000 : 750);
}

function updateFeedback() {
  const node = $('#feedback'); if (node) { node.className = `feedback ${feedbackKind}`; node.textContent = feedback; }
  const slot = $('#hint-slot'); if (slot && question && hintShown && !answered) slot.innerHTML = `<div class="hint-box">${h(question.hint)}</div>`;
}

function scheduleEvents(delay = 700) {
  clearTimeout(eventTimer);
  eventTimer = setTimeout(pumpEvents, delay);
}
function pumpEvents() {
  if (!state.started || !availableEvents(state).length) return;
  if (!scene || eventRunning || pendingSceneOps || thumbnailBusy || scene.isBusy || !modalBack.hidden || performance.now() < nextEventAt) { scheduleEvents(800); return; }
  const event = availableEvents(state)[0]; if (!event) return;
  runEvent(event, false);
}
function runEvent(event, replay) {
  if (eventRunning || !event.ids.every(id => state.owned.includes(id))) { if (replay) toast('친구들이 잠시 놀고 있어요', '지금 장면이 끝나면 다시 구경할 수 있어요.'); return; }
  eventRunning = true; const stateAtStart = state;
  closeModal();
  enqueueScene(async (view, generation) => {
    const word = $('#event-word'); word.textContent = event.name; word.classList.add('show');
    toast(replay ? `${event.name} · 다시 보기` : '친구들 사이에 무슨 일이…?', replay ? '' : '왼쪽 수영장을 잠깐 구경해 보세요.', 'event', 4000);
    try {
      const played = await view.playEvent(event);
      if (played === false) return;
      if (generation !== sceneGeneration || state !== stateAtStart) return;
      if (!replay && discover(state, event.id)) {
        unreadDiscoveries.add(event.id); save(); refreshSide(); audio.play('discover');
        toast(`새로운 발견 · ${event.name}`, `${event.description}  물방울 10개!`, 'event', 7500);
      }
    } finally {
      if (generation === sceneGeneration) { word.classList.remove('show'); eventRunning = false; nextEventAt = performance.now() + 6000; scheduleEvents(6100); }
    }
  }).finally(() => { if (state === stateAtStart && eventRunning) { eventRunning = false; $('#event-word').classList.remove('show'); scheduleEvents(6000); } });
}

function setObserve(value) {
  observeMode = value;
  $('.side').classList.toggle('hidden', value);
  document.body.classList.toggle('panel-open', !value);
  $('.layout').classList.toggle('observing', value);
  $('.world-title').classList.toggle('hidden', value); $('#scene-note').classList.toggle('hidden', value);
  const button = $('[data-action="observe"]'); button.classList.toggle('active', value); button.textContent = value ? '◉ 문제 열기' : '◉ 구경하기';
  $('#duck-info').hidden = true;
  if (!value) focusAnswer();
}

// 이 페이지는 파일 내려받기가 막힌 틀 안에서 열리므로, 백업은 글자로 복사하고 붙여 넣는다.
function backupText() { return JSON.stringify({ game: 'duck-math-pool', schema: 1, exportedAt: new Date().toISOString(), state }); }
function backup() {
  openModal('backup', `${modalHead('기록 백업하기')}<p>아래 글자를 통째로 복사해서 메모나 학급 게시판 비밀글처럼 잃어버리지 않을 곳에 붙여 두세요.<br>나중에 '백업 불러오기'에 붙여 넣으면 오리와 기록이 돌아와요.</p><textarea class="backup-text" id="backup-text" readonly aria-label="백업 글자">${h(backupText())}</textarea><div class="feedback" id="backup-help" role="status"></div><button class="primary" data-action="backup-copy">복사하기</button>`);
}
async function copyBackup() {
  const box = $('#backup-text'), help = $('#backup-help'); if (!box) return;
  try { await navigator.clipboard.writeText(box.value); help.className = 'feedback success'; help.textContent = '복사했어요! 이제 안전한 곳에 붙여 넣어 주세요.'; }
  catch (_) { box.focus(); box.select(); help.className = 'feedback error'; help.textContent = '자동 복사가 막혔어요. 글자 칸을 길게 눌러 모두 선택한 뒤 복사해 주세요.'; }
}
function restorePrompt() {
  openModal('restore', `${modalHead('백업 불러오기')}<p>백업해 둔 글자를 아래 칸에 붙여 넣어 주세요.</p><textarea class="backup-text" id="restore-text" aria-label="백업 글자 붙여 넣기"></textarea><div class="modal-line"><button class="secondary" data-action="restore-file">백업 파일에서 고르기</button></div><button class="primary" data-action="restore-paste">이 기록 확인하기</button>`);
}
async function photo() {
  try {
    await sceneReady; if (!scene) throw Error('scene');
    const url = scene.snapshot(); if (typeof url !== 'string' || !url.startsWith('data:image/')) throw Error('snapshot');
    audio.play('robot');
    openModal('photo', `${modalHead('오늘의 수영장 사진')}<img class="photo-view" src="${h(url)}" alt="지금 수영장의 모습"><p>사진을 길게 누르거나(태블릿) 오른쪽 클릭해서(컴퓨터) 저장하세요.</p>`);
  } catch (_) { toast('사진을 아직 찍을 수 없어요', '풍경이 다 나타난 뒤에 다시 눌러 주세요.'); }
}

function resetRequest() {
  openModal('reset', `${modalHead('정말 처음부터 시작할까요?')}<p>지금까지 만난 오리 ${state.owned.length}종, 정답 ${state.total}개,<br>꾸민 시설과 이름이 모두 초기화됩니다.</p><div class="help">기록을 남겨 두고 싶다면 먼저 백업해 주세요.</div><div class="modal-line"><button class="secondary" data-action="backup">먼저 백업하기</button><button class="secondary" data-action="close-modal">계속 놀기</button></div><button class="danger" data-action="reset-confirm">네, 기록을 지우고 처음부터 시작할게요</button>`);
}
function applyNewState(next) {
  clearTimeout(eventTimer); state = next; question = null; currentInput = ''; answered = false; typeDeck = []; selectedDuck = null; unreadDiscoveries.clear();
  $('#duck-info').hidden = true; $('#event-word').classList.remove('show'); setObserve(false); tab = 'math';
  audio.setMuted(state.settings.muted); audio.setVolume(state.settings.volume); audio.setScene(state.world); save(); closeModal(); renderPanel(); buildScene();
}

async function restoreFile(file) {
  if (!file) return;
  if (file.size > 200000) { toast('백업 파일을 읽지 못했어요', '저장 파일이 너무 커요.', '', 7500); return; }
  restoreFromText(await file.text());
}
function restoreFromText(text) {
  try {
    if (!String(text || '').trim()) throw Error('붙여 넣은 글자가 없어요.');
    if (text.length > 200000) throw Error('저장 기록이 너무 커요.');
    const parsed = JSON.parse(text);
    if (parsed.game && parsed.game !== 'duck-math-pool') throw Error('이 게임의 저장 파일이 아니에요.');
    const next = cleanState(parsed.state || parsed);
    openModal('restore-confirm', `${modalHead('이 기록을 불러올까요?')}<p>현재 기록 대신 백업 파일의 기록으로 바뀝니다.</p><div class="help">만난 오리 ${next.owned.length} / ${DUCK_TOTAL}종<br>누적 정답 ${next.total}개<br>물방울 ${next.drops}개</div><div class="modal-line"><button class="secondary" data-action="close-modal">취소</button><button class="secondary" data-action="backup">현재 기록 백업하기</button></div><button class="primary" data-action="restore-confirm">이 기록으로 이어 하기</button>`);
    pendingRestore = next;
  } catch (error) { toast('백업 파일을 읽지 못했어요', error instanceof SyntaxError ? 'JSON 백업 파일인지 확인해 주세요.' : error.message || '이 게임에서 받은 백업 파일을 골라 주세요.', '', 7500); }
}

// Returning players also unlock sound on their first real interaction.
document.addEventListener('pointerdown', () => audio.unlock().catch(() => {}), { once: true });
document.addEventListener('keydown', () => audio.unlock().catch(() => {}), { once: true });
document.addEventListener('click', event => {
  const button = event.target.closest('button'); if (!button || button.disabled) return;
  if (button.dataset.tab) { tab = button.dataset.tab; if (observeMode) setObserve(false); renderPanel(); if (tab === 'math') focusAnswer(); return; }
  if (button.id === 'sound-toggle') {
    state.settings.muted = !state.settings.muted; audio.setMuted(state.settings.muted); if (!state.settings.muted) audio.unlock().catch(() => {}); save(); updateHeader(); return;
  }
  const action = button.dataset.action;
  if (action === 'start' || action === 'enter-code') { audio.unlock().catch(() => {}); closeModal(); showEntry(); }
  else if (action === 'entry-resume') { audio.unlock().catch(() => {}); hideEntry(); focusAnswer(); }
  else if (action === 'settings') openStudentSettings();
  else if (action === 'stamps') showStamps();
  else if (action === 'student-mute') { state.settings.muted = !state.settings.muted; audio.setMuted(state.settings.muted); if (!state.settings.muted) audio.unlock().catch(() => {}); save(); updateHeader(); const keep = modal.scrollTop; openStudentSettings(); modal.scrollTop = keep; }
  else if (action === 'backup-copy') copyBackup();
  else if (action === 'restore-file') $('#restore-input').click();
  else if (action === 'restore-paste') restoreFromText($('#restore-text')?.value || '');
  else if (action === 'close-modal') closeModal();
  else if (action === 'collapse-grade' && settingsDraft) {
    const g = Number(button.dataset.grade), collapsed = !settingsDraft.collapsed.has(g);
    if (collapsed) settingsDraft.collapsed.add(g); else settingsDraft.collapsed.delete(g);
    $(`#grade-body-${g}`).hidden = collapsed; button.setAttribute('aria-expanded', String(!collapsed)); button.querySelector('.chevron').textContent = collapsed ? '⌄' : '⌃';
  } else if (['select-all','select-none','select-grade'].includes(action) && settingsDraft) {
    const list = action === 'select-grade' ? MATH_TYPES.filter(t => t.grade === Number(button.dataset.grade)) : MATH_TYPES;
    for (const t of list) { if (action === 'select-none') settingsDraft.types.delete(t.id); else settingsDraft.types.add(t.id); }
    modal.querySelectorAll('[data-type]').forEach(box => { box.checked = settingsDraft.types.has(box.dataset.type); }); updateSelectionCounts();
  } else if (action === 'apply-settings') applySettings();
  else if (action === 'settings-mute' && settingsDraft) {
    settingsDraft.muted = !settingsDraft.muted; state.settings.muted = settingsDraft.muted; audio.setMuted(settingsDraft.muted); if (!settingsDraft.muted) audio.unlock().catch(() => {}); save(); updateHeader(); renderSettings();
  } else if (action === 'hint' && question) { hintShown = true; updateFeedback(); }
  else if (action === 'next' && answered && performance.now() - lastCorrectAt > 120) nextQuestion();
  else if (action === 'buy') {
    const id = button.dataset.id;
    if (buyFacility(state, id)) { const f = FACILITIES.find(x => x.id === id); save(); refreshSide(); audio.play('purchase'); enqueueScene(view => view.installFacility(id)); toast(`${f.name} 설치 완료!`, '잠시 구경하면 오리들이 시설을 이용해요.'); }
  } else if (action === 'select-duck') showDuck(Number(button.dataset.id));
  else if (action === 'feed') {
    const id = Number(button.dataset.id), r = feedDuck(state, id);
    if (r) { save(); refreshSide(); showDuck(id, false); syncBest(scene); scene?.cheer?.(id, r.level >= 5); audio.play(r.up ? 'purchase' : 'quack'); if (r.up) toast(`${duckName(id)}와 하트 ${r.level}개!`, r.level >= 5 ? '이제 가끔 빙글빙글 춤을 춰요.' : '간식을 더 주면 더 친해져요.'); }
  }
  else if (action === 'show') {
    if (!scene?.playShow) toast('이 기기에서는 쇼를 볼 수 없어요', '물방울은 그대로 있어요.');
    else if (scene.show) toast('지금 쇼가 열리고 있어요', '끝나면 다시 열 수 있어요.');
    else if (state.drops >= SHOW_PRICE && scene.playShow()) { buyShow(state); save(); refreshSide(); audio.play('purchase'); }
  }
  else if (action === 'mood') {
    if (!scene?.setMood) toast('이 기기에서는 분위기를 바꿀 수 없어요', '물방울은 그대로 있어요.');
    else { const r = chooseMood(state, button.dataset.kind, button.dataset.id); if (r) { save(); refreshSide(); scene.setMood(state.mood); if (r === 'bought') audio.play('purchase'); } }
  }
  else if (action === 'close-duck') $('#duck-info').hidden = true;
  else if (action === 'rename') renameDuck(Number(button.dataset.id));
  else if (action === 'worlds') showWorlds();
  else if (action === 'world') {
    const id = button.dataset.id; if (!isWorldUnlocked(state, id)) return; closeModal();
    if (id !== state.world) enqueueScene(async (view, generation) => { state.world = id; save(); updateHeader(); await view.setWorld(id); if (generation === sceneGeneration) { audio.setScene(id); toast(`${WORLDS.find(w => w.id === id).name}에 도착했어요`); } });
  } else if (action === 'discoveries') showDiscoveries();
  else if (action === 'replay') { const e = EVENTS.find(x => x.id === button.dataset.id); if (e && state.discoveries.includes(e.id)) runEvent(e, true); }
  else if (action === 'challenges') showChallenges();
  else if (action === 'target') { const id = Number(button.dataset.id); if (chooseTarget(state, id)) { save(); updateHeader(); closeModal(); tab = 'math'; if (observeMode) setObserve(false); renderPanel(); toast(`${originalName(id)}에게 초대장을 보냈어요`, `현재 등장 확률 ${progress(state).percent}%. 다음 당첨 때 만나요.`); focusAnswer(); } }
  else if (action === 'clear-target') { state.target = null; save(); updateHeader(); showChallenges(); }
  else if (action === 'observe') setObserve(!observeMode);
  else if (action === 'zoom-in') scene?.zoom(-1);
  else if (action === 'zoom-out') scene?.zoom(1);
  else if (action === 'camera-reset') scene?.resetCamera();
  else if (action === 'backup') backup();
  else if (action === 'restore') restorePrompt();
  else if (action === 'restore-confirm' && pendingRestore) { const next = pendingRestore; applyNewState(next); toast('백업 기록을 불러왔어요', '친구들이 다시 모이고 있어요.'); }
  else if (action === 'reset-request') resetRequest();
  else if (action === 'reset-confirm' && modalKind === 'reset') { const fresh = newState(); fresh.settings = { ...state.settings, types: [...state.settings.types] }; fresh.room = state.room; fresh.started = !!state.room; applyNewState(fresh); toast('새로운 수영장을 준비했어요'); }
  else if (action === 'photo') photo();
});

document.addEventListener('input', event => {
  if (event.target.id === 'answer-input') currentInput = event.target.value;
  if (event.target.dataset.setting === 'volume-live') { const v = clamp(Number(event.target.value), 0, 1); state.settings.volume = v; audio.setVolume(v); save(); }
  if (event.target.dataset.setting === 'volume' && settingsDraft) {
    const v = clamp(Number(event.target.value), 0, 1); settingsDraft.volume = v; state.settings.volume = v; audio.setVolume(v); save();
  }
});
document.addEventListener('change', event => {
  if (event.target.dataset.type && settingsDraft) { const id = event.target.dataset.type; if (!typeMap.has(id)) return; if (event.target.checked) settingsDraft.types.add(id); else settingsDraft.types.delete(id); updateSelectionCounts(); }
  if (event.target.dataset.rule && settingsDraft) { const g=Number(event.target.dataset.grade); settingsDraft.fractionRules[g] ||= {}; settingsDraft.fractionRules[g][event.target.dataset.rule] = event.target.checked; }
  if (event.target.id === 'restore-input') { const file = event.target.files?.[0]; event.target.value = ''; restoreFile(file); }
});
document.addEventListener('submit', event => {
  if (event.target.id === 'answer-form') { event.preventDefault(); submitAnswer(); }
  if (event.target.id === 'rename-form') {
    event.preventDefault(); const id = Number(event.target.dataset.id); if (!state.owned.includes(id)) return;
    const value = ($('#duck-nickname')?.value || '').replace(/[\x00-\x1f]/g, '').trim().slice(0, 16);
    if (value) state.names[id] = value; else delete state.names[id];
    save(); closeModal(); showDuck(id, false); if (tab === 'collection') renderCollection(); toast(`${duckName(id)}!`, '새 이름으로 불러 줄게요.');
  }
});
modalBack.addEventListener('click', event => { if (event.target === modalBack) closeModal(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { if (!modalBack.hidden) closeModal(); else if (!$('#duck-info').hidden) $('#duck-info').hidden = true; else if (observeMode) setObserve(false); }
  if (event.key === 'Enter' && event.target.id === 'answer-input' && answered) { event.preventDefault(); if (!event.repeat && performance.now() - lastCorrectAt > 350) nextQuestion(); }
  if (event.key === 'Tab' && !modalBack.hidden) {
    const nodes = [...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')].filter(node => node.getClientRects().length);
    if (!nodes.length) return;
    if (event.shiftKey && document.activeElement === nodes[0]) { event.preventDefault(); nodes.at(-1).focus(); }
    else if (!event.shiftKey && document.activeElement === nodes.at(-1)) { event.preventDefault(); nodes[0].focus(); }
  }
});
window.addEventListener('beforeunload', () => { if (state.started) save(); });

const catalogReady = Promise.all(['ducks_01_10.json', 'ducks_11_33.json', 'ducks_34_43.json'].map(async file => {
  const response = await fetch(new URL(`../assets/ducks/${file}`, import.meta.url)); if (!response.ok) throw Error('catalog');
  const data = await response.json(); if (!Array.isArray(data)) throw Error('catalog'); return data;
})).then(arrays => {
  catalog = arrays.flat().filter(item => Number.isInteger(item.id) && item.id >= 1 && item.id <= DUCK_TOTAL && typeof item.filename === 'string').sort((a, b) => a.id - b.id);
  if (new Set(catalog.map(x => x.id)).size !== DUCK_TOTAL) throw Error('catalog');
  catalogMap = new Map(catalog.map(x => [x.id, x])); for (const item of catalog) thumbnails.set(item.id, `./assets/ducks/previews/thumb_${String(item.id).padStart(2, '0')}.webp`); updateHeader(); if (tab === 'collection') renderCollection();
  return catalog;
}).catch(error => { catalogFailed = true; sceneError(error?.message); return []; });

// ── 학생 입장 ──
// 선생님이 만든 방의 코드(또는 QR 링크)로 들어오면, 코드에 담긴 유형으로 바로 시작한다.
const ENTRY_DUCK = '<svg viewBox="0 0 150 115" aria-hidden="true"><ellipse cx="75" cy="95" rx="58" ry="9" fill="#dce8d2"/><path d="M25 79C12 55 22 58 37 65C33 44 43 14 70 18C97 20 99 49 89 62C118 70 113 98 76 98C48 98 31 92 25 79" fill="#edc86b"/><path d="M91 43Q113 44 117 53Q107 62 91 56Z" fill="#e6a15a"/><circle cx="79" cy="42" r="4" fill="#3e5545"/><path d="M31 72Q46 73 50 86" stroke="#ddbb62" fill="none" stroke-width="7" stroke-linecap="round"/></svg>';
let entry = null;
function showEntry(error = '', value = '') {
  if (!entry) {
    entry = document.createElement('section'); entry.className = 'entry'; entry.id = 'entry';
    entry.setAttribute('role', 'dialog'); entry.setAttribute('aria-modal', 'true'); entry.setAttribute('aria-labelledby', 'entry-title');
    document.body.append(entry);
  }
  const resume = state.room && state.started;
  entry.innerHTML = `<div class="entry-card">${ENTRY_DUCK}<h1 id="entry-title">꽥! 수학 수영장</h1><p>선생님이 알려 준 입장 코드를 넣으면<br>바로 문제를 풀 수 있어요.</p><form id="entry-form" novalidate><label for="entry-code">입장 코드</label><input id="entry-code" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="0000 0000" maxlength="60" value="${h(formatCode(value))}" aria-describedby="entry-error"${error ? ' aria-invalid="true"' : ''}><button class="primary" type="submit">입장하기</button></form><div id="entry-error" role="status">${h(error)}</div>${resume ? `<button class="entry-resume" data-action="entry-resume">지난 방(${h(formatCode(state.room.code))})으로 계속하기</button>` : ''}<p class="entry-foot">QR 코드를 찍어서 들어오면 코드를 넣지 않아도 돼요.<br>오리와 기록은 이 기기에 저장돼요.</p></div>`;
  entry.hidden = false;
  requestAnimationFrame(() => $('#entry-code')?.focus({ preventScroll: true }));
}
function hideEntry() { if (entry) entry.hidden = true; }
function entryVisible() { return !!entry && !entry.hidden; }

function roomSummary(types) {
  const grades = [...new Set(types.map(id => typeMap.get(id)?.grade))].sort();
  const first = typeMap.get(types[0])?.label || '';
  return `${grades.join('·')}학년 · ${first}${types.length > 1 ? ` 외 ${types.length - 1}가지` : ''}`;
}

function joinRoom(raw, { fromLink = false } = {}) {
  const code = cleanCodeInput(raw);
  if (!code) { showEntry('입장 코드를 넣어 주세요.'); return false; }
  const room = decodeRoom(code);
  if (!room) {
    const msg = fromLink ? 'QR 코드나 링크가 잘못된 것 같아요. 선생님이 알려 준 숫자를 직접 넣어 주세요.'
      : code.length < 8 ? '입장 코드는 8자리예요. 빠진 숫자가 없는지 확인해 주세요.'
      : '코드를 다시 확인해 주세요. 숫자 하나가 틀렸거나 순서가 바뀌었을 수 있어요.';
    showEntry(msg, fromLink ? '' : code); return false;
  }
  if (state.room?.code === code && state.started) { hideEntry(); focusAnswer(); return true; }
  const types = room.types.filter(id => typeMap.has(id));
  if (!types.length) { showEntry('이 코드의 문제를 찾을 수 없어요. 선생님께 말씀드려 주세요.'); return false; }
  const fractionRules = {}; for (let g = 3; g <= 6; g++) fractionRules[g] = { mixed: !!room.rules[g]?.mixed, reduced: !!room.rules[g]?.reduced };
  state.settings = { ...state.settings, grade: room.grades[0], types, fractionRules };
  state.room = { code, joinedAt: Date.now() }; state.started = true;
  typeDeck = []; question = null; tab = 'math';
  save(); hideEntry(); closeModal(); if (observeMode) setObserve(false);
  audio.unlock().catch(() => {}); audio.setScene(state.world);
  ensureQuestion(); renderPanel(); focusAnswer(); scheduleEvents(6000);
  toast('방에 들어왔어요!', roomSummary(types), 'arrival', 6000);
  return true;
}

document.addEventListener('input', event => {
  if (event.target.id !== 'entry-code') return;
  event.target.value = formatCode(cleanCodeInput(event.target.value));
  event.target.removeAttribute('aria-invalid'); const err = $('#entry-error'); if (err) err.textContent = '';
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'entry-form') return;
  event.preventDefault(); joinRoom($('#entry-code')?.value || '');
});

const route = readHash();
if (route.mode === 'teacher') startTeacher();
else {
  renderPanel(); buildScene();
  if (route.mode === 'join') joinRoom(route.code, { fromLink: true }); else showEntry();
  if (readError) setTimeout(() => toast('이전 기록을 읽지 못했어요', '백업해 둔 기록이 있다면 설정(⚙)에서 불러와 주세요.', '', 8500), 500);
  window.addEventListener('hashchange', () => {
    const next = readHash();
    if (next.mode === 'teacher') location.reload();
    else if (next.mode === 'join') joinRoom(next.code, { fromLink: true });
  });
}
