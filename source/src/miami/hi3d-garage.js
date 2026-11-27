import * as T from 'three/webgpu';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {PAINT_PRESETS,DEFAULT_PAINT} from './hi3d-paint-state.js';
import {createGarageFloor} from './hi3d-garage-floor.js';
import {GARAGE,insideGarage,inPaintBay} from './hi3d-garage-state.js';
import {buildModelBvh} from '../world/bvh.js';
import {pmremTexture} from 'three/tsl';
import {bindEnvironment} from './hi3d-environment-binding.js';

// One fixed workshop in the driving scene, sharing its camera, renderer and loop.
export function createGarage({renderer,scene:worldScene,camera,root,world,asset,paint,notify,onClose}){
 const scene=new T.Scene();scene.background=new T.Color(0x0d1520);
 const architecture=new T.Group();architecture.name='VeloraMotorAtelier';architecture.userData.sparc3dPhysicalUnits={version:1,unit:'meter'};scene.add(architecture);

 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.85,0);controls.minDistance=5.5;controls.maxDistance=8.05;controls.minPolarAngle=1.05;controls.maxPolarAngle=1.43;controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.07;controls.enabled=false;
 function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 const material=(name,color,roughness,metalness=0)=>new T.MeshStandardNodeMaterial({name,color,roughness,metalness});
 const wall=material('GarageStructuralWall',0x1d2631,.58),floor=material('GarageSubfloor',0x171f29,.6,.1),dark=material('GarageGunmetal',0x182331,.4,.75),steel=material('GarageSteel',0x6d7988,.3,.85);
 const enamel=new T.MeshPhysicalNodeMaterial({name:'GraphiteEnamelPanels',color:0x3a434f,roughness:.23,metalness:.6,clearcoat:.85,clearcoatRoughness:.12});
 const glow=(name,c,p)=>new T.MeshStandardNodeMaterial({name,color:c,emissive:c,emissiveIntensity:p,roughness:.4});
 const white=glow('GarageWhiteSoftbox',0xe5edff,3),pink=glow('GarageRoseAccent',0xdb55a7,2),teal=glow('GarageCyanAccent',0x54c4d0,2);
 function mesh(geo,m,name){const o=new T.Mesh(geo,m);o.name=name;architecture.add(o);o.castShadow=true;o.receiveShadow=true;return o}
 let serial=0;function box(x,y,z,w,h,d,m,name){const o=mesh(new T.BoxGeometry(w,h,d),m,name||m.name+'_'+serial++);o.position.set(x,y,z);return o}
 box(0,-.12,0,18,.2,19,floor,'GarageFloor');for(const args of [[0,2.7,-9.1,18,5.6,.25],[-8.7,2.7,-.2,.25,5.6,18],[8.7,2.7,-.2,.25,5.6,18],[0,5.45,-.2,17.5,.22,18]])box(...args,args[1]>5?dark:wall).castShadow=false;
 const polishedFloor=createGarageFloor(scene,worldScene);
 for(const x of [-8.53,8.53])for(const z of [-7.4,-4.4,-1.4,1.6,4.6,7.6])for(const y of [1.35,3.72])box(x,y,z,.09,2.28,2.91,enamel,'EnamelWallPanel').castShadow=false;
 for(let x=-7.7;x<8.3;x+=1.93)for(const y of [1.35,3.72])box(x,y,-8.90,1.86,2.28,.11,enamel,'RearEnamelPanel').castShadow=false;
 // Deep wall ribs, equipment doors, lightboxes and a real open front define the room.
 for(const x of [-8.5,8.5])for(const z of [-8,-5,-2,1,4,7]){box(x,2.65,z,.20,5.3,.18,steel);box(x,2.4,z+.25,.04,3.5,.1,x<0?pink:teal)}
 for(const x of [-2.6,2.6]){box(x,5.22,-.4,.46,.12,8.3,dark);box(x,5.12,-.4,.30,.04,7.7,white)}
 for(const x of [-5.6,-2.8,0,2.8,5.6])for(const z of [-6,-2,2,6]){box(x,5.21,z,1.85,.12,1.38,steel,'CeilingPanelFrame');box(x,5.13,z,1.62,.035,1.16,white,'CeilingDiffusionPanel')}
 for(let i=0;i<8;i++)box(-3.9+i*1.1,4.3,-5.9,.055,1.1,.15,steel);
 for(const x of [-1.9,1.9])box(x,.002,0,.055,.01,6.9,steel);for(const z of [-3.5,3.5])box(0,.002,z,3.85,.01,.055,steel);
 box(-4.5,.94,-3.6,1.6,.10,3.4,steel);box(-4.6,.48,-3.6,1.4,.86,3.3,dark);
 for(const z of [-4.7,-3.7,-2.7])for(const y of [.24,.49,.74]){box(-3.88,y,z,.06,.035,.65,steel);box(-3.85,y+.08,z,.035,.07,.16,steel)}
 box(4.8,1.5,-3.6,1.2,2.9,3.3,dark);for(const z of [-4.5,-3.6,-2.7]){box(4.16,1.5,z,.06,2.65,.045,steel);box(4.12,1.5,z+.25,.08,.25,.03,steel)}
 // Reuse complete wheel assemblies, retaining the supplied geometry and materials.
 const wheel=asset.getObjectByName('RearLeftSpin');if(wheel)for(const z of [-4.4,-2.5]){const w=wheel.clone(true);w.name='GarageSpareWheel';w.position.set(-4.3,1.48,z);w.rotation.set(0,Math.PI/2,0);architecture.add(w)}
 // Neon atelier revision: three structural light arches, split-colour floor framing and a wall emblem.
 function neonPath(points,r,m,name,closed=false){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'centripetal',.5);return mesh(new T.TubeGeometry(curve,Math.max(36,points.length*8),r,8,closed),m,name)}
 for(const z of [-4.8,-.3]){
  const shape=[[-4.95,.15,z],[-4.95,3.8,z],[-4.15,5.08,z],[4.15,5.08,z],[4.95,3.8,z],[4.95,.15,z]];
  neonPath(shape,.13,dark,'StructuralLightArch');
  neonPath(shape.slice(0,3).concat([[0,5.08,z]]),.036,pink,'RoseArchLight');
  neonPath([[0,5.08,z],...shape.slice(3)],.036,teal,'CyanArchLight');
 }
 neonPath([[-3.15,.025,4],[-3.15,.025,-4],[-2.4,.025,-4.6],[0,.025,-4.6]],.025,pink,'RoseFloorOutline');
 neonPath([[0,.025,-4.6],[2.4,.025,-4.6],[3.15,.025,-4],[3.15,.025,4],[2.4,.025,4.6],[-2.4,.025,4.6],[-3.15,.025,4]],.025,teal,'CyanFloorOutline');
 for(const x of [-2.25,2.25])for(let z=-3.7;z<3.8;z+=.75)box(x,.007,z,.045,.015,.38,x<0?pink:teal,'FloorGuidanceLED');
 const emblem=mesh(new T.TorusGeometry(1.45,.036,8,128),pink,'AtelierNeonEmblem');emblem.position.set(-1.4,2.75,-5.77);
 neonPath([[-2.18,3.35,-5.7],[-1.42,1.95,-5.7],[-.48,3.35,-5.7]],.045,teal,'AtelierEmblemV');
 for(const x of [-8.52,8.52])for(const y of [1.1,3.7])box(x,y,-.5,.035,.045,16.7,x<0?pink:teal,'WallNeonBand');
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=256;const cx=canvas.getContext('2d');cx.fillStyle='#dbe7ed';cx.font='400 104px sans-serif';cx.textAlign='center';cx.fillText('VELORA MOTOR ATELIER',768,120);cx.fillStyle='#8b9cab';cx.font='27px sans-serif';cx.fillText('COLOUR LAB  /  PEARL FINISHES  /  EST. 2026',768,190);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const signMaterial=new T.MeshStandardNodeMaterial({map:texture,emissiveMap:texture,emissive:0x718796,emissiveIntensity:.4,transparent:true,alphaTest:.05,depthWrite:false});
 const sign=mesh(new T.PlaneGeometry(6.5,1.08),signMaterial,'AtelierLettering');sign.position.set(-1.0,4.6,-5.76);sign.castShadow=false;
 const key=new T.DirectionalLight(0xe1ebff,1.8);key.position.set(2,4.8,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:20});key.shadow.normalBias=.015;key.shadow.autoUpdate=false;scene.add(key);
 const fill=new T.DirectionalLight(0xeac9ec,.8);fill.position.set(-4,3,-3);scene.add(fill);const hemi=new T.HemisphereLight(0xccdcf4,0x263244,.9);scene.add(hemi);
 const neonLights=[];for(const [x,y,z,c,p]of [[-4.6,2.3,2,0xec51af,38],[4.6,2.3,1,0x3bcde9,45],[-2,3,-5.3,0xe449a4,28],[2.2,3,-4.6,0x3ca1ff,25]]){const l=new T.PointLight(c,p,12,2);l.position.set(x,y,z);scene.add(l);l.userData.baseIntensity=p;neonLights.push(l)}
 let lighting='neon',halo=null;const environments={};
 function setLighting(value){lighting=value==='neutral'?'neutral':'neon';const n=lighting==='neon';wall.color.setHex(0x1d2631);enamel.color.setHex(n?0x354052:0x3a434f);white.emissiveIntensity=1.9;pink.emissiveIntensity=n?2.2:.12;teal.emissiveIntensity=n?2:.12;signMaterial.emissiveIntensity=n?.8:.4;key.intensity=n?1.55:1.8;fill.intensity=n?.65:.8;hemi.intensity=n?.68:.9;neonLights.forEach(l=>l.intensity=n?l.userData.baseIntensity:0);scene.environment=environments[lighting]?.texture||null;scene.environmentIntensity=n?.85:.85;if(halo)halo.strength.value=n?.18:.10;renderer.shadowMap.needsUpdate=true;key.shadow.needsUpdate=true}
 const envTarget=new T.CubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cube=new T.CubeCamera(.1,40,envTarget);cube.position.set(0,1.2,0);scene.add(cube);const pmrem=new T.PMREMGenerator(renderer);
 for(const mode of ['neutral','neon']){setLighting(mode);cube.update(renderer,scene);environments[mode]=pmrem.fromCubemap(envTarget.texture)}setLighting('neon');pmrem.dispose();envTarget.dispose();cube.removeFromParent();
 // The accepted room now occupies a fixed address in the driving district.
 const anchor=new T.Group();anchor.name='VeloraDriveInAtelier';anchor.position.set(GARAGE.x,0,GARAGE.z);anchor.rotation.y=GARAGE.yaw;worldScene.add(anchor);
 key.target.position.set(0,.8,0);fill.target.position.set(0,1,0);scene.add(key.target,fill.target);
 for(const o of [...scene.children])anchor.add(o);
 anchor.updateMatrixWorld(true);
 // One continuous collision world; furniture and walls are solid for walking and driving.
 for(const [x,y,z,w,h,d]of [[0,2.7,-9.1,18,5.6,.25],[-8.7,2.7,-.2,.25,5.6,18],[8.7,2.7,-.2,.25,5.6,18],[0,5.45,-.2,17.5,.22,18],[-4.6,.48,-3.6,1.4,.86,3.3],[4.8,1.5,-3.6,1.2,2.9,3.3],[-4.3,1.48,-4.4,1.15,1.15,1.3],[-4.3,1.48,-2.5,1.15,1.15,1.3]]){const p=anchor.localToWorld(new T.Vector3(x,y,z));world.addCollision(p.x,p.y,p.z,w,h,d,GARAGE.yaw)}
 // Entrance framing is high and wide enough for both the car and follow camera.
 box(-8.3,2.7,8.5,.5,5.4,.5,steel);box(8.3,2.7,8.5,.5,5.4,.5,steel);box(0,5.1,8.6,16.9,.65,.45,dark);box(0,4.75,8.9,16.4,.055,.06,pink);
 const entry=sign.clone();entry.name='AtelierStreetSign';entry.position.set(0,5.2,8.86);entry.scale.set(1.8,.56,1);architecture.add(entry);
 buildModelBvh(world.colliders);buildModelBvh(polishedFloor.mesh);
 let indoors=false;
 function updateRoom(p){indoors=insideGarage(p);const near=Math.hypot(p.x-GARAGE.x,p.z-GARAGE.z)<26;const n=lighting==='neon';key.intensity=indoors?(n?1.55:1.8):0;fill.intensity=indoors?(n?.65:.8):0;hemi.intensity=indoors?(n?.68:.9):0;neonLights.forEach(l=>l.intensity=near&&n?l.userData.baseIntensity:0);return indoors}
 const streetEnv=worldScene.environment;const streetIntensity=worldScene.environmentIntensity;
 const environment=bindEnvironment(worldScene,pmremTexture(streetEnv));
 function applyEnvironment(p){updateRoom(p);environment.set(indoors?environments[lighting].texture:streetEnv,indoors?.85:streetIntensity)}
 const orbitRay=new T.Raycaster(),orbitDirection=new T.Vector3();orbitRay.firstHitOnly=true;
 function resetView(){const p=anchor.localToWorld(new T.Vector3(5.6,2.7,5.2));camera.clearViewOffset();camera.fov=43;if(innerWidth>1000)camera.setViewOffset(innerWidth,innerHeight,150,0,innerWidth,innerHeight);camera.position.copy(p);controls.target.copy(root.position).add(new T.Vector3(0,.85,0));camera.updateProjectionMatrix();controls.update()}
 updateRoom({x:0,z:0});
 const panel=document.createElement('section');panel.id='garage-panel';panel.hidden=true;panel.innerHTML=`<div class="garage-heading"><small>VELORA MOTOR ATELIER / 01</small><h2>车漆工坊</h2><p>拖动绕车 · 滚轮缩放<br>实景工位 · 同一辆车<br>确认后直接驾车驶出</p></div><fieldset id="paint-presets"><legend>车漆方案</legend>${PAINT_PRESETS.map(p=>`<button type="button" data-paint="${p.id}" aria-pressed="false" style="--swatch:${p.color}"><span></span>${p.label}</button>`).join('')}</fieldset><label class="paint-custom">自选颜色 <input id="paint-color" type="color" value="#df8ec9"></label><label>漆面粗糙度 <output id="roughness-value"></output><input id="paint-roughness" type="range" min="0.12" max="0.55" step="0.01"></label><label>清漆强度 <output id="clearcoat-value"></output><input id="paint-clearcoat" type="range" min="0" max="1" step="0.01"></label><label>虹彩强度 <output id="iridescence-value"></output><input id="paint-iridescence" type="range" min="0" max="0.5" step="0.01"></label><p id="paint-status" aria-live="polite">仅调整车身漆面；玻璃、轮胎与灯具保持各自材质。</p><div class="garage-actions"><button id="paint-reset">恢复原色</button><button id="garage-view-reset">重置视角</button><button id="paint-cancel">取消改色</button><button id="paint-apply">确认 · 继续驾驶</button></div><small>确认后保存到本机浏览器，模型原文件保持原样。</small>`;
 document.getElementById('miami-ui').append(panel);
 panel.querySelector('.garage-heading').insertAdjacentHTML('beforeend','<label class="garage-light-label">展示灯光<select id="garage-lighting" aria-label="车库灯光"><option value="neon">霓虹展示</option><option value="neutral">中性验色</option></select></label>');
 const $=id=>panel.querySelector('#'+id);let active=false;
 $('garage-lighting').onchange=()=>{setLighting($('garage-lighting').value);applyEnvironment(root.position)};
 function sync(){const p=paint.draft;for(const b of panel.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(b.dataset.paint===p.preset));$('paint-color').value=p.color;for(const key of ['roughness','clearcoat','iridescence']){$('paint-'+key).value=p[key];$(key+'-value').textContent=p[key].toFixed(2)}$('paint-status').textContent=p.preset==='original'?'原作粉紫贴图方案；改色后使用去色纹理细节。':'正在预览。确认后生效，取消恢复上次方案。'}
 function preview(p){paint.preview(p);sync()}
 for(const b of panel.querySelectorAll('[data-paint]'))b.onclick=()=>{const preset=PAINT_PRESETS.find(p=>p.id===b.dataset.paint);preview(preset.id==='original'?{...DEFAULT_PAINT}:{...paint.draft,preset:preset.id,color:preset.color})};
 $('paint-color').oninput=()=>preview({...paint.draft,preset:'custom',color:$('paint-color').value});
 for(const key of ['roughness','clearcoat','iridescence'])$('paint-'+key).oninput=()=>preview({...paint.draft,...key==='roughness'&&paint.draft.preset==='original'?{preset:'custom'}:{},[key]:Number($('paint-'+key).value)});
 $('paint-reset').onclick=()=>preview({...DEFAULT_PAINT});$('garage-view-reset').onclick=resetView;
 function close(apply){if(!active)return;let saved=true;if(apply){saved=paint.commit().saved}else paint.cancel();active=false;panel.hidden=true;controls.enabled=false;renderer.shadowMap.needsUpdate=true;onClose(apply);if(apply)notify(saved?'车漆已应用并保存到本机':'车漆已应用，本机存储不可用；关闭页面后不会保存');else notify('已取消，恢复上次车漆')}
 $('paint-cancel').onclick=()=>close(false);$('paint-apply').onclick=()=>close(true);
 return {scene:worldScene,camera,architecture,anchor,car:asset,controls,polishedFloor,environments,get active(){return active},get lighting(){return lighting},get indoors(){return indoors},setLighting,updateRoom:applyEnvironment,inside:insideGarage,inBay:inPaintBay,open(){active=true;paint.begin();sync();panel.hidden=false;controls.enabled=true;resetView();key.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true},close,update(){if(active){controls.update();orbitDirection.subVectors(camera.position,controls.target);const distance=orbitDirection.length();orbitRay.set(controls.target,orbitDirection.normalize());orbitRay.far=distance;const hit=orbitRay.intersectObjects(world.colliders.children,false)[0];if(hit&&hit.distance>3.2)camera.position.copy(orbitRay.ray.at(hit.distance-.35,new T.Vector3()))}},resize};
}
