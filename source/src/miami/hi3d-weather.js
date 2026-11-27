import * as T from 'three/webgpu';
import {createCollisionHeight} from '../world/weather/createCollisionHeight.js';
import {createCollisionRain} from '../world/weather/createCollisionRain.js';
import {collectCollisionHideObjects} from '../world/weather/collisionHideObjects.js';
import {performanceProfile} from '../platform/performanceProfile.js';

export async function createMiamiWeather({scene,renderer,camera,world,sky,extraHide=[]}){
 // Top-down camera must be higher than the new towers, not the original 50 m default.
 performanceProfile.collisionRainFrameSkip=1;
 const collisionHeight=createCollisionHeight({scene,renderer,width:96,height:96,depth:180,cameraHeight:110,resolution:384});
 const alphaObjects=[];world.architecture.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.some(m=>m.alphaTest>0||m.transparent))alphaObjects.push(o)});
 let rain;const hide=()=>[...collectCollisionHideObjects({rain,sky}),...alphaObjects,...extraHide];
 collisionHeight.update({camera,hideObjects:hide()});
 rain=await createCollisionRain({scene,renderer,camera,collisionHeight,count:3400,rainArea:{width:48,height:48}});
 let mode='medium',low=false;
 function apply(){const enabled=mode!=='off';rain.setEnabled(enabled);rain.setDropCount(mode==='medium'?(low?2000:3200):(low?1000:1800));rain.setOpacity(mode==='medium'?.15:.12);rain.setIntensity(mode==='medium'?.8:.6);rain.setSplashOpacity(mode==='medium'?.2:.13);rain.setSplashSize(.75);rain.setFallSpeed(.85);world.ground.setRippleAmount(enabled?(mode==='medium'?.65:.4):.035);performanceProfile.collisionRainFrameSkip=low?4:3}
 apply();world.rain=rain;world.collisionHeight=collisionHeight;
 return {rain,collisionHeight,get mode(){return mode},setMode(value){if(!['off','light','medium'].includes(value))throw Error('天气选项不合法');mode=value;apply()},setQuality(v){low=!!v;apply()},update(dt){if(mode==='off')return;collisionHeight.update({camera,hideObjects:hide()});rain.update(dt,camera)},
 async sampleHeight(x,z){const c=collisionHeight.collision;const u=(x-c.position.x+48)/96,v=(z-c.position.z+48)/96;const px=T.MathUtils.clamp(Math.floor(u*384),0,383),py=T.MathUtils.clamp(Math.floor(v*384),0,383);const data=await renderer.readRenderTargetPixelsAsync(collisionHeight.renderTarget,px,py,1,1);const values=Array.from(data);return {point:[x,z],pixel:[px,py],height:data instanceof Uint16Array?T.DataUtils.fromHalfFloat(values[1]):values[1],rawType:data.constructor.name}},
 dispose(){rain.dispose();collisionHeight.dispose()}};
}
