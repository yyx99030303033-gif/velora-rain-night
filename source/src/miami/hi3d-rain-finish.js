import * as T from 'three/webgpu';
import {createVehicleHeadlights} from './hi3d-headlights.js';
import {positionWorld,mix,smoothstep,color,texture} from 'three/tsl';

// World-space wetness is shared by adjacent batches, with metre-sized variation.
// Reuses the author's planar ground and collision-rain passes; no SSR or loop.
export function applyRainFinish({scene,world,root}){
 // Keep plausible surface albedo; lighting and exposure establish night.
 for(const [name,value] of Object.entries({WarmStucco:0x9b9da5,SageStucco:0x5e7c80,DustyRoseStucco:0x9a838f,Limestone:0xa5adb4,BackgroundSand:0x68727b,BackgroundBlue:0x516475,BackgroundRose:0x756c7b,TowerSpandrel:0x384b58}))world.materials[name]?.color.setHex(value);
 const breakup=new T.TextureLoader().load('textures/wet-puddles-roughness.jpg');breakup.wrapS=breakup.wrapT=T.RepeatWrapping;
 const large=texture(breakup,positionWorld.xz.add(positionWorld.y.mul(.37)).mul(.14)).r;
 const grain=texture(breakup,positionWorld.xy.mul(3.1)).r;
 const wet=smoothstep(.3,.72,large);
 for(const [name,m] of Object.entries(world.materials)){
  if(/Stucco|Limestone|Background|Spandrel/.test(name)){
   m.roughnessNode=mix(.86,.43,wet).add(grain.mul(.045));
   const base=m.map?texture(m.map).rgb.mul(color(m.color)):color(m.color);
   m.colorNode=base.mul(mix(1,.79,wet));
  }else if(/Metal|Titanium|Frames|Aluminium|PanelEdges/.test(name))m.roughnessNode=mix(.51,.24,wet).add(grain.mul(.035));
  if(/Neon/.test(name)&&m.emissiveIntensity>2.5)m.emissiveIntensity*=.78;
 }
 const paving=world.side.material;paving.roughnessNode=mix(.84,.39,wet);paving.envMapIntensity=.55;
 // Source-matched fill from the hotel canopy and the NOCTE facade.
 for(const [x,y,z,tx,tz,c,p]of [[-11,4.0,5,-5,5,0xffd7ae,150],[11,5,-4,3,-5,0x8ac6e4,120]]){
  const light=new T.SpotLight(c,p,21,.95,.82,2);light.name='FacadeBounce';light.position.set(x,y,z);light.target.position.set(tx,.1,tz);scene.add(light,light.target);
 }
 const headlights=createVehicleHeadlights(root);
 return {headlights,update({running,indoors,headlights:enabled=true}){headlights.update({running,indoors,enabled})}};
}
