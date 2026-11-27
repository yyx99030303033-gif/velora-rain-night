import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three/webgpu';
import {syncVehicleTransform} from '../src/miami/hi3d-vehicle-transform.js';
import {stepVehicle} from '../src/coast/physics.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, 'Expected '+a+' to match '+b);
test('warmup quaternion restore cannot leave roll or reverse the planar car heading',()=>{
 for(const yaw of [-Math.PI,-2.9,-1.6,0,1.6,Math.PI,4.7]){
  const root=new Group(),state={x:-6.35,z:6,yaw};root.rotation.y=yaw;
  const saved=root.quaternion.clone();root.position.set(60,0,85);root.rotation.set(0,Math.PI,0);root.quaternion.copy(saved);
  syncVehicleTransform(root,state);const front=new Vector3(0,0,1).applyQuaternion(root.quaternion);
  near(front.x,Math.sin(yaw));near(front.y,0);near(front.z,Math.cos(yaw));
  near(root.rotation.x,0);near(root.rotation.z,0);assert.deepEqual(root.position.toArray(),[state.x,0,state.z]);
 }
});
test('W advances toward the visible nose and S reverses toward the tail after a warmup',()=>{
 for(const yaw of [Math.PI,-2.9,0,1.6]){
  const root=new Group(),state={x:0,z:0,yaw,speed:0,steer:0};root.rotation.y=yaw;
  const saved=root.quaternion.clone();root.rotation.set(0,Math.PI,0);root.quaternion.copy(saved);syncVehicleTransform(root,state);
  const front=new Vector3(0,0,1).applyQuaternion(root.quaternion);
  for(let i=0;i<120;i++)stepVehicle(state,{forward:true},1/120);
  assert.ok(front.dot(new Vector3(state.x,0,state.z))>1);
  state.speed=0;state.reverseHold=0;const start=new Vector3(state.x,0,state.z);
  for(let i=0;i<120;i++)stepVehicle(state,{back:true},1/120);
  assert.ok(front.dot(new Vector3(state.x,0,state.z).sub(start))<-.5);
  syncVehicleTransform(root,state);near(root.rotation.x,0);near(root.rotation.z,0);
 }
});
