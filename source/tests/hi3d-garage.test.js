import test from 'node:test';
import assert from 'node:assert/strict';
import {GARAGE,insideGarage,inPaintBay,createBayLatch} from '../src/miami/hi3d-garage-state.js';
import {SPAWN,footprintInside,roadPoint} from '../src/miami/hi3d-route.js';
import {findRoute} from '../src/miami/hi3d-navigation.js';
const car={x:GARAGE.x,z:GARAGE.z,yaw:0,speed:0};
test('full car fits the drive-in approach and both bay directions; equipment is solid',()=>{
 for(let z=43;z<90;z+=.3)assert.ok(footprintInside({...car,z}));
 assert.ok(footprintInside({...car,yaw:Math.PI}));
 assert.equal(roadPoint(64.5,89),false);assert.equal(footprintInside({...car,x:63,z:89}),false);
 assert.ok(insideGarage(car));assert.equal(insideGarage({x:60,z:70}),false);
});
test('garage navigation attaches continuously to the actual southern service street',()=>{
 const path=findRoute(SPAWN,GARAGE);assert.deepEqual(path.at(-1),{x:60,z:85});
 for(let i=1;i<path.length;i++)for(let t=0;t<=1;t+=.03)assert.ok(roadPoint(path[i-1].x*(1-t)+path[i].x*t,path[i-1].z*(1-t)+path[i].z*t,.1));
});
test('paint bay requires stable aligned parking and cannot reopen after closing',()=>{
 assert.ok(inPaintBay(car));assert.ok(inPaintBay({...car,yaw:Math.PI}));
 for(const c of [{...car,x:62},{...car,speed:1},{...car,yaw:.3}])assert.equal(inPaintBay(c),false);
 const latch=createBayLatch();for(let i=0;i<7;i++)assert.equal(latch.update(.1,car,true,false),false);
 assert.equal(latch.update(.1,car,true,false),false);assert.equal(latch.update(.1,car,true,false),true);
 for(let i=0;i<20;i++)assert.equal(latch.update(.1,car,true,false),false);
 latch.close();assert.equal(latch.update(2,car,true,false),false);latch.update(.1,{...car,z:77},true,false);
 for(let i=0;i<15;i++)latch.update(.1,car,true,true);assert.equal(latch.update(.1,car,true,false),false);
});
