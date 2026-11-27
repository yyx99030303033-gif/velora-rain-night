import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Metres. Detailed south-facing frontage ends before z=31, the existing east-west road.
export function createAtelierQuarter({architecture,materials:m,box,group,sign,collision,point,batch,storefront}){
 const root=group('AtelierOppositeQuarter');root.userData.sparc3dPhysicalUnits={version:1,unit:'meter'};
 const building=new T.Group();building.name='LumaResidencesFrontage';building.position.set(57,0,22);root.add(building);
 const metal=m.TowerAluminium,stone=m.Limestone,dark=m.CharcoalMetal,warm=m.WarmInterior,glass=m.SmokedShopGlass;
 const clad=m.WarmStucco.clone();clad.name='LumaMineralCladding';clad.color.setHex(0x8a8b94);clad.roughness=.76;
 const recessed=m.TowerSpandrel.clone();recessed.name='LumaRecessedPanels';recessed.color.setHex(0x24313a);
 m[clad.name]=clad;m[recessed.name]=recessed;
 function rounded(g,x,y,z,w,h,d,r,mat){const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 box(0,.16,0,38,.3,12.8,stone,building);
 box(0,2.35,-5.8,38,4.4,.4,recessed,building);
 for(const x of [-18.8,18.8])box(x,2.4,0,.4,4.5,12,clad,building);
 box(0,2.4,-3.5,5.1,4.5,4.6,recessed,building);
 box(0,11.7,0,38,14.4,12,clad,building);
 const interior=warm.clone();interior.name='LumaSoftInterior';interior.color.setHex(0xb99a80);interior.emissive.setHex(0xc29b72);interior.emissiveIntensity=.11;
 const glazing=m.RecessedShopGlazing.clone();glazing.name='LumaClearShopGlazing';glazing.opacity=.20;glazing.roughness=.12;
 m[interior.name]=interior;m[glazing.name]=glazing;
 function frontShop(cx,width,lobby){
  box(cx,.29,3.6,width,.12,5.0,stone,building);
  box(cx,1.91,6.10,width-.16,3.10,.035,glazing,building);
  box(cx,1.98,2.48,width-.25,3.35,.13,interior,building);
  for(const xx of [cx-width/2,cx,cx+width/2])box(xx,1.92,6.20,.085,3.4,.55,metal,building);
  for(const yy of [.24,3.58])box(cx,yy,6.20,width+.16,.10,.55,metal,building);
  box(cx,2.98,6.28,width,.055,.08,metal,building);
  if(lobby){
   for(const xx of [cx-.17,cx+.17])box(xx,1.38,6.48,.035,.62,.065,metal,building);
   rounded(building,cx+2.2,.67,3.9,2.4,.65,.85,.1,m.OiledWalnut);
   box(cx+2.2,1.05,3.57,2.4,.55,.18,recessed,building);
   box(cx-1.7,1.01,3.9,1.65,.85,.7,m.OiledWalnut,building);box(cx-1.7,1.47,3.9,1.8,.08,.8,stone,building);
   sign('AUREL  /  LOBBY',cx,2.68,2.57,3.6,.32,0xe1d6bd,building);
  }else{
   box(cx+1.25,.94,3.7,3.8,1.15,.8,m.OiledWalnut,building);box(cx+1.25,1.56,3.7,4,.10,.95,stone,building);
   for(const y of [1.65,2.25,2.85]){
    box(cx+1.1,y,2.73,4.4,.07,.5,m.OiledWalnut,building);
    for(let j=0;j<8;j++)box(cx-.7+j*.5,y+.15,2.82,.19,.27,.18,j%3?recessed:stone,building);
   }
   for(const xx of [cx-2.7,cx-1.2]){
    box(xx,.9,4.4,.7,.06,.7,stone,building);box(xx,.56,4.4,.06,.68,.06,metal,building);
    for(const zz of [3.82,4.98]){box(xx,.56,zz,.48,.08,.44,m.OiledWalnut,building);box(xx,.83,zz-.18,.48,.47,.06,m.OiledWalnut,building)}
   }
  }
  for(const xx of [cx-2.8,cx,cx+2.8]){box(xx,3.10,4.3,.3,.18,.3,dark,building);box(xx,2.99,4.3,.24,.035,.24,warm,building)}
 }
 for(const x of [-13.8,-4.6,4.6,13.8])frontShop(x,8.35,Math.abs(x)<5);
 for(const x of [-18.5,-9.25,0,9.25,18.5]){
  box(x,2.4,6.0,.38,4.5,.75,clad,building);
  box(x-.11,2.4,6.43,.045,4,.06,metal,building);
 }
 for(const y of [4.52,8.0,11.45,14.9,18.8]){
  box(0,y,6.20,38.45,.18,.62,stone,building);
  for(const side of [-1,1])box(side*19.13,y,0,.24,.18,12.6,metal,building);
 }
 for(let f=0;f<4;f++)for(let col=0;col<12;col++){
  const x=-17.05+col*3.1,y=6.34+f*3.45;
  box(x,y,6.025,2.36,2.43,.05,recessed,building);
  const lit=Math.sin(f*42.7+col*21.3);
  box(x,y,6.075,2.08,2.12,.035,lit>.52?m.OccupiedOfficeWarm:lit<-.7?m.OccupiedOfficeCool:glass,building);
  for(const xx of [x-1.13,x+1.13])box(xx,y,6.18,.09,2.43,.28,metal,building);
  for(const yy of [y-1.17,y+1.17])box(x,yy,6.18,2.34,.09,.28,metal,building);
  box(x,y,6.13,.065,2.27,.14,metal,building);
  box(x,y+1.33,6.35,2.64,.13,.9,stone,building);
  if(lit>.4)for(let b=0;b<6;b++)box(x,y-.86+b*.34,6.10,2.02,.028,.025,m.OiledWalnut,building);
 }
 // Side windows, panel joints and service grilles are modelled on both exposed ends.
 for(const side of [-1,1])for(let f=0;f<4;f++)for(const z of [-3.9,0,3.9]){
  const x=side*19.04,y=6.34+f*3.45;
  box(x,y,z,.07,2.05,2.2,f%3===0?m.OccupiedOfficeCool:glass,building);
  for(const zz of [z-1.16,z+1.16])box(x+side*.09,y,zz,.2,2.24,.075,metal,building);
  box(x+side*.1,y+1.18,z,.4,.13,2.5,stone,building);
 }
 for(const y of [5.0,11.9])for(const x of [-11.8,11.8]){
  box(x,y,6.75,11.4,.19,1.55,recessed,building);
  box(x,y+.63,7.45,11.1,1.02,.055,glass,building);
  for(const yy of [y+.15,y+1.2])box(x,yy,7.52,11.5,.055,.075,metal,building);
  for(let i=0;i<9;i++)box(x-5.4+i*1.35,y+.66,7.54,.045,1.12,.08,metal,building);
 }
 rounded(building,0,3.75,7.3,8.9,.32,2.8,.10,dark);
 box(0,3.56,7.3,8.2,.04,2.4,warm,building);
 box(0,3.95,8.73,8.7,.045,.055,m.SoftCyanNeon,building);
 sign('A U R E L',0,3.76,8.73,5.5,.28,0xd0eced,building);
 for(const x of [-4.15,4.15]){box(x,1.97,7.5,.20,3.55,.20,metal,building);collision(57+x,1.97,29.5,.24,3.55,.24)}
 for(const [label,x,w,tint]of [['LUMA  /  SOCIAL CLUB',-12.1,9.5,0xffd3a4],['AUREL  /  RESIDENCES',0,8.1,0xb0e5e5],['NORI  /  LATE KITCHEN',12.1,9.5,0xf2b9d8]]){
  box(x,4.08,6.39,w+.35,.69,.38,dark,building);
  sign(label,x,4.09,6.60,w,.42,tint,building);
 }
 // Restrained accent strips; the warm entrances remain the local focus.
 box(-18.56,10.6,6.5,.075,14.8,.065,m.RoseNeon,building);
 box(18.56,10.6,6.5,.075,14.8,.065,m.SoftCyanNeon,building);
 box(0,18.98,0,38.7,.25,12.6,metal,building);
 box(0,20.0,-1.2,26,1.8,7,recessed,building);
 for(const x of [-8,0,8]){
  box(x,21.38,-1.8,4.3,1.1,2.4,metal,building);
  for(let i=0;i<10;i++)box(x-1.92+i*.42,21.4,-.55,.16,.84,.10,recessed,building);
 }
 sign('A U R E L',8.5,20.0,2.36,8.6,.75,0xb7c8d3,building);
 batch(building);collision(57,10,22,38,20,12);
 point(57,3.0,31.0,0xffc79c,70,18);

 const details=new T.Group();details.name='AtelierPlantedSidewalk';root.add(details);
 const leafGeo=new T.PlaneGeometry(1,1,4,8);leafGeo.translate(0,.5,0);
 const pos=leafGeo.attributes.position;
 for(let i=0;i<pos.count;i++){const y=pos.getY(i),x=pos.getX(i);pos.setXYZ(i,x*Math.sin(Math.PI*Math.max(.015,Math.min(.985,y))),y,y*y*.42-Math.abs(x)*.18)}
 leafGeo.computeVertexNormals();
 const foliageMat=new T.MeshStandardNodeMaterial({name:'LumaBroadleaf',color:0xd6dece,roughness:.82,side:T.DoubleSide});
 const foliage=new T.InstancedMesh(leafGeo,foliageMat,1344);foliage.name='AtelierNaturalLeafClusters';foliage.castShadow=false;foliage.receiveShadow=true;root.add(foliage);
 const dummy=new T.Object3D();let count=0;const fixtures=[];
 const seed=i=>{const n=Math.sin(i*127.1+84.23)*43758.5453;return n-Math.floor(n)};
 function planter(x,z,w,d){
  const y=.20;
  // Open planter walls, soil, cap and a recessed shadow joint instead of a green sphere.
  for(const xx of [x-w/2+.1,x+w/2-.1])rounded(details,xx,y+.39,z,.2,.78,d,.055,stone);
  for(const zz of [z-d/2+.1,z+d/2-.1])rounded(details,x,y+.39,zz,w-.3,.78,.2,.055,stone);
  box(x,y+.69,z,w-.35,.055,d-.35,m.Soil,details);
  for(const zz of [z-d/2-.005,z+d/2+.005])box(x,y+.14,zz,w-.25,.055,.025,dark,details);
  for(let cluster=0;cluster<Math.ceil(w*d*3);cluster++){
   const cx=x+(seed(cluster+count+1)-.5)*(w-.65),cz=z+(seed(cluster*3+count+2)-.5)*(d-.65);
   for(let j=0;j<16&&count<1344;j++,count++){
    const a=j*2.399+seed(count)*.7,height=.34+seed(count+6)*.55;
    dummy.position.set(cx,.91,cz);dummy.rotation.set(-.3-seed(count+3)*.7,a,.15*Math.sin(j));dummy.scale.set(.20+seed(count+4)*.13,height,.6+seed(count+5)*.5);dummy.updateMatrix();foliage.setMatrixAt(count,dummy.matrix);
    foliage.setColorAt(count,new T.Color().setHSL(.27+seed(count)*.09,.28+seed(count+2)*.25,.16+seed(count+5)*.12));
   }
  }
  fixtures.push({x,z,w,d});collision(x,.65,z,w,1.3,d);
 }
 planter(40.6,29.45,4.2,1.45);planter(73.4,29.45,4.2,1.45);
 planter(44.0,62.2,1.5,4.6);planter(76.0,68.8,1.5,5.0);
 foliage.count=count;foliage.instanceMatrix.needsUpdate=true;if(foliage.instanceColor)foliage.instanceColor.needsUpdate=true;foliage.computeBoundingSphere();
 for(const x of [46.6,67.5]){
  for(let i=0;i<6;i++){box(x,.66,29.25+i*.105,2.2,.065,.085,m.OiledWalnut,details);box(x,1.05+i*.095,29.18,2.2,.065,.075,m.OiledWalnut,details)}
  for(const xx of [x-.88,x+.88]){box(xx,.4,29.5,.065,.5,.76,dark,details);box(xx,1.03,29.18,.065,.84,.08,metal,details)}
  collision(x,.8,29.5,2.25,1.6,.85);
 }
 for(const [x,z]of [[49,29.4],[70,29.4],[76.8,60]]){
  box(x,.66,z,.56,.88,.56,dark,details);box(x,1.11,z,.61,.08,.61,metal,details);box(x,1.01,z+.29,.31,.12,.025,recessed,details);
  for(let i=0;i<7;i++)box(x-.23+i*.076,.65,z+.286,.025,.63,.018,metal,details);collision(x,.7,z,.65,1.4,.65);
 }
 for(const x of [39.1,50.1,63.7,75.0]){
  box(x,.215,30.5,.4,.025,.56,dark,details);
  for(let i=0;i<7;i++)box(x-.15+i*.05,.231,30.5,.022,.012,.45,metal,details);
 }
 // Small canopy pools use emissive diffusers; no extra dynamic light per fitting.
 for(const x of [44.0,52.5,61.5,70.0]){box(x,3.18,28.51,.60,.08,.26,dark,details);box(x,3.12,28.52,.48,.035,.18,warm,details)}
 batch(details);
 const palmSource=architecture.getObjectByName('Palm_9');
 if(palmSource)for(const [x,z,s]of [[37,29,.80],[77,29,.92]]){
  const p=palmSource.clone(true);p.name='AtelierPalm_'+x;p.position.set(x,0,z);p.scale.setScalar(s);root.add(p);collision(x,4,z,.55,8,.55);
 }
 root.userData.frontage={bounds:{minX:38,maxX:76,minZ:16,maxZ:28},roadEdgeZ:31,planters:fixtures,leafInstances:count};
 return root;
}
