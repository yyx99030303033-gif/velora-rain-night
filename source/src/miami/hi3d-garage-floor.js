import * as T from 'three/webgpu';
import {positionWorld,fract,vec2,smoothstep,min,mix,color,texture,screenUV} from 'three/tsl';
import {createGround} from '../world/ground/createGround.js';

// Reuse the original manual mirror camera, clipping and frame-skip contract.
// The indoor surface is dry polished tile, so it has no puddle mask or rain ripples.
export function createGarageFloor(scene,reflectionScene=scene){
 const mirror=createGround(reflectionScene,{size:16,y:-.005,rippleAmount:0,reflectionStrength:0,normalWarp:0});scene.add(mirror.mesh);
 mirror.mesh.name='PolishedGarageFloor';mirror.mesh.geometry.dispose();mirror.mesh.geometry=new T.PlaneGeometry(17.35,18.1);
 const tile=fract(positionWorld.xz.add(vec2(6,8)).div(1.25));
 const dist=tile.min(tile.oneMinus()),seam=smoothstep(.003,.012,min(dist.x,dist.y)).oneMinus();
 const material=new T.MeshPhysicalNodeMaterial({name:'PolishedGraphiteTile',color:0x171f2b,roughness:.16,metalness:.12,clearcoat:1,clearcoatRoughness:.09});
 material.colorNode=mix(color(0x171f2b),color(0x05080d),seam);
 material.roughnessNode=mix(.16,.55,seam);
 material.emissiveNode=texture(mirror.renderTarget.texture,screenUV.flipX()).rgb.mul(mix(.42,.025,seam));
 mirror.mesh.material=material;
 return {...mirror,material};
}
