/** 98 teacher-selected elementary types. Answers use exact rational arithmetic. */
const LABELS = [
`0~9까지 물건의 수 세기;9까지의 수 모으기;9까지의 수 가르기;합이 9 이하인 덧셈;9 이하의 수에서 뺄셈;50까지의 수 · 10개씩 묶음과 낱개;100까지의 수 · 10개씩 묶음과 낱개;100까지의 수 · 1 큰 수와 1 작은 수;100까지의 수 · 크기 비교;10이 되는 두 수 찾기;10에서 빼기;세 수의 덧셈 · 10 만들어 더하기;세 수의 뺄셈;한 자리 수 + 한 자리 수 · 합이 10 이상;십몇 - 한 자리 수 · 10을 이용해 빼기;세모·네모·동그라미 모양 세기;시계 읽기 · 몇 시, 몇 시 30분;수 배열의 규칙 찾기;한 자리 덧셈 종합 · 받아올림 섞기;한 자리 뺄셈 종합`,
`두 자리 수 + 한 자리 수;두 자리 수 + 두 자리 수;두 자리 수 - 한 자리 수;두 자리 수 - 두 자리 수;한 자리 수 × 한 자리 수;네 자리 이하 수 · 자릿값;네 자리 수 · 큰 수와 작은 수;시계 읽기 · 몇 시 몇 분;시간 · 몇 시간은 몇 분;길이 · m와 cm;뛰어 세기와 수의 규칙;표를 읽고 개수 합하기`,
`네 자리 수 + 네 자리 수 · 심화;네 자리 수 - 네 자리 수 · 심화;두 자리 수 × 두 자리 수;두 자리 수 ÷ 한 자리 수 (나머지 없음);세 자리 수 ÷ 한 자리 수 (나머지 있음);대분수를 가분수로 나타내기;가분수를 대분수로 나타내기;세 자리 수 + 세 자리 수;세 자리 수 - 세 자리 수;두 자리 수 × 한 자리 수;세 자리 수 × 한 자리 수;두 자리 수 ÷ 한 자리 수 · 나머지;전체의 분수만큼 구하기;시간 · 분과 초;길이 · cm와 mm;들이 · L와 mL;무게 · kg과 g;분모가 10인 분수를 소수로`,
`삼각형의 나머지 한 각 구하기;사각형의 나머지 한 각 구하기;네 자리 수 × 두 자리 수 · 심화;세 자리 수 ÷ 두 자리 수 (나머지 있음);분모가 같은 진분수와 대분수의 덧셈;분모가 같은 진분수와 대분수의 뺄셈;소수 세 자리 수의 덧셈 · 심화;소수 세 자리 수의 뺄셈 · 심화;세 자리 수 × 두 자리 수;두 자리 수 ÷ 두 자리 수 · 나머지 없음;소수 두 자리 수의 덧셈;소수 두 자리 수의 뺄셈;큰 수 · 만과 억의 자릿값;수 배열 · 곱셈 규칙 찾기;막대그래프 · 두 자료의 차이`,
`괄호가 있는 혼합 계산;분모가 다른 대분수의 덧셈;분모가 다른 대분수의 뺄셈;분모가 다른 대분수의 곱셈;분모가 다른 진분수의 덧셈;분모가 다른 진분수의 뺄셈;분모가 다른 진분수의 곱셈;소수 두 자리 수 × 소수 두 자리 수;소수 한 자리 수 3개의 곱셈;최대공약수;최소공배수;약수의 개수;직사각형의 넓이;삼각형의 넓이;평행사변형의 넓이;사다리꼴의 넓이;자료의 평균;기약분수로 약분하기;소수 × 자연수;수의 어림 · 반올림`,
`대분수 ÷ 자연수 × 자연수;두 자리 자연수 ÷ 두 자리 자연수;두 자리 자연수 ÷ 소수 한 자리 수;진분수 ÷ 진분수;지름이 주어진 원의 원주 구하기;비율을 백분율로 나타내기;비례식의 빈칸 구하기;주어진 비로 비례배분하기;원의 넓이;직육면체의 부피;직육면체의 겉넓이;정육면체의 부피;띠그래프 · 백분율과 자료의 수`
];
const LEGACY={'1-19':'g1_add','1-20':'g1_sub','2-2':'g2_add','2-4':'g2_sub','2-5':'g2_mul','3-8':'g3_add','3-9':'g3_sub','3-10':'g3_mul','3-4':'g3_div','4-9':'g4_mul','4-4':'g4_div','4-5':'g4_frac_add','4-6':'g4_frac_sub','5-5':'g5_frac_add','5-6':'g5_frac_sub','5-7':'g5_frac_mul','5-8':'g5_decimal_mul','6-4':'g6_frac_div','6-3':'g6_decimal_div'};
export const MATH_TYPES=Object.freeze(LABELS.flatMap((row,g)=>row.split(';').map((label,i)=>Object.freeze({id:LEGACY[`${g+1}-${i+1}`]||`g${g+1}_t${i+1}`,grade:g+1,index:i+1,label}))));
const TYPES=new Map(MATH_TYPES.map(t=>[t.id,t]));let serial=0;
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a||1;};
const F=(n,d=1)=>({numerator:n,denominator:d});
function reduce(a){if(!Number.isSafeInteger(a.numerator)||!Number.isSafeInteger(a.denominator)||a.denominator<=0)throw Error('Invalid rational');const g=gcd(a.numerator,a.denominator);return F(a.numerator/g,a.denominator/g);}
function calc(a,op,b){if(typeof a==='number')a=F(a);if(typeof b==='number')b=F(b);const n=a.numerator,d=a.denominator,m=b.numerator,e=b.denominator;return reduce(op==='+'?F(n*e+m*d,d*e):op==='-'?F(n*e-m*d,d*e):op==='*'?F(n*m,d*e):F(n*e,d*m));}
const fracText=a=>a.denominator===1?String(a.numerator):`${a.numerator}/${a.denominator}`;
function decText(a){a=reduce(a);let n=BigInt(a.numerator),d=BigInt(a.denominator),s=String(n/d),r=n%d;if(!r)return s;s+='.';for(let i=0;r&&i<12;i++){r*=10n;s+=String(r/d);r%=d;}if(r)throw Error('Nonterminating decimal');return s;}
const mixedText=a=>{return a.numerator%a.denominator===0?String(a.numerator/a.denominator):a.numerator>a.denominator?`${Math.floor(a.numerator/a.denominator)} ${a.numerator%a.denominator}/${a.denominator}`:fracText(a);};
const symbols={'+':'+','-':'−','*':'×','/':'÷'};
function token(a,kind='integer',mixed=false){if(typeof a==='number')a=F(a);if(kind==='decimal')return {type:'number',text:decText(a)};if(a.denominator===1)return {type:'number',text:String(a.numerator)};if(mixed&&a.numerator>a.denominator)return {type:'mixed',whole:Math.floor(a.numerator/a.denominator),numerator:a.numerator%a.denominator,denominator:a.denominator};return {type:'fraction',...a};}
export function generateQuestion(typeId='g3_add',rng=Math.random){
 const t=TYPES.get(typeId);if(!t)throw new RangeError(`알 수 없는 문제 유형: ${typeId}`);if(typeof rng!=='function')throw new TypeError('난수 함수 필요');
 const R=(lo,hi)=>{const x=rng();if(!Number.isFinite(x)||x<0||x>=1)throw new RangeError('난수 범위');return lo+Math.floor(x*(hi-lo+1));};
 const nonTen=(lo,hi)=>{const n=R(lo,hi);return n%10===0?n+1:n;};
 const pick=a=>a[R(0,a.length-1)], proper=(d=R(2,9))=>F(R(1,d-1),d), mixed=(d=R(2,9))=>F(R(1,4)*d+R(1,d-1),d);
 const q={id:`${typeId}-${serial++}`,typeId,grade:t.grade,inputKind:'integer',instruction:'문제를 읽고 알맞은 답을 써 보세요.',hint:'주어진 수와 구하려는 것을 확인하고 차근차근 계산해 보세요.',answerHint:'계산한 수를 써 주세요.'};
 const text=(prompt,answer,meta,hint)=>{q.prompt=prompt;q.display=[{type:'text',text:prompt}];q.answerExact=reduce(typeof answer==='number'?F(answer):answer);q.meta=meta;if(hint)q.hint=hint;};
 const expr=(a,op,b,kind='integer',mixedDisplay=false)=>{if(typeof a==='number')a=F(a);if(typeof b==='number')b=F(b);q.inputKind=kind;q.operands=[a,b];q.operation=op;q.meta={kind:'arithmetic',a,b,op};q.answerExact=calc(a,op,b);const fmt=kind==='decimal'?decText:mixedDisplay?mixedText:fracText;q.prompt=`${fmt(a)} ${symbols[op]} ${fmt(b)} = ?`;q.display=[token(a,kind,mixedDisplay),{type:'operator',text:symbols[op]},token(b,kind,mixedDisplay),{type:'operator',text:'='},{type:'number',text:'?'}];q.hint=op==='/'?'나누는 수에 어떤 수를 곱하면 처음 수가 되는지 생각해 보세요.':kind==='fraction'?(op==='*'?'분자는 분자끼리, 분모는 분모끼리 곱해요. 대분수는 가분수로 바꾸세요.':'분모를 같게 맞춘 다음 분자끼리 계산해요. 대분수는 가분수로 바꿔도 좋아요.'):'자릿값을 맞추고 한 자리씩 계산해 보세요.';};
 const pair=(prompt,parts,kind,meta,hint)=>{q.prompt=prompt;q.display=[{type:'text',text:prompt}];q.answerParts=parts;q.inputKind=kind;q.meta=meta;q.hint=hint||'문제에서 요구한 순서대로 두 수를 써 주세요.';};
 const division=(digits,divDigits,remainder)=>{const d=R(divDigits===1?2:10,divDigits===1?9:49),lo=10**(digits-1),hi=10**digits-1;const k=R(Math.ceil(lo/d),Math.floor((hi-(remainder?d-1:0))/d)),r=remainder?R(1,d-1):0,n=d*k+r;if(remainder)pair(`${n} ÷ ${d}의 몫과 나머지는?`,[k,r],'remainder',{kind:'division',n,d},'나누는 수 × 몫 + 나머지 = 나누어지는 수예요. 나머지는 나누는 수보다 작아요.');else expr(n,'/',d);};
 const conversion=(name,unit,bigUnit,factor,max=9)=>{const whole=R(1,max),rest=R(1,factor-1);text(`${whole}${bigUnit} ${rest}${unit}는 모두 몇 ${unit}인가요?`,whole*factor+rest,{kind:'units',whole,rest,factor},`1${bigUnit} = ${factor}${unit}예요. 큰 단위를 바꾸고 나머지를 더하세요.`);q.unit=unit;};
 const clock=half=>{const hour=R(1,12),minute=half?pick([0,30]):R(0,59);pair('시계를 보고 몇 시 몇 분인지 써 보세요.',[hour,minute],'time',{kind:'clock',hour,minute},'짧은 바늘은 시, 긴 바늘은 분이에요. 시계의 작은 눈금 한 칸은 1분이에요.');q.visual={type:'clock',hour,minute};};
 const order=(a,b)=>a.numerator*b.denominator>=b.numerator*a.denominator?[a,b]:[b,a];
 const g=t.grade,i=t.index;
 if(g===1){
  if(i===1){const n=R(0,9);text('오리는 모두 몇 마리인가요?',n,{kind:'count',items:Array(n).fill('duck')},'한 마리씩 손으로 짚어 가며 세어 보세요. 하나도 없으면 0이에요.');q.visual={type:'objects',items:q.meta.items};q.unit='마리';}
  else if(i===2||i===4){const a=R(0,8),b=R(0,9-a);expr(a,'+',b);if(i===2){q.prompt=`${a}와 ${b}를 모으면 얼마인가요?`;q.display=[{type:'text',text:q.prompt}];}}
  else if(i===3){const n=R(2,9),a=R(1,n-1);text(`${n}을 ${a}와 어떤 수로 가를 수 있나요?`,n-a,{kind:'missing',total:n,known:a},'전체 수에서 알고 있는 부분을 빼 보세요.');}
  else if(i===5){const n=R(1,9);expr(n,'-',R(0,n));}
  else if(i===6||i===7){const n=R(10,i===6?50:100),bundles=Math.floor(n/10),ones=n%10;text('10개씩 묶음과 낱개를 보고 전체 수를 써 보세요.',n,{kind:'bundles',bundles,ones},'묶음 하나는 10개예요. 묶음 수 × 10에 낱개 수를 더해요.');q.visual={type:'bundles',bundles,ones};}
  else if(i===8){const n=R(1,99),delta=pick([-1,1]);text(`${n}보다 1 ${delta===1?'큰':'작은'} 수는?`,n+delta,{kind:'step',n,delta},'1 큰 수는 하나 더하고, 1 작은 수는 하나 빼요.');}
  else if(i===9){const a=R(0,100),b=R(0,100);q.inputKind='comparison';q.answer=a>b?'>':a<b?'<':'=';q.prompt=`${a} □ ${b}  (□에 >, <, = 중 하나)`;q.display=[{type:'text',text:q.prompt}];q.meta={kind:'compare',a,b};q.hint='십의 자리를 먼저 비교하고, 같으면 일의 자리를 비교해요.';}
  else if(i===10){const n=R(1,9);text(`${n} + □ = 10. □ 안의 수는?`,10-n,{kind:'missing',total:10,known:n},'10을 만드는 두 수를 떠올려 보세요.');}
  else if(i===11)expr(10,'-',R(1,9));
  else if(i===12){const a=R(1,9),b=10-a,c=R(1,9);text(`${a} + ${b} + ${c} = ?`,10+c,{kind:'three',values:[a,b,c],ops:['+','+']},'앞의 두 수를 먼저 더해 10을 만들고 나머지 수를 더해요.');}
  else if(i===13){const n=R(3,9),a=R(1,n-1),b=R(0,n-a);text(`${n} − ${a} − ${b} = ?`,n-a-b,{kind:'three',values:[n,a,b],ops:['-','-']},'왼쪽부터 순서대로 두 번 빼 보세요.');}
  else if(i===14){const a=R(1,9);expr(a,'+',R(10-a,9));}
  else if(i===15){const n=R(11,18);expr(n,'-',R(n-9,9));q.hint='십몇을 10과 나머지로 나누어 생각하거나, 먼저 10까지 빼 보세요.';}
  else if(i===16){const shapes=['triangle','square','circle'],items=Array.from({length:R(5,12)},()=>pick(shapes)),target=pick(shapes),names={triangle:'세모',square:'네모',circle:'동그라미'};text(`그림에서 ${names[target]}는 모두 몇 개인가요?`,items.filter(x=>x===target).length,{kind:'shapeCount',items,target},'묻는 모양만 골라 하나씩 세어 보세요.');q.visual={type:'shapes',items,target};q.unit='개';}
  else if(i===17)clock(true);
  else if(i===18){const start=R(0,4),step=R(1,3),values=Array.from({length:4},(_,j)=>start+j*step);text(`${values.join(', ')}, □. 같은 규칙으로 이어질 수는?`,start+4*step,{kind:'sequence',start,step,count:4,operation:'+'},'이웃한 두 수의 차이를 구해 다음 수에도 똑같이 더해요.');}
  else if(i===19)expr(R(0,9),'+',R(0,9));
  else {const n=R(1,9);expr(n,'-',R(0,n));}
 }else if(g===2){
  if(i===1)expr(R(10,89),'+',R(1,9));else if(i===2)expr(R(10,99),'+',R(10,99));
  else if(i===3)expr(R(10,99),'-',R(1,9));else if(i===4){const a=R(10,99);expr(a,'-',R(10,a));}
  else if(i===5)expr(R(1,9),'*',R(1,9));
  else if(i===6){const n=R(1000,9999),place=pick([1,10,100,1000]),names={1:'일',10:'십',100:'백',1000:'천'};text(`${n}에서 ${names[place]}의 자리 숫자가 나타내는 값은?`,Math.floor(n/place)%10*place,{kind:'placeValue',n,place},'해당 자리 숫자에 그 자리의 단위 값을 곱해요.');}
  else if(i===7){const a=R(1000,9999),b=R(1000,9999),large=R(0,1);text(`${a}와 ${b} 중 ${large?'큰':'작은'} 수는?`,large?Math.max(a,b):Math.min(a,b),{kind:'extreme',values:[a,b],large},'천의 자리부터 차례로 비교해요.');}
  else if(i===8)clock(false);
  else if(i===9){const hours=R(1,12);text(`${hours}시간은 몇 분인가요?`,hours*60,{kind:'units',whole:hours,rest:0,factor:60},'1시간은 60분이에요. 시간 수에 60을 곱해요.');q.unit='분';}
  else if(i===10)conversion('길이','cm','m',100);
  else if(i===11){const start=R(10,99),step=pick([2,5,10,100]);text(`${[0,1,2,3].map(j=>start+j*step).join(', ')}, □. 다음 수는?`,start+4*step,{kind:'sequence',start,step,count:4,operation:'+'},'몇씩 커지는지 찾고 마지막 수에도 똑같이 더해요.');}
  else {const values=[R(3,30),R(3,30),R(3,30)];text('표에 있는 물건은 모두 몇 개인가요?',values.reduce((a,b)=>a+b),{kind:'sum',values},'각 줄에 있는 개수를 모두 더해요.');q.visual={type:'table',headers:['물건','개수'],rows:['공','튜브','물총'].map((x,j)=>[x,values[j]])};q.unit='개';}
 }else if(g===3){
  if(i===1)expr(R(1000,9999),'+',R(1000,9999));else if(i===2){const a=R(1000,9999);expr(a,'-',R(1000,a));}else if(i===3)expr(R(10,99),'*',R(10,99));
  else if(i===4)division(2,1,false);else if(i===5)division(3,1,true);
  else if(i===6||i===7){const a=mixed();q.inputKind='fraction';q.requiredForm=i===6?'improper':'mixed';text(`${i===6?mixedText(a):fracText(a)}를 ${i===6?'가분수':'대분수'}로 나타내세요.`,a,{kind:'conversion',value:a,form:q.requiredForm},i===6?'자연수 × 분모 + 분자가 새 분자예요. 분모는 그대로 두세요.':'분자를 분모로 나눈 몫이 자연수, 나머지가 분자가 돼요.');q.display=[token(a,'fraction',i===6),{type:'text',text:` → ${i===6?'가분수':'대분수'}`}];}
  else if(i===8)expr(R(100,999),'+',R(100,999));else if(i===9){const a=R(100,999);expr(a,'-',R(100,a));}
  else if(i===10)expr(R(10,99),'*',R(2,9));else if(i===11)expr(R(100,999),'*',R(2,9));else if(i===12)division(2,1,true);
  else if(i===13){const d=R(2,9),n=R(1,d-1),whole=d*R(2,12);text(`${whole}개의 ${n}/${d}은 몇 개인가요?`,whole/d*n,{kind:'portion',whole,n,d},'전체를 분모만큼 똑같이 나눈 다음 분자만큼 모아요.');q.unit='개';}
  else if(i===14)conversion('시간','초','분',60);else if(i===15)conversion('길이','mm','cm',10,30);else if(i===16)conversion('들이','mL','L',1000);else if(i===17)conversion('무게','g','kg',1000);
  else {const n=R(1,9);q.inputKind='decimal';q.requiredForm='decimal';text(`${n}/10을 소수로 나타내세요.`,F(n,10),{kind:'conversion',value:F(n,10),form:'decimal'},'10분의 1은 0.1이에요. 분자를 소수 첫째 자리에 써요.');q.display=[token(F(n,10),'fraction'),{type:'text',text:' → 소수'}];}
 }else if(g===4){
  if(i===1){const a=R(2,12)*5,b=R(2,Math.floor((170-a)/5))*5;const angles=[a,b];text(`삼각형의 두 각이 ${a}°, ${b}°일 때 나머지 한 각은 몇 도인가요?`,180-a-b,{kind:'angles',sides:3,angles},'삼각형의 세 각의 크기를 더하면 180°예요.');q.unit='도';}
  else if(i===2){const angles=[R(7,11)*10,R(7,11)*10,R(7,11)*10];text(`사각형의 세 각이 ${angles.map(x=>x+'°').join(', ')}일 때 나머지 한 각은 몇 도인가요?`,360-angles.reduce((a,b)=>a+b),{kind:'angles',sides:4,angles},'사각형의 네 각의 크기를 더하면 360°예요.');q.unit='도';}
  else if(i===3)expr(R(1000,9999),'*',R(10,99));else if(i===4)division(3,2,true);
  else if(i===5||i===6){const d=R(2,9);let a=R(0,1)?mixed(d):proper(d),b=R(0,1)?mixed(d):proper(d);if(i===6)[a,b]=order(a,b);expr(a,i===5?'+':'-',b,'fraction',true);}
  else if([7,8,11,12].includes(i)){const d=i<9?1000:100;let a=F(nonTen(1,d*9-1),d),b=F(nonTen(1,d*9-1),d);if(i===8||i===12)[a,b]=order(a,b);expr(a,(i===8||i===12)?'-':'+',b,'decimal');}
  else if(i===9)expr(R(100,999),'*',R(10,99));else if(i===10)division(2,2,false);
  else if(i===13){const a=R(1,9999),b=R(1,9999),unit=pick(['만','억']);text(`${a}억 ${b}만에서 ${unit}의 자리 숫자가 나타내는 값은?`,unit==='만'?b%10*10000:a%10*100000000,{kind:'largePlace',a,b,unit},'만의 자리 하나는 10000, 억의 자리 하나는 100000000이에요.');}
  else if(i===14){const start=R(1,9),step=R(2,4);text(`${[0,1,2,3].map(j=>start*step**j).join(', ')}, □. 다음 수는?`,start*step**4,{kind:'sequence',start,step,count:4,operation:'*'},'앞의 수에 몇을 곱하면 다음 수가 되는지 살펴보세요.');}
  else {const values=[R(5,40)*5,R(5,40)*5];text('막대그래프에서 두 반의 개수 차이는 얼마인가요?',Math.abs(values[0]-values[1]),{kind:'difference',values},'더 큰 수에서 더 작은 수를 빼요.');q.visual={type:'bar',labels:['가 반','나 반'],values};q.unit='개';}
 }else if(g===5){
  if(i===1){const a=R(2,20),b=R(2,20),c=R(2,9);text(`(${a} + ${b}) × ${c} = ?`,(a+b)*c,{kind:'brackets',a,b,c},'괄호 안의 덧셈을 먼저 하고 곱셈을 해요.');}
  else if(i>=2&&i<=7){const pairs=[[2,3],[3,4],[4,6],[5,8],[6,9],[8,12]],ds=pick(pairs),isMixed=i<=4;let a=(isMixed?mixed:proper)(ds[0]),b=(isMixed?mixed:proper)(ds[1]);const op=[2,5].includes(i)?'+':[3,6].includes(i)?'-':'*';if(op==='-')[a,b]=order(a,b);expr(a,op,b,'fraction',isMixed);}
  else if(i===8)expr(F(nonTen(11,299),100),'*',F(nonTen(11,299),100),'decimal');
  else if(i===9){const values=[nonTen(1,29),nonTen(1,29),nonTen(1,29)];q.inputKind='decimal';text(`${values.map(x=>decText(F(x,10))).join(' × ')} = ?`,F(values.reduce((a,b)=>a*b),1000),{kind:'decimalTriple',values},'자연수처럼 곱한 뒤 소수 자릿수를 모두 합해 소수점을 찍어요.');}
  else if(i===10||i===11){const a=R(2,60),b=R(2,60);text(`${a}와 ${b}의 ${i===10?'최대공약수':'최소공배수'}는?`,i===10?gcd(a,b):a*b/gcd(a,b),{kind:i===10?'gcd':'lcm',a,b},i===10?'두 수를 모두 나누어떨어지게 하는 가장 큰 수를 찾아요.':'두 수의 배수에 공통으로 나타나는 가장 작은 수를 찾아요.');}
  else if(i===12){const n=R(2,100);text(`${n}의 약수는 모두 몇 개인가요?`,Array.from({length:n},(_,j)=>j+1).filter(x=>n%x===0).length,{kind:'divisorCount',n},'1부터 차례로 나누어떨어지는 수를 찾거나 곱해서 원래 수가 되는 짝을 찾아요.');q.unit='개';}
  else if([13,14,15,16].includes(i)){const a=R(2,18),b=R(2,18),height=R(2,12)*2;const kind={13:'rectangle',14:'triangle',15:'parallelogram',16:'trapezoid'}[i],prompt=i===13?`가로 ${a}cm, 세로 ${b}cm인 직사각형의 넓이는?`:i===16?`윗변 ${a}cm, 아랫변 ${b}cm, 높이 ${height}cm인 사다리꼴의 넓이는?`:`밑변 ${a}cm, 높이 ${height}cm인 ${i===14?'삼각형':'평행사변형'}의 넓이는?`;text(prompt,i===13?a*b:i===14?a*height/2:i===15?a*height:(a+b)*height/2,{kind,a,b,height},i===13?'가로 × 세로로 구해요.':i===14?'밑변 × 높이 ÷ 2로 구해요.':i===15?'밑변 × 높이로 구해요.':'(윗변 + 아랫변) × 높이 ÷ 2로 구해요.');q.unit='cm²';}
  else if(i===17){const values=Array.from({length:4},()=>R(5,40));q.inputKind='decimal';text(`${values.join(', ')}의 평균은?`,F(values.reduce((a,b)=>a+b),4),{kind:'average',values},'자료의 값을 모두 더한 뒤 자료의 수로 나누어요.');}
  else if(i===18){const d=R(2,12),n=R(1,d-1),k=R(2,6),a=F(n*k,d*k);q.inputKind='fraction';q.requiredForm='fraction';q.requireReduced=true;text(`${fracText(a)}를 기약분수로 약분하세요.`,a,{kind:'conversion',value:a,form:'reduced'},'분자와 분모를 최대공약수로 나누어요.');q.display=[token(a,'fraction'),{type:'text',text:' → 기약분수'}];}
  else if(i===19)expr(F(nonTen(1,999),100),'*',R(2,9),'decimal');
  else {const n=R(100,99999),place=pick([10,100,1000]);text(`${n}을 반올림하여 ${place===10?'십':place===100?'백':'천'}의 자리까지 나타내세요.`,Math.floor((n+place/2)/place)*place,{kind:'round',n,place},'남길 자리의 바로 아래 숫자가 5 이상이면 1을 올리고, 4 이하이면 버려요.');}
 }else{
  if(i===1){const a=mixed(),b=R(2,9),c=R(2,9);q.inputKind='fraction';text(`${mixedText(a)} ÷ ${b} × ${c} = ?`,calc(calc(a,'/',b),'*',c),{kind:'fractionChain',a,b,c},'대분수를 가분수로 바꾸고 왼쪽부터 나눗셈, 곱셈 순서로 계산해요.');q.display=[token(a,'fraction',true),{type:'operator',text:'÷'},token(b),{type:'operator',text:'×'},token(c),{type:'operator',text:'='},{type:'number',text:'?'}];}
  else if(i===2)expr(R(10,99),'/',pick([10,16,20,25,32,40,50,64,80]),'decimal');
  else if(i===3)expr(R(10,99),'/',F(pick([2,4,5,8,16,25,32,64]),10),'decimal');
  else if(i===4)expr(proper(),'/',proper(),'fraction');
  else if(i===5){const diameter=R(2,40);q.inputKind='decimal';text(`지름이 ${diameter}cm인 원의 원주는? (원주율 3.14)`,F(diameter*314,100),{kind:'circumference',diameter,pi:F(314,100)},'원주 = 지름 × 원주율이에요. 3.14를 사용하세요.');q.unit='cm';}
  else if(i===6){const base=pick([20,25,40,50,80,100]),part=R(1,base);q.inputKind='decimal';text(`기준량 ${base}, 비교하는 양 ${part}일 때 비율을 백분율로 나타내세요.`,F(part*100,base),{kind:'percent',base,part},'비교하는 양 ÷ 기준량 × 100을 계산해요.');q.unit='%';}
  else if(i===7){const a=R(1,12),b=R(2,12),k=R(2,9);text(`${a} : ${b} = □ : ${b*k}. □ 안의 수는?`,a*k,{kind:'proportion',a,b,c:b*k},'두 비에서 같은 자리에 있는 수가 몇 배가 되었는지 살펴보세요.');}
  else if(i===8){const a=R(1,9),b=R(1,9),k=R(2,20),total=(a+b)*k;pair(`${total}을 ${a} : ${b}로 비례배분한 두 수를 순서대로 쓰세요.`,[a*k,b*k],'pair',{kind:'distribution',total,a,b},'전체를 비의 두 수의 합으로 나눈 다음 각각의 비에 곱해요.');}
  else if(i===9){const radius=R(2,20);q.inputKind='decimal';text(`반지름이 ${radius}cm인 원의 넓이는? (원주율 3.14)`,F(radius*radius*314,100),{kind:'circleArea',radius,pi:F(314,100)},'원의 넓이 = 반지름 × 반지름 × 원주율이에요.');q.unit='cm²';}
  else if(i===10||i===11){const a=R(2,15),b=R(2,15),c=R(2,15);text(`가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 ${i===10?'부피':'겉넓이'}는?`,i===10?a*b*c:2*(a*b+a*c+b*c),{kind:i===10?'volume':'surface',a,b,c},i===10?'가로 × 세로 × 높이로 구해요.':'서로 다른 세 면의 넓이를 더한 뒤 2를 곱해요.');q.unit=i===10?'cm³':'cm²';}
  else if(i===12){const a=R(2,15);text(`한 모서리 길이가 ${a}cm인 정육면체의 부피는?`,a*a*a,{kind:'cube',a},'한 모서리 길이를 세 번 곱해요.');q.unit='cm³';}
  else {const p=R(1,9)*10,total=R(2,20)*10; text(`전체 ${total}명 중 띠그래프에서 수영을 좋아하는 학생은 몇 명인가요?`,total*p/100,{kind:'percentCount',total,percent:p},'전체 수 × 백분율 ÷ 100으로 구해요.');q.visual={type:'strip',segments:[{label:'수영',value:p},{label:'기타',value:100-p}],total};q.unit='명';}
 }
 if(q.answerParts){q.answer=q.inputKind==='time'?`${q.answerParts[0]}:${String(q.answerParts[1]).padStart(2,'0')}`:q.answerParts.join(', ');q.answerHint=q.inputKind==='time'?'시:분 (예: 3:30 또는 3시 30분)':q.inputKind==='remainder'?'몫, 나머지 (예: 12, 3 또는 12 나머지 3)':'첫째 수, 둘째 수 (예: 12, 18)';}
 else if(q.inputKind==='comparison'){q.answerHint='>, <, = 중 하나를 써 주세요.';}
 else{q.answerExact=reduce(q.answerExact);q.answer=q.inputKind==='decimal'?decText(q.answerExact):q.requiredForm==='mixed'?mixedText(q.answerExact):fracText(q.answerExact);if(q.inputKind==='fraction')q.answerHint=q.requiredForm==='improper'?'가분수로 입력 (예: 7/3)':q.requiredForm==='mixed'?'대분수로 입력 (예: 2 1/3)':'분수 3/4, 대분수 1 1/2, 자연수 2';else if(q.inputKind==='decimal')q.answerHint='소수점도 입력할 수 있어요 (예: 0.25)';if(q.unit)q.answerHint+=` · 단위 ${q.unit}는 생략해도 돼요`;}
 q.explanation=`${q.hint} 정답은 ${q.answer}${q.unit||''}입니다.`;
 return q;
}
const bgcd=(a,b)=>{if(a<0n)a=-a;while(b)[a,b]=[b,a%b];return a||1n;};
const norm=s=>String(s).normalize('NFKC').replace(/[−﹣]/g,'-').replace(/[⁄∕]/g,'/').trim();
function parse(input){
 if(!['string','number','bigint'].includes(typeof input))return null;
 const s=norm(input);if(!s||s.length>100)return null;
 let m=s.match(/^([+-]?\d{1,18})\s+(\d{1,18})\s*\/\s*(\d{1,18})$/);
 if(m){const w=BigInt(m[1]),n=BigInt(m[2]),d=BigInt(m[3]);if(d<=0n)return null;return {n:(m[1].startsWith('-')?-1n:1n)*((w<0n?-w:w)*d+n),d,kind:'mixed',part:n,whole:w,reduced:bgcd(n,d)===1n};}
 m=s.match(/^([+-]?\d{1,18})\s*\/\s*(\d{1,18})$/);
 if(m){const n=BigInt(m[1]),d=BigInt(m[2]);return d>0n?{n,d,kind:'fraction',part:n,reduced:bgcd(n,d)===1n}:null;}
 // Thousands separators are allowed only as complete groups of three.
 const clean=/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)?s.replaceAll(',',''):s;
 m=clean.match(/^([+-]?)(?:(\d{1,18})(?:\.(\d{0,18}))?|\.(\d{1,18}))$/);
 if(!m)return null;const digits=m[3]??m[4]??'',d=10n**BigInt(digits.length),n=BigInt(m[2]||0)*d+BigInt(digits||0);
 return {n:m[1]==='-'?-n:n,d,kind:clean.includes('.')?'decimal':'integer',reduced:true};
}
function withoutUnit(q,input){if(!['string','number','bigint'].includes(typeof input))return null;let s=norm(input);if(q?.unit){const unit=norm(q.unit),escaped=unit.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');s=s.replace(new RegExp(`\\s*${escaped}$`,'i'),'').trim();if(q.unit==='도')s=s.replace(/°$/,'').trim();}return s;}
function partsInput(q,input){if(!['string','number','bigint'].includes(typeof input))return null;const s=norm(input);if(s.length>100)return null;let m;
 if(q.inputKind==='time'){m=s.match(/^(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?$/)||s.match(/^(\d{1,2})\s*[:,]\s*(\d{1,2})$/);if(!m)return null;const a=Number(m[1]),b=Number(m[2]||0);return a>=1&&a<=12&&b>=0&&b<60?[a,b]:null;}
 if(q.inputKind==='remainder')m=s.match(/^(?:몫\s*)?(\d{1,9})\s*(?:,|나머지)\s*(\d{1,9})$/);
 else m=s.match(/^(\d{1,9})\s*,\s*(\d{1,9})$/);
 return m?[Number(m[1]),Number(m[2])]:null;
}
export function formatAnswer(q,options={}){
 if(!q)return '';if(q.answerParts)return q.inputKind==='time'?`${q.answerParts[0]}:${String(q.answerParts[1]).padStart(2,'0')}`:q.answerParts.join(', ');
 if(q.inputKind==='fraction'&&q.answerExact&&q.requiredForm!=='improper'&&(q.requiredForm==='mixed'||options.mixed))return mixedText(reduce(q.answerExact));
 return typeof q.answer==='string'||typeof q.answer==='number'?String(q.answer):'';
}
export function gradeAnswer(q,input,options={}){
 const fail=reason=>({correct:false,reason});if(!q)return fail('문제를 먼저 골라 주세요.');
 if(q.inputKind==='comparison'){const s=norm(input);return s===q.answer?{correct:true,reason:''}:fail(['>','<','='].includes(s)?'두 수의 크기를 다시 비교해 보세요.':'>, <, = 중 하나를 써 주세요.');}
 if(q.answerParts){const p=partsInput(q,input);if(!p)return fail(q.answerHint||'두 답을 순서대로 써 주세요.');return p.every((v,i)=>v===q.answerParts[i])?{correct:true,reason:''}:fail(q.inputKind==='remainder'?'몫과 나머지를 모두 확인해 보세요.':q.inputKind==='time'?'시와 분을 모두 확인해 보세요.':'문제에서 요구한 순서와 두 수를 확인해 보세요.');}
 const s=withoutUnit(q,input),actual=parse(s),expected=parse(formatAnswer(q));
 if(!actual)return fail('답의 숫자와 입력 예시를 확인해 주세요.');
 if(!expected||actual.n*expected.d!==expected.n*actual.d)return fail('힌트를 보고 천천히 다시 계산해 보세요.');
 const whole=expected.n%expected.d===0n;
 if(!whole){
  if(q.requiredForm==='decimal'&&actual.kind!=='decimal')return fail('값은 맞아요! 이 문제는 소수로 나타내 주세요.');
  if(q.inputKind==='fraction'){
   if(q.requiredForm==='improper'&&(actual.kind!=='fraction'||actual.n<actual.d))return fail('값은 맞아요! 이 문제는 가분수로 나타내 주세요.');
   const needMixed=q.requiredForm==='mixed'||(!q.requiredForm&&options.mixed&&expected.n>expected.d);
   if(needMixed&&(actual.kind!=='mixed'||actual.whole<1n||actual.part<=0n||actual.part>=actual.d))return fail('값은 맞아요! 자연수와 진분수가 있는 대분수로 써 주세요. 예: 1 1/2');
   if(q.requiredForm==='fraction'&&!['fraction','mixed'].includes(actual.kind))return fail('값은 맞아요! 분수로 나타내 주세요.');
   if((options.reduced||q.requireReduced)&&(!['fraction','mixed'].includes(actual.kind)||!actual.reduced))return fail('값은 맞아요! 분자와 분모를 더 이상 약분할 수 없는 기약분수로 써 주세요.');
  }
 }
 return {correct:true,reason:''};
}
export function checkAnswer(q,input,options={}){return gradeAnswer(q,input,options).correct;}
