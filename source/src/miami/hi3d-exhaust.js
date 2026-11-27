import * as T from 'three/webgpu';
import {uv,uniform,sin,smoothstep,mix,color,vec3} from 'three/tsl';

export function createExhaustEffect(root){
 const group=new T.Group();group.name='HypercarExhaustFX';root.add(group);
 const flames=new T.Group();flames.name='BoostFlames';flames.visible=false;group.add(flames);
 const strength=uniform(0),phase=uniform(0),p=uv(),y=p.y;
 const width=y.oneMinus().pow(.65).mul(sin(y.mul(28).sub(phase.mul(42))).mul(.1).add(.84));
 const edge=p.x.sub(.5).abs().mul(2);
 const mask=smoothstep(width.sub(.18),width,edge).oneMinus().mul(smoothstep(0,.055,y)).mul(smoothstep(.72,1,y).oneMinus());
 const hot=mix(color(0xd6fcff),color(0x2a9bff),smoothstep(.05,.48,y));
 const flameColor=mix(hot,color(0xaa5cff),smoothstep(.52,1,y)).mul(3.8);
 const material=new T.MeshStandardNodeMaterial({name:'TSLBoostFlame',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,roughness:1});
 material.colorNode=vec3(0);material.emissiveNode=flameColor;material.opacityNode=mask.mul(strength);
 const geometry=new T.PlaneGeometry(.34,1,1,12);geometry.translate(0,.5,0);geometry.rotateX(-Math.PI/2);
 const tips=[],jets=[];
 const steel=new T.MeshStandardNodeMaterial({name:'ExhaustTipTitanium',color:0x72838c,roughness:.27,metalness:.9});
 const dark=new T.MeshStandardNodeMaterial({name:'ExhaustThroat',color:0x05070a,roughness:.8});
 // Actual body is 5.40 m long, front +Z, rear bumper z≈-2.67; outlets sit below the rear lamps.
 for(const x of [-.47,.47]){
  const tip=new T.Mesh(new T.TorusGeometry(.105,.022,8,24),steel);tip.position.set(x,.43,-2.72);group.add(tip);tips.push(tip);
  const bore=new T.Mesh(new T.CircleGeometry(.088,24),dark);bore.rotation.y=Math.PI;bore.position.set(x,.43,-2.707);group.add(bore);
  const jet=new T.Group();jet.position.set(x,.43,-2.73);flames.add(jet);jets.push(jet);
  for(const angle of [0,Math.PI/2]){const o=new T.Mesh(geometry,material);o.rotation.z=angle;o.castShadow=o.receiveShadow=false;o.frustumCulled=false;o.layers.set(2);jet.add(o)}
 }
 // Keep the light identity present even when intensity is zero; avoid shader recompiles on Shift.
 const light=new T.PointLight(0x539cff,0,6,2);light.name='BoostRoadGlow';light.position.set(0,.55,-3.3);light.castShadow=false;group.add(light);
 let elapsed=0;
 return {group,flames,light,tips,get strength(){return strength.value},update(dt,intensity){elapsed+=dt;phase.value=elapsed;intensity=Number.isFinite(intensity)?Math.max(0,Math.min(1,intensity)):0;strength.value=intensity;flames.visible=intensity>0;jets.forEach((j,i)=>j.scale.z=.8+.45*intensity+.16*Math.sin(elapsed*31+i*2));light.intensity=36*intensity},dispose(){group.removeFromParent();geometry.dispose();material.dispose();steel.dispose();dark.dispose()}};
}
