// 추가 오리 10종(34~43)과 추가 배경 3곳. 모델 파일 없이 기본 오리에 색과 장식을 입혀 만든다.
const T=window.THREE,TAU=Math.PI*2;
const M=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.45,...o});
const G={s:(r,a=18,b=12)=>new T.SphereGeometry(r,a,b),c:(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n),k:(r,h,n=20)=>new T.ConeGeometry(r,h,n),t:(r,w,arc=TAU)=>new T.TorusGeometry(r,w,8,32,arc),b:(x,y,z)=>new T.BoxGeometry(x,y,z)};
const MATS={};const m=(c,o)=>MATS[c+JSON.stringify(o||0)]??=M(c,o);
const HEAD=1.93; // 머리 꼭대기 높이
// [도형, 색, 위치, 회전, 크기]
const flower=(x,y,z,c,s=1)=>[...Array.from({length:5},(_,i)=>[G.s(.085*s),c,[x+Math.cos(i/5*TAU)*.1*s,y+Math.sin(i/5*TAU)*.1*s,z],null,[1,1,.5]]),[G.s(.06*s),'#ffd75e',[x,y,z+.03]]];
const LOOKS={
 34:{body:'#fff3e2',wing:'#d8342f',parts:()=>[[G.c(.5,.52,.17),'#ffffff',[0,HEAD-.08,.25]],[G.k(.45,.8),'#d8342f',[0,HEAD+.36,.2],[-.18,0,.12]],[G.s(.14),'#ffffff',[-.06,HEAD+.8,.12]],[G.s(.3),'#ffffff',[0,.95,.8],null,[1.1,.75,.55]]]},
 35:{body:'#ffffff',wing:'#dcecf7',parts:()=>[[G.t(.56,.11),'#3f8fd2',[0,1.03,.35],[Math.PI/2,0,0]],[G.b(.2,.5,.1),'#3f8fd2',[.3,.76,.84],[-.25,0,.12]],[G.c(.42,.42,.06),'#2d3440',[0,HEAD-.02,.25]],[G.c(.27,.29,.45),'#2d3440',[0,HEAD+.22,.25]],[G.c(.3,.3,.09),'#d8483f',[0,HEAD+.07,.25]]]},
 36:{body:'#ffc4d8',wing:'#ff9dbf',parts:()=>[...flower(-.34,HEAD-.08,.66,'#fff0f6',1.5),...flower(0,HEAD+.06,.62,'#ff86b2',1.7),...flower(.34,HEAD-.08,.66,'#fff0f6',1.5),...flower(-.88,.8,.1,'#fff0f6',1.2)]},
 37:{body:'#ffc928',wing:'#bfe8ff',parts:()=>[...[-.75,-.35].map(z=>[G.t(z<-.5?.72:.86,.075),'#33291f',[0,.72,z],null,[1,.78,1]]),...[-1,1].flatMap(s=>[[G.c(.025,.025,.42,8),'#33291f',[s*.2,HEAD+.15,.3],[0,0,-s*.35]],[G.s(.085),'#33291f',[s*.28,HEAD+.36,.3]],[G.s(.34),'#d9f3ff',[s*.48,1.45,-.62],[0,0,-s*.6],[.6,1.1,.16]]])]},
 38:{body:'#fff0cf',wing:'#ffffff',parts:()=>[[G.c(.42,.4,.32),'#ffffff',[0,HEAD+.05,.25]],...[[-.24,.1],[.24,.1],[0,.42],[0,.08],[-.05,-.05]].map(([x,z])=>[G.s(.28),'#ffffff',[x,HEAD+.33,z+.08]]),[G.b(.32,.13,.08),'#e2483d',[0,.98,.93]],[G.c(.035,.035,.55,8),'#9b6a3d',[.98,.85,.1],[.5,0,0]],[G.s(.13),'#9b6a3d',[.98,1.1,.24],null,[.5,1,1]]]},
 39:{body:'#69c26a',wing:'#4a9f58',parts:()=>[...[[1.98,.05,.2],[1.75,-.2,.21],[1.4,-.32,.2],[1.18,-.6,.24],[1.12,-.95,.2]].map(([y,z,r],i)=>[G.k(r,.38,4),'#ff9b45',[0,y+.06,z],[-.35-i*.08,0,0],[.5,1,1]]),[G.k(.22,.6),'#69c26a',[0,.95,-1.42],[-1.1,0,0]],...[-1,1].map(s=>[G.s(.09),'#d6f0a5',[s*.75,.9,.35]])]},
 40:{body:'#ffd9ec',wing:'#a98bea',parts:()=>[[G.k(.36,.82),'#5fb7ee',[0,HEAD+.33,.22]],...[0,.2,.4].map((y,i)=>[G.t(.31-i*.085,.035),'#ffe066',[0,HEAD+.03+y,.22],[Math.PI/2,0,0]]),[G.s(.13),'#ff6f91',[0,HEAD+.78,.22]],[G.t(.6,.05),'#ff6f91',[0,1.02,.35],[Math.PI/2,0,0]],[G.b(.34,.3,.34),'#6fd3a4',[0,1.22,-.75]],[G.b(.36,.31,.08),'#fff2a8',[0,1.22,-.75]],[G.b(.08,.31,.36),'#fff2a8',[0,1.22,-.75]]]},
 41:{body:'#ffffff',wing:'#e6d8ff',parts:()=>[[G.k(.12,.7,12),'#ffd257',[0,HEAD+.25,.52],[.35,0,0]],...['#ff8fa8','#ffbe6b','#fff07a','#8fe0a0','#85c7ff','#c39bff'].map((c,i)=>[G.s(.2),c,[0,2.02-i*.17-(i>3?.04:0),.05-Math.sin(i*.45)*.32-(i>3?(i-3)*.12:0)]]),...['#ff8fa8','#85c7ff','#c39bff'].map((c,i)=>[G.s(.16),c,[(i-1)*.14,.98+i%2*.12,-1.35],null,[.7,.8,1.5]])]},
 42:{body:'#5a5fd6',wing:'#ff5fa2',parts:()=>[[G.t(.6,.06,Math.PI),'#22253a',[0,1.5,.28]],...[-1,1].flatMap(s=>[[G.c(.25,.25,.18),'#ff5fa2',[s*.62,1.45,.28],[0,0,Math.PI/2]],[G.c(.16,.16,.2),'#59f0e0',[s*.63,1.45,.28],[0,0,Math.PI/2]]]),...[-1,1].map(s=>[G.b(.42,.26,.08),'#1b1d2b',[s*.38,1.5,.88],[0,s*.55,0]]),[G.b(.5,.05,.06),'#1b1d2b',[0,1.56,.99]]]},
 43:{body:'#ffd23b',wing:'#fff3b8',shine:true,parts:()=>[[G.t(.38,.055),'#fff0a0',[0,HEAD+.42,.25],[Math.PI/2-.15,0,0]],...[-1,1].flatMap(s=>[0,1,2].map(i=>[G.s(.38-i*.06),'#ffffff',[s*(.8+i*.2),1.05+i*.2,-.4-i*.07],[0,0,-s*(.6+i*.15)],[.38,1.1,.2]])),...[0,1,2,3,4].map(i=>[G.s(.075),'#ffffff',[Math.sin((i-2)*.42)*.58,1.02,.35+Math.cos((i-2)*.42)*.6]])]}
};
function merge(list){const by=new Map();for(const [g,c,p,r,s] of list){const o=new T.Object3D();o.position.set(...p);if(r)o.rotation.set(...r);if(s)o.scale.set(...s);o.updateMatrix();const n=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(o.matrix);if(!by.has(c))by.set(c,[]);by.get(c).push(n);}
 return [...by].map(([c,gs])=>{const g=new T.BufferGeometry();for(const k of ['position','normal']){const a=new Float32Array(gs.reduce((n,x)=>n+x.attributes[k].array.length,0));let i=0;for(const x of gs){a.set(x.attributes[k].array,i);i+=x.attributes[k].array.length;}g.setAttribute(k,new T.BufferAttribute(a,3));}return new T.Mesh(g,m(c));});}
