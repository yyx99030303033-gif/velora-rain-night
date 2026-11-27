import * as T from 'three/webgpu';
import {createDelivery,DELIVERY,parkingStatus,deliveryAction,requestDeliveryCompletion} from './hi3d-delivery-state.js';
import {SPAWN,DISTRICT} from './hi3d-route.js';
import {findRoute,routeDistance,routeInstruction} from './hi3d-navigation.js';

export function createDeliveryUI({scene,world,notify,resetVehicle,exitVehicle,getContext}){
 const mission=createDelivery();let path=[],navClock=2,uiClock=1,lastLabel='',overview=false,navGoal='mission';
 const hud=document.createElement('section');hud.id='district-hud';hud.innerHTML=`<div class="map-frame"><div class="map-title"><b>AFTERGLOW</b><button id="nav-garage" aria-pressed="false">导航车库</button><button id="map-zoom" aria-label="切换地图缩放">全区 ⤢</button></div><canvas id="district-map" width="480" height="480" aria-label="跟随朝向旋转的圆形道路小地图；黄色为导航路线"></canvas><div id="route-instruction">自由探索 · 雨夜街区</div></div><div class="mission-card"><small id="mission-kicker">HOTEL VALET / 01</small><h2 id="mission-title">酒店代客交车</h2><p id="mission-objective">将粉紫超跑送到 NOCTE 车行。不限时，慢慢享受雨夜。</p><div id="mission-stats"></div><button id="mission-accept">接取送车委托</button><button id="mission-complete" hidden>完成交车</button><button id="mission-replay" hidden>再接一单 · 回到酒店</button></div>`;
 document.getElementById('miami-ui').append(hud);const $=id=>hud.querySelector('#'+id),canvas=$('district-map'),ctx=canvas.getContext('2d');
 $('map-zoom').onclick=()=>{overview=!overview;$('map-zoom').textContent=overview?'跟随 ⊙':'全区 ⤢';uiClock=1};
 $('nav-garage').onclick=()=>{navGoal=navGoal==='garage'?'mission':'garage';$('nav-garage').setAttribute('aria-pressed',String(navGoal==='garage'));$('nav-garage').textContent=navGoal==='garage'?'返回任务':'导航车库';navClock=2;notify(navGoal==='garage'?'已标记 VELORA 车库，请沿黄色路线驶入':'已恢复送车导航')};
 $('mission-accept').onclick=()=>{const c=getContext();if(Math.hypot(c.car.x-SPAWN.x,c.car.z-SPAWN.z)>24){notify('请先将车辆开回酒店，或按 Esc 重置车辆');return}if(mission.accept()){navGoal='mission';$('nav-garage').textContent='导航车库';$('nav-garage').setAttribute('aria-pressed','false');navClock=2;notify('已接单：沿导航前往 NOCTE 车行')}};
 $('mission-complete').onclick=()=>{if(requestDeliveryCompletion(mission,{getContext,exitVehicle}))notify('交车完成！可以继续兜风，或再接一单');else notify('请把整辆车停稳在黄色框内；若车侧无空间，请稍微移车后再交付')};
 $('mission-replay').onclick=()=>{resetVehicle();mission.accept();navClock=2;notify('新委托已开始，车辆已回到酒店')};
 const marker=new T.Group();marker.name='NocteDeliveryBay';marker.position.set(DELIVERY.x,.025,DELIVERY.z);marker.rotation.y=DELIVERY.yaw;world.architecture.add(marker);
 const material=new T.MeshStandardNodeMaterial({name:'DeliveryGoldOutline',color:0xffd264,emissive:0xffbd3a,emissiveIntensity:1.6,roughness:.6});
 function strip(x,z,w,d){const o=new T.Mesh(new T.BoxGeometry(w,.018,d),material);o.position.set(x,0,z);marker.add(o)}
 const W=DELIVERY.width/2,L=DELIVERY.length/2;for(const x of [-W,W])strip(x,0,.035,DELIVERY.length);for(const z of [-L,L])strip(0,z,DELIVERY.width,.035);for(const x of [-W,W])for(const z of [-L,L]){strip(x,z-Math.sign(z)*.7,.07,1.4);strip(x-Math.sign(x)*.6,z,1.2,.07)}
 const pole=new T.Mesh(new T.CylinderGeometry(.045,.045,3.8,8),material);pole.position.set(W+.3,1.9,0);marker.add(pole);
 const label=document.createElement('canvas');label.width=512;label.height=256;const lc=label.getContext('2d');lc.fillStyle='#27231b';lc.fillRect(0,0,512,256);lc.fillStyle='#ffe08b';lc.font='bold 110px sans-serif';lc.textAlign='center';lc.fillText('P / 02',256,128);lc.font='36px sans-serif';lc.fillText('VALET DELIVERY',256,204);const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(2.4,1.2),new T.MeshStandardNodeMaterial({name:'DeliveryBaySign',map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.6,side:T.DoubleSide}));sign.position.set(W+.3,3.6,0);sign.rotation.y=-Math.PI/2;marker.add(sign);
 // Map uses the same generated polygon rings as the rendered asphalt, including islands.
 function drawMap(c,target,active){
  const center=overview?{x:35,z:-3}:c.player,spanX=overview?270:105,scale=canvas.width/spanX;
  const xy=(x,z)=>{const dx=x-center.x,dz=z-center.z;return overview?[dx*scale+240,dz*scale+240]:[(-dx*Math.cos(c.yaw)+dz*Math.sin(c.yaw))*scale+240,-(dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw))*scale+240]};ctx.clearRect(0,0,480,480);ctx.save();ctx.beginPath();ctx.arc(240,240,232,0,Math.PI*2);ctx.clip();ctx.fillStyle='#101319';ctx.fillRect(0,0,480,480);
  ctx.strokeStyle='#243344';ctx.lineWidth=1;for(let x=-50;x<140;x+=20){let a=xy(x,-140),b=xy(x,100);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}for(let z=-140;z<100;z+=20){let a=xy(-50,z),b=xy(140,z);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
  for(const b of world.boxes){ctx.fillStyle=b.max.y>15?'#242b32':'#1b2127';ctx.beginPath();[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]].forEach(([x,z],i)=>i?ctx.lineTo(...xy(x,z)):ctx.moveTo(...xy(x,z)));ctx.closePath();ctx.fill()}
  function polygons(list,fill){ctx.fillStyle=fill;ctx.beginPath();for(const p of list)for(const ring of [p.outer,...p.holes]){ring.forEach(([x,z],i)=>{const q=xy(x,z);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath()}ctx.fill('evenodd')}
  polygons(world.layout.sidewalk.polygons,'#626970');polygons(world.layout.road.polygons,'#343a42');
  if(active&&path.length>1){ctx.beginPath();path.forEach((p,i)=>{let q=xy(p.x,p.z);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.strokeStyle='#17140b';ctx.lineWidth=12;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.strokeStyle='#ffd24c';ctx.lineWidth=7;ctx.stroke()}
  const dot=(p,col,r)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(...xy(p.x,p.z),r,0,Math.PI*2);ctx.fill()};dot(c.car,'#efa1d8',6);dot({x:SPAWN.x,z:SPAWN.z},'#e9bb76',4);
  // Persistent, distinct garage icon; its address matches the actual open workshop.
  {let [gx,gy]=xy(DISTRICT.garage.x,DISTRICT.garage.z);const r=Math.hypot(gx-240,gy-240);if(r>207){gx=240+(gx-240)*207/r;gy=240+(gy-240)*207/r}ctx.fillStyle='#72d9ed';ctx.strokeStyle='#10232e';ctx.lineWidth=3;ctx.fillRect(gx-12,gy-11,24,23);ctx.strokeRect(gx-12,gy-11,24,23);ctx.fillStyle='#132738';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText('G',gx,gy+8);ctx.textAlign='start'}
  {const [mx,my]=xy(42,-20);ctx.fillStyle='#bb9b77';ctx.beginPath();ctx.arc(mx,my,Math.max(3,2.8*scale),0,Math.PI*2);ctx.fill()}
  if(active){let [x,y]=xy(target.x,target.z);const r=Math.hypot(x-240,y-240);if(r>210){x=240+(x-240)*210/r;y=240+(y-240)*210/r}ctx.fillStyle='#ffd24c';ctx.strokeStyle='#1a170b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+10,y);ctx.lineTo(x,y+12);ctx.lineTo(x-10,y);ctx.closePath();ctx.fill();ctx.stroke()}
  const [x,y]=xy(c.player.x,c.player.z);ctx.save();ctx.translate(x,y);ctx.rotate(overview?Math.PI-c.yaw:0);ctx.fillStyle='#ffffff';ctx.strokeStyle='#10151b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(-9,10);ctx.lineTo(0,5);ctx.lineTo(9,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  const na=overview?-Math.PI/2:Math.PI/2+c.yaw;ctx.font='bold 23px sans-serif';ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.fillText('N',240+Math.cos(na)*211,248+Math.sin(na)*211);ctx.textAlign='start';ctx.restore();ctx.strokeStyle='#b6bcc2';ctx.lineWidth=5;ctx.beginPath();ctx.arc(240,240,233,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#181e25';ctx.lineWidth=8;ctx.beginPath();ctx.arc(240,240,238,0,Math.PI*2);ctx.stroke();
 }
 function refresh(c){
  const s=mission.state,active=['active','parked'].includes(s.status),inCar=c.mode==='drive'||c.mode==='garage';let objective='将粉紫超跑送到 NOCTE 车行。不限时，慢慢享受雨夜。';
  if(active){const d=Math.hypot(c.car.x-DELIVERY.x,c.car.z-DELIVERY.z);objective=d<11?parkingStatus(c.car,false).reason:inCar?'沿黄色导航前往 NOCTE 车行':'靠近粉紫超跑，按 E 上车出发';if(s.status==='parked')objective=c.mode==='walk'?'车辆已停妥，点击「完成交车」':'已停稳 · 按 E 下车，或点击下方按钮下车交付'}
  if(s.status==='completed')objective=`${'★'.repeat(s.result.stars)}${'☆'.repeat(5-s.result.stars)}　交车完成！\n用时 ${s.result.seconds} 秒 · 擦碰 ${s.result.collisions} 次`;
  if(objective!==lastLabel){$('mission-objective').textContent=objective;lastLabel=objective}
  $('mission-title').textContent=s.status==='completed'?'交付成功':'酒店代客交车';$('mission-accept').hidden=s.status!=='offered';$('mission-complete').hidden=!active;const action=deliveryAction(s,c);$('mission-complete').disabled=action.disabled;$('mission-complete').textContent=action.label;$('mission-replay').hidden=s.status!=='completed';
  $('mission-stats').textContent=active?`${Math.floor(s.elapsed/60)}:${String(Math.floor(s.elapsed)%60).padStart(2,'0')}　·　擦碰 ${s.collisions}　·　${Math.round(routeDistance(path))} m`:'';
  const target=!inCar&&Math.hypot(c.player.x-c.car.x,c.player.z-c.car.z)>6?c.car:navGoal==='garage'?DISTRICT.garage:DELIVERY;
  const navigating=navGoal==='garage'||active;
  $('route-instruction').textContent=navGoal==='garage'?(Math.hypot(c.car.x-DISTRICT.garage.x,c.car.z-DISTRICT.garage.z)<10?'VELORA · 在灯框内摆正停稳':'车库 · '+routeInstruction(path,c.yaw)):active?(s.status==='parked'?'车位已确认 · 可下车交付':Math.hypot(c.car.x-DELIVERY.x,c.car.z-DELIVERY.z)<11?parkingStatus(c.car,false).reason:routeInstruction(path,c.yaw)):'自由探索 · G 为车库';drawMap(c,target,navigating);marker.visible=active;material.emissiveIntensity=s.status==='parked'?2:1.6;
 }
 return {mission,marker,get navigationGoal(){return navGoal},get path(){return path.map(p=>({...p}))},onCollision(){mission.hit()},onReset(){mission.restart();navGoal='mission';$('nav-garage').textContent='导航车库';$('nav-garage').setAttribute('aria-pressed','false');navClock=2},update(dt){const c=getContext();mission.update(dt,c);navClock+=dt;uiClock+=dt;
  if(navClock>.75){navClock=0;const s=mission.state,gettingCar=c.mode!=='drive'&&s.status!=='parked'&&Math.hypot(c.player.x-c.car.x,c.player.z-c.car.z)>6;path=findRoute(c.player,gettingCar?c.car:navGoal==='garage'?DISTRICT.garage:DELIVERY,c.mode==='drive'?c.car.yaw:undefined)}
  if(uiClock>.1){uiClock=0;refresh(c)}
 }};
}
