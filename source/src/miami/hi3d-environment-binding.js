// Keep the scene's shader cache key stable while changing the PMREM texture.
// Replacing scene.environment alone creates a new environment node for every map.
export function bindEnvironment(scene,node){
 scene.environmentNode=node;
 return {node,set(texture,intensity){
  if(node.value!==texture)node.value=texture;
  scene.environment=texture;
  scene.environmentIntensity=intensity;
 }};
}
