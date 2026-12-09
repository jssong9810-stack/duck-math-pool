// 교사용 방 · 입장 코드
// 서버 없이 동작한다: 입장 코드 자체에 "어떤 유형을 풀지"가 담겨 있고,
// 학생 기기가 코드를 풀어 같은 설정으로 시작한다.

// 학생에게 나눠 줄 공개 주소. 게시 후 실제 주소로 채운다.
export const STUDENT_URL = ''; // 비워 두면 지금 열린 주소(GitHub Pages)를 그대로 쓴다
// 교사 화면 주소에 붙는 표시. 학생에게 알려 주지 않는다.
export const TEACHER_KEY = 't-k7m2qx9r4w';

// 코드 해석의 기준이 되는 유형 순서. math.js가 바뀌어도 이미 나눠 준 코드가
// 같은 문제를 가리키도록 여기에 고정해 둔다. 새 유형은 각 학년 목록의 끝에만 추가할 것.
export const TYPE_ORDER = Object.freeze({
  1: ['g1_t1','g1_t2','g1_t3','g1_t4','g1_t5','g1_t6','g1_t7','g1_t8','g1_t9','g1_t10','g1_t11','g1_t12','g1_t13','g1_t14','g1_t15','g1_t16','g1_t17','g1_t18','g1_add','g1_sub'],
  2: ['g2_t1','g2_add','g2_t3','g2_sub','g2_mul','g2_t6','g2_t7','g2_t8','g2_t9','g2_t10','g2_t11','g2_t12'],
  3: ['g3_t1','g3_t2','g3_t3','g3_div','g3_t5','g3_t6','g3_t7','g3_add','g3_sub','g3_mul','g3_t11','g3_t12','g3_t13','g3_t14','g3_t15','g3_t16','g3_t17','g3_t18'],
  4: ['g4_t1','g4_t2','g4_t3','g4_div','g4_frac_add','g4_frac_sub','g4_t7','g4_t8','g4_mul','g4_t10','g4_t11','g4_t12','g4_t13','g4_t14','g4_t15'],
  5: ['g5_t1','g5_t2','g5_t3','g5_t4','g5_frac_add','g5_frac_sub','g5_frac_mul','g5_decimal_mul','g5_t9','g5_t10','g5_t11','g5_t12','g5_t13','g5_t14','g5_t15','g5_t16','g5_t17','g5_t18','g5_t19','g5_t20'],
  6: ['g6_t1','g6_t2','g6_decimal_div','g6_frac_div','g6_t5','g6_t6','g6_t7','g6_t8','g6_t9','g6_t10','g6_t11','g6_t12','g6_t13']
});
const GRADES = [1, 2, 3, 4, 5, 6];
const gradeOf = new Map(GRADES.flatMap(g => TYPE_ORDER[g].map(id => [id, g])));

// 한 학년 블록: (선택 비트마스크 - 1) × 규칙 수 + 분수 규칙(3학년 이상: 대분수 1, 기약분수 2)
const RULES = g => (g >= 3 ? 4n : 1n);
const BLOCK = g => ((1n << BigInt(TYPE_ORDER[g].length)) - 1n) * RULES(g);
const OFFSET = {}; let single = 0n;
for (const g of GRADES) { OFFSET[g] = single; single += BLOCK(g); }
const SINGLE_TOTAL = single; // 6,459,374가지 → 7자리
const TEN7 = 10000000n, MUL = 7654321n, MUL_INV = 81n, ADD = 1234567n; // 7자리 코드 섞기(일대일)

// Damm 검사 숫자: 숫자 하나 틀림, 이웃한 두 숫자 뒤바뀜을 모두 잡아낸다.
const DAMM = ['0317598642','7092154863','4206871359','1750983426','6123045978','3674209581','5869720134','8945362017','9438617205','2581436790'];
function damm(digits) { let x = 0; for (const ch of digits) x = Number(DAMM[x][Number(ch)]); return x; }

