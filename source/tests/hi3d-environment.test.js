import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {pmremTexture} from 'three/tsl';
import {bindEnvironment} from '../src/miami/hi3d-environment-binding.js';
test('crossing the garage and changing display light retain the shader cache key',()=>{
 const scene=new T.Scene(),street=new T.Texture(),neon=new T.Texture(),neutral=new T.Texture();
 const node=pmremTexture(street),binding=bindEnvironment(scene,node),key=node.getCacheKey();
 for(let i=0;i<10;i++)for(const texture of [street,neon,neutral,neon,street]){
  const intensity=texture===street?.72:.85;binding.set(texture,intensity);
  assert.equal(scene.environmentNode,node);assert.equal(node.getCacheKey(),key);
  assert.equal(node.value,texture);assert.equal(scene.environment,texture);assert.equal(scene.environmentIntensity,intensity);
 }
});
test('remaining in the same room never resets the environment sampler',()=>{
 const scene=new T.Scene(),texture=new T.Texture(),node=pmremTexture(texture);
 const binding=bindEnvironment(scene,node);let writes=0;
 const descriptor=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'value');
 Object.defineProperty(node,'value',{get(){return descriptor.get.call(this)},set(value){writes++;descriptor.set.call(this,value)}});
 for(let i=0;i<120;i++)binding.set(texture,.85);
 assert.equal(writes,0);
 const next=new T.Texture();binding.set(next,.72);binding.set(next,.72);assert.equal(writes,1);
});
