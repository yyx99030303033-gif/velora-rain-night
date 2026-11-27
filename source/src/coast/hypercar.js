import * as T from "three/webgpu";
import { uv as nodeUV } from "three/tsl";
import { getGltfLoader } from "../world/loaders/createGltfLoaders.js";
export async function createHypercar(renderer) {
  const gltf = await getGltfLoader(renderer).loadAsync(
    "models/pink-hypercar/road-v2.glb",
  );
  let original;
  gltf.scene.traverse((o) => {
    if (o.isMesh) original = o;
  });
  const g = original.geometry;
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position,
    uv = g.attributes.uv,
    ids = g.index.array;
  const base = original.material;
  const buckets = Array.from({ length: 6 }, () => []);
  const centers = [
    [-0.215, -0.064, 0.285],
    [0.215, -0.064, 0.285],
    [-0.215, -0.064, -0.315],
    [0.215, -0.064, -0.315],
  ];
  for (let i = 0; i < ids.length; i += 3) {
    let a = ids[i],
      b = ids[i + 1],
      c = ids[i + 2],
      x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3,
      y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3,
      z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    let bucket = 0;
    for (let k = 0; k < 4; k++) {
      let center = centers[k];
      if (
        Math.abs(x) > 0.18 &&
        Math.sign(x) === Math.sign(center[0]) &&
        (y - center[1]) ** 2 + (z - center[2]) ** 2 < 0.078 ** 2
      ) {
        bucket = k + 2;
        break;
      }
    }
    if (
      !bucket &&
      y > 0.045 &&
      z > -0.205 &&
      z < 0.205 &&
      Math.abs(x) < 0.17
    )
      bucket = 1;
    buckets[bucket].push(a, b, c);
  }
  const paint = new T.MeshPhysicalNodeMaterial({
    map: base.map,
    color: 0xffc4f0,
    metalness: 0.56,
    roughness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 0.5,
    iridescenceIOR: 1.4,
    iridescenceThicknessRange: [180, 480],
  });
  const glass = new T.MeshPhysicalNodeMaterial({
    color: 0x231330,
    metalness: 0.15,
    roughness: 0.09,
    clearcoat: 1,
    transmission: 0.12,
    thickness: 0.12,
    ior: 1.48,
  });
  const wheelmat = new T.MeshPhysicalNodeMaterial({
    map: base.map,
    metalness: 0.55,
    roughness: 0.34,
    clearcoat: 0.45,
  });
  const root = new T.Group(),
    model = new T.Group();
  model.scale.setScalar(5.5);
  model.position.y = 0.774;
  root.add(model);
  const wheels = [];
  buckets.forEach((indices, k) => {
    if (!indices.length) return;
    const geo = new T.BufferGeometry();
    for (const name of ["position", "normal", "uv"])
      geo.setAttribute(name, g.attributes[name]);
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    const m = new T.Mesh(geo, k === 0 ? paint : k === 1 ? glass : wheelmat);
    m.castShadow = true;
    m.receiveShadow = true;
    if (k < 2) {
      model.add(m);
    } else {
      const pivot = new T.Group(),
        spin = new T.Group();
      pivot.position.fromArray(centers[k - 2]);
      m.position.copy(pivot.position).negate();
      spin.add(m);
      pivot.add(spin);
      model.add(pivot);
      wheels.push({ pivot, spin, front: k < 4 });
    }
  });
  const shadowMat = new T.MeshBasicNodeMaterial({
    color: 0x090819,
    transparent: true,
    depthWrite: false,
  });
  shadowMat.opacityNode = nodeUV()
    .sub(0.5)
    .mul(2)
    .length()
    .smoothstep(0.45, 1)
    .oneMinus()
    .mul(0.6);
  const shadow = new T.Mesh(new T.PlaneGeometry(3.9, 6.4), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  root.add(shadow);
  const lightMat = new T.MeshBasicNodeMaterial({ color: 0xeebaff }),
    tailMat = new T.MeshBasicNodeMaterial({ color: 0x401035 });
  function strip(x, y, z, w, mat) {
    let m = new T.Mesh(new T.BoxGeometry(w, 0.025, 0.025), mat);
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  for (const sign of [-1, 1]) {
    strip(sign * 0.83, 0.49, 2.42, 0.68, lightMat);
    strip(sign * 0.82, 0.58, -2.63, 0.76, tailMat);
  }
  const headlights = [];
  for (const sign of [-1, 1]) {
    const l = new T.SpotLight(0xe2c9ff, 0, 34, 0.48, 0.6, 1.3);
    l.position.set(sign * 0.83, 0.6, 2.35);
    l.target.position.set(sign * 0.8, 0.05, 15);
    root.add(l, l.target);
    headlights.push(l);
  }
  const under = new T.PointLight(0xe163ff, 0, 5, 2);
  under.position.y = 0.23;
  root.add(under);
  // Dark cabin avoids seeing through the simplified shell.
  const cabin = new T.Mesh(
    new T.BoxGeometry(1.5, 0.28, 1.5),
    new T.MeshStandardNodeMaterial({ color: 0x100e1b, roughness: 0.8 }),
  );
  cabin.position.set(0, 0.83, 0);
  root.add(cabin);
  return {
    root,
    wheels,
    stats: {
      triangles: ids.length / 3,
      parts: buckets.map((a) => a.length / 3),
    },
    update(dt, speed, steer, running, braking) {
      for (const w of wheels) {
        w.spin.rotation.x += (speed * dt) / 0.42;
        w.pivot.rotation.y = w.front ? steer : 0;
      }
      lightMat.color.set(running ? 0xf1d4ff : 0x493052);
      tailMat.color.set(braking ? 0xff225f : running ? 0xe53285 : 0x401035);
      headlights.forEach((l) => (l.intensity = running ? 45 : 0));
      under.intensity = running ? 3 : 0;
    },
  };
}
