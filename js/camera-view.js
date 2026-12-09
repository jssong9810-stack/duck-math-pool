// Both renderers use the same zoom units and remember the view before a cutaway.
export const defaultRadius = world => world === 'waterpark' ? 19 : 16;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const cameraViewMethods = {
  cameraChanged() {
    this.cb?.onCameraChange?.({radius:this.targetRadius, percent:Math.round(defaultRadius(this.worldId)/this.targetRadius*100)});
  },
  resetCamera() {
    this.duckViewMemory = null;
    this.selectedFocusId = null;
    this.cameraMemory = null;
    this.cameraReady = true;
    this.focusId = null;
    this.focusUntil = Infinity;
    this.targetRadius = defaultRadius(this.worldId);
    this.targetTheta = .56;
    this.targetPhi = .78;
    this.target.set(0,.2,0);
    if(this.pan) this.pan = {x:0,y:0};
    this.cameraChanged();
  },
  takeCameraControl() {
    // A deliberate gesture during an animation takes priority over its old view.
    if(this.cameraMemory) this.focusId = null;
    this.cameraMemory = null;
    this.focusUntil = Infinity;
    this.cameraReady = true;
  },
  zoom(delta) {
    this.takeCameraControl();
    this.targetRadius = clamp(this.targetRadius + delta,5.5,52);
    this.cameraChanged();
  },
  toggleDuck(id) {
    if(this.selectedFocusId === id && this.duckViewMemory) {
      this.cameraMemory = this.duckViewMemory;
      this.duckViewMemory = null;
      this.selectedFocusId = null;
      this.restoreCameraView();
      this.cb?.onDuckSelect?.(null);
      return;
    }
    this.focusDuck(id);
    this.cb?.onDuckSelect?.(id);
  },
  focusDuck(id) {
    if(!this.actors.has(id)) return;
    if(!this.duckViewMemory) {
      const saved = this.cameraMemory;
      this.duckViewMemory = saved ? {...saved} : {
        radius:this.targetRadius,theta:this.targetTheta,phi:this.targetPhi,
        focusId:null,focusUntil:Infinity,target:this.target.toArray(),
        pan:this.pan?{...this.pan}:null
      };
    }
    this.selectedFocusId = id;
    this.takeCameraControl();
    this.focusId = id;
    this.targetRadius = 7;
    this.targetPhi = 1.05;
    if(this.pan) this.pan = {x:0,y:0};
    this.cameraChanged();
  },
  beginCameraMoment({focusId=null,radius=10,until=Infinity,phi=.95}={}) {
    // Overlapping arrivals/events share the original saved view, not each other.
    if(!this.cameraMemory) this.cameraMemory = {
      radius:this.targetRadius,theta:this.targetTheta,phi:this.targetPhi,
      focusId:this.focusId,focusUntil:this.focusUntil,
      target:this.target.toArray(),pan:this.pan?{...this.pan}:null
    };
    this.focusId = focusId;
    this.focusUntil = until;
    this.targetRadius = radius;
    this.targetPhi = phi;
    this.target.set(0,.4,0);
    if(this.pan) this.pan = {x:0,y:0};
    this.cameraChanged();
  },
  restoreCameraView() {
    const saved = this.cameraMemory;
    if(!saved) return;
    this.cameraMemory = null;
    this.targetRadius = saved.radius;
    this.targetTheta = saved.theta;
    this.targetPhi = saved.phi;
    this.focusId = saved.focusId;
    this.focusUntil = saved.focusUntil;
    this.target.fromArray(saved.target);
    if(saved.pan) this.pan = saved.pan;
    this.cameraChanged();
  }
};

// Pointer capture supports mouse orbit/pan and two-finger pinch on touch screens.
export function poolPointerControls(canvas, {drag,tap,zoom}) {
  const pointers = new Map();
  let start, moved=false, pinched=false;
  const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.addEventListener('pointerdown',e=>{
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);
    if(pointers.size===1){start={x:e.clientX,y:e.clientY};moved=false;pinched=false;}
    if(pointers.size>1) pinched=true;
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const before=pointers.size===2?distance():0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){zoom((before-distance())*.045);return;}
    if(pinched)return;
    if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)moved=true;
    if(moved)drag(e.clientX-old.x,e.clientY-old.y);
  });
  const finish=(e,cancelled)=>{
    if(!pointers.has(e.pointerId))return;
    pointers.delete(e.pointerId);
    if(!cancelled&&!moved&&!pinched)tap(e);
    if(!pointers.size)canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup',e=>finish(e,false));
  canvas.addEventListener('pointercancel',e=>finish(e,true));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY*.01);},{passive:false});
}
