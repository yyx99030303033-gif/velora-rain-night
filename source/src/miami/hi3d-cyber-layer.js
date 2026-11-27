import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {uv,time,sin,mix,texture} from 'three/tsl';

// An additive, editable art pass. Road geometry, vehicle and historical scenes stay separate.
export async function applyCyberLayer(world,scene){
 const root=new T.Group();root.name='CyberCornerFacadeKit';world.architecture.add(root);
 root.userData.sparc3dPhysicalUnits={version:1,unit:'meter'};
 const mats=world.materials;
 for(const [name,value]of Object.entries({WarmStucco:0x777789,SageStucco:0x3e6266,DustyRoseStucco:0x67566c,Limestone:0x8c909c,BronzeFrames:0x637982,TowerAluminium:0x3c5662,TowerSpandrel:0x132330,BackgroundSand:0x28333e,BackgroundBlue:0x253244,BackgroundRose:0x393342}))mats[name]?.color.setHex(value);
 mats.WarmInterior.emissiveIntensity=.48;mats.WarmInterior.color.setHex(0xba8d6f);
 mats.OccupiedOfficeWarm.emissiveIntensity=.52;mats.OccupiedOfficeCool.emissiveIntensity=.32;
 const metal=new T.MeshStandardNodeMaterial({name:'CyberBrushedTitanium',color:0x364c59,metalness:.78,roughness:.38});
 const dark=new T.MeshStandardNodeMaterial({name:'CyberCarbonPanels',color:0x142430,metalness:.55,roughness:.54});
 const accent=new T.MeshStandardNodeMaterial({name:'CyberPanelEdges',color:0x8ba5ae,metalness:.75,roughness:.32});
 const glass=new T.MeshPhysicalNodeMaterial({name:'BridgeDarkGlazing',color:0x628997,metalness:.12,roughness:.16,clearcoat:1,transparent:true,opacity:.42,depthWrite:false});
 const pink=new T.MeshStandardNodeMaterial({name:'CyberRoseNeon',color:0xff4aab,emissive:0xff328d,emissiveIntensity:3.8,roughness:.34});
 const cyan=new T.MeshStandardNodeMaterial({name:'CyberCyanNeon',color:0x64deea,emissive:0x3fd4f6,emissiveIntensity:3.2,roughness:.34});
 const amber=new T.MeshStandardNodeMaterial({name:'CyberAmberStatus',color:0xffb65c,emissive:0xff922f,emissiveIntensity:2,roughness:.4});
 for(const m of [metal,dark,accent,glass,pink,cyan,amber])mats[m.name]=m;
 let serial=0;const all=[];
 function group(name,x=0,y=0,z=0,yaw=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);return g}
 function mesh(geo,m,g,name){const o=new T.Mesh(geo,m);o.name=name||m.name+'_'+serial++;g.add(o);o.castShadow=true;o.receiveShadow=true;return o}
 function box(g,x,y,z,w,h,d,m=metal){const o=mesh(new T.BoxGeometry(w,h,d),m,g);o.position.set(x,y,z);return o}
 function beam(g,a,b,r=.055,m=metal){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);const o=mesh(new T.CylinderGeometry(r,r,v.length(),7),m,g);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function batch(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),buckets=new Map();g.traverse(o=>{if(!o.isMesh||o.material.userData?.animatedScreen)return;const k=o.material.uuid;const a=buckets.get(k)||{m:o.material,geos:[]};let geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(geo.index)geo=geo.toNonIndexed();geo.deleteAttribute('tangent');a.geos.push(geo);buckets.set(k,a)});const remove=[];g.traverse(o=>{if(o.isMesh&&!o.material.userData?.animatedScreen)remove.push(o)});for(const o of remove)o.removeFromParent();for(const a of buckets.values()){mesh(mergeGeometries(a.geos),a.m,g,g.name+'_'+a.m.name);a.geos.forEach(x=>x.dispose())}}
 function poster(title,sub,primary,landscape=false){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=landscape?640:1536;const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#091626');bg.addColorStop(.55,'#211936');bg.addColorStop(1,'#061921');c.fillStyle=bg;c.fillRect(0,0,W,H);
  const light=c.createRadialGradient(W*.53,H*.43,20,W*.53,H*.43,W*.64);light.addColorStop(0,primary);light.addColorStop(.46,primary+'aa');light.addColorStop(1,primary+'00');c.fillStyle=light;c.fillRect(0,0,W,H);
  c.save();c.translate(W*.52,H*.43);c.rotate(-.32);for(let i=0;i<8;i++){c.strokeStyle=i%3===0?'#dcfaff':'#f2c4ed';c.globalAlpha=.8-i*.065;c.lineWidth=i%3===0?4:1.5;c.beginPath();c.ellipse(0,0,W*(.17+i*.035),H*(.13+i*.014),0,0,Math.PI*2);c.stroke()}c.restore();c.globalAlpha=1;
  c.fillStyle='#deeff4';c.font='500 23px sans-serif';c.fillText('VELORA   /   AFTERGLOW DISTRICT',58,57);c.font='20px monospace';c.fillText('LIVE AT THE EDGE OF TOMORROW',58,H-63);
  c.font='700 '+(landscape?110:143)+'px sans-serif';title.split(' ').forEach((t,i)=>c.fillText(t,50,H*(landscape?.65:.74)+i*138));c.font='400 27px sans-serif';c.fillText(sub,58,H-108);
  for(let i=0;i<46;i++){c.fillStyle=i%4===0?'#effbff':primary;c.fillRect(W-99+i%3*8,H-160-Math.floor(i/3)*4,3,2)}
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
 }
 function panel(name,x,y,z,w,h,yaw,title,sub,tint,landscape=false){
  const g=group(name,x,y,z,yaw);box(g,0,0,-.16,w+.54,h+.55,.43,dark);box(g,0,0,-.42,w+.8,h+.8,.16,metal);
  for(const xx of [-w/2-.15,w/2+.15])box(g,xx,0,.1,.055,h+.4,.07,tint==='#43d5ec'?cyan:pink);
  const tex=poster(title,sub,tint,landscape),m=new T.MeshStandardNodeMaterial({name:name+'LED',map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:1.55,roughness:.52,metalness:0});
  // Subtle LED scan modulation; no external video, network media or additional render loop.
  m.emissiveNode=texture(tex).rgb.mul(mix(.92,1,sin(uv().y.mul(1800).add(time.mul(.7))).mul(.5).add(.5))).mul(1.55);
  m.userData.animatedScreen=true;const screen=mesh(new T.PlaneGeometry(w,h),m,g,name+'Screen');screen.position.z=.07;screen.castShadow=false;
  for(let yy=-h/2+.3;yy<h/2;yy+=1.05){box(g,-w/2-.48,yy,-.32,.3,.06,.9,accent);box(g,w/2+.48,yy,-.32,.3,.06,.9,accent)}
  all.push({name,type:'original canvas LED artwork'});return g;
 }
 // Face direction is local +Z. These façades are at least 11.7 m from road centre.
 const west=group('HotelServiceBalconies',-12.7,0,1,Math.PI/2);
 for(const y of [7.7,11.2,15.0]){
  box(west,0,y,-.08,16.5,.22,1.15,dark);
  for(const x of [-7.7,-5.1,0,5.1,7.7]){box(west,x,y+.65,.51,.045,1.2,.055,accent);beam(west,[x,y-.95,-.5],[x,y,.48],.045,metal)}
  for(const yy of [y+.12,y+.55,y+1.22])box(west,0,yy,.53,16.6,.035,.045,metal);
 }
 for(const x of [-7.4,6.8]){beam(west,[x,5.1,-.18],[x,18.4,-.18],.065,metal);for(let y=6;y<18;y+=1.5)box(west,x,y,-.12,.31,.09,.28,accent)}
 for(const x of [-6,-2,2,6])for(let i=0;i<10;i++)box(west,x,16.2+i*.12,.23,2.8,.04,.21,dark);
 batch(west);
 // One cross-street skybridge, with real floor beams, steel diagonals and separate glazing.
 const bridge=group('HotelArcadeSkybridge',0,24.1,3.3);
 box(bridge,0,-1.65,0,35,.35,3.5,dark);box(bridge,0,1.65,0,35,.25,3.7,metal);
 for(const z of [-1.65,1.65]){box(bridge,0,0,z,34,2.7,.09,glass);for(let x=-17;x<=17;x+=2.8){box(bridge,x,0,z+.08,.1,3.3,.16,accent);beam(bridge,[x,-1.5,z+.12],[Math.min(17,x+2.8),1.5,z+.12],.065,metal)}box(bridge,0,-1.47,z+.15,34,.045,.05,z>0?cyan:pink)}
 for(let x=-15;x<16;x+=5)box(bridge,x,1.39,0,3,.035,.3,mats.WarmInterior);batch(bridge);
 // Extra façade depth breaks the identical rectangular tower silhouettes.
 for(const [name,x,z,w,d,y0,h,yaw]of [['WestExoskeleton',-22,.8,13.3,10.1,18,57,Math.PI/2],['EastExoskeleton',23,7,13.1,11.2,14,51,-Math.PI/2]]){
  const g=group(name,x,0,z,yaw);
  for(const xx of [-w/2-.35,w/2+.35]){box(g,xx,y0+h/2,d/2+.36,.42,h,1.1,metal);box(g,xx+.19,y0+h*.56,d/2+.93,.025,h*.7,.05,name.startsWith('West')?pink:cyan)}
  for(let y=y0+5.8;y<y0+h;y+=12.8){box(g,0,y,d/2+.7,w+1.8,.35,1.15,dark);for(const xx of [-w/2,w/2])beam(g,[xx,y-2,d/2+.1],[xx,y,d/2+1.13],.09,metal)}
  for(let i=0;i<5;i++)box(g,-w*.32+i*.31,y0+h+2,d*.22,.16,4,d*.44,metal);
  batch(g);
 }
 // Original artwork: two hero billboards and smaller wayfinding signs, not game-branded media.
 const aura=await panel('AuraNightsBillboard',-12.05,25.5,8.0,8.7,13.5,Math.PI/2,'AURA','NIGHTS / 21:00 — LATE','#eb56aa');batch(aura);
 const nocte=await panel('NocteSignalBillboard',13.0,10.5,-1.5,9.2,6.2,-Math.PI/2,'NOCTE','LIGHT / SOUND / AFTER HOURS','#43d5ec',true);batch(nocte);
 const route=await panel('ExchangeWayfinding',-14.9,11.9,-8.0,2.1,5.4,Math.PI/2+.15,'01','ARCADE / HOTEL','#43d5ec');batch(route);
 const ticker=group('CommercialSignage',13.0,0,9,-Math.PI/2);
 for(const [xx,yy,w,col]of [[-5.6,6.8,2.2,pink],[4.7,9.9,1.7,cyan]]){box(ticker,xx,yy,0,w,3.6,.42,dark);for(let i=0;i<3;i++){box(ticker,xx,yy-1.1+i*.8,.25,w*.65,.07,.05,col);box(ticker,xx-w*.36,yy-1+i*.8,.25,.06,.45,.05,col)}}
 for(let i=0;i<4;i++){box(ticker,-4.9+i*3.2,5.7,.16,.9,.28,.07,i%2?pink:cyan);box(ticker,-4.9+i*3.2,5.3,.16,.04,.11,.05,amber)}batch(ticker);
 // Reuse only an isolated, complete 0.96 m HVAC asset from the local reference project.
 const hvac=(await new GLTFLoader().loadAsync('miami/hi3d-hvac-source-detail.glb')).scene;
 const hvacs=group('ReusedHVACAssemblies');hvacs.userData.source='Local original city: isolated air-conditioner; independent asset licence unresolved';
 for(const [x,y,z,yaw]of [[-12.2,8,-4,Math.PI/2],[-12.2,11.5,-4,Math.PI/2],[-12.2,8,4,Math.PI/2],[13.2,8.1,0,-Math.PI/2],[13.2,11.7,-2,-Math.PI/2]]){const o=hvac.clone(true);o.name='HVACAssembly_'+serial++;o.position.set(x,y,z);o.rotation.y=yaw;hvacs.add(o)}
 for(const [x,y,z,col,power]of [[-10.8,8.2,7.2,0xe84caa,48],[11.8,8,-1.5,0x4ad5ef,52]]){const light=new T.PointLight(col,power,17,2);light.name='BillboardSpill';light.position.set(x,y,z);scene.add(light)}
 // All additions are on the façades or above 6 m, leaving the driving and walking envelopes intact.
 root.updateMatrixWorld(true);world.cyberArt={screens:all,sourceDetail:'isolated original HVAC',roadChanged:false};
 return root;
}
