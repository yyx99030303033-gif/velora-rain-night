import * as T from 'three/webgpu';
import {color,mix,smoothstep,positionWorld,cameraPosition,vec4,vec3,dot} from 'three/tsl';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {applyCyberLayer} from './hi3d-cyber-layer.js';
import {createMiamiPost} from './hi3d-post.js';
import {createMiamiWeather} from './hi3d-weather.js';
import {createPaintController} from './hi3d-paint.js';
import {createGarage} from './hi3d-garage.js';
import {syncVehicleTransform} from './hi3d-vehicle-transform.js';
import {createBayLatch} from './hi3d-garage-state.js';
import {BOOST,createBoostState,resetBoost,stepBoost,boostSpeedLimit} from './hi3d-boost-state.js';
import {createExhaustEffect} from './hi3d-exhaust.js';
import {createBoostFocus} from './hi3d-boost-focus.js';
import {createVehicleAudio} from './hi3d-vehicle-audio.js';
import {RACING_HUD_MARKUP,createRacingHud} from './hi3d-racing-hud.js';
import {createRenderer} from '../bootstrap/createRenderer.js';
import {createWalkControls} from '../controls/createWalkControls.js';
import {createCloudSky} from '../clouds/createCloudSky.js';
import {performanceProfile,applyDevicePerformanceDefaults} from '../platform/performanceProfile.js';
import {buildModelBvh} from '../world/bvh.js';
import {preparePinkHypercarMaterials} from '../world/car/hi3d-pinkHypercarMaterials.js';
import {stepVehicle} from '../coast/physics.js';
import {createMiamiWorld} from './hi3d-world.js';
import {SPAWN,DISTRICT,footprintInside,safeExit,roadPoint} from './hi3d-route.js';
import {createDeliveryUI} from './hi3d-delivery.js';
import './hi3d-style.css';
import {createStreetCharacter} from './hi3d-character.js';
import {applyRainFinish} from './hi3d-rain-finish.js';
import {createAdaptiveDprController} from '../platform/adaptiveDpr.js';