function blockOf(g, ids, rules) {
  let mask = 0n;
  TYPE_ORDER[g].forEach((id, i) => { if (ids.has(id)) mask |= 1n << BigInt(i); });
  const r = g >= 3 ? BigInt((rules?.[g]?.mixed ? 1 : 0) + (rules?.[g]?.reduced ? 2 : 0)) : 0n;
  return (mask - 1n) * RULES(g) + r;
}
function readBlock(g, block, out) {
  const mask = block / RULES(g) + 1n, r = Number(block % RULES(g));
  TYPE_ORDER[g].forEach((id, i) => { if (mask & (1n << BigInt(i))) out.types.push(id); });
  if (g >= 3) out.rules[g] = { mixed: !!(r & 1), reduced: !!(r & 2) };
}

// selection: { types: [유형 id…], rules: { 3: {mixed, reduced}, … } } → 숫자 문자열
export function encodeRoom(selection) {
  const ids = new Set((selection.types || []).filter(id => gradeOf.has(id)));
  if (!ids.size) throw new Error('유형을 하나 이상 골라 주세요.');
  const grades = GRADES.filter(g => TYPE_ORDER[g].some(id => ids.has(id)));
  let payload;
  if (grades.length === 1) {
    const g = grades[0], v = OFFSET[g] + blockOf(g, ids, selection.rules);
    payload = String((v * MUL + ADD) % TEN7).padStart(7, '0');
  } else {
    let rest = 0n, scale = 1n;
    for (const g of grades) { rest += blockOf(g, ids, selection.rules) * scale; scale *= BLOCK(g); }
    const gs = BigInt(grades.reduce((m, g) => m | (1 << (g - 1)), 0));
    payload = String(TEN7 + gs + 64n * rest);
  }
  return payload + damm(payload);
}

// 숫자 문자열 → { types, rules, grades } 또는 null(잘못된 코드)
export function decodeRoom(input) {
  const code = String(input || '').replace(/\D/g, '');
  if (code.length < 8 || code.length > 40 || damm(code) !== 0) return null;
  const payload = code.slice(0, -1), out = { types: [], rules: {}, grades: [] };
  if (payload.length === 7) {
    const v = ((BigInt(payload) - ADD) % TEN7 + TEN7) % TEN7 * MUL_INV % TEN7;
    if (v >= SINGLE_TOTAL) return null;
    const g = [...GRADES].reverse().find(x => v >= OFFSET[x]);
    readBlock(g, v - OFFSET[g], out);
  } else {
    if (payload[0] === '0') return null;
    const w = BigInt(payload) - TEN7; if (w < 0n) return null;
    const gs = Number(w % 64n); let rest = w / 64n;
    const grades = GRADES.filter(g => gs & (1 << (g - 1)));
    if (grades.length < 2) return null;
    for (const g of grades) { const b = BLOCK(g); readBlock(g, rest % b, out); rest /= b; }
    if (rest !== 0n) return null;
  }
  out.grades = [...new Set(out.types.map(id => gradeOf.get(id)))].sort();
  for (let g = 3; g <= 6; g++) out.rules[g] ||= { mixed: false, reduced: false };
  return out.types.length ? out : null;
}

export function formatCode(code) { return String(code).replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 '); }
export function cleanCodeInput(text) { return String(text || '').replace(/\D/g, '').slice(0, 40); }

// 주소 끝 표시(#…)로 화면을 고른다. 아티팩트 주소에는 '#이름' 형태만 전달된다.
export function readHash() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (hash === TEACHER_KEY) return { mode: 'teacher' };
  const m = /^r-(\d{8,40})$/.exec(hash);
  if (m) return { mode: 'join', code: m[1] };
  return { mode: 'student' };
}

export function studentBase() { return STUDENT_URL || location.href.split('#')[0]; }
export function joinLink(code) { return `${studentBase()}#r-${code}`; }
export function teacherLink() { return `${studentBase()}#${TEACHER_KEY}`; }
