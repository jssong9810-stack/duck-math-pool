export const FACILITY_RADIUS = 2.6;
export const FACILITY_CHANCE = .38;
export const APPROACH_SPEED = .62;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function nearbyVisitors(actors, entrance, radius=FACILITY_RADIUS) {
  return [...actors].filter(a=>!a.activity&&!a.inEvent&&a.born===null&&
    Math.hypot(a.pos.x-entrance.x,a.pos.z-entrance.z)<=radius);
}

// The invitation point is the water beside the attraction, never across the pool.
export function waterEntrance(point,bounds) {
  return {x:clamp(point.x,-bounds.x+.35,bounds.x-.35),z:clamp(point.z,-bounds.z+.35,bounds.z-.35)};
}

export function pickLocalVisit(groups,random=Math.random) {
  const eligible=groups.filter(g=>g.visitors.length);
  if(!eligible.length||random()>=FACILITY_CHANCE)return null;
  const group=eligible[Math.min(eligible.length-1,Math.floor(random()*eligible.length))];
  const visitors=[...group.visitors];
  // Randomize only ducks already beside this same facility.
  for(let i=visitors.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[visitors[i],visitors[j]]=[visitors[j],visitors[i]];}
  const count=group.key==='slide'?2:['camera','lantern','picnic'].includes(group.key)?3:1;
  return {key:group.key,visitors:visitors.slice(0,count)};
}
