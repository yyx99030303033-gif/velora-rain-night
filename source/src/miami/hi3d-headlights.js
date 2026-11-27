import * as T from 'three/webgpu';

// Two persistent spotlights illuminate actual PBR surfaces. The soft, wide
// cookie narrows the vertical spread without a fullscreen pass or extra loop.
export function createVehicleHeadlights(root){
 const size=64,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x/(size-1)-.5)/.49,v=(y/(size-1)-.5)/.29,r=Math.hypot(u,v);
  const edge=T.MathUtils.smoothstep(r,.52,1),value=Math.round((1-edge)*255),i=(y*size+x)*4;
  data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
 }
 const cookie=new T.DataTexture(data,size,size,T.RGBAFormat);cookie.name='HeadlightSoftBeam';cookie.minFilter=cookie.magFilter=T.LinearFilter;cookie.generateMipmaps=false;cookie.needsUpdate=true;
 const lights=[];
 for(const x of [-.94,.94]){
  const light=new T.SpotLight(0xe4efff,0,46,.56,.65,2);light.name='CarRoadHeadlight';light.map=cookie;light.castShadow=false;
  light.position.set(x,.66,2.55);light.target.position.set(x,.04,16);root.add(light,light.target);lights.push(light);
 }
 let enabled=false;
 return {lights,cookie,get enabled(){return enabled},update({running,enabled:on=true,indoors=false}){
  enabled=!!(running&&on);const intensity=enabled?(indoors?1100:3200):0;
  for(const light of lights)light.intensity=intensity;
 },dispose(){for(const light of lights){light.removeFromParent();light.target.removeFromParent()}cookie.dispose()}};
}