document.title='VELORA · 霓虹雨夜';
document.body.innerHTML=`<main id="miami-ui"><header><div><b>VELORA</b><span>AFTERGLOW DISTRICT</span></div><p>雨夜 · 城市送车 <i>04</i></p></header><div id="loading"><div id="loading-bg" style="background-image:url('loading-keyart.png')"></div><div id="loading-rain"></div><div id="loading-scan"></div><span class="lp-corner lp-c1"></span><span class="lp-corner lp-c2"></span><span class="lp-corner lp-c3"></span><span class="lp-corner lp-c4"></span><span class="lp-hud lp-hud-tl">VELORA // SYSTEM BOOT</span><span class="lp-hud lp-hud-tr">AFTERGLOW DISTRICT · 04</span><span class="lp-hud lp-hud-bl">NIGHT SHIFT / RAIN</span><span class="lp-hud lp-hud-br">BUILD 19</span><div id="loading-core"><div class="lp-emblem"><b>V</b></div><div class="lp-logo">VELORA</div><small class="lp-sub">AFTERGLOW / MOTOR ATELIER</small><h1 class="lp-title">霓虹亮起，雨又落下。</h1><p id="load-status">正在准备街区与车辆…</p><div id="loading-progress" role="progressbar" aria-label="加载进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="lp-head"><span id="loading-step">阶段 01 · 街区</span><b id="loading-pct">0%</b></div><div class="lp-track"><i id="loading-fill"></i><span class="lp-sheen"></span><span class="lp-ticks"></span></div><div class="lp-steps"><span class="lp-step active"><em>01</em>街区</span><span class="lp-step"><em>02</em>车辆</span><span class="lp-step"><em>03</em>反射</span><span class="lp-step"><em>04</em>预热</span></div></div></div></div><aside id="drive-near" hidden><small>PINK / LAVENDER HYPERCAR</small><button id="enter-car">上车 <kbd>E</kbd></button></aside><section id="driving" class="race-hud" hidden>${RACING_HUD_MARKUP}</section><aside id="garage-near" hidden>已进入车漆工位 · 停稳自动改色<br><small>F 重新打开工坊 · E 下车</small></aside><section id="pause-panel" hidden><small>AFTERGLOW / PAUSED</small><h2>稍作停留</h2><button id="resume-game">继续驾驶 / 步行</button><button id="sound-toggle">声音：开启 · M</button><button id="reset-car">车辆与委托回到酒店</button></section><footer><p id="hint">WASD 行走 · Shift 跑步 · 拖动观察 · 靠近车辆按 E 上车</p><span>酒店街角 / 东区环线 / VELORA 车漆工坊</span><small>Threejs-Punk 技术基础 · Anderson Mancini / Sunag</small></footer><output id="notice" aria-live="polite"></output></main>`;
document.body.classList.add('is-loading');
const $=id=>document.getElementById(id);let timer;
const loadBar=$('loading-progress'),loadFill=$('loading-fill'),loadPct=$('loading-pct'),loadStep=$('loading-step'),loadSteps=[...document.querySelectorAll('.lp-step')];
const LOAD_STAGES=['街区','车辆','反射','预热'];let loadValue=0;
function setLoad(p,label,stage=null){
 loadValue=Math.min(100,Math.max(loadValue,Number.isFinite(p)?p:0));
 loadFill.style.transform=`scaleX(${loadValue/100})`;
 loadPct.textContent=`${Math.round(loadValue)}%`;
 loadBar.setAttribute('aria-valuenow',String(Math.round(loadValue)));
 if(label)$('load-status').textContent=label;
 if(stage!=null){
  loadStep.textContent=`阶段 ${String(stage+1).padStart(2,'0')} · ${LOAD_STAGES[stage]}`;
  loadSteps.forEach((el,i)=>{el.classList.toggle('active',i===stage&&loadValue<100);el.classList.toggle('done',i<stage||loadValue>=100)});
 }
}
function failLoad(e){
 loadBar.classList.add('failed');loadPct.textContent='—';loadStep.textContent='LOAD FAILED';
 const msg=String(e?.message||e||'').replace(/[。.\s]+$/,'');
 $('load-status').textContent='加载失败：'+msg;
}
const notify=t=>{$('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3500)};

const boostFocus=createBoostFocus();
async function init(){
 applyDevicePerformanceDefaults();performanceProfile.maxPixelRatio=1.25;performanceProfile.groundResolutionScale=.42;performanceProfile.groundReflectionFrameSkip=2;
 setLoad(6,'正在启动渲染器…',0);
 const {renderer}=await createRenderer();renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.domElement.style.opacity=1;renderer.domElement.style.zIndex=0;renderer.toneMappingExposure=1.02;
 if(renderer.backend.isWebGLBackend)throw Error('当前环境未启用 WebGPU，请使用支持 WebGPU 的 Chrome/Edge。');
 setLoad(10,'渲染器就位，正在准备街区…',0);
 const scene=new T.Scene();scene.fog=new T.FogExp2(0x25394c,.0040);
 const camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.08,620);camera.layers.enable(2);const playerCamera=camera.clone();
 function walkingStart(){camera.clearViewOffset();camera.fov=58;camera.updateProjectionMatrix();camera.position.set(1.8,1.65,12.5);camera.lookAt(-6.6,1.1,1.2);playerCamera.copy(camera,false)}walkingStart();
 const hemi=new T.HemisphereLight(0xabc5e0,0x28313c,.88);scene.add(hemi);
 const sun=new T.DirectionalLight(0xc8dfed,1.45);sun.position.set(-60,55,-95);sun.target.position.set(0,0,-10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:190});sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;scene.add(sun,sun.target);
 setLoad(12,'正在准备街区与车辆…',0);
 const world=await createMiamiWorld(scene);await applyCyberLayer(world,scene);
 setLoad(24,'街区就位，正在准备天空…',1);
 // Stable light identities avoid new shader variants whenever the nearest pole changes.
 world.streetLightFixtures=world.streetLights.map(l=>({position:l.position.clone(),target:l.target.position.clone(),color:l.color.clone(),intensity:l.intensity}));
 const lightPool=world.streetLights.slice(0,6);for(const l of world.streetLights.slice(6)){scene.remove(l,l.target)}world.streetLights=lightPool;
 const streetPoints=[];scene.traverse(o=>{if(o.isPointLight)streetPoints.push(o)});const pointFixtures=streetPoints.map(l=>({position:l.position.clone(),color:l.color.clone(),intensity:l.intensity,distance:l.distance})),pointPool=streetPoints.slice(0,6);for(const l of streetPoints.slice(6))scene.remove(l);
 setLoad(25,'正在准备天空…',1);
 const sky=await createCloudSky(scene,{radius:520,verticalOffset:-30,uvYOffset:.08});sky.material.fog=false;sky.setSkyTop(0x101c32);sky.setSkyBottom(0x566079);sky.setCloudDarkColor(0x1b2a3c);sky.setCloudLightColor(0x667489);sky.setCloudDensity(1.22);sky.setOpacity(.82);sky.setSpeed(.026);sky.setContrast(.88);
 setLoad(33,'天空就位，正在装载粉紫超跑…',1);
 const cloudColor=sky.material.colorNode,skyY=positionWorld.sub(cameraPosition).normalize().y,twilight=mix(color(0x47536c),color(0x10253d),smoothstep(-.025,.40,skyY));
 sky.material.colorNode=vec4(twilight.mul(dot(cloudColor.rgb,vec3(.2126,.7152,.0722)).mul(1.5).add(.35)),1);
 const asset=(await new Promise((resolve,reject)=>new GLTFLoader().load('models/pink-hypercar/hi3d-pink-hypercar-web.glb',g=>resolve(g),e=>{const total=e.total||37954404;setLoad(33+45*Math.min(1,e.loaded/total),'正在装载粉紫超跑…',1)},reject))).scene;
 setLoad(80,'车辆就位，正在采集街区反射…',2);
 const vehicle=preparePinkHypercarMaterials(asset),paint=createPaintController(vehicle.materials),root=new T.Group();root.name='CarWorldRoot';scene.add(root);root.add(asset);const rainFinish=applyRainFinish({scene,world,root});
 asset.updateMatrixWorld(true);asset.position.y=-new T.Box3().setFromObject(asset).min.y+.006;asset.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const carCollider=new T.Mesh(new T.BoxGeometry(2.84,1.45,5.48),new T.MeshBasicNodeMaterial());carCollider.position.y=.74;carCollider.visible=false;root.add(carCollider);buildModelBvh(carCollider);
 const state={...SPAWN};let mode='walk',running=false,headlightsOn=true,paused=false,menuPaused=false,delivery=null,walk=null;const keys={},bayLatch=createBayLatch(),boost=createBoostState();
 const audio=createVehicleAudio({onStatus({muted,unavailable}){ $('sound-toggle').textContent=unavailable?'声音暂不可用':muted?'声音：静音 · M':'声音：开启 · M'}}),exhaust=createExhaustEffect(root);
 $('sound-toggle').textContent=audio.status.muted?'声音：静音 · M':'声音：开启 · M';$('sound-toggle').onclick=()=>audio.toggleMute();
 const drivingHud=createRacingHud($('driving'));
 function syncCar(){syncVehicleTransform(root,state)}syncCar();
 setLoad(81,'正在采集街区反射并接通实体车库…',2);
 const cubeTarget=new T.CubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cube=new T.CubeCamera(.2,340,cubeTarget);cube.position.set(SPAWN.x,1.2,SPAWN.z);scene.add(cube);root.visible=false;world.ground.mesh.visible=false;renderer.shadowMap.needsUpdate=true;cube.update(renderer,scene);root.visible=true;world.ground.mesh.visible=true;
 const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromCubemap(cubeTarget.texture);scene.environment=env.texture;scene.environmentIntensity=.72;cube.removeFromParent();cubeTarget.dispose();pmrem.dispose();
 setLoad(86,'实体车库已接通，正在接入街区人物…',2);
 let returnView=null;
 function stopExhaust(){boost.active=false;boost.intensity=0;exhaust.update(0,0)}
 function clear(){for(const k of Object.keys(keys))delete keys[k];walk?.resetInput();stopExhaust();audio.silence()}
 function hint(){ $('hint').textContent=mode==='drive'?'WASD 驾驶 · Shift 氮气 · L 车灯 · H 喇叭 · E 下车':mode==='garage'?'拖动绕车 · 滚轮缩放 · 确认后继续驾驶 · Esc 取消':'WASD 行走 · Shift 跑步 · 拖动观察 · 靠近车辆按 E 上车'}
 const garage=createGarage({renderer,scene,camera,root,world,asset,paint,notify,onClose(){
  clear();mode='drive';running=true;bayLatch.close();camera.clearViewOffset();camera.fov=returnView.fov;camera.position.copy(returnView.position);camera.quaternion.copy(returnView.quaternion);camera.updateProjectionMatrix();walk.setActive(false);$('driving').hidden=false;hint();renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;
 }});
 // Ground-only probes include the indoor floor, without roof or car hits.
 const walkGround=new T.Group();walkGround.add(world.side.clone(),world.ground.mesh.clone());const indoorGround=garage.polishedFloor.mesh.clone();indoorGround.applyMatrix4(garage.anchor.matrixWorld);walkGround.add(indoorGround);walkGround.updateMatrixWorld(true);
 walkingStart();walk=createWalkControls({camera:playerCamera,domElement:renderer.domElement,colliders:[world.colliders,carCollider],model:walkGround,baseFov:58,settings:{pointerLock:false,dragLook:true,eyeHeight:1.65,playerRadius:.34,crouchMultiplier:1,moveSpeed:1.35,sprintMultiplier:2.3,sprintFovBoost:0,maxStepUp:.3}});walk.setActive(true);
 const character=await createStreetCharacter({scene,camera,playerCamera,world,carCollider,onProgress:e=>{const total=e.total||14138208;setLoad(86+7*Math.min(1,e.loaded/total),'正在接入街区人物…',2)}});
 setLoad(94,'人物就位，正在接通雨与后处理…',2);
 function pauseMenu(value){menuPaused=value;clear();$('pause-panel').hidden=!value;walk.setActive(mode==='walk'&&!value)}
 function enter(){if(mode!=='walk'||paused||menuPaused)return false;if(Math.hypot(playerCamera.position.x-state.x,playerCamera.position.z-state.z)>5.7){notify('请先步行靠近车辆');return false}clear();mode='drive';running=true;character.actor.visible=false;audio.unlock();walk.setActive(false);$('drive-near').hidden=true;$('driving').hidden=false;hint();return true}
 function leave(){if(mode!=='drive')return false;if(Math.abs(state.speed)>.3){notify('请先停稳，再按 E 下车');return false}const p=safeExit(state,world.isFree);if(!p){notify('车侧空间不足，请移车后下车');return false}clear();mode='walk';running=false;state.speed=0;state.braking=false;camera.fov=58;camera.updateProjectionMatrix();playerCamera.position.set(p.x,1.65,p.z);playerCamera.lookAt(state.x,1.25,state.z);walk.setActive(true);walk.snapCameraToGround();walk.syncEulerFromCamera();character.actor.visible=true;character.resetView();$('driving').hidden=true;$('garage-near').hidden=true;hint();return true}
 function reset(){if(garage.active)garage.close(false);Object.assign(state,SPAWN);resetBoost(boost);mode='walk';running=false;clear();bayLatch.reset();syncCar();walkingStart();walk.setActive(true);walk.syncEulerFromCamera();character.actor.visible=true;character.resetView();$('driving').hidden=true;$('drive-near').hidden=true;delivery?.onReset();vehicle.wheels.forEach(w=>w.spin.rotation.x=0);pauseMenu(false);hint();renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;notify('车辆和委托已回到酒店停车位')}
 function openGarage(){if(mode!=='drive'||paused||menuPaused||!garage.inBay(state)){notify('请先驶入 VELORA 车库，摆正并停在灯框内');return false}returnView={position:camera.position.clone(),quaternion:camera.quaternion.clone(),fov:camera.fov};clear();state.speed=0;mode='garage';running=false;walk.setActive(false);$('driving').hidden=true;$('drive-near').hidden=true;$('garage-near').hidden=true;garage.open();hint();return true}
 $('enter-car').onclick=enter;$('reset-car').onclick=reset;$('resume-game').onclick=()=>pauseMenu(false);
 const driveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
 // Merely loading, walking or clicking the page must not start ambient rain audio.
 // First activation is entering the car or explicitly enabling sound with M/menu.
 window.addEventListener('pointerdown',()=>{if(!paused&&!menuPaused)audio.resume()},{passive:true});
 window.addEventListener('keydown',e=>{
  if(e.target.closest?.('input,select,textarea')&&!(mode==='garage'&&['Escape','KeyE'].includes(e.code)))return;
  if(e.code==='KeyM'&&!e.repeat){audio.toggleMute();return}
  if(!paused&&!menuPaused&&(driveKeys.includes(e.code)||['KeyE','KeyH','KeyF'].includes(e.code)))audio.resume();
  if(mode==='garage'){if(!e.repeat&&e.code==='Escape'){garage.close(false);e.preventDefault()}else if(!e.repeat&&e.code==='KeyE'){garage.close(false);leave();e.preventDefault()}return}
  if(e.code==='Escape'&&!e.repeat){pauseMenu(!menuPaused);e.preventDefault();return}if(paused||menuPaused)return;
  if(driveKeys.includes(e.code)){keys[e.code]=true;if(e.code==='KeyS'||e.code==='ArrowDown')stopExhaust();e.preventDefault()}
  if(e.code==='KeyE'&&!e.repeat){mode==='walk'?enter():leave();e.preventDefault()}
  if(e.code==='KeyF'&&!e.repeat&&mode==='drive')openGarage();
  if(e.code==='KeyH'&&!e.repeat&&mode==='drive')audio.horn();
  if(e.code==='KeyL'&&!e.repeat&&mode==='drive'){headlightsOn=!headlightsOn;notify(headlightsOn?'近光灯已开启':'近光灯已关闭');e.preventDefault()}
 });window.addEventListener('keyup',e=>{delete keys[e.code];if((e.code==='ShiftLeft'||e.code==='ShiftRight')&&!keys.ShiftLeft&&!keys.ShiftRight||['KeyW','ArrowUp'].includes(e.code)&&!keys.KeyW&&!keys.ArrowUp)stopExhaust()});
 window.addEventListener('blur',()=>{clear();audio.suspend()});window.addEventListener('focus',()=>{clear()});document.addEventListener('visibilitychange',()=>{clear();paused=document.hidden;if(paused)audio.suspend()});window.addEventListener('pagehide',()=>{clear();audio.suspend()});
 const down=(a,b)=>!!(keys[a]||keys[b]),mapLook=new T.Vector3();
 delivery=createDeliveryUI({scene,world,notify,resetVehicle:reset,exitVehicle:leave,getContext(){playerCamera.getWorldDirection(mapLook);return {car:state,player:mode==='drive'||mode==='garage'?{x:state.x,z:state.z}:{x:playerCamera.position.x,z:playerCamera.position.z},yaw:mode==='drive'||mode==='garage'?state.yaw:Math.atan2(mapLook.x,mapLook.z),mode,running,paused:paused||menuPaused||mode==='garage'}}});
 const weather=await createMiamiWeather({scene,renderer,camera,world,sky,extraHide:[exhaust.flames]}),post=createMiamiPost(renderer,scene,camera),pipeline=post.pipeline;
 setLoad(95,'雨与后处理已接通，正在预热…',3);
 // Warm the workshop's first beauty, AO, shadow and planar-reflection draws while
 // the loading overlay is still present. No second animation loop or background
 // compile competes with driving. Restore every temporarily changed scene value.
 setLoad(96,'正在预热车库灯光与反射，避免首次驶入停顿…',3);
 const warmupStart=performance.now(),warmCamera=camera.clone(),actorVisible=character.actor.visible;
 const warmLights=[hemi,sun,...lightPool,...pointPool],warmIntensities=warmLights.map(l=>l.intensity);
 const previousTarget=renderer.getRenderTarget(),previousMRT=renderer.getMRT();
 const presentLoader=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));
 async function warmView(reflector){
  camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);sky.update(camera,0);
  await post.compile();
  // The shared reflection contract updates once every two calls.
  reflector.mesh.updateMatrixWorld(true);reflector.updateReflection(renderer,camera);reflector.updateReflection(renderer,camera);
  post.syncCamera();pipeline.render();
  await renderer.backend.device.queue.onSubmittedWorkDone();
  await presentLoader();
 }
 try{
  await presentLoader();character.actor.visible=false;root.position.set(garage.anchor.position.x,0,garage.anchor.position.z);root.rotation.set(0,Math.PI,0);root.updateMatrixWorld(true);
  garage.updateRoom(root.position);hemi.intensity=.18;sun.intensity=0;for(const l of [...lightPool,...pointPool])l.intensity=0;rainFinish.update({running:true,indoors:true});
  camera.position.copy(garage.anchor.localToWorld(new T.Vector3(5.6,2.7,5.2)));camera.lookAt(root.position.clone().add(new T.Vector3(0,.85,0)));await warmView(garage.polishedFloor);setLoad(97,'正在预热车库灯光…',3);
  camera.position.copy(garage.anchor.localToWorld(new T.Vector3(0,3.8,0)));camera.lookAt(garage.anchor.localToWorld(new T.Vector3(0,1.2,8)));await warmView(garage.polishedFloor);setLoad(98,'正在预热街区反射…',3);
 }finally{
  syncCar();camera.copy(warmCamera,false);camera.updateMatrixWorld(true);character.actor.visible=actorVisible;
  warmLights.forEach((l,i)=>l.intensity=warmIntensities[i]);garage.updateRoom(playerCamera.position);rainFinish.update({running:false,indoors:false});vehicle.setLights({running:false});
  renderer.setMRT(previousMRT);renderer.setRenderTarget(previousTarget);renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;
 }
 setLoad(99,'正在完成最后一遍光影预热…',3);
 await warmView(world.ground);
 const garageWarmupMs=performance.now()-warmupStart;
 const adaptiveDpr=createAdaptiveDprController({renderer,pipeline,targetFps:32,fpsConfirmWindows:3,droppedDPR:.85}),warmupUntil=performance.now()+9000;
 const ray=new T.Raycaster(),target=new T.Vector3(),desired=new T.Vector3(),dir=new T.Vector3(),tempCam=new T.PerspectiveCamera();
 const stats={frames:0,elapsed:0,fps:0,collisions:0,frameMs:[],garageWarmupMs};let last=performance.now(),frame=0,lightClock=1;
 function updateDriving(dt){
  if(running){let remaining=dt;while(remaining>1e-8){const h=Math.min(remaining,1/120),before={...state},back=down('KeyS','ArrowDown'),forward=down('KeyW','ArrowUp')&&!back,input={forward,back,left:down('KeyA','ArrowLeft'),right:down('KeyD','ArrowRight')};
   stepBoost(boost,{driving:true,running,forward,back,speed:state.speed,inGarage:garage.inside(state),requested:down('ShiftLeft','ShiftRight')},h);
   if(boost.active)state.speed+=BOOST.extraAcceleration*h;
   stepVehicle(state,input,h);state.speed=T.MathUtils.clamp(state.speed,-4,boostSpeedLimit(before.speed,boost.active,h));
   if(!footprintInside(state)){Object.assign(state,{x:before.x,z:before.z,yaw:before.yaw,speed:0,braking:true});boost.active=false;boost.intensity=0;stats.collisions++;if(Math.abs(before.speed)>.3)delivery.onCollision()}remaining-=h}}
  target.set(state.x+Math.sin(state.yaw)*2.6,1.2,state.z+Math.cos(state.yaw)*2.6);desired.set(state.x-Math.sin(state.yaw)*8,3.4,state.z-Math.cos(state.yaw)*8);dir.subVectors(desired,target);const distance=dir.length();ray.set(target,dir.normalize());ray.far=distance+.4;ray.firstHitOnly=true;
  const hit=ray.intersectObjects(world.colliders.children,false)[0];if(hit){if(hit.distance>4.7)desired.copy(ray.ray.at(hit.distance-.5,new T.Vector3()));else desired.set(state.x,garage.inside(state)?3.8:6.4,state.z)}
  camera.position.lerp(desired,1-Math.exp(-dt*5));tempCam.position.copy(camera.position);tempCam.lookAt(target);camera.quaternion.slerp(tempCam.quaternion,1-Math.exp(-dt*6));
  camera.fov+=(58+boost.intensity*5-camera.fov)*(1-Math.exp(-dt*6));camera.updateProjectionMatrix();
  $('speed').textContent=Math.round(Math.abs(state.speed)*3.6);$('engine-state').textContent=state.speed<-.1?'倒车':boost.active?'氮气推进中':'引擎运行 · E 停车下车';
 }
 function resize(){if(!innerWidth||!innerHeight)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();garage.resize();adaptiveDpr.onResize()}window.addEventListener('resize',resize);
 renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;
 // Browser route acceptance uses ordinary WASD/E events, not pose writes.
 window.__miami={scene,camera,playerCamera,character,renderer,world,root,asset,vehicle,headlights:rainFinish.headlights,get headlightsOn(){return headlightsOn},state,walk,stats,weather,garage,paint,delivery,boost,audio,exhaust,post,openGarage,get mode(){return mode},get running(){return running},get paused(){return paused||menuPaused},enter,leave,reset,roadPoint,footprintInside,teleport(x,z,yaw){if(!footprintInside({x,z,yaw}))throw Error('Invalid test pose');Object.assign(state,{x,z,yaw,speed:0,steer:0});syncCar()},pause(v){paused=v;clear()},ready:true};
 setLoad(100,'准备完成',3);const loadingScreen=$('loading');loadingScreen.classList.add('is-ready');document.body.classList.remove('is-loading');setTimeout(()=>loadingScreen.remove(),850);if(paint.warning)setTimeout(()=>notify(paint.warning),950);
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),raw=(now-last)/1000,dt=Math.min(raw,.1),frozen=paused||menuPaused;last=now;
  if(!frozen){if(mode==='walk'){walk.update(dt);playerCamera.position.x=T.MathUtils.clamp(playerCamera.position.x,DISTRICT.bounds.minX,DISTRICT.bounds.maxX);playerCamera.position.z=T.MathUtils.clamp(playerCamera.position.z,DISTRICT.bounds.minZ,DISTRICT.bounds.maxZ)}else if(mode==='drive')updateDriving(dt);else garage.update()}
  character.update(dt,{active:mode==='walk',frozen,sprinting:down('ShiftLeft','ShiftRight')});
  $('drive-near').hidden=mode!=='walk'||frozen||Math.hypot(playerCamera.position.x-state.x,playerCamera.position.z-state.z)>5.7;
  $('garage-near').hidden=mode!=='drive'||!garage.inside(state)||frozen;
  if(!frozen&&bayLatch.update(dt,state,mode==='drive',false))openGarage();
  if(mode!=='drive'||frozen)stepBoost(boost,{driving:false,running:false,paused:frozen},dt);
  const showFlame=!frozen&&mode==='drive'&&running&&boost.active&&down('ShiftLeft','ShiftRight')&&down('KeyW','ArrowUp')&&!down('KeyS','ArrowDown')&&!garage.inside(state);
  syncCar();exhaust.update(frozen?0:dt,showFlame?boost.intensity:0);
  $('boost-fill').style.transform='scaleX(1)';$('boost-track').setAttribute('aria-valuenow','100');$('boost-label').textContent=boost.active?'BOOST':garage.inside(state)?'LOCKED':'READY';$('driving').classList.toggle('is-boosting',boost.active);boostFocus.update(mode==='drive'&&!frozen?boost.intensity:0,mode!=='drive'||frozen);
  for(const w of vehicle.wheels){if(!frozen)w.spin.rotation.x+=state.speed*dt/(w.name.startsWith('Front')?.4941:.5049);if(w.steer)w.steer.rotation.y=state.steer}vehicle.setLights({running:mode!=='walk',braking:state.braking&&mode==='drive',headlights:headlightsOn&&mode==='drive'&&running});
  if(frame++%5===0&&(Math.abs(state.speed)>.01||character.speed>.05)){renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true}
  garage.updateRoom(mode==='drive'||mode==='garage'?state:{x:playerCamera.position.x,z:playerCamera.position.z});rainFinish.update({running:mode==='drive'&&running,indoors:garage.indoors,headlights:headlightsOn});audio.update(dt,{running:mode==='drive'&&running,speed:state.speed,throttle:down('KeyW','ArrowUp')&&!down('KeyS','ArrowDown'),braking:state.braking,steer:state.steer,boosting:boost.active,paused:frozen||mode==='garage',indoors:garage.indoors});drivingHud.update(dt,{active:mode==='drive',running,speed:state.speed,throttle:down('KeyW','ArrowUp')&&!down('KeyS','ArrowDown'),boosting:boost.active,braking:state.braking,paused:frozen});hemi.intensity=garage.indoors?.18:.88;sun.intensity=garage.indoors?0:1.45;
  const focus=mode==='walk'?playerCamera.position:root.position;if(Math.hypot(focus.x-sun.target.position.x,focus.z-sun.target.position.z)>8){sun.target.position.set(focus.x,0,focus.z);sun.position.set(focus.x-60,55,focus.z-95);sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true}
  lightClock+=dt;if(lightClock>.35){lightClock=0;const nearest=[...world.streetLightFixtures].sort((a,b)=>a.position.distanceToSquared(camera.position)-b.position.distanceToSquared(camera.position));lightPool.forEach((l,i)=>{const f=nearest[i];l.position.copy(f.position);l.target.position.copy(f.target);l.color.copy(f.color);l.intensity=!garage.indoors&&f.position.distanceToSquared(camera.position)<70*70?f.intensity:0});const close=pointFixtures.slice().sort((a,b)=>a.position.distanceToSquared(camera.position)-b.position.distanceToSquared(camera.position));pointPool.forEach((l,i)=>{const f=close[i];if(!f)return;l.position.copy(f.position);l.color.copy(f.color);l.distance=f.distance;l.intensity=!garage.indoors&&f.position.distanceToSquared(camera.position)<48*48?f.intensity:0})}
  delivery.update(frozen?0:dt);sky.update(camera,now/1000);if(!frozen){world.ground.update(dt);weather.update(dt)}camera.updateMatrixWorld(true);
  // Update one nearby planar reflection, rather than two full-scene mirrors.
  if(garage.indoors){garage.polishedFloor.mesh.updateMatrixWorld(true);garage.polishedFloor.updateReflection(renderer,camera)}else{world.ground.mesh.updateMatrixWorld(true);world.ground.updateReflection(renderer,camera)}
  post.syncCamera();pipeline.render();stats.frames++;stats.elapsed+=raw;if(stats.elapsed>1){stats.fps=stats.frames/stats.elapsed;if(now>warmupUntil&&!frozen)adaptiveDpr.onFpsSample(stats.fps);stats.dpr=renderer.getPixelRatio();stats.frames=0;stats.elapsed=0}if(stats.frameMs.length<1800)stats.frameMs.push(raw*1000);document.body.dataset.mode=mode;document.body.dataset.running=running;document.body.dataset.position=`${state.x.toFixed(3)},${state.z.toFixed(3)}`;
 });
}
init().catch(e=>{console.error(e);failLoad(e)});
