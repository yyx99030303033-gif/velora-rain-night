import * as T from 'three/webgpu';
import {texture,uniform,mix,dot,vec3,color} from 'three/tsl';
import {DEFAULT_PAINT,validatePaint,createPaintSession} from './hi3d-paint-state.js';

export function createPaintController(materials){
 const key='velora.paint.v1';let saved=null,warning='';
 try{const raw=localStorage.getItem(key);if(raw){saved=validatePaint(JSON.parse(raw));if(!saved)warning='本机车漆记录不兼容，已使用原色。'}}catch{warning='无法读取本机车漆记录，已使用原色。'}
 const session=createPaintSession(saved||DEFAULT_PAINT);
 const body=materials.filter(m=>m.userData.surfaceRole==='paint');
 const bindings=body.map(m=>{
  const enabled=uniform(0),tint=uniform(new T.Color(DEFAULT_PAINT.color)),roughness=uniform(DEFAULT_PAINT.roughness);
  const original=m.map?texture(m.map).rgb:uniform(m.color.clone());
  const neutralDetail=dot(original,vec3(.2126,.7152,.0722)).clamp(0,1).mul(.10).add(.9);
  // Compress baked lighting while keeping the pink/lavender panel identities.
  // This is a pigment approximation, not a replacement for an unlit albedo bake.
  const luminance=dot(original,vec3(.2126,.7152,.0722));
  const pigment=color(m.name==='PearlPink'?0xd58dbd:0xa99bd5);
  const cleaned=pigment.mul(mix(vec3(1),original.div(luminance.max(.06)).clamp(.35,1.7),.32)).mul(luminance.mul(.12).add(.88));
  m.colorNode=mix(cleaned,tint.mul(neutralDetail),enabled);
  const originalRoughness=m.roughnessMap?mix(.25,.34,texture(m.roughnessMap).g):.28;
  m.metalness=.56;m.clearcoatRoughness=.13;
  m.roughnessNode=mix(originalRoughness,roughness,enabled);
  m.transparent=false;m.opacity=1;m.depthWrite=true;m.needsUpdate=true;
  return {m,enabled,tint,roughness,clearcoat:m.clearcoat,iridescence:m.iridescence,clearcoatRoughness:m.clearcoatRoughness};
 });
 function apply(p){for(const b of bindings){b.enabled.value=p.preset==='original'?0:1;b.tint.value.set(p.color);b.roughness.value=p.roughness;b.m.clearcoat=p.clearcoat;b.m.iridescence=p.iridescence;b.m.clearcoatRoughness=p.preset==='original'?b.clearcoatRoughness:.09}}
 apply(session.committed);
 return {warning,get draft(){return session.draft},get committed(){return session.committed},begin(){const p=session.begin();apply(p);return p},preview(p){const next=session.preview(p);apply(next);return next},cancel(){const p=session.cancel();apply(p);return p},commit(){const p=session.commit();try{localStorage.setItem(key,JSON.stringify(p));return {paint:p,saved:true}}catch{return {paint:p,saved:false}}},reset(){return this.preview({...DEFAULT_PAINT})},bodyMaterials:body};
}
