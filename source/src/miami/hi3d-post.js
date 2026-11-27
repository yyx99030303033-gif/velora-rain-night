import * as T from 'three/webgpu';
import {pass,mrt,output,emissive,vec4,packNormalToRGB,unpackRGBToNormal,normalView,sample,vec3} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {smaa} from 'three/addons/tsl/display/SMAANode.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {createCyberpunkLook} from '../post/look/cyberpunkLook.js';

// Reuse the author's look graph; bloom is driven by the emissive MRT rather than the whole image.
export function createMiamiPost(renderer,scene,camera){
 const pipeline=new T.RenderPipeline(renderer),beauty=pass(scene,camera);
 beauty.setMRT(mrt({output,emissive:vec4(emissive,output.a)}));
 const glow=bloom(beauty.getTextureNode('emissive'),.46,.48,1.0);glow.setResolutionScale(.5);
 const halo=bloom(beauty.getTextureNode('emissive'),.12,.85,1.6);halo.setResolutionScale(.25);
 // Rain has no solid surface normal. Exclude its layer from the reduced-resolution AO prepass.
 const normalCamera=camera.clone();normalCamera.layers.disable(2);const normalPass=pass(scene,normalCamera);normalPass.setResolutionScale(.5);normalPass.setMRT(mrt({output:packNormalToRGB(normalView)}));
 const normals=sample(uv=>unpackRGBToNormal(normalPass.getTextureNode('output').sample(uv)));
 const contact=ao(normalPass.getTextureNode('depth'),normals,normalCamera);contact.resolutionScale=.5;contact.samples.value=4;contact.radius.value=.42;contact.scale.value=1.15;contact.useTemporalFiltering=false;
 const look=createCyberpunkLook({scenePass:beauty});look.applyPreset('neonNoir');
 Object.assign(look.uniforms.fogEnabled,{value:.5});look.uniforms.fogNear.value=30;look.uniforms.fogFar.value=220;look.uniforms.fogAmount.value=.42;
 look.setFogColorFromSrgb(.15,.21,.28);look.uniforms.gradeMix.value=.6;look.uniforms.greenSuppress.value=.18;look.uniforms.saturation.value=1.01;look.uniforms.chromaticStrength.value=.13;look.uniforms.vignetteIntensity.value=.20;look.uniforms.grainIntensity.value=.025;
 function setQuality(low){glow.setResolutionScale(low?.35:.5);const base=low?beauty.getTextureNode('output'):beauty.getTextureNode('output').mul(vec4(vec3(contact.getTextureNode().r),1));pipeline.outputNode=look.applyFilmGrain(smaa(look.buildComposite(base,{bloomContribution:glow.add(halo)})));pipeline.needsUpdate=true}
 function syncCamera(){normalCamera.copy(camera,false);normalCamera.layers.disable(2);normalCamera.updateMatrixWorld(true)}
 // Compile against the actual MRT targets; a plain scene compile would miss them.
 async function compile(){syncCamera();await beauty.compileAsync(renderer);await normalPass.compileAsync(renderer)}
 setQuality(false);return {pipeline,setQuality,look,syncCamera,compile};
}
