import test from 'node:test';
import assert from 'node:assert/strict';
import {SPAWN,CAR,footprintInside,roadPoint,safeExit} from '../src/miami/hi3d-route.js';

test('actual 2.86 m collision footprint fits parking and both travel lanes',()=>{
 assert.ok(footprintInside(SPAWN));
 for(const x of [-3.6,3.6])for(const z of [-80,0,40])assert.ok(footprintInside({x,z,yaw:Math.PI}));
 assert.ok(CAR.halfWidth*2>=2.8);
});
test('a full 10 m radius turn fits both end loops without clipping planted islands',()=>{
 for(const cz of [-94,61])for(let a=0;a<Math.PI*2;a+=.03)assert.ok(footprintInside({x:Math.cos(a)*10,z:cz+Math.sin(a)*10,yaw:-a}));
 assert.equal(roadPoint(0,-94),false);
 assert.equal(footprintInside({x:4,z:-94,yaw:0}),false);
});
test('a sampled oblique vehicle cannot cut the concave curb outside the junction',()=>{
 assert.equal(footprintInside({x:8.6,z:0,yaw:Math.PI/4}),false);
 assert.equal(roadPoint(12,0),false);
 assert.ok(footprintInside({x:25,z:-20,yaw:Math.PI/2}));
});
test('exit selection checks candidates and reports no-space rather than an unsafe fallback',()=>{
 assert.equal(safeExit(SPAWN,()=>false),null);
 const p=safeExit(SPAWN,(x)=>x>-5);assert.ok(p&&p.x>-5);
});
