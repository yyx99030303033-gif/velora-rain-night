// Metres, +Y up; road geometry and driving eligibility share these dimensions.
import DISTRICT from './hi3d-district.json' with {type:'json'};
export {DISTRICT};
export const SPAWN = Object.freeze({x:-6.35,z:6,yaw:Math.PI,speed:0,steer:0,braking:false});
export const DETAIL = Object.freeze({minZ:-26,maxZ:22});
export const CAR = Object.freeze({halfWidth:1.43,halfLength:2.76,wheelbase:3.1914});
const circle=(x,z,cx,cz,r)=>Math.hypot(x-cx,z-cz)<=r;
export function roadPoint(x,z,margin=0){
 const inside=DISTRICT.rectangles.some(([a,b,c,d])=>x>=a+margin&&x<=c-margin&&z>=b+margin&&z<=d-margin)||DISTRICT.circles.some(([cx,cz,r])=>circle(x,z,cx,cz,r-margin));
 return inside&&!DISTRICT.islands.some(([cx,cz,r])=>circle(x,z,cx,cz,r+margin))&&!(DISTRICT.obstacles||[]).some(([a,b,c,d])=>x>=a-margin&&x<=c+margin&&z>=b-margin&&z<=d+margin);
}
export function footprintInside(state){
 const c=Math.cos(state.yaw),s=Math.sin(state.yaw);
 // Sample whole edges as well as corners, so a concave junction cannot be crossed.
 for(let a=-CAR.halfWidth;a<=CAR.halfWidth+.001;a+=CAR.halfWidth/3)
  for(let b=-CAR.halfLength;b<=CAR.halfLength+.001;b+=CAR.halfLength/6)
   if(!roadPoint(state.x+a*c+b*s,state.z-a*s+b*c,.08))return false;
 return true;
}
export function safeExit(state,isFree){
 for(const [a,b] of [[-2.75,0],[2.75,0],[-2.75,-1.5],[2.75,-1.5],[0,-4.3],[0,4.3]]){
  const x=state.x+a*Math.cos(state.yaw)+b*Math.sin(state.yaw),z=state.z-a*Math.sin(state.yaw)+b*Math.cos(state.yaw);
  if(isFree(x,z,.42))return {x,z};
 }
 return null;
}
