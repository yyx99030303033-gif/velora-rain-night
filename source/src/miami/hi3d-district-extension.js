import * as T from 'three/webgpu';
import {createAtelierQuarter} from './hi3d-atelier-quarter.js';
// Reuse the accepted façade/tower kit, keeping close-up frames, cornices and glazing.
export function extendDistrict({architecture,materials:m,box,group,sign,collision,point,downlight,batch,storefront,tube}){
 const root=group('AfterglowEastDistrict');root.userData.sparc3dPhysicalUnits={version:1,unit:'meter'};
 function copy(template,name,x,z,yaw){const source=architecture.getObjectByName(template);if(!source)throw Error('街区模块缺失：'+template);const o=source.clone(true);o.name=name;o.position.set(x,0,z);o.rotation.y=yaw;root.add(o);return o}
 for(const [name,x,z,yaw]of [['SignalCourt',60,5,Math.PI/2],['NorthExchange',62,-48,Math.PI/2],['SouthLofts',29,83,Math.PI]]){
  copy('ExchangeCornerPodium',name+'Podium',x,z,yaw);copy('AuraExchangeTower',name+'Tower',x,z,yaw);
  collision(x,30,z,yaw===Math.PI?20:15,60,yaw===Math.PI?15:20);
 }
 // The depot has a deep canopy, framed shutters, a warm reception and an upper tower.
 const depot=group('NocteMotorDepot',115,7,-Math.PI/2);
 box(0,6,0,24,12,12,m.TowerSpandrel,depot);box(0,.1,7.5,27,.2,7,m.Limestone,depot);
 for(const x of [-10.8,-3.5,3.5,10.8]){box(x,3.2,6.4,.38,6.4,.8,m.TowerAluminium,depot);box(x+.24,3.2,6.85,.035,5.9,.05,m.SoftCyanNeon,depot)}
 for(const x of [-7,0]){box(x,2.4,6.15,6.15,4.6,.2,m.CharcoalMetal,depot);for(let i=0;i<24;i++)box(x,.35+i*.18,6.3,5.85,.055,.1,m.TowerAluminium,depot);box(x,2.5,6.37,5.9,.65,.035,m.SmokedShopGlass,depot)}
 storefront(depot,7,6.9,5.3,0,true);
 box(0,5.4,7.15,25,.5,4.3,m.CharcoalMetal,depot);box(0,5.12,7.8,23,.045,2.7,m.WarmInterior,depot);box(0,5.61,9.3,24,.055,.07,m.SoftCyanNeon,depot);
 sign('NOCTE  /  MOTOR DEPOT',0,7.4,6.25,21,1.3,0xa8e7ee,depot);sign('VALET DELIVERY  /  02',0,4.1,6.46,5.5,.47,0xf0c7df,depot);
 for(const y of [8.9,11.8])box(0,y,6.15,24,.14,.3,m.TowerAluminium,depot);
 for(const x of [-9,-6,-3,0,3,6,9]){box(x,10.2,6.14,2.4,1.6,.12,x%2?m.SmokedShopGlass:m.WarmInterior,depot);box(x-1.3,10.2,6.3,.09,2.5,.25,m.TowerAluminium,depot)}
 batch(depot);collision(115,6,7,12,12,24);
 copy('NocteOfficeTower','DepotOfficeTower',115,7,-Math.PI/2);collision(115,36,7,11.2,72,13.1);
 const detail=group('EastAvenueFurniture');
 const neon=m.RoseNeon,cyan=m.SoftCyanNeon,dark=m.CharcoalMetal,steel=m.TowerAluminium;
 // Markings and street fixtures stay outside the driving footprint.
 for(let x=17;x<82;x+=8){if(Math.abs(x-42)<13)continue;box(x,.012,-20,3.1,.014,.11,m.FadedRoadPaint,detail)}
 for(let x=17;x<82;x+=8)box(x,.012,40,3.1,.014,.11,m.FadedRoadPaint,detail);
 for(let z=-9;z<30;z+=8)box(90,.012,z,.11,.014,3.1,m.FadedRoadPaint,detail);
 for(const [x,z,yaw]of [[24,-31,0],[62,-31,0],[101,-7,-Math.PI/2],[101,26,-Math.PI/2],[68,51,Math.PI],[30,51,Math.PI]]){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;detail.add(g);
  box(0,3.3,0,.13,6.6,.13,dark,g);box(0,6.65,1.0,.13,.15,2.1,steel,g);box(0,6.52,1.75,1.0,.05,.5,m.LampDiffuser,g);
  box(.1,3.8,0,.025,2.8,.10,cyan,g);box(.1,1.55,0,.5,.85,.12,dark,g);
  const a=new T.Vector3(0,6.4,1.75).applyMatrix4(g.updateMatrixWorld(true)||g.matrixWorld),b=new T.Vector3(0,0,6).applyMatrix4(g.matrixWorld);downlight(a.x,a.y,a.z,b.x,b.z,950);
  collision(x,3.4,z,.24,6.8,.24);
 }
 for(const [x,z,c]of [[67,-30,0xef68c2],[101,4,0x64dbe8],[65,51,0xec69b2]])point(x,5.8,z,c,65,23);
 // Two coherent advertising panels, reusing original text and locally drawn graphics.
 for(const [x,z,yaw,label,color]of [[69,8,Math.PI/2,'SIGNAL  /  COURT',0xf88acb],[40,55,Math.PI,'ATELIER  /  DRIVE IN',0x8be5ed]]){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;detail.add(g);
  const w=x===40?6.2:14,h=x===40?1.9:3.6,y=x===40?5.7:9.4;
  box(0,y,0,w,h,.45,dark,g);for(const yy of [y-h/2+.06,y+h/2-.06])box(0,yy,.26,w,.055,.06,neon,g);sign(label,0,y,.26,w*.9,h*.40,color,g);
  const back=sign(label,0,y,-.26,w*.9,h*.40,color,g);back.rotation.y=Math.PI;
  if(x===40)for(const xx of [-w*.36,w*.36])box(xx,y*.5,0,.12,y,.12,steel,g);
 }
 for(const [x,z]of [[103,-5],[103,25],[74,24],[49,53]]){box(x,.6,z,2,1,2,steel,detail);box(x,1.13,z,1.75,.08,1.75,m.Soil,detail);const bush=new T.Mesh(new T.SphereGeometry(.9,8,6),m.PlantLeaves);bush.scale.set(1,.58,1);bush.position.set(x,1.4,z);detail.add(bush);collision(x,.8,z,2,1.6,2)}
 for(const x of [47,73]){box(x,3.8,63,.16,7.6,.16,steel,detail);box(x,7.5,63,2.3,.15,.6,dark,detail);downlight(x,7.3,63,60,66,1050,0xd1ddff);collision(x,3.8,63,.25,7.6,.25)}
 for(let z=52;z<75;z+=5)box(60,.014,z,.10,.018,2,m.FadedRoadPaint,detail);
 const entry=group('AtelierWayfinding',71,55,Math.PI);box(0,2,0,2.5,3.8,.26,dark,entry);sign('VELORA',0,3,.15,2.1,.42,0xf6b5df,entry);sign('COLOUR LAB',0,2.2,.15,2.15,.32,0x8be5ed,entry);sign('↑  DRIVE IN',0,1.3,.15,2.15,.38,0xffd494,entry);batch(entry);collision(71,2,55,2.5,4,.3);
 batch(detail);
 createAtelierQuarter({architecture,materials:m,box,group,sign,collision,point,batch,storefront});
 return root;
}
