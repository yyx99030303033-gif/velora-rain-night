import * as T from 'three/webgpu';
import {mix,smoothstep} from 'three/tsl';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGround} from '../world/ground/createGround.js';
import {buildModelBvh} from '../world/bvh.js';
import {extendDistrict} from './hi3d-district-extension.js';
import {DISTRICT} from './hi3d-route.js';

export async function createMiamiWorld(scene){
 const loader=new T.TextureLoader();
 const load=async(p,srgb=false,repeat=1)=>{const t=await loader.loadAsync('miami/'+p);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=8;return t};
 const [stucco,normal,paving,frond,layout]=await Promise.all([load('hi3d-stucco.jpg',true,3),load('hi3d-stucco-normal.png',false,3),load('hi3d-paving.jpg',true),load('hi3d-palm-frond.png',true),fetch('miami/hi3d-road-layout-v3.json').then(r=>{if(!r.ok)throw Error('道路数据缺失');return r.json()})]);
 frond.wrapS=frond.wrapT=T.ClampToEdgeWrapping;
 const architecture=new T.Group();architecture.name='MiamiCorner';architecture.userData.sparc3dPhysicalUnits={version:1,unit:'meter'};scene.add(architecture);
 const colliders=new T.Group();colliders.name='MiamiCollision';scene.add(colliders);const boxes=[];
 const materials={};
 function mat(name,color,roughness=.7,metalness=0,plaster=false){const m=new T.MeshStandardNodeMaterial({color,roughness,metalness,...plaster?{map:stucco,normalMap:normal,normalScale:new T.Vector2(.3,.3)}:{}});m.name=name;materials[name]=m;return m}
 const cream=mat('WarmStucco',0xe3d6bb,.82,0,true),teal=mat('SageStucco',0x76958b,.85,0,true),blush=mat('DustyRoseStucco',0xb5928b,.8,0,true),stone=mat('Limestone',0xc6bdaa,.72),dark=mat('CharcoalMetal',0x232b30,.42,.65),bronze=mat('BronzeFrames',0x9b7953,.31,.78),glass=mat('SmokedShopGlass',0x243943,.18,.42),wood=mat('OiledWalnut',0x4b3022,.65),bark=mat('PalmBark',0x716052,.93),green=mat('PlantLeaves',0x234b33,.8),asphaltPatch=mat('AsphaltRepair',0x292b31,.88),white=mat('FadedRoadPaint',0xd1cbb7,.8),soil=mat('Soil',0x282a20,1);
 const leaf=new T.MeshStandardNodeMaterial({map:frond,side:T.DoubleSide,alphaTest:.42,roughness:.86,color:0xb4c6a4});leaf.name='PalmFrondAlpha';materials.PalmFrondAlpha=leaf;
 const shopGlass=new T.MeshPhysicalNodeMaterial({color:0x97afa6,roughness:.16,metalness:.08,transparent:true,opacity:.32,depthWrite:false,clearcoat:1});shopGlass.name='RecessedShopGlazing';materials.RecessedShopGlazing=shopGlass;
 const lightmat=(name,color,power)=>{const m=mat(name,color,.4,.15);m.emissive=new T.Color(color);m.emissiveIntensity=power;return m};
 const warm=lightmat('WarmInterior',0xffc889,.9),pink=lightmat('RoseNeon',0xff53bd,3),cyan=lightmat('SoftCyanNeon',0x71d8df,2),amber=lightmat('LampDiffuser',0xffd8a5,1.8);
 let serial=0;
 function mesh(g,m,parent=architecture,name){const o=new T.Mesh(g,m);o.name=name??`${m.name}_${serial++}`;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
 function box(x,y,z,w,h,d,m,parent=architecture,name){const o=mesh(new T.BoxGeometry(w,h,d),m,parent,name);o.position.set(x,y,z);return o}
 function round(x,y,z,w,h,d,r,m,parent=architecture,name){const o=mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2,h/2,d/2)),m,parent,name);o.position.set(x,y,z);return o}
 function group(name,x=0,z=0,rotation=0){const g=new T.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=rotation;architecture.add(g);return g}
 function cylinder(x,y,z,r,h,m,parent=architecture,r2=r,segments=16){const o=mesh(new T.CylinderGeometry(r,r2,h,segments),m,parent);o.position.set(x,y,z);return o}
 function tube(points,r,m,parent=architecture,closed=false){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed),Math.max(12,points.length*3),r,6,closed),m,parent)}
 function outline(w,d,r,y){const pts=[];for(const [cx,cz,start] of [[w/2-r,d/2-r,0],[-w/2+r,d/2-r,Math.PI/2],[-w/2+r,-d/2+r,Math.PI],[w/2-r,-d/2+r,Math.PI*1.5]])for(let i=0;i<=8;i++){const a=start+i*Math.PI/16;pts.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a)])}return pts}
 function slab(w,d,r,y,h,m,g){const pts=outline(w,d,r,0).map(p=>new T.Vector2(p[0],p[2]));const geo=new T.ExtrudeGeometry(new T.Shape(pts),{depth:h,bevelEnabled:false,curveSegments:8});geo.rotateX(-Math.PI/2);geo.translate(0,y,0);return mesh(geo,m,g)}
 function sign(text,x,y,z,w,h,color,g,vertical=false){const canvas=document.createElement('canvas');canvas.width=vertical?256:1024;canvas.height=vertical?1536:256;const cx=canvas.getContext('2d');cx.fillStyle='#'+new T.Color(color).getHexString();cx.textAlign='center';cx.textBaseline='middle';
  if(vertical){cx.font='400 180px sans-serif';[...text].forEach((ch,i)=>cx.fillText(ch,128,145+i*205))}else{cx.font=`${text.length>19?'400 62':'500 100'}px sans-serif`;cx.fillText(text,512,125)}
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardNodeMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:2.2,roughness:.6,transparent:true,alphaTest:.05,depthWrite:false});m.name='Sign_'+text;const o=mesh(new T.PlaneGeometry(w,h),m,g,'Lettering_'+text);o.position.set(x,y,z);o.castShadow=false;return o;
 }
 function collision(x,y,z,w,h,d,yaw=0){const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicNodeMaterial());o.position.set(x,y,z);o.rotation.y=yaw;o.visible=false;colliders.add(o);o.updateMatrixWorld(true);boxes.push(new T.Box3().setFromObject(o));return o}
 function point(x,y,z,color,power,distance){const l=new T.PointLight(color,power,distance,2);l.position.set(x,y,z);scene.add(l);return l}
 const streetLights=[];
 function downlight(x,y,z,tx,tz,power=260,color=0xffdcb4){const l=new T.SpotLight(color,power,28,.86,.72,2);l.name='StreetDownlight';l.position.set(x,y,z);l.target.position.set(tx,.05,tz);l.castShadow=false;scene.add(l,l.target);streetLights.push(l);return l}
 function batch(root){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),buckets=new Map();root.traverse(o=>{if(!o.isMesh)return;const key=o.material.uuid;let b=buckets.get(key);if(!b){b={m:o.material,geos:[],shadow:o.castShadow};buckets.set(key,b)}let g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(g.index)g=g.toNonIndexed();g.deleteAttribute('tangent');b.geos.push(g)});root.clear();for(const b of buckets.values()){const geo=mergeGeometries(b.geos);const o=mesh(geo,b.m,root,root.name+'_'+b.m.name);o.castShadow=b.shadow;for(const g of b.geos)g.dispose()}}
 function geom(data){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.position,3));g.setIndex(data.index);g.computeVertexNormals();const uv=[];for(let i=0;i<data.position.length;i+=3)uv.push(data.position[i]/400+.5,data.position[i+2]/400+.5);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g}
 const ground=createGround(scene,{size:400,y:0,uvRepeat:66,fogNear:260,fogFar:480,roughnessScale:.85,reflectionStrength:.34,normalWarp:.0025,rippleAmount:.035,rippleStrength:.006,rippleNormalStrength:.003});ground.mesh.geometry.dispose();ground.mesh.geometry=geom(layout.road).rotateX(Math.PI/2);ground.mesh.name='WetAsphalt';ground.material.transparent=false;
 // Keep the helper's local XY plane / world +Y normal contract for its mirror camera.
 const roadRoughness=ground.material.roughnessNode;
 const puddles=smoothstep(.17,.62,roadRoughness).oneMinus();
 ground.material.roughnessNode=mix(.77,.16,puddles);
 ground.material.emissiveNode=ground.material.emissiveNode.mul(puddles.mul(.74).add(.14));
 ground.material.envMapIntensity=.35;
 const pavement=new T.MeshStandardNodeMaterial({map:paving,color:0xc3c0bb,roughness:.78});pavement.name='PavingStone';const side=mesh(geom(layout.sidewalk),pavement,architecture,'RaisedSidewalk');const suv=side.geometry.attributes.uv;for(let i=0;i<suv.count;i++)suv.setXY(i,(suv.getX(i)-.5)*400/4,(suv.getY(i)-.5)*400/4);
 const base=box(0,-.28,-35,370,.3,390,mat('DrySurround',0x343d36,.97));base.receiveShadow=true;
 const roadDetail=group('RoadDetails');
 for(let z=-84;z<55;z+=8){if(Math.abs(z+20)<12||Math.abs(z-40)<14)continue;box(0,.008,z,.10,.01,3.2,white,roadDetail)}
 for(const z of [-7,-33])for(let x=-7.5;x<8;x+=1.15)box(x,.012,z,.6,.014,2.4,white,roadDetail);
 for(const z of [6,15]){for(const x of [-7.95,-4.95])box(x,.014,z,.07,.015,7.1,white,roadDetail);box(-6.45,.014,z+3.5,3,.015,.07,white,roadDetail)}
 for(const x of [-8.82,8.82])for(let z=-90;z<58;z+=2.2){if(Math.abs(z+20)<10||x>0&&Math.abs(z-40)<15)continue;box(x,.13,z,.16,.26,2.12,stone,roadDetail)}
 for(const z of [-94,61]){const rr=z<0?3.3:3;cylinder(0,.12,z,rr,.24,stone,roadDetail);cylinder(0,.26,z,rr-.2,.05,soil,roadDetail);cylinder(0,.55,z,rr-.6,.6,green,roadDetail,rr-.45)}
 for(const [x,z] of [[-8.5,3],[8.5,17],[-8.5,-8],[8.5,-36]]){box(x,.018,z,.47,.023,1.03,dark,roadDetail);for(let i=0;i<10;i++)box(x,.034,z-.45+i*.1,.42,.014,.025,bronze,roadDetail)}
 for(const [x,z]of [[2.3,9],[-2.4,-13],[3.2,29]]){const o=cylinder(x,.012,z,.49,.025,dark,roadDetail);for(let i=0;i<6;i++)box(x,.029,z-.33+i*.13,.67,.007,.015,bronze,roadDetail);const ring=mesh(new T.TorusGeometry(.47,.015,5,40),bronze,roadDetail);ring.rotation.x=Math.PI/2;ring.position.set(x,.03,z)}
 for(const [x,z,w,d]of [[2,18,2.8,1.3],[-3,-42,2,3.4],[5,-8,1.6,.7]]){const o=round(x,.005,z,w,.008,d,.003,asphaltPatch,roadDetail);o.rotation.y=.17}
 // A real Art Deco lantern tower occupies the third island shown on the map.
 const landmark=group('MeridianLanternLandmark',42,-20);
 cylinder(0,.12,0,2.8,.24,stone,landmark,2.8,48);cylinder(0,.32,0,2.55,.2,dark,landmark,2.55,48);
 cylinder(0,2.15,0,1.65,3.4,glass,landmark,1.65,32);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(Math.cos(a)*1.64,2.2,Math.sin(a)*1.64,.12,3.5,.12,bronze,landmark)}
 for(const y of [.6,3.9,4.2])cylinder(0,y,0,2.3,.16,stone,landmark,2.3,48);
 cylinder(0,5.3,0,1.35,2.1,cream,landmark,1.65,12);cylinder(0,6.55,0,1.15,.4,dark,landmark,1.35,12);
 for(const [r,y]of [[2.3,4.06],[1.34,6.4]]){const o=mesh(new T.TorusGeometry(r,.037,6,64),pink,landmark);o.rotation.x=Math.PI/2;o.position.y=y}
 for(const x of [-.5,.5])box(x,8.7,0,.12,4.1,.16,x<0?pink:cyan,landmark);
 box(0,8.3,0,.78,3.3,.42,dark,landmark);sign('M',0,8.4,.24,.68,1.25,0xffd8a4,landmark);
 const backLetter=sign('M',0,8.4,-.24,.68,1.25,0xffd8a4,landmark);backLetter.rotation.y=Math.PI;
 batch(landmark);collision(42,5,-20,3.5,10,3.5);point(42,2.8,-20,0xffbd7c,55,12);
 batch(roadDetail);
 // Frontage module: actual 0.5 m recessed glazing, deep jambs, transoms and interior objects.
 function storefront(g,cx,z,w,y=0,door=false){
  box(cx,y+1.9,z-.48,w,3.1,.04,shopGlass,g);
  box(cx,y+1.88,z-2.4,w-.12,2.96,.06,warm,g);
  for(const xx of [cx-w/2,cx+w/2])box(xx,y+1.91,z-.15,.105,3.4,.65,bronze,g);
  for(const yy of [y+.24,y+3.58])box(cx,yy,z-.15,w+.18,.11,.65,bronze,g);
  box(cx,y+2.9,z-.08,w,.055,.08,bronze,g);box(cx,y+1.9,z-.16,.065,3.3,.58,bronze,g);
  for(let xx=cx-w/2+.3;xx<cx+w/2;xx+=.36)box(xx,y+1.9,z-1.8,.09,3,.025,wood,g);
  if(door){for(const xx of [cx-.19,cx+.19])box(xx,y+1.35,z+.03,.035,.64,.07,bronze,g)}
 }
 const hotel=group('VeloraHotel',-20,1,Math.PI/2);
 slab(20,14,2.5,.22,.22,stone,hotel);slab(20,14,2.5,4.65,11.5,cream,hotel);
 box(0,2.5,-2.5,19,4.7,7.5,cream,hotel,'GroundFloorRear');
 for(const x of [-8.6,-6.35,-1.5,1.5,6.35,8.6]){round(x,2.45,6.8,.42,4.5,.65,.1,cream,hotel);for(const off of [-.12,0,.12])box(x+off,2.5,7.15,.03,4.05,.045,stone,hotel)}
 storefront(hotel,-4,6.95,4.35);storefront(hotel,4,6.95,4.35);storefront(hotel,0,6.95,2.6,0,true);
 // Foyer floor, pendant lights, reception counter and lounge silhouettes behind glass.
 box(0,.45,4.6,14,.12,4.4,stone,hotel);box(2,1.0,4.4,3.3,1.1,.75,wood,hotel);
 for(const x of [-3.7,0,3.7]){cylinder(x,3.35,5.4,.35,.13,bronze,hotel);cylinder(x,3.24,5.4,.29,.1,amber,hotel);cylinder(x,3.8,5.4,.018,.8,bronze,hotel)}
 for(const y of [4.7,8.15,11.6,15.05]){slab(20.65,14.75,2.75,y,.22,cream,hotel);tube(outline(20.5,14.65,2.7,y+.28),.026,y===8.15?cyan:pink,hotel,true);tube(outline(20.25,14.4,2.6,y+.88),.03,bronze,hotel,true)}
 for(let floor=0;floor<3;floor++)for(let i=-2;i<=2;i++){const x=i*3.45,y=6.35+floor*3.45;box(x,y,7.06,2.25,2,.12,dark,hotel);box(x,y,7.14,2.03,1.76,.03,(i+floor)%3===0?warm:glass,hotel);for(const xx of [x-1.18,x,x+1.18])box(xx,y,7.2,.055,2.1,.12,bronze,hotel);for(const yy of [y-1.02,y+1.02])box(x,yy,7.2,2.4,.055,.12,bronze,hotel)}
 // Side-elevation ribs and windows prevent the street-corner flank being blank.
 for(const sideX of [-10.02,10.02])for(let j=-2;j<=2;j++)for(let f=0;f<3;f++){const o=box(sideX,6.3+f*3.45,j*2, .09,1.8,1.15,(j+f)%4===0?warm:glass,hotel);for(const zz of [j*2-.64,j*2+.64])box(sideX,6.3+f*3.45,zz,.16,1.95,.055,bronze,hotel)}
 slab(16,10,2.1,16.15,.7,cream,hotel);slab(10,8,1.6,16.85,.5,blush,hotel);slab(5.8,6,1.2,17.35,.45,cream,hotel);
 round(0,4.05,8,15,.35,3.8,.15,cream,hotel,'EntryCanopy');box(0,3.84,8,13.8,.045,2.8,warm,hotel);tube([[-6.9,4.15,9.7],[0,4.15,9.7],[6.9,4.15,9.7]],.036,pink,hotel);
 sign('THE VELORA',0,4.62,9.85,9.8,.86,0xffe4bf,hotel);sign('HOTEL • LOUNGE • GARDEN',0,3.35,7.02,3.7,.32,0xffedcf,hotel);
 round(8,10.2,7.6,1.6,7.8,.36,.15,dark,hotel);for(const x of [7.24,8.76])box(x,10.2,7.82,.045,7.7,.045,pink,hotel);sign('VELORA',8,10.5,7.84,1.16,6.35,0xff83d1,hotel,true);sign('HOTEL',8,6.62,7.85,1.3,.35,0xffe7c2,hotel);
 for(let i=0;i<3;i++)box(0,.24+i*.07,7.7-i*.24,5.2-i*.15,.14,1.4-i*.12,stone,hotel);
 batch(hotel);collision(-20,8.5,1,14,17,20);point(-10.4,3,1,0xffbb7a,85,15);point(-11.8,7,-6.8,0xf54eb3,38,11);
 function cafe(){const g=group('CitronCoffee',17.3,8,-Math.PI/2);box(0,2.85,-3.65,12,5.3,.5,teal,g);for(const xx of [-5.8,5.8])box(xx,2.85,0,.4,5.3,7.6,teal,g);box(0,4.8,0,12,1.4,7.6,teal,g);box(0,.3,0,12,.2,7.6,stone,g);for(const x of [-3.75,0,3.75])storefront(g,x,4.26,3.2,.1,x===0);
  for(const x of [-5.75,-1.9,1.9,5.75])box(x,2.4,4.4,.35,4.4,.7,cream,g);box(0,4.6,4.5,12.2,.7,.5,cream,g);sign('C I T R O N',0,4.64,4.78,9,.57,0xffe2ac,g);sign('COFFEE / PASTRIES / UNTIL LATE',0,3.56,4.4,7,.3,0xffe5b5,g);
  for(let i=0;i<16;i++){const o=box(-5.62+i*.75,3.5,5.2,.73,.09,2.0,i%2?cream:teal,g);o.rotation.x=.14;box(-5.62+i*.75,3.28,6.15,.73,.3,.06,i%2?cream:teal,g)}
  box(-2,1.15,3.38,2.8,1.25,.55,wood,g);for(let i=0;i<7;i++)cylinder(-3+i*.38,1.9,3.5,.09,.28,bronze,g);slab(12.4,8.2,.35,5.4,.25,cream,g);box(0,5.95,-1.2,8,.9,4,teal,g);batch(g);collision(17.3,2.8,8,7.6,5.6,12);point(11.4,2.8,8,0xffc98f,75,14);return g}
 cafe();
 function smallShop(name,x,z,w,depth,h,material,rot){const g=group(name,x,z,rot);box(0,2,-depth*.25,w,4,depth*.5,material,g);box(0,(h+4)/2,-.35,w,h-4,depth,material,g);for(const xx of [-w/2+.18,w/2-.18])box(xx,2,0,.36,4,depth,material,g);storefront(g,-w*.23,depth/2+.2,w*.40);storefront(g,w*.23,depth/2+.2,w*.40,0,true);box(0,3.75,depth/2+.3,w,.5,.5,cream,g);sign(name==='SundayRecords'?'SUNDAY RECORDS':'ATELIER / 08',0,3.78,depth/2+.57,w*.84,.34,0xffdcba,g);for(let f=0;f<Math.floor((h-4)/3);f++)for(const xx of [-w*.26,w*.26]){box(xx,5.5+f*3,depth/2+.04,1.7,1.8,.1,glass,g);box(xx,6.45+f*3,depth/2+.2,2,.12,.5,cream,g)}box(0,h+.1,0,w+.3,.25,depth+.4,cream,g);batch(g);collision(x,h/2,z,depth,h,w);return g}
 smallShop('SundayRecords',-17.8,18,10,9,8.8,blush,Math.PI/2);smallShop('Atelier08',18,-5.5,9,9,11,cream,-Math.PI/2);
 // Urban revision: podiums retain walk-up construction; towers add dense city scale.
 const curtain=mat('CurtainWallBlue',0x243d50,.24,.66),mullion=mat('TowerAluminium',0x61757b,.32,.8),spandrel=mat('TowerSpandrel',0x27343c,.58,.4);
 const officeWarm=lightmat('OccupiedOfficeWarm',0xb5a58b,.20),officeCool=lightmat('OccupiedOfficeCool',0x577986,.17),officeDim=mat('UnlitOfficeGlass',0x23394c,.23,.65);
 function urbanTower(name,x,z,w,d,baseY,height,rotation,accent){
  const g=group(name,x,z,rotation);const floorH=3.2,floors=Math.floor(height/floorH);
  slab(w,d,1.0,baseY,height,spandrel,g);
  for(let f=0;f<floors;f++){
   const y=baseY+f*floorH+1.65;slab(w+.24,d+.24,1.05,baseY+f*floorH,.13,mullion,g);
   for(let col=0;col<Math.floor(w/2.3);col++){
    const xx=-w/2+1.45+col*2.3;if(xx>w/2-1)continue;
    const hash=Math.sin((f+1)*71.3+(col+1)*23.7+x*2);
    box(xx,y,d/2+.055,2.02,2.5,.10,hash>.90?officeWarm:hash<-.94?officeCool:officeDim,g);
    box(xx-1.1,y,d/2+.17,.085,3.02,.22,mullion,g);
    if(hash>.68)for(let b=0;b<4;b++)box(xx,y-.82+b*.5,d/2+.13,1.96,.025,.05,bronze,g);
   }
   for(const sideX of [-w/2-.055,w/2+.055])for(let col=0;col<Math.floor(d/2.2);col++){
    const zz=-d/2+1.4+col*2.2;if(zz>d/2-.9)continue;
    const hash=Math.sin(f*93.7+col*16.2+z);
    box(sideX,y,zz,.10,2.45,1.92,hash>.91?officeWarm:hash<-.95?officeCool:curtain,g);
    box(sideX,y,zz-1.02,.25,3,.06,mullion,g);
   }
  }
  // Real projecting piers, selected illuminated fins and a stepped mechanical crown.
  for(const xx of [-w/2+.45,0,w/2-.45])box(xx,baseY+height/2,d/2+.29,.22,height,.55,cream,g);
  box(-w/2+.25,baseY+height*.52,d/2+.62,.13,height*.92,.10,accent,g);
  box(w/2-.25,baseY+height*.54,d/2+.62,.11,height*.79,.10,accent===pink?cyan:pink,g);
  for(const sideX of [-w/2-.16,w/2+.16])box(sideX,baseY+height*.5,-d*.23,.08,height*.88,.12,accent,g);
  slab(w+.65,d+.65,1.25,baseY+height,.4,mullion,g);slab(w*.76,d*.8,.8,baseY+height+.4,2.1,spandrel,g);slab(w*.45,d*.58,.65,baseY+height+2.5,1.3,curtain,g);
  tube([[-w*.4,baseY+height+.49,d*.38],[w*.4,baseY+height+.49,d*.38]],.045,accent,g);
  for(const xx of [-w*.21,w*.21])cylinder(xx,baseY+height+3.9,0,.035,3,mullion,g);
  batch(g);return g;
 }
 const hotelTransition=group('VeloraTowerTransition',-22,.8,Math.PI/2);slab(13.7,10.5,1.0,16.1,1.75,cream,hotelTransition);batch(hotelTransition);
 urbanTower('VeloraHotelTower',-22,.8,13.3,10.1,17.8,57.6,Math.PI/2,pink);
 const eastPodium=group('ArcadePodium',23,7,-Math.PI/2);
 box(0,3.0,-2.4,15,5.8,6,teal,eastPodium);slab(15.5,12,1,5.7,8.2,cream,eastPodium);
 for(const yy of [7.3,10.5])for(const xx of [-5.2,-2.6,0,2.6,5.2]){box(xx,yy,6.1,2.1,2.2,.10,glass,eastPodium);box(xx,yy,6.25,.065,2.3,.18,bronze,eastPodium)}
 tube([[-7.35,6,6.2],[7.35,6,6.2]],.045,cyan,eastPodium);sign('NOCTE  /  ARCADE',0,12.6,6.3,12,.82,0xa8edf2,eastPodium);
 round(5.8,9.1,6.45,1.35,7.4,.35,.12,dark,eastPodium);for(const xx of [5.16,6.44])box(xx,9.1,6.65,.065,7.2,.06,cyan,eastPodium);sign('NOCTE',5.8,9.3,6.66,1.0,5.9,0x87e2ea,eastPodium,true);batch(eastPodium);collision(25,6,7,8,12,15);point(12,6,10,0x55c4d4,32,14);
 urbanTower('NocteOfficeTower',23,7,13.1,11.2,14,51.2,-Math.PI/2,cyan);
 const farPodium=group('ExchangeCornerPodium',-23,-43,Math.PI/2);slab(20,15,1.8,.25,10.5,blush,farPodium);
 for(const y of [3,6.5])for(const xx of [-7,-3.5,0,3.5,7]){box(xx,y,7.6,2.7,2.6,.1,glass,farPodium);box(xx,y,7.74,.07,2.8,.18,mullion,farPodium)}
 tube(outline(20.3,15.3,1.9,9.6),.055,pink,farPodium,true);const ex=sign('AURA EXCHANGE',0,8.9,7.76,14,.85,0xf1abd9,farPodium);batch(farPodium);collision(-23,5,-43,15,10,20);
 urbanTower('AuraExchangeTower',-23,-43,15.6,12.8,10.8,48,Math.PI/2,pink);
 urbanTower('SkylineEastTower',23,-48,16.5,14,0.3,76.8,-Math.PI/2,cyan);
 function shrub(x,z,r=.7,g=architecture){for(let i=0;i<78;i++){const a=i*2.399,rr=r*Math.sqrt(((i*37)%79)/79)*.8;const o=mesh(new T.SphereGeometry(.14,6,4),green,g);o.position.set(x+Math.cos(a)*rr,.87+Math.sin(i*7.13)*.2+(1-rr/r)*.27,z+Math.sin(a)*rr);o.scale.set(.55,.22,1.4);o.rotation.set(Math.sin(i)*.6,a,Math.cos(i*.72)*.7)}}
 function planter(x,z,w=1.65,d=1.5){const g=group('Planter_'+serial++);round(x,.48,z,w,.62,d,.12,stone,g);box(x,.81,z,w-.16,.05,d-.16,soil,g);shrub(x,z,.65,g);batch(g);collision(x,.5,z,w,1,d)}
 function palm(x,z,height,seed){const g=group('Palm_'+seed,x,z);const pts=[];for(let j=0;j<=20;j++){const t=j/20;pts.push([Math.sin(t*1.5+seed)*.55*t,height*t,Math.cos(t+seed)*.40*t*t])}const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));const geo=new T.TubeGeometry(curve,36,.18,9,false);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const t=Math.min(1,Math.max(0,pos.getY(i)/height));pos.setX(i,pos.getX(i)+(pos.getX(i)-Math.sin(t*1.5+seed)*.55*t)*(.55*(1-t)));pos.setZ(i,pos.getZ(i)+(pos.getZ(i)-Math.cos(t+seed)*.4*t*t)*(.55*(1-t)))}geo.computeVertexNormals();mesh(geo,bark,g);for(let j=1;j<30;j++){const p=curve.getPoint(j/30);const ring=mesh(new T.TorusGeometry(.18+(.5-j/60)*.06,.012,4,9),stone,g);ring.rotation.x=Math.PI/2;ring.position.copy(p)}
  const crown=curve.getPoint(1);for(let i=0;i<12;i++){const angle=i*2.399+seed,len=3.6+(Math.sin(i*8+seed)+1)*.55,drop=1.3+(i%4)*.45,positions=[],uvs=[],indices=[];for(let j=0;j<=28;j++){const t=j/28;for(let k=0;k<=4;k++){const u=k/4-.5;const radius=t*len,offset=u*1.65;positions.push(crown.x+Math.cos(angle)*radius-Math.sin(angle)*offset,crown.y+Math.sin(t*Math.PI)*(.7+(i%3)*.3)-drop*t*t-Math.abs(u)*.25,crown.z+Math.sin(angle)*radius+Math.cos(angle)*offset);uvs.push(k/4,1-t)}}for(let j=0;j<28;j++)for(let k=0;k<4;k++){const a=j*5+k;indices.push(a,a+5,a+1,a+1,a+5,a+6)}const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(positions,3));fg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));fg.setIndex(indices);fg.computeVertexNormals();mesh(fg,leaf,g);const rachis=[];for(let j=0;j<=10;j++){const t=j/10;rachis.push([crown.x+Math.cos(angle)*len*t,crown.y+Math.sin(t*Math.PI)*(.7+(i%3)*.3)-drop*t*t,crown.z+Math.sin(angle)*len*t])}tube(rachis,.016,green,g)}batch(g);collision(x,height/2,z,.55,height,.55);return g}
 for(const [x,z,h,s]of [[-10.7,13.2,9.2,1],[10.7,18,10.6,2],[10.8,-7.9,8.5,3],[-11,-8.4,10.2,5],[-11.5,-37,9.5,7],[18.5,53,9.8,9]]){palm(x,z,h,s);planter(x,z,1.5,1.5)}
 planter(-11,9,2.6,1.3);planter(11.1,1,1.5,2.4);
 const furniture=group('StreetFurniture');
 function bench(x,z,rot){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;furniture.add(g);for(let i=0;i<5;i++){box(0,.68,-.32+i*.14,2.0,.08,.11,wood,g);box(0,1.05+i*.11,-.4,2,.08,.07,wood,g)}for(const xx of [-.8,.8]){box(xx,.4,0,.07,.55,.72,dark,g);box(xx,1.0,-.4,.07,.8,.08,dark,g)}collision(x,.6,z,rot?1:2.1,1.2,rot?2.1:1)}
 bench(-11.2,16,Math.PI/2);bench(11.6,14.5,-Math.PI/2);
 for(const [x,z]of [[-10.2,20],[10.4,-2],[-10.3,-36],[11.5,55]]){cylinder(x,2.9,z,.065,5.4,dark,furniture,.095);tube([[x,5.6,z],[x,5.95,z],[x*.90,6.02,z]],.055,dark,furniture);round(x*.90,5.92,z,.55,.13,.34,.05,bronze,furniture);box(x*.90,5.83,z,.43,.03,.24,amber,furniture);downlight(x*.90,5.65,z,x*.33,z,850);collision(x,2.8,z,.22,5.6,.22)}
 for(const [x,z]of [[11.4,12],[-11.4,11]]){cylinder(x,.63,z,.28,.82,dark,furniture);cylinder(x,1.05,z,.32,.10,bronze,furniture);for(let i=0;i<12;i++){const a=i*Math.PI/6;box(x+Math.cos(a)*.29,.64,z+Math.sin(a)*.29,.025,.7,.025,bronze,furniture)}collision(x,.6,z,.65,1.2,.65)}
 // Two café tables, chairs and freestanding menu, all outside the driving envelope.
 for(const z of [4.4,11.4]){const x=11.4;cylinder(x,1.03,z,.53,.08,stone,furniture);cylinder(x,.64,z,.04,.75,bronze,furniture);cylinder(x,.27,z,.32,.05,dark,furniture);for(const zz of [z-.85,z+.85]){cylinder(x,.66,zz,.27,.06,wood,furniture);for(const xx of [x-.18,x+.18])box(xx,.44,zz,.035,.45,.035,bronze,furniture)}collision(x,.6,z,1.4,1.2,2.4)}
 const menu=box(11,1.02,5.8,.6,1.35,.06,dark,furniture);menu.rotation.y=-Math.PI/2;const sm=sign('COFFEE  /  07—23',0,0,0,.52,.2,0xffd5a4,furniture);sm.rotation.y=-Math.PI/2;sm.position.set(10.95,1.2,5.8);
 for(const x of [-12.6,-16,-20,-24]){cylinder(x,.75,-10.5,.065,1.1,dark,furniture);collision(x,.75,-10.5,.2,1.1,.2)}batch(furniture);
 // Quiet low-detail massing outside the 48 m sample. No coast or copied city mesh.
 const context=group('BackgroundMassing');const bg=[mat('BackgroundSand',0x8d8b87,.95,0,true),mat('BackgroundBlue',0x596c78,.9,0,true),mat('BackgroundRose',0x91777c,.9,0,true)];
 for(let i=2;i<12;i++){const z=-48-i*17;for(const side of [-1,1]){const x=side*(20+(i%3)*3),h=16+(i*7%23);box(x,h/2,z,13,h,13,bg[(i+(side>0?1:0))%3],context);if(i<4)for(let k=0;k<5;k++)box(x-side*6.55,4+k*3,z, .08,.8,7,glass,context)}}
 for(const [x,z,w,h,d]of [[-48,-170,17,62,17],[-23,-190,15,44,17],[7,-208,16,78,17],[34,-185,14,53,18],[59,-192,17,70,16],[-74,-201,20,38,19]]){box(x,h/2,z,w,h,d,bg[1],context);for(let f=2;f<h-2;f+=3.1)for(let col=-w*.35;col<w*.4;col+=2){if(Math.sin(col*32+f*4)>-.2)box(x+col,f,z+d/2+.02,.45,.7,.025,Math.sin(f+col)>0?warm:glass,context)}box(x,h+.1,z,w+.5,.25,d+.5,bg[2],context)}
 // Layered city closures: individual buildings, four-sided window grids and original signs.
 // No single black slab seals the east/south streets or the atelier approach.
 function backdrop(x,z,w,d,h,index){
  const g=new T.Group();g.name='CityBackdrop_'+index;g.position.set(x,0,z);context.add(g);
  box(0,h/2,0,w,h,d,bg[index%3],g);
  for(let y=3;y<h-1;y+=3.2){
   for(const side of [-1,1]){
    box(0,y-1.25,side*(d/2+.06),w,.12,.22,mullion,g);
    for(let xx=-w/2+1.2;xx<w/2;xx+=2.4){const lit=Math.sin(xx*16+y*4+index*8);box(xx,y,side*(d/2+.13),1.65,1.8,.075,lit>.38?officeWarm:lit<-.4?officeCool:officeDim,g)}
    for(let zz=-d/2+1.2;zz<d/2;zz+=2.5){const lit=Math.sin(zz*12+y*7+index);box(side*(w/2+.1),y,zz,.08,1.8,1.7,lit>.32?officeWarm:officeDim,g)}
   }
  }
  for(const xx of [-w/2+.3,w/2-.3])for(const side of [-1,1])box(xx,h*.52,side*(d/2+.25),.16,h*.95,.23,index%2?cyan:pink,g);
  box(0,h+.1,0,w+.6,.3,d+.6,mullion,g);box(0,h+1.6,0,w*.6,2.8,d*.7,spandrel,g);
  if(index%2===0){const name=['MERIDIAN / SUITES','LUMA / CINEMA','AFTER HOURS','ORBIT / STUDIOS'][index%4];box(0,6.5,d/2+.3,w*.88,3.5,.4,dark,g);sign(name,0,6.5,d/2+.52,w*.8,1.15,index%3?0xe995d0:0x9be8ed,g)}
 }
 const closures=[[-21,60,12,19,22],[22,61,12,18,31],[0,88,21,12,38],[-45,-20,8,33,36],[0,-124,32,10,42],[125,-50,17,24,51],[128,-15,18,25,66],[129,23,17,20,39],[124,60,18,23,58],[95,80,20,13,38],[83,103,19,15,46],[42,104,17,13,38],[20,103,19,16,52]];
 closures.forEach((a,i)=>backdrop(...a,i));
 batch(context);
 const extension=extendDistrict({architecture,materials,box,group,sign,collision,point,downlight,batch,storefront,tube});
 buildModelBvh(colliders);buildModelBvh(side);buildModelBvh(ground.mesh);architecture.updateMatrixWorld(true);
 function isFree(x,z,r=.4){const b=DISTRICT.bounds;if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)return false;return !boxes.some(b=>b.min.y<1.7&&b.max.y>.2&&x>b.min.x-r&&x<b.max.x+r&&z>b.min.z-r&&z<b.max.z+r)}
 return {architecture,colliders,boxes,ground,side,materials,isFree,hotel,layout,extension,streetLights,addCollision:collision};
}