export const isNewDuck=id=>!!LOOKS[id];
export function makeDuck(base,id){const l=LOOKS[id],root=base.clone(true);root.traverse(o=>{if(!o.isMesh)return;if(o.name==='Body'||o.name.startsWith('Wing')){o.material=o.material.clone();o.material.color.set(o.name==='Body'?l.body:l.wing);if(l.shine){o.material.metalness=.35;o.material.roughness=.2;}}});for(const x of merge(l.parts()))root.add(x);return root;}

export const NEW_THEMES={
 blossom:{bg:'#fbd9e6',fog:'#fde4ec',hemi:'#fff0f6',ground:'#c9b58f',hi:1.65,sun:'#ffe9d6',si:2.8,fill:.8,ex:1.04,tile:'#ffeef0',lip:'#e8c9b4',edge:'#c9808f',deep:'#2f9fc0',shallow:'#a9ecdf',land:'#b9cf97'},
 snow:{bg:'#bcd6ee',fog:'#d8e8f6',hemi:'#eaf4ff',ground:'#b9cbe0',hi:1.6,sun:'#fff4e2',si:2.5,fill:.9,ex:1,tile:'#eef6ff',lip:'#ffffff',edge:'#8a5f45',deep:'#1f7fb5',shallow:'#b5f0fb',land:'#f4f9ff'},
 space:{bg:'#120f33',fog:'#1b1645',hemi:'#a9a4ff',ground:'#3b2f66',hi:1.15,sun:'#e2dcff',si:1.7,fill:1.1,ex:1.12,tile:'#6a62a8',lip:'#a99cf0',edge:'#4fe3e0',deep:'#0c4f9e',shallow:'#3fe0dc',land:null}
};
const SPOTS=[[-11.8,-7.8],[11.6,-8.3],[12.4,8.4],[-12.3,-1.8],[-5,8.6],[12.6,2.6],[5.6,-8.8]];
export function buildTheme(env,id){
 const th=NEW_THEMES[id],add=(list,x=0,y=0,z=0,s=1)=>{for(const o of merge(list)){o.position.set(x,y,z);o.scale.setScalar(s);o.castShadow=true;o.receiveShadow=true;env.add(o);}};
 const glow=(g,c,p)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color:c}));o.position.set(...p);env.add(o);return o;};
 if(th.land)add([[G.b(120,.35,120),th.land,[0,-.55,0]]]);
 const far=n=>Array.from({length:n},(_,i)=>{const a=i*2.399,r=21+(i%5)*2.4;return [Math.cos(a)*r,Math.sin(a)*r];});
 let fall=null,spin=[];
 if(id==='blossom'){
  const tree=[[G.c(.16,.28,2.4,9),'#7c5546',[0,1.2,0]],[G.c(.09,.14,1.2,7),'#7c5546',[.4,2.2,0],[0,0,-.7]],...[[0,3,0,1.15],[.9,2.7,.2,.85],[-.85,2.75,-.1,.9],[.1,2.6,.8,.8],[-.1,3.7,-.2,.8]].map(([x,y,z,r],i)=>[new T.IcosahedronGeometry(r,2),['#ffb7cf','#ffcadb','#ff9fc0'][i%3],[x,y,z]])];
  for(const [x,z] of SPOTS)add(tree,x,.5,z,.9);for(const [x,z] of far(16))add(tree,x,-.4,z,1.7);
  for(const [x,z] of [[-8.2,8.4],[2,8.4],[-12.4,5.8]])add([[G.c(.3,.36,.2),'#b9b3aa',[0,.1,0]],[G.c(.12,.14,.7),'#b9b3aa',[0,.5,0]],[G.b(.5,.42,.5),'#ffe3a1',[0,1.05,0]],[G.k(.55,.38,4),'#9f988f',[0,1.45,0],[0,Math.PI/4,0]]],x,.5,z);
  add(Array.from({length:46},(_,i)=>[G.c(.1,.1,.012,7),i%2?'#ffd3e2':'#ff9fc0',[Math.sin(i*12.9)*7.6,.4,Math.cos(i*7.7)*4.3]]));
  fall={n:170,color:'#ff9fc0',size:.17,v:.75,sway:.9};
 }else if(id==='snow'){
  const pine=[[G.c(.16,.2,.8,8),'#795440',[0,.4,0]],...[[1.15,1.5,1.3],[.92,1.3,2.1],[.65,1.15,2.85]].flatMap(([r,h,y])=>[[G.k(r,h,12),'#3f8a68',[0,y,0]],[G.k(r*.62,h*.62,12),'#ffffff',[0,y+h*.23,0]]])];
  for(const [x,z] of [SPOTS[0],SPOTS[1],SPOTS[5],SPOTS[3]])add(pine,x,.5,z,.95);for(const [x,z] of far(18))add(pine,x,-.4,z,1.8);
  const man=[[G.s(.62),'#ffffff',[0,.55,0]],[G.s(.44),'#ffffff',[0,1.35,0]],[G.k(.07,.34,10),'#f08a35',[0,1.36,.52],[Math.PI/2,0,0]],...[-1,1].flatMap(s=>[[G.s(.05),'#2d3440',[s*.15,1.48,.4]],[G.c(.03,.03,.7,6),'#795440',[s*.75,1,0],[0,0,-s*1]]]),[G.t(.36,.09),'#d8483f',[0,1.04,0],[Math.PI/2,0,0]],[G.c(.3,.3,.4),'#2d3440',[0,1.9,0]],[G.c(.44,.44,.05),'#2d3440',[0,1.72,0]]];
  add(man,-5,.5,8.5,1.05);add(man,12.3,.5,8.5,1);add(man,-3.4,.5,8.8,.65);
  add([...pine.filter(p=>p[1]!=='#ffffff'),...Array.from({length:22},(_,i)=>{const y=.9+i*.1,r=1.12*(1-(y-.7)/3.1);return [G.s(.1,10,8),['#e2483d','#ffd257','#5fb7ee'][i%3],[Math.cos(i*2.4)*r,y,Math.sin(i*2.4)*r]];}),...[['#e2483d',.95],['#5fb7ee',-.95]].map(([c,x])=>[G.b(.55,.5,.55),c,[x,.25,.9]])],1.6,.5,8.7,1.05);glow(G.s(.2),'#fff2a0',[1.6,4.2,8.7]);
  add([[new T.SphereGeometry(1.5,20,10,0,TAU,0,Math.PI/2),'#e6f4ff',[0,0,0]],[G.c(.6,.6,.9,18),'#cfe6f7',[0,.3,1.4],[Math.PI/2,0,0]],[G.c(.42,.42,.93,18),'#40607c',[0,.3,1.42],[Math.PI/2,0,0]]],5.4,.5,-8.6);
  fall={n:260,color:'#ffffff',size:.14,v:1.1,sway:.5};
 }else{
  const pos=[];for(let i=0;i<700;i++){const y=Math.random()*2-1,a=Math.random()*TAU,r=Math.sqrt(1-y*y);pos.push(Math.cos(a)*r*60,y*60,Math.sin(a)*r*60);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));env.add(new T.Points(g,new T.PointsMaterial({color:'#fff6d8',size:2.2,sizeAttenuation:false,fog:false})));
  const planet=(x,y,z,r,c,ring)=>{const o=new T.Group();o.position.set(x,y,z);o.rotation.z=.4;const lit={emissive:c,emissiveIntensity:.25};o.add(new T.Mesh(G.s(r,32,20),M(c,lit)));for(let i=0;i<3;i++){const b=new T.Mesh(G.t(r*Math.cos((i-1)*.5)*1.0,r*.05),M('#ffffff',{transparent:true,opacity:.35}));b.rotation.x=Math.PI/2;b.position.y=Math.sin((i-1)*.5)*r;o.add(b);}if(ring){const q=new T.Mesh(new T.RingGeometry(r*1.35,r*2,48),new T.MeshBasicMaterial({color:ring,side:T.DoubleSide,transparent:true,opacity:.75}));q.rotation.x=Math.PI/2;o.add(q);}env.add(o);spin.push(o);};
  planet(-11.8,2.3,-8,1.2,'#ff9a62','#ffe0a6');planet(12.3,1.9,8.3,.9,'#6fc3ff');planet(12.4,1.7,2.6,.7,'#ff86b2','#ffd3e2');planet(-19,-2,-13,4,'#8d6bff','#c9b8ff');planet(19,-3,-15,3.4,'#4fd3a8');planet(-20,-5,8,3,'#ffcf5c');
  add([[G.c(.42,.5,1.7),'#f4f4ff',[0,1.35,0]],[G.k(.42,.8),'#ff5f7a',[0,2.6,0]],[G.s(.2),'#5fd0f0',[0,1.65,.38]],...[0,1,2].map(i=>[G.b(.1,.7,.55),'#ff5f7a',[Math.sin(i*TAU/3)*.6,.65,Math.cos(i*TAU/3)*.6],[0,i*TAU/3,0]]),[G.k(.28,.5),'#ffb347',[0,.25,0],[Math.PI,0,0]]],-4.8,.5,8.5,1.1);
  for(const [x,z,c] of [[-12.3,-1.8,'#59f0e0'],[5.6,-8.8,'#c39bff'],[1.5,8.7,'#59f0e0'],[11.8,-8.4,'#ff86d0']])for(let i=0;i<4;i++){const o=glow(new T.OctahedronGeometry(.36),c,[x+Math.sin(i*2.1)*.45,.95+i%2*.25,z+Math.cos(i*2.1)*.4]);o.scale.y=1.8+i%2*.7;o.rotation.z=(i-1.5)*.18;}
  for(const s of [-1,1]){glow(G.b(15.4,.05,.09),'#59f0e0',[0,.56,s*5.7]);glow(G.b(.09,.05,9),'#59f0e0',[s*9.15,.56,0]);}
 }
 let pts=null;if(fall){const a=new Float32Array(fall.n*3);for(let i=0;i<fall.n;i++){a[i*3]=(Math.random()-.5)*34;a[i*3+1]=Math.random()*11;a[i*3+2]=(Math.random()-.5)*26;}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));pts=new T.Points(g,new T.PointsMaterial({color:fall.color,size:fall.size}));pts.frustumCulled=false;env.add(pts);}
 return (dt,time)=>{for(const o of spin)o.rotation.y+=dt*.25;if(pts){const a=pts.geometry.attributes.position;for(let i=0;i<fall.n;i++){let y=a.getY(i)-dt*fall.v*(.7+i%5*.15);if(y<.4)y=11;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(time+i)*dt*fall.sway);}a.needsUpdate=true;}};
}
