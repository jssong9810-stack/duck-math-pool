const T=window.THREE;
export const THEME_PLACEMENTS={
  waterpark:[['cloud_gateway',[-1,.52,7.7],.9],['cloud_gateway',[6,.52,-8.8],.86]],
  rooftop:[['moon_pavilion',[-1,.52,7.7],.8]]
};
export const CLOUDS=[[-11.6,1.35,-3.6,1.05],[11.5,1.2,3.7,.95],[-8.5,1.05,8.5,.7],[8.6,1.2,-10,.9]];
export const STAR_LAMPS=[[-7,.9,5.9],[-3.7,.85,5.9],[3.4,.9,5.9],[7,.85,5.9],[-8.8,.9,-2.5],[8.8,.9,2.5]];
export function starShape(radius=1){const s=new T.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?radius*.43:radius;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();return s;}
export function addAtmosphere(env,world){
  if(world!=='waterpark'&&world!=='rooftop')return;
  const group=new T.Group();group.name='WorldAtmosphere';env.add(group);
  const make=(geometry,material,p)=>{const m=new T.Mesh(geometry,material);m.position.set(...p);m.castShadow=false;m.receiveShadow=false;group.add(m);return m;};
  if(world==='waterpark'){
    const cloud=new T.MeshStandardMaterial({color:'#f7fcff',roughness:.83}),blue=new T.MeshStandardMaterial({color:'#7fbddd',roughness:.6});
    const sphere=new T.SphereGeometry(1,18,12);
    for(const [x,y,z,s]of CLOUDS){
      make(new T.CylinderGeometry(.5*s,.65*s,.22,24),blue,[x,.61,z]);
      for(const [dx,dy,dz,r]of [[-.68,0,0,.67],[0,.25,.05,.91],[.7,.04,0,.7],[.15,-.2,.3,.65]]){
        const m=make(sphere,cloud,[x+dx*s,y+dy*s,z+dz*s]);m.scale.set(r*s,r*s*.75,r*s*.65);
      }
    }
    // Clouds beyond the fence make the whole park feel suspended in a bright sky.
    for(let i=0;i<8;i++){
      const x=-26+i*7,z=-22-(i%3)*3,y=5+(i%2)*1.5;
      for(let j=0;j<3;j++){const m=make(sphere,cloud,[x+(j-1)*1.5,y+Math.sin(j)*.7,z]);m.scale.set(2.3,1.2,1.35);}
    }
  }else{
    const gold=new T.MeshStandardMaterial({color:'#ffda8a',emissive:'#ffc86f',emissiveIntensity:.55,metalness:.35,roughness:.4});
    const pole=new T.MeshStandardMaterial({color:'#bdb1cf',metalness:.5,roughness:.4});
    const stars=new T.ExtrudeGeometry(starShape(.23),{depth:.07,bevelEnabled:true,bevelSegments:1,bevelSize:.02,bevelThickness:.02});
    for(const [x,y,z]of STAR_LAMPS){make(new T.CylinderGeometry(.028,.038,y-.5,8),pole,[x,(y+.5)/2,z]);const star=make(stars,gold,[x,y+.2,z]);star.rotation.y=.56;make(new T.CylinderGeometry(.20,.24,.08,16),pole,[x,.55,z]);}
    const positions=[];for(let i=0;i<125;i++){const a=i*2.399,r=34+(i%7)*3;positions.push(Math.cos(a)*r,13+(i*17%27),Math.sin(a)*r);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    group.add(new T.Points(geometry,new T.PointsMaterial({color:'#fff0c6',size:.12,sizeAttenuation:true,transparent:true,opacity:.85})));
    // Cool blue light along the pool lip; no expensive real-time extra lights.
    const glow=new T.MeshBasicMaterial({color:'#93cfff',transparent:true,opacity:.65});
    for(const z of [-5.62,5.62])make(new T.BoxGeometry(14,.025,.055),glow,[0,.54,z]);
  }
}

function star2D(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.43:r;i?c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d):c.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}c.closePath();}
export function drawAtmosphere(view,add){
 const c=view.ctx;
 if(view.worldId==='waterpark')for(const [x,y,z,s]of CLOUDS)add(x*.5312+z*.8473,()=>{
   view.shadow(x,z,.9*s,.1,.52);
   for(const [dx,dy,r]of [[-.68,0,.67],[.7,.04,.7],[0,.25,.91],[.15,-.2,.65]]){
    const p=view.project(x+dx*s,y+dy*s,z),w=r*s*view.unit;
    const gradient=c.createLinearGradient(0,p[1]-w,0,p[1]+w*.5);gradient.addColorStop(0,'#ffffff');gradient.addColorStop(1,'#cce5f2');c.fillStyle=gradient;c.beginPath();c.ellipse(...p,w,w*.68,0,0,Math.PI*2);c.fill();
   }
 });
 if(view.worldId==='rooftop')for(const [x,y,z]of STAR_LAMPS)add(x*.5312+z*.8473,()=>{
   view.line([[x,.52,z],[x,y+.2,z]],'#c4b9db',Math.max(1,view.unit*.035));const p=view.project(x,y+.2,z);
   c.save();c.shadowColor='#ffd787';c.shadowBlur=12;star2D(c,p[0],p[1],view.unit*.25);c.fillStyle='#ffe2a3';c.fill();c.restore();
 });
}
