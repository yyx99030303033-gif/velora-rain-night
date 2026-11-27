import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// The existing BVH walk controller owns the player position and input. Only the
// render camera follows behind it; no second simulation or animation loop.
export async function createStreetCharacter({scene,camera,playerCamera,world,carCollider,onProgress}){
 const gltf=await new Promise((resolve,reject)=>{new GLTFLoader().load('models/character/hi3d-urban-runner-street-14.glb',resolve,e=>onProgress?.(e),reject)});
 const actor=new T.Group();actor.name='PlayerCharacter';actor.userData.sparc3dPhysicalUnits={version:1,unit:'meter'};actor.add(gltf.scene);scene.add(actor);
 gltf.scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;
  const convert=m=>{const n=new T.MeshStandardNodeMaterial();n.name='CharacterCloth';n.color.copy(m.color);n.map=m.map;n.normalMap=m.normalMap;n.normalScale.copy(m.normalScale);n.roughnessMap=m.roughnessMap;n.roughness=.88;n.metalness=0;n.envMapIntensity=.65;return n};
  o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
 });
 const mixer=new T.AnimationMixer(gltf.scene),actions=Object.fromEntries(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]));
 for(const name of ['Idle','Walk','Run'])if(!actions[name])throw Error('人物缺少动作：'+name);
 let current=null,mode='',speed=0,visible=true;
 const previous=new T.Vector3(),delta=new T.Vector3(),direction=new T.Vector3(),side=new T.Vector3(),target=new T.Vector3(),desired=new T.Vector3(),rayDirection=new T.Vector3(),ray=new T.Raycaster();
 const targets=[world.colliders,carCollider];ray.firstHitOnly=true;
 function action(name){if(mode===name)return;const next=actions[name];next.reset().setEffectiveWeight(1).play();if(current){if(mode!=='Idle'&&name!=='Idle')next.time=current.time/current.getClip().duration*next.getClip().duration;current.crossFadeTo(next,.22,false)}current=next;mode=name}
 function sync(){actor.position.copy(playerCamera.position);actor.position.y-=1.65;previous.copy(actor.position);speed=0;action('Idle')}
 function follow(dt,snap=false){
  playerCamera.getWorldDirection(direction);side.crossVectors(direction,T.Object3D.DEFAULT_UP).normalize();
  target.copy(actor.position).add(new T.Vector3(0,1.24,0));
  desired.copy(target).addScaledVector(direction,-4.15).addScaledVector(side,.5);desired.y=Math.max(actor.position.y+.55,desired.y+.65);
  rayDirection.subVectors(desired,target);const distance=rayDirection.length();ray.set(target,rayDirection.normalize());ray.far=distance+.25;
  const hit=ray.intersectObjects(targets,true)[0];if(hit)desired.copy(ray.ray.at(Math.max(.25,hit.distance-.32),new T.Vector3()));
  if(snap)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-12*dt));
  camera.lookAt(target);camera.fov=58;camera.updateProjectionMatrix();
 }
 function update(dt,{active=true,frozen=false,sprinting=false}={}){
  actor.visible=active;visible=active;if(!active)return;
  actor.position.copy(playerCamera.position);actor.position.y-=1.65;delta.subVectors(actor.position,previous);delta.y=0;
  const measured=dt>0?Math.min(8,delta.length()/dt):0;previous.copy(actor.position);
  if(!frozen){speed=T.MathUtils.damp(speed,measured,12,dt);if(delta.lengthSq()>1e-7){const yaw=Math.atan2(delta.x,delta.z),diff=Math.atan2(Math.sin(yaw-actor.rotation.y),Math.cos(yaw-actor.rotation.y));actor.rotation.y+=diff*(1-Math.exp(-14*dt))}
   action(speed<.09?'Idle':sprinting&&speed>1.8?'Run':'Walk');current.setEffectiveTimeScale(mode==='Idle'?1:mode==='Walk'?1.8*T.MathUtils.clamp(speed/1.35,.25,1.4):T.MathUtils.clamp(speed/3.1,.65,1.3));mixer.update(dt);
  }
  if(!frozen)follow(dt);
 }
 function resetView(){sync();playerCamera.getWorldDirection(direction);actor.rotation.y=Math.atan2(direction.x,direction.z);follow(0,true);mixer.update(1/60)}
 resetView();return {actor,mixer,actions,update,resetView,sync,get mode(){return mode},get speed(){return speed},get visible(){return visible},get position(){return actor.position}};
}
