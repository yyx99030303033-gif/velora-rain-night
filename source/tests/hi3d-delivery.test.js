import test from 'node:test';import assert from 'node:assert/strict';
import {DISTRICT,SPAWN,roadPoint,footprintInside} from '../src/miami/hi3d-route.js';
import {findRoute,routeDistance,routeInstruction} from '../src/miami/hi3d-navigation.js';
import {createDelivery,DELIVERY,parkingStatus,deliveryAction,requestDeliveryCompletion} from '../src/miami/hi3d-delivery-state.js';
const parked={...DELIVERY,speed:0};
const context=(car=parked,more={})=>({car,running:false,mode:'walk',player:{x:DELIVERY.x-3,z:DELIVERY.z},...more});
function settle(m,c=context()){for(let i=0;i<70;i++)m.update(1/60,c)}

test('expanded loop fits full car footprints and graph roads avoid traffic islands',()=>{
 for(let x=15;x<85;x+=2){if(Math.abs(x-42)>13)assert.ok(footprintInside({x,z:-20,yaw:Math.PI/2}));assert.ok(footprintInside({x,z:40,yaw:Math.PI/2}))}
 for(let z=-20;z<40;z+=2)assert.ok(footprintInside({x:90,z,yaw:0}));
 for(const [id,x,z]of DISTRICT.nav.nodes)assert.ok(roadPoint(x,z,3.2),id);
 assert.equal(footprintInside({x:99,z:7,yaw:0}),false);assert.ok(footprintInside(parked));
});
test('navigation projects mid-block positions and uses continuous island-safe edges',()=>{
 const path=findRoute(SPAWN,DELIVERY,SPAWN.yaw);assert.ok(path.length>5);assert.deepEqual(path[0],{x:SPAWN.x,z:SPAWN.z});assert.deepEqual(path.at(-1),{x:DELIVERY.x,z:DELIVERY.z});
 for(let i=1;i<path.length;i++)for(let t=0;t<=1;t+=.025)assert.ok(roadPoint(path[i-1].x*(1-t)+path[i].x*t,path[i-1].z*(1-t)+path[i].z*t,.12));
 assert.ok(routeDistance(path)>100);assert.ok(routeDistance(findRoute({x:90,z:5},DELIVERY,0))<15);
 const reroute=findRoute({x:48,z:40},DELIVERY,Math.PI/2);assert.ok(reroute.every(p=>p.z>0));assert.deepEqual(findRoute({x:NaN,z:0},DELIVERY),[]);
 assert.match(routeInstruction(findRoute({x:50,z:-25},DELIVERY,Math.PI/2),Math.PI/2),/环岛/);
});
test('full body and alignment must fit the bay; moving or powered car cannot be delivered',()=>{
 assert.ok(parkingStatus(parked,false).valid);
 for(const car of [{...parked,x:parked.x+1.5},{...parked,z:parked.z+2.6},{...parked,yaw:.4},{...parked,speed:.2}])assert.equal(parkingStatus(car,false).valid,false);
 assert.equal(parkingStatus(parked,true).valid,false);assert.ok(parkingStatus({...parked,yaw:Math.PI},false).valid);
});
test('delivery requires stable parking then exiting nearby, and settles exactly once',()=>{
 const m=createDelivery();assert.equal(m.complete(context()),false);m.accept();assert.equal(m.accept(),false);
 m.update(.05,context());assert.equal(m.state.status,'active');settle(m);assert.equal(m.state.status,'parked');
 assert.equal(m.complete(context(parked,{mode:'drive'})),false);assert.equal(m.complete(context(parked,{player:{x:0,z:0}})),false);
 assert.equal(m.complete(context()),true);const result=m.state.result;assert.equal(m.complete(context()),false);assert.deepEqual(m.state.result,result);
});
test('moving out cancels parked status, pause freezes time, reset clears the trip',()=>{
 const m=createDelivery();m.accept();settle(m);m.update(.05,context({...parked,x:80}));assert.equal(m.state.status,'active');
 const time=m.state.elapsed;m.update(.1,context(parked,{paused:true}));assert.equal(m.state.elapsed,time);
 m.hit();m.hit();assert.equal(m.state.collisions,1);m.restart();assert.equal(m.state.status,'offered');assert.equal(m.state.collisions,0);assert.equal(m.state.elapsed,0);
});
test('a powered but stopped car confirms its bay and presents an actionable safe-exit hand-in',()=>{
 const m=createDelivery();m.accept();let c=context(parked,{mode:'drive',running:true});settle(m,c);
 assert.equal(m.state.status,'parked');assert.equal(m.complete(c),false);
 assert.deepEqual(deliveryAction(m.state,c),{disabled:false,label:'下车并完成交车'});
 assert.equal(requestDeliveryCompletion(m,{getContext:()=>c,exitVehicle:()=>false}),false);
 assert.equal(m.state.status,'parked');
 let exits=0;
 assert.equal(requestDeliveryCompletion(m,{getContext:()=>c,exitVehicle:()=>{exits++;c={...c,mode:'walk',running:false};return true}}),true);
 assert.equal(exits,1);assert.equal(m.state.status,'completed');
 assert.equal(requestDeliveryCompletion(m,{getContext:()=>c,exitVehicle:()=>{exits++;return true}}),false);assert.equal(exits,1);
});
test('confirmation does not permit a rolling, outside or far-away hand-in',()=>{
 const m=createDelivery();m.accept();settle(m);const far=context(parked,{player:{x:0,z:0}});
 assert.equal(deliveryAction(m.state,far).disabled,true);
 assert.equal(requestDeliveryCompletion(m,{getContext:()=>far}),false);
 let exits=0;const rolling=context({...parked,speed:.5},{mode:'drive',running:true});
 assert.equal(requestDeliveryCompletion(m,{getContext:()=>rolling,exitVehicle:()=>{exits++;return true}}),false);assert.equal(exits,0);
 const outside=context({...parked,x:parked.x+4},{mode:'drive',running:true});
 assert.equal(requestDeliveryCompletion(m,{getContext:()=>outside,exitVehicle:()=>{exits++;return true}}),false);assert.equal(exits,0);
});
