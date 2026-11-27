import {DISTRICT} from './hi3d-route.js';
export const GARAGE=DISTRICT.garage;
export function garageLocal(p){const x=p.x-GARAGE.x,z=p.z-GARAGE.z,c=Math.cos(GARAGE.yaw),s=Math.sin(GARAGE.yaw);return {x:x*c-z*s,z:x*s+z*c}}
export function insideGarage(p){const q=garageLocal(p);return Math.abs(q.x)<8.45&&q.z>-8.9&&q.z<8.9}
export function inPaintBay(car){const q=garageLocal(car),alignment=Math.abs(Math.sin(car.yaw));return Math.abs(q.x)<.9&&Math.abs(q.z)<1.1&&alignment<.16&&Math.abs(car.speed)<.12}
// Closing the editor does not reopen it every frame. Leave the bay, or press F.
export function createBayLatch(){let locked=false,dwell=0;return {reset(){locked=false;dwell=0},close(){locked=true;dwell=0},update(dt,car,driving,paused){if(!inPaintBay(car)){locked=false;dwell=0;return false}if(!driving||paused||locked){dwell=0;return false}dwell+=Math.min(dt,.1);if(dwell<.8)return false;locked=true;dwell=0;return true}}}
