import test from 'node:test';
import assert from 'node:assert/strict';
import {BOOST,createBoostState,stepBoost,resetBoost,boostSpeedLimit,engineTone} from '../src/miami/hi3d-boost-state.js';
const input={driving:true,running:true,forward:true,back:false,speed:0,inGarage:false,requested:true};

test('nitro sprays instantly from a standstill and has no tank',()=>{
 const b=createBoostState();
 for(let i=0;i<12;i++)stepBoost(b,input,1/120);
 assert.equal(b.active,true);
 assert.ok(b.intensity>.3);
 assert.equal(b.charge,1);
 for(let i=0;i<180;i++)stepBoost(b,input,1/60);
 assert.equal(b.active,true);
 assert.equal(b.charge,1);
 assert.ok(b.intensity>.99);
});

test('nitro cuts immediately on release, reverse, pause and garage',()=>{
 for(const change of [{requested:false},{forward:false},{back:true},{inGarage:true},{paused:true}]){
  const b=createBoostState();stepBoost(b,input,.05);assert.ok(b.active);
  stepBoost(b,{...input,...change},1/120);
  assert.equal(b.active,false);
  assert.equal(b.intensity,0);
 }
});

test('boost cap raises the limit and release eases back',()=>{
 assert.equal(boostSpeedLimit(11,true,.01),BOOST.maxSpeed);
 assert.equal(boostSpeedLimit(4,false,.01),BOOST.normalSpeed);
 assert.equal(boostSpeedLimit(BOOST.maxSpeed,true,.01),BOOST.maxSpeed);
 const eased=boostSpeedLimit(16,false,.2);
 assert.ok(eased<16&&eased>=BOOST.normalSpeed);
 resetBoost(createBoostState());
});

test('engine tone still follows gears and load',()=>{
 const idle=engineTone({running:true}),load=engineTone({running:true,speed:3,throttle:true});
 assert.ok(load.rpm>idle.rpm);
 assert.equal(engineTone({running:false,speed:5}).rpm,0);
 assert.equal(engineTone({running:true,speed:-2}).gear,'R');
});
