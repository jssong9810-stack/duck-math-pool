import {GROUPS,FACILITIES,WORLDS,EVENTS,SPECIALS,MOODS,LOVE_STEPS,SNACK_PRICE,SHOW_PRICE,DUCK_TOTAL} from './data.js';
import {MATH_TYPES} from './math.js';
// Each entry is the chance used by the NEXT correct answer after that many misses.
// 마무리 수업용: 남은 오리가 CATCH_UP보다 많으면 정답마다 한 마리, 그 뒤로는 60%, 놓치면 다음 정답에 반드시 등장.
export const CATCH_UP=15, DROPS=50, COMPLETE_BONUS=1000;
export const ARRIVAL_CHANCES=Object.freeze([0.60,1]);
// 수업 계획: 12회. 남은 오리를 남은 수업 수로 나눠 그날 만날 수 있는 오리 수를 정한다(학생마다 다름).
// 하루 오리 제한: false면 하루에 만날 수 있는 오리 수 제한 없이 확률로만 만난다. (true로 바꾸면 다시 켜짐)
export const DAILY_LIMIT=false;
export const PLAN_DAYS=12, STAMP_GOAL=12, STAMP_REWARDS=Object.freeze({1:500,2:500,3:500,4:700,5:500,6:500,7:500,8:1000,9:500,10:500,11:500,12:2000});
export function localDate(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
function rollDay(s,date){if(!s.today||s.today.date!==date)s.today={date,correct:0,ducks:0};}
export function duckAllowance(s,date=localDate()){const todayDucks=s.today&&s.today.date===date?s.today.ducks:0;const atStart=Math.max(0,DUCK_TOTAL-s.owned.length+todayDucks);const before=(s.days||[]).filter(d=>d!==date).length;const remDays=Math.max(1,PLAN_DAYS-before);return Math.min(atStart,Math.max(1,Math.ceil(atStart/remDays)));}
export function randomBag(seed){let x=seed>>>0;const rnd=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};return GROUPS.flatMap(g=>{const a=[...g];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;});}
export function newState(seed=Math.floor(Math.random()*0xffffffff)){return {version:1,arrivalModel:2,arrivalMisses:0,seed,started:false,total:0,drops:0,owned:[1],bag:randomBag(seed),facilities:[],world:'garden',days:[],today:{date:'',correct:0,ducks:0},stamps:[],discoveries:[],snacks:{},moods:[],mood:{sky:'',water:''},names:{},target:null,settings:{grade:3,types:['g3_add','g3_mul','g3_div'],muted:false,volume:.55,fractionRules:{}},createdAt:Date.now(),lastSaved:Date.now(),completed:false};}
export function sanitizeState(raw){
 if(!raw||raw.version!==1)throw Error('이 게임의 저장 파일이 아니에요.');
 const finite=(v,f)=>Number.isFinite(Number(v))?Number(v):f;
 const s=newState(finite(raw.seed,1)>>>0);s.total=Math.min(100000,Math.max(0,Math.floor(finite(raw.total,0))));s.drops=Math.min(1000000,Math.max(0,Math.floor(finite(raw.drops,0))));
 s.owned=[...new Set([1,...(Array.isArray(raw.owned)?raw.owned:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=DUCK_TOTAL)])];
 s.bag=[...(Array.isArray(raw.bag)?raw.bag:[]).filter(n=>Number.isInteger(n)&&n>=2&&n<=DUCK_TOTAL),...randomBag(s.seed)].filter((x,i,a)=>a.indexOf(x)===i);
 // Ownership is authoritative: never reconstruct random arrivals from total answers.
 // Legacy saves retain all their ducks; the new lottery begins at 1%.
 s.arrivalMisses=raw.arrivalModel===2?Math.min(ARRIVAL_CHANCES.length-1,Math.max(0,Math.floor(finite(raw.arrivalMisses,0)))):0;
 const dates=v=>(Array.isArray(v)?v:[]).filter((x,i,a)=>typeof x==='string'&&DATE_RE.test(x)&&a.indexOf(x)===i);
 s.days=dates(raw.days).slice(-200);s.stamps=dates(raw.stamps).slice(0,PLAN_DAYS);
 const t=raw.today&&typeof raw.today==='object'?raw.today:{};s.today=typeof t.date==='string'&&DATE_RE.test(t.date)?{date:t.date,correct:Math.max(0,Math.floor(finite(t.correct,0))),ducks:Math.max(0,Math.floor(finite(t.ducks,0)))}:{date:'',correct:0,ducks:0};
 s.facilities=(Array.isArray(raw.facilities)?raw.facilities:[]).filter((x,i,a)=>FACILITIES.some(f=>f.id===x)&&a.indexOf(x)===i);
 s.discoveries=(Array.isArray(raw.discoveries)?raw.discoveries:[]).filter((x,i,a)=>EVENTS.some(e=>e.id===x)&&a.indexOf(x)===i);
 s.world=WORLDS.some(w=>w.id===raw.world&&s.total>=w.answers&&s.owned.length>=w.ducks)?raw.world:'garden';
 const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
 s.names={};for(const [id,v] of Object.entries(plain(raw.names)?raw.names:{})){if(String(Number(id))===id&&s.owned.includes(Number(id))&&typeof v==='string')s.names[id]=v.replace(/[\x00-\x1f]/g,'').slice(0,16);}
 s.snacks={};for(const [id,v] of Object.entries(plain(raw.snacks)?raw.snacks:{})){const n=Math.min(LOVE_STEPS.at(-1),Math.floor(finite(v,0)));if(s.owned.includes(Number(id))&&n>0)s.snacks[Number(id)]=n;}
 s.moods=(Array.isArray(raw.moods)?raw.moods:[]).filter((x,i,a)=>MOODS.some(m=>m.id===x)&&a.indexOf(x)===i);
 for(const k of ['sky','water']){const v=raw.mood?.[k];s.mood[k]=s.moods.includes(v)&&MOODS.some(m=>m.id===v&&m.kind===k)?v:'';}
 const set=plain(raw.settings)?raw.settings:{};s.settings.grade=Math.max(1,Math.min(6,Math.floor(finite(set.grade,3))));s.settings.types=Array.isArray(set.types)?[...new Set(set.types.filter(x=>MATH_TYPES.some(t=>t.id===x)))]:[];if(!s.settings.types.length)s.settings.types=MATH_TYPES.filter(t=>t.grade===s.settings.grade).map(t=>t.id);s.settings.muted=!!set.muted;s.settings.volume=Math.min(1,Math.max(0,finite(set.volume,.55)));
 s.settings.fractionRules={};for(let g=3;g<=6;g++){const r=set.fractionRules?.[g];s.settings.fractionRules[g]={mixed:r?.mixed===true,reduced:r?.reduced===true};}
 s.started=!!raw.started;s.createdAt=finite(raw.createdAt,Date.now());s.completed=s.owned.length===DUCK_TOTAL;s.target=SPECIALS.some(x=>x.id===raw.target&&s.total>=x.need)&&!s.owned.includes(raw.target)?raw.target:null;return s;
}
export function progress(s,date=localDate()){
 const complete=s.owned.length>=DUCK_TOTAL;
 const misses=Math.min(ARRIVAL_CHANCES.length-1,Math.max(0,Math.floor(Number(s.arrivalMisses)||0)));
 const allowance=complete?0:duckAllowance(s,date),todayDucks=s.today&&s.today.date===date?s.today.ducks:0,todayCorrect=s.today&&s.today.date===date?s.today.correct:0;
 const capped=DAILY_LIMIT&&!complete&&todayDucks>=allowance;
 const chance=complete||capped?0:DUCK_TOTAL-s.owned.length>CATCH_UP?1:ARRIVAL_CHANCES[misses];
 return {complete,misses,chance,percent:Math.round(chance*100),attempt:misses+1,allowance,todayDucks,todayCorrect,capped,stamped:(s.stamps||[]).includes(date)};
}
export function answerCorrect(s,rng=Math.random,date=localDate()){
 rollDay(s,date);if(!s.days.includes(date))s.days.push(date);
 const before=progress(s,date);let roll=null;
 if(!before.complete&&!before.capped){roll=rng();if(!Number.isFinite(roll)||roll<0||roll>=1)throw new RangeError('난수는 0 이상 1 미만이어야 해요.');}
 s.total++;s.drops+=DROPS;s.today.correct++;let duck=null;
 if(!before.complete&&!before.capped){
  if(roll<before.chance){
   duck=s.target&&!s.owned.includes(s.target)?s.target:s.bag.find(id=>!s.owned.includes(id));
   if(duck){s.owned.push(duck);s.target=null;s.arrivalMisses=0;s.today.ducks++;}
  }else s.arrivalMisses=Math.min(ARRIVAL_CHANCES.length-1,before.misses+1);
 }
 let stamp=null;
 if(s.today.correct===STAMP_GOAL&&!s.stamps.includes(date)&&s.stamps.length<PLAN_DAYS){s.stamps.push(date);const reward=STAMP_REWARDS[s.stamps.length]||0;s.drops+=reward;stamp={count:s.stamps.length,reward};}
 let justCompleted=false;
 if(s.owned.length===DUCK_TOTAL&&!s.completed){s.completed=true;s.drops+=COMPLETE_BONUS;justCompleted=true;}
 const after=progress(s,date);
 return {duck,drops:DROPS,justCompleted,rolledChance:before.chance,nextChance:after.chance,capped:after.capped,justCapped:!before.capped&&after.capped,stamp};
}
export function buyFacility(s,id){const f=FACILITIES.find(x=>x.id===id);if(!f||s.facilities.includes(id)||s.total<f.need||s.drops<f.price)return false;s.drops-=f.price;s.facilities.push(id);return true;}
export function chooseTarget(s,id){const d=SPECIALS.find(x=>x.id===id);if(!d||s.total<d.need||s.owned.includes(id))return false;s.target=id;return true;}
export function availableEvents(s){return EVENTS.filter(e=>!s.discoveries.includes(e.id)&&e.ids.every(id=>s.owned.includes(id)));}
export function discover(s,id){const e=EVENTS.find(x=>x.id===id);if(!e||s.discoveries.includes(id)||!e.ids.every(x=>s.owned.includes(x)))return false;s.discoveries.push(id);s.drops+=10;return true;}
export function isWorldUnlocked(s,id){const w=WORLDS.find(x=>x.id===id);return !!w&&s.total>=w.answers&&s.owned.length>=w.ducks;}

export function loveLevel(s,id){const n=s.snacks[id]||0;return LOVE_STEPS.filter(x=>n>=x).length;}
export function feedDuck(s,id){if(!s.owned.includes(id)||s.drops<SNACK_PRICE||loveLevel(s,id)>=LOVE_STEPS.length)return null;const before=loveLevel(s,id);s.drops-=SNACK_PRICE;s.snacks[id]=(s.snacks[id]||0)+1;const level=loveLevel(s,id);return {level,up:level>before};}
export function buyShow(s){if(s.drops<SHOW_PRICE)return false;s.drops-=SHOW_PRICE;return true;}
export function chooseMood(s,kind,id){if(!id){s.mood[kind]='';return 'on';}const m=MOODS.find(x=>x.id===id&&x.kind===kind);if(!m)return false;let r='on';if(!s.moods.includes(id)){if(s.drops<m.price)return false;s.drops-=m.price;s.moods.push(id);r='bought';}s.mood[kind]=id;return r;}
