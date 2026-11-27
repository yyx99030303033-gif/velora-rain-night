import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three/webgpu';
import {createVehicleHeadlights} from '../src/miami/hi3d-headlights.js';
import {syncVehicleTransform} from '../src/miami/hi3d-vehicle-transform.js';
test('real headlight sources and targets rotate with the nose at spawn and after turns',()=>{
 const root=new Group(),headlights=createVehicleHeadlights(root);
 for(const yaw of [0,Math.PI,-Math.PI/2,2.3]){
  syncVehicleTransform(root,{x:95.5,z:9,yaw});
  for(const light of headlights.lights){
   const position=light.getWorldPosition(new Vector3()),direction=light.target.getWorldPosition(new Vector3()).sub(position);
   assert.ok(direction.x*Math.sin(yaw)+direction.z*Math.cos(yaw)>12);assert.ok(direction.y<0);
   assert.equal(light.parent,root);assert.equal(light.target.parent,root);assert.equal(light.castShadow,false);
  }
 }
 headlights.dispose();
});
test('switching lamps retains light and cookie identities and darkness when stopped',()=>{
 const root=new Group(),h=createVehicleHeadlights(root),identities=h.lights.map(l=>l.uuid),cookie=h.cookie;
 const center=((32*64)+32)*4;assert.ok(cookie.image.data[center]>240);assert.equal(cookie.image.data[0],0);
 for(let i=0;i<4;i++){
  h.update({running:true,enabled:true});assert.ok(h.enabled);assert.ok(h.lights.every(l=>l.intensity>=3000));
  h.update({running:true,enabled:false});assert.ok(!h.enabled);assert.ok(h.lights.every(l=>l.intensity===0));
 }
 h.update({running:false,enabled:true});assert.ok(h.lights.every(l=>l.intensity===0));
 h.update({running:true,enabled:true,indoors:true});assert.ok(h.lights.every(l=>l.intensity>0&&l.intensity<3000));
 assert.deepEqual(h.lights.map(l=>l.uuid),identities);assert.equal(h.cookie,cookie);h.dispose();
});
