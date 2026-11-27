import * as T from "three/webgpu";
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { color, mix, positionWorld, sin, time, vec3, uv } from "three/tsl";
import { createGround } from "../world/ground/createGround.js";
import { buildModelBvh } from "../world/bvh.js";
export function createCoast(scene, renderer) {
  const solids = new T.Group();
  scene.add(solids);
  const mat = (c, r = 0.6, m = 0) =>
    new T.MeshStandardNodeMaterial({ color: c, roughness: r, metalness: m });
  const plaster = [mat(0x8b7f9e), mat(0x759197), mat(0xb18e9d), mat(0xada5ad)],
    stone = mat(0x4b4961, 0.35),
    dark = mat(0x171d32, 0.28, 0.55),
    metal = mat(0x697181, 0.25, 0.8),
    leaf = mat(0x244c49, 0.65),
    trunk = mat(0x66504e),
    warm = new T.MeshBasicNodeMaterial({ color: 0xffbd79 }),
    pink = new T.MeshBasicNodeMaterial({
      color: new T.Color(0xff52cb).multiplyScalar(2),
    }),
    cyan = new T.MeshBasicNodeMaterial({
      color: new T.Color(0x49cfe4).multiplyScalar(2),
    });
  function box(x, y, z, w, h, d, m, parent = scene) {
    const o = new T.Mesh(
      w >= 9 && h >= 9
        ? new RoundedBoxGeometry(w, h, d, 3, 0.45)
        : new T.BoxGeometry(w, h, d),
      m,
    );
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  const ground = createGround(scene, {
    size: 360,
    y: 0,
    uvRepeat: 52,
    fogNear: 250,
    fogFar: 500,
    roughnessScale: 0.7,
    reflectionStrength: 0.24,
    normalWarp: 0.009,
    rippleAmount: 0.1,
  });
  ground.mesh.geometry.dispose();
  ground.mesh.geometry = new T.PlaneGeometry(18, 360);
  const groundUV = ground.mesh.geometry.attributes.uv;
  for (let i = 0; i < groundUV.count; i++)
    groundUV.setX(i, (groundUV.getX(i) * 18) / 360);
  ground.mesh.position.z = -130;
  box(-11, -0.1, -130, 8, 0.3, 320, stone, solids);
  box(10, -0.1, -130, 3, 0.3, 320, stone, solids);
  for (const x of [-7.3, 8.3])
    box(x, 0.11, -130, 0.24, 0.22, 320, plaster[3], solids);
  for (let z = 22; z > -282; z -= 9) {
    box(0.2, 0.016, z, 0.11, 0.015, 3.8, warm);
    for (const x of [-6.2, 6.2]) box(x, 0.015, z, 0.1, 0.012, 4, plaster[3]);
  }
  // Solid end promenades: generous turn-around space inside the boulevard.
  for (const z of [25, -285]) {
    box(0, 0.55, z, 18, 1.1, 0.5, stone, solids);
    for (let x = -7; x < 9; x += 2) box(x, 1.13, z, 0.8, 0.07, 0.35, cyan);
  }
  function sign(text, x, y, z, w, material) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 192;
    const cx = c.getContext("2d");
    cx.clearRect(0, 0, 1024, 192);
    cx.font = "500 88px sans-serif";
    cx.textAlign = "center";
    cx.fillStyle = "#ffffff";
    cx.fillText(text, 512, 124);
    const texture = new T.CanvasTexture(c);
    const m = new T.MeshBasicNodeMaterial({
      map: texture,
      color: material.color,
      transparent: true,
      depthWrite: false,
    });
    const p = new T.Mesh(new T.PlaneGeometry(w, (w * 192) / 1024), m);
    p.rotation.y = Math.PI / 2;
    p.position.set(x, y, z);
    scene.add(p);
  }

  const wc = document.createElement("canvas");
  wc.width = 128;
  wc.height = 256;
  const wx = wc.getContext("2d");
  const wg = wx.createLinearGradient(0, 0, 128, 256);
  wg.addColorStop(0, "#49334a");
  wg.addColorStop(0.4, "#b88057");
  wg.addColorStop(0.75, "#e9ba7c");
  wg.addColorStop(1, "#61474c");
  wx.fillStyle = wg;
  wx.fillRect(0, 0, 128, 256);
  wx.fillStyle = "#2c273a";
  wx.fillRect(12, 166, 80, 5);
  wx.fillRect(63, 0, 4, 256);
  wx.fillRect(0, 67, 128, 4);
  for (let i = 0; i < 128; i += 7) {
    wx.fillStyle = i % 2 ? "#edc18d33" : "#201a2433";
    wx.fillRect(i, 0, 3, 256);
  }
  const wt = new T.CanvasTexture(wc);
  wt.colorSpace = T.SRGBColorSpace;
  const windowMat = new T.MeshStandardNodeMaterial({
    map: wt,
    emissiveMap: wt,
    emissive: 0xffc28c,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.15,
  });
  const names = [
    "COASTLINE",
    "LILAC / CAFÉ",
    "HOTEL AURA",
    "PALM SOCIAL",
    "NEON TIDE",
    "RIVIERA",
  ];
  for (let i = 0; i < 17; i++) {
    const z = 10 - i * 17,
      h = 10 + (i % 4) * 2.2,
      x = -16;
    box(x, h / 2, z, 10, h, 15, plaster[i % 4], solids);
    box(-10.8, 2.8, z, 1.1, 0.35, 15.5, dark);
    box(-10.15, 2.93, z, 0.06, 0.055, 15.4, i % 2 ? pink : cyan);
    for (let floor = 0; floor < Math.floor(h / 3); floor++) {
      for (let k = 0; k < 5; k++) {
        let zz = z - 6 + k * 2.6;
        box(-10.94, 1.5 + floor * 2.8, zz, 0.08, 1.9, 1.8, dark);
        box(
          -10.86,
          1.5 + floor * 2.8,
          zz,
          0.025,
          1.6,
          1.5,
          (k + floor + i) % 4 ? windowMat : dark,
        );
        box(-10.8, 1.5 + floor * 2.8, zz, 0.035, 0.06, 1.8, metal);
        box(-10.8, 1.5 + floor * 2.8, zz, 0.035, 1.9, 0.045, metal);
      }
      box(-10.75, 3 + floor * 2.8, z, 0.15, 0.13, 15.2, plaster[(i + 1) % 4]);
      box(-10.65, 3.1 + floor * 2.8, z, 0.04, 0.035, 15.2, i % 2 ? pink : cyan);
    }
    sign(names[i % names.length], -10, 3.7, z, 12, i % 2 ? cyan : pink);
    // Street-level canopies and warm entrance lighting.
    for (let k = 0; k < 3; k++) {
      const zz = z - 4.7 + k * 4.7;
      box(-9.85, 2.6, zz, 2.1, 0.18, 3.6, i % 2 ? plaster[2] : plaster[1]);
      box(-9.65, 2.5, zz, 0.6, 0.06, 2.5, warm);
      box(-10.2, 1.2, zz, 0.2, 2.4, 0.12, metal);
    }
    if (i < 5) {
      const light = new T.PointLight(i % 2 ? 0xff5acb : 0x56dcff, 38, 20, 2);
      light.position.set(-8, 3, z);
      scene.add(light);
    }
  }
  function tube(points, r, m) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    const mesh = new T.Mesh(new T.TubeGeometry(curve, 9, r, 5, false), m);
    scene.add(mesh);
  }
  function palm(x, z, index) {
    const h = 6.5 + (index % 3) * 0.65;
    tube(
      [
        [x, 0, z],
        [x + 0.1, 2, z],
        [x + 0.4, h - 1, z + 0.2],
        [x + 0.5, h, z + 0.3],
      ],
      0.14,
      trunk,
    );
    for (let k = 0; k < 9; k++) {
      const a = (k * Math.PI * 2) / 9 + index;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const points = [];
      for (let q = 0; q < 9; q++) {
        let t = q / 8;
        points.push(
          new T.Vector3(
            x + 0.5 + dx * t * 3.2,
            h + Math.sin(t * Math.PI) * 0.7 - t * 1.25,
            z + 0.3 + dz * t * 3.2,
          ),
        );
      }
      const verts = [];
      for (let q = 0; q < 8; q++) {
        const p = points[q],
          n = points[q + 1],
          w = Math.sin((q / 8) * Math.PI) * 0.25;
        const nw = Math.sin(((q + 1) / 8) * Math.PI) * 0.25;
        verts.push(
          p.x - dz * w,
          p.y,
          p.z + dx * w,
          p.x + dz * w,
          p.y,
          p.z - dx * w,
          n.x - dz * nw,
          n.y,
          n.z + dx * nw,
          p.x + dz * w,
          p.y,
          p.z - dx * w,
          n.x + dz * nw,
          n.y,
          n.z - dx * nw,
          n.x - dz * nw,
          n.y,
          n.z + dx * nw,
        );
      }
      for (let q = 1; q < 8; q++) {
        const p = points[q];
        const width = Math.sin((q / 8) * Math.PI) * 0.65;
        for (const side of [-1, 1]) {
          verts.push(
            p.x,
            p.y,
            p.z,
            p.x - dz * width * side - dx * 0.3,
            p.y - 0.12,
            p.z + dx * width * side - dz * 0.3,
            p.x + dx * 0.38,
            p.y - 0.1,
            p.z + dz * 0.38,
          );
        }
      }
      let g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      const lm = leaf;
      lm.side = T.DoubleSide;
      scene.add(new T.Mesh(g, lm));
    }
  }
  for (let i = 0; i < 23; i++) {
    let z = 18 - i * 13;
    palm(-8.7, z, i);
    if (i % 2 === 0) palm(10, z, i + 1);
    box(9.7, 0.55, z, 1.7, 0.9, 2.5, stone, solids);
    // Promenade lighting, rail and benches.
    box(11.15, 0.65, z, 0.15, 1.4, 0.15, metal);
    box(11.15, 1.2, z - 6.5, 0.07, 0.07, 13, metal);
    box(11.15, 0.65, z - 6.5, 0.05, 0.05, 13, metal);
    if (i % 2 === 0) {
      box(7.9, 2.3, z, 0.09, 4.6, 0.09, metal);
      box(7.9, 4.6, z, 0.8, 0.12, 0.8, warm);
      const l = new T.PointLight(0xffc691, i < 10 ? 24 : 0, 13, 2);
      l.position.set(7.9, 4.3, z);
      if (i < 10) scene.add(l);
      box(9, 0.6, z - 4, 1.1, 0.15, 2, plaster[2]);
      box(9.5, 0.9, z - 4, 0.12, 0.6, 2, metal);
    }
  }
  // Bay surface: slowly moving TSL normal, with skyline reflected by PBR environment.
  const water = new T.MeshPhysicalNodeMaterial({
    color: 0x232e59,
    metalness: 0.65,
    roughness: 0.19,
    clearcoat: 1,
  });
  water.normalNode = vec3(
    sin(positionWorld.x.mul(0.8).add(time.mul(0.5))).mul(0.07),
    1,
    sin(positionWorld.z.mul(1.8).add(time)).mul(0.06),
  ).normalize();
  const sea = new T.Mesh(new T.PlaneGeometry(650, 750), water);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(337, -0.35, -180);
  scene.add(sea);
  for (let i = 0; i < 42; i++) {
    const x = 65 + i * 8,
      z = -220 - Math.sin(i * 2) * 45,
      h = 7 + (Math.sin(i * 27) + 1) * 22;
    box(x, h / 2, z, 4 + (i % 3), h, 5, dark);
    for (let y = 2; y < h; y += 2)
      for (let dx = -1; dx <= 1; dx++)
        box(x + dx, y, z + 2.53, 0.3, 0.55, 0.03, (i + y) % 3 ? warm : cyan);
    box(x, h, z, 4, 0.05, 5, i % 3 ? cyan : pink);
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(800, 32, 16),
    new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false }),
  );
  sky.material.colorNode = mix(
    color(0xe09aaa),
    color(0x202f64),
    uv().y.smoothstep(0.46, 0.58),
  );
  sky.material.fog = false;
  scene.fog = new T.FogExp2(0x414b75, 0.0035);
  scene.add(new T.HemisphereLight(0xa6b7ff, 0x4e2947, 2.1));
  const sun = new T.DirectionalLight(0xffd1be, 2.2);
  sun.position.set(30, 50, 20);
  scene.add(sun);
  // Neon studio cards in environment produce moving lacquer highlights without baked paint lighting.
  const env = new T.Scene();
  env.background = new T.Color(0x505879);
  for (let i = 0; i < 7; i++) {
    const card = new T.Mesh(
      new T.PlaneGeometry(8, 12),
      new T.MeshBasicNodeMaterial({
        color: new T.Color(i % 2 ? 0x85e6ff : 0xffa9e4).multiplyScalar(2.4),
        side: T.DoubleSide,
      }),
    );
    card.position.set(Math.cos(i) * 10, 3, Math.sin(i) * 10);
    card.lookAt(0, 1, 0);
    env.add(card);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(env, 0.025);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.45;
  pmrem.dispose();
  scene.updateMatrixWorld(true);
  const batches = new Map();
  scene.traverse((object) => {
    if (!object.isMesh || object === ground.mesh || object === sea || object === sky) return;
    const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    const batch = batches.get(object.material) ?? [];
    batch.push(geometry);
    batches.set(object.material, batch);
    object.visible = false;
  });
  for (const [material, geometries] of batches) {
    const merged = mergeGeometries(geometries, false);
    if (merged) scene.add(new T.Mesh(merged, material));
    geometries.forEach(geometry => geometry.dispose());
  }
  buildModelBvh(solids);
  return { ground, solids, box, mat, sign };
}
