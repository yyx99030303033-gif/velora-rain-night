import * as THREE from "three/webgpu";

/** Explicit component materials. Geometry is prepared offline, never classified here. */
export function preparePinkHypercarMaterials(root) {
  const converted = new Map();
  const wheels = ["FrontLeft", "FrontRight", "RearLeft", "RearRight"].map((name) => ({
    name,
    steer: root.getObjectByName(`${name}Steer`) ?? null,
    spin: root.getObjectByName(`${name}Spin`),
  }));
  for (const wheel of wheels) {
    if (!wheel.spin || (wheel.name.startsWith("Front") && !wheel.steer)) {
      throw new Error(`车辆部件缺失：${wheel.name}`);
    }
  }
  root.traverse((object) => {
    if (!object.isMesh) return;
    const convert = (source) => {
      if (converted.has(source)) return converted.get(source);
      const material = new THREE.MeshPhysicalNodeMaterial();
      material.name = source.name;
      material.color.copy(source.color);
      material.map = source.map ?? null;
      material.roughnessMap = source.roughnessMap ?? null;
      material.metalnessMap = source.metalnessMap ?? null;
      material.roughness = source.roughness;
      material.metalness = source.metalness;
      material.clearcoat = source.clearcoat ?? 0;
      material.clearcoatRoughness = source.clearcoatRoughness ?? 0.1;
      material.clearcoatMap = source.clearcoatMap ?? null;
      material.iridescence = source.iridescence ?? 0;
      material.iridescenceIOR = source.iridescenceIOR ?? 1.3;
      material.iridescenceThicknessRange = source.iridescenceThicknessRange ?? [190, 360];
      material.emissive.copy(source.emissive);
      material.emissiveIntensity = source.emissiveIntensity ?? 1;
      material.transparent = false;
      material.opacity = 1;
      material.depthWrite = true;
      material.side = THREE.FrontSide;
      material.userData.surfaceRole = material.name === "SmokedPurpleGlass"
        ? "glass" : ["PearlPink", "LavenderAccent"].includes(material.name) ? "paint" : "other";
      converted.set(source, material);
      return material;
    };
    object.material = Array.isArray(object.material)
      ? object.material.map(convert) : convert(object.material);
  });
  const head = [...converted.values()].find((m) => m.name === "HeadlightLens");
  const tail = [...converted.values()].find((m) => m.name === "TaillightLens");
  const setLights = ({ running = true, braking = false, headlights = running } = {}) => {
    if (head) {
      head.color.setHex(0xddeaff);
      head.emissive.setHex(0xddeaff);
      head.emissiveIntensity = headlights ? 3 : 0.015;
    }
    if (tail) tail.emissiveIntensity = braking ? 3.2 : running ? 0.9 : 0.04;
  };
  setLights();
  return { wheels, setLights, materials: [...converted.values()] };
}
