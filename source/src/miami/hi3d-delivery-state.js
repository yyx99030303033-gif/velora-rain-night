import {CAR,DISTRICT} from './hi3d-route.js';
import {angleDelta} from './hi3d-navigation.js';
export const DELIVERY=DISTRICT.delivery;
export function parkingStatus(car,running){
 const c=Math.cos(DELIVERY.yaw),s=Math.sin(DELIVERY.yaw),dx=car.x-DELIVERY.x,dz=car.z-DELIVERY.z;
 const x=dx*c-dz*s,z=dx*s+dz*c,angle=Math.min(Math.abs(angleDelta(car.yaw,DELIVERY.yaw)),Math.abs(angleDelta(car.yaw,DELIVERY.yaw+Math.PI)));
 const w=Math.abs(Math.cos(angle))*CAR.halfWidth+Math.abs(Math.sin(angle))*CAR.halfLength,h=Math.abs(Math.sin(angle))*CAR.halfWidth+Math.abs(Math.cos(angle))*CAR.halfLength;
 if(angle>.22)return {valid:false,reason:'沿停车框方向摆正车身'};
 const outside=Math.max(Math.abs(x)+w-DELIVERY.width/2,Math.abs(z)+h-DELIVERY.length/2);
 if(outside>0)return {valid:false,reason:`车身尚未完全入框 · 向框中心再挪约 ${outside.toFixed(1)} 米`};
 if(Math.abs(car.speed)>.12)return {valid:false,reason:'踩刹车，完全停稳'};
 if(running)return {valid:false,reason:'停稳后按 E 下车交付'};
 return {valid:true,reason:'已停妥 · 下车后点击完成交车'};
}
export function createDelivery(){
 let status='offered',elapsed=0,collisions=0,dwell=0,lastHit=-Infinity,result=null;
 const snapshot=()=>({status,elapsed,collisions,dwell,result:result&&{...result}});
 return {get state(){return snapshot()},accept(){if(status==='active'||status==='parked')return false;status='active';elapsed=collisions=dwell=0;lastHit=-Infinity;result=null;return true},
  // A running engine does not prevent confirming a correctly parked car.
  // Hand-in still requires an explicit, successful exit and a stopped engine.
  update(dt,{car,paused=false}){if(!['active','parked'].includes(status)||paused)return;elapsed+=Math.max(0,Math.min(dt,.1));const p=parkingStatus(car,false);dwell=p.valid?dwell+Math.max(0,Math.min(dt,.1)):0;status=dwell>=.8?'parked':'active'},
  hit(){if(['active','parked'].includes(status)&&elapsed-lastHit>1.2){collisions++;lastHit=elapsed}},
  complete({car,running,mode,player}){if(status!=='parked'||mode!=='walk'||!parkingStatus(car,running).valid||Math.hypot(player.x-DELIVERY.x,player.z-DELIVERY.z)>9)return false;status='completed';result={seconds:Math.round(elapsed),collisions,stars:Math.max(1,5-Math.min(4,collisions))};return true},
  restart(){status='offered';elapsed=collisions=dwell=0;lastHit=-Infinity;result=null},
 };
}
export function deliveryAction(state,context){
 if(context.paused)return {disabled:true,label:'暂停中'};
 if(state.status!=='parked')return {disabled:true,label:parkingStatus(context.car,false).valid?'保持停稳，正在确认车位…':'停入黄色框后交付'};
 if(context.mode==='drive')return {disabled:false,label:'下车并完成交车'};
 if(context.mode==='walk'&&Math.hypot(context.player.x-DELIVERY.x,context.player.z-DELIVERY.z)<=9)return {disabled:false,label:'完成交车'};
 return {disabled:true,label:'回到车旁完成交付'};
}
export function requestDeliveryCompletion(mission,{getContext,exitVehicle}){
 let context=getContext();
 if(context.paused||mission.state.status!=='parked'||!parkingStatus(context.car,false).valid)return false;
 if(context.mode==='drive'){
  if(!exitVehicle?.())return false;
  context=getContext();
 }
 return mission.complete(context);
}
