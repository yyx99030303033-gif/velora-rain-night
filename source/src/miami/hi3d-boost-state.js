// Instant nitro: no tank, no recharge. Shift sprays while the car is driving forward.
export const BOOST=Object.freeze({extraAcceleration:8,maxSpeed:16.5,normalSpeed:11});
export function createBoostState(){return {charge:1,active:false,intensity:0}}
export function resetBoost(b){Object.assign(b,createBoostState())}
export function stepBoost(b,input,dt){
 if(input.paused){b.active=false;b.intensity=0;return b}
 dt=Math.max(0,Math.min(dt,.1));
 b.active=!!(input.driving&&input.requested&&input.running&&input.forward&&!input.back&&!input.inGarage);
 b.charge=1;
 b.intensity=b.active?b.intensity+(1-b.intensity)*(1-Math.exp(-dt*16)):0;
 return b;
}
export function boostSpeedLimit(speed,active,dt){return active?BOOST.maxSpeed:Math.max(BOOST.normalSpeed,speed-3.6*dt)}
// Gear changes create an audible RPM fall, while reverse stays low and boost adds load.
export function engineTone({speed=0,throttle=false,boosting=false,running=false}){
 const v=Math.abs(speed),limits=[0,4.1,7.4,10.8,14.4,20];let gear=1;
 while(gear<5&&v>=limits[gear])gear++;
 const fraction=Math.min(1,Math.max(0,(v-limits[gear-1])/(limits[gear]-limits[gear-1])));
 return {gear:speed<-.1?'R':gear,rpm:running?Math.min(6700,1050+fraction*3900+(throttle?650:0)+(boosting?450:0)):0};
}
