import * as T from "three/webgpu";
import { pass } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { createRenderer } from "../bootstrap/createRenderer.js";
import { createWalkControls } from "../controls/createWalkControls.js";
import { buildModelBvh } from "../world/bvh.js";
import {
  performanceProfile,
  applyDevicePerformanceDefaults,
} from "../platform/performanceProfile.js";
import { createHypercar } from "./hypercar.js";
import { createCloudSky } from "../clouds/createCloudSky.js";
import { createCoast } from "./world.js";
import { stepVehicle, insideRoad, findExitPosition } from "./physics.js";
import "./style.css";
const ui = document.createElement("div");
ui.id = "coast-ui";
ui.innerHTML = `<header><span class="brand">LILAC <i>COAST</i></span><span class="edition">滨海漫游 · AFTER THE RAIN</span></header><div id="loading"><span>LILAC COAST</span><p>正在准备车漆、街灯与海风…</p></div><div id="near" hidden><small>HI3D · IRIDESCENT HYPERCAR</small><button id="drive">驾驶 <kbd>E</kbd></button></div><aside id="drive-ui" hidden><div class="speed"><strong id="speed">0</strong><span>KM/H</span><em id="engine">引擎未启动</em></div><div class="actions"><button id="start">启动</button><button id="exit">下车</button><button id="reset">重置车辆</button></div><p>W / ↑ 加速　 S / ↓ 刹车 / 倒车<br>A D / ← → 转向</p></aside><footer><span id="hint">WASD 步行 · 按住鼠标右键观察 · 靠近车辆驾驶</span><small>Threejs-Punk · Anderson Mancini & Sunag</small></footer><div id="notice" role="status"></div>`;
document.body.append(ui);
const $ = (id) => document.getElementById(id);
let noticeTimer;
function notice(text) {
  $("notice").textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 3000);
}
async function init() {
  applyDevicePerformanceDefaults();
  performanceProfile.groundReflectionFrameSkip = 2;
  performanceProfile.groundResolutionScale = 0.4;
  const { renderer } = await createRenderer();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.domElement.style.opacity = 1;
  renderer.domElement.style.zIndex = 0;
  renderer.shadowMap.enabled = false;
  renderer.toneMappingExposure = 0.9;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(
    62,
    innerWidth / innerHeight,
    0.1,
    900,
  );
  camera.position.set(-0.2, 1.65, 13.2);
  camera.lookAt(-2.8, 0.8, 8);
  const world = createCoast(scene, renderer);
  const cloud = await createCloudSky(scene, {
    radius: 780,
    verticalOffset: -20,
    uvYOffset: 0.17,
  });
  cloud.material.fog = false;
  cloud.setSkyTop(0x24345d);
  cloud.setSkyBottom(0xc18698);
  cloud.setCloudDarkColor(0x353b65);
  cloud.setCloudLightColor(0x9281a6);
  cloud.setCloudDensity(1.25);
  cloud.setOpacity(0.95);
  cloud.setSpeed(0.05);
  const car = await createHypercar(renderer);
  scene.add(car.root);
  const state = {
    x: -3,
    z: 8,
    yaw: Math.PI,
    speed: 0,
    steer: 0,
    braking: false,
  };
  let mode = "walk",
    running = false;
  const collider = new T.Mesh(
    new T.BoxGeometry(2.8, 1.45, 5.4),
    new T.MeshBasicNodeMaterial({ visible: false }),
  );
  collider.position.y = 0.73;
  car.root.add(collider);
  buildModelBvh(collider);
  const walk = createWalkControls({
    camera,
    domElement: renderer.domElement,
    colliders: [world.solids, collider],
    ground: world.ground.mesh,
    baseFov: 62,
    settings: {
      pointerLock: false,
      eyeHeight: 1.65,
      playerRadius: 0.33,
      moveSpeed: 3.3,
    },
  });
  // Keep the cursor available for the proximity button. Right drag looks; WASD walks.
  walk.setActive(true);
  walk.setMoveAxes(0, 0);
  let looking = false;
  renderer.domElement.addEventListener("contextmenu", (e) =>
    e.preventDefault(),
  );
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.button === 2) looking = true;
  });
  window.addEventListener("pointerup", () => (looking = false));
  window.addEventListener("pointermove", (e) => {
    if (mode === "walk" && looking)
      walk.applyLookDelta(e.movementX, e.movementY);
  });
  const keys = {};
  const clear = () => {
    for (const k of Object.keys(keys)) delete keys[k];
    walk.resetInput();
    looking = false;
  };
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clear();
  });
  window.addEventListener("keydown", (e) => {
    if (
      [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
      ].includes(e.code)
    ) {
      keys[e.code] = true;
      e.preventDefault();
    }
    if (e.code === "KeyE" && !e.repeat && mode === "walk" && !$("near").hidden)
      enter();
  });
  window.addEventListener("keyup", (e) => delete keys[e.code]);
  const down = (a, b) => !!(keys[a] || keys[b]);
  let blend = 1;
  const targetPos = new T.Vector3(),
    lookTarget = new T.Vector3(),
    desiredQ = new T.Quaternion(),
    dummy = new T.PerspectiveCamera();
  function enter() {
    mode = "drive";
    running = false;
    clear();
    walk.setActive(false);
    document.exitPointerLock?.();
    $("near").hidden = true;
    $("drive-ui").hidden = false;
    $("hint").textContent = "车外跟随视角 · 点击启动后出发";
    $("start").disabled = false;
    $("start").textContent = "启动";
    blend = 0;
  }
  $("drive").onclick = enter;
  $("start").onclick = () => {
    running = true;
    clear();
    $("start").disabled = true;
    $("start").textContent = "已启动";
    $("engine").textContent = "READY · 引擎运行";
    notice("引擎已启动 · 沿海岸慢慢开");
    try {
      const ac = new AudioContext(),
        osc = ac.createOscillator(),
        gain = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(55, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ac.currentTime + 0.4);
      gain.gain.setValueAtTime(0.025, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.8);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.8);
      osc.onended = () => ac.close();
    } catch {}
  };
  $("exit").onclick = () => {
    if (Math.abs(state.speed) > 0.5) {
      notice("请先刹停车辆再下车");
      return;
    }
    running = false;
    state.speed = 0;
    mode = "walk";
    clear();
    $("drive-ui").hidden = true;
    const exit = findExitPosition(state);
    camera.position.set(exit.x, 1.65, exit.z);
    camera.lookAt(state.x, 0.85, state.z);
    walk.setActive(true);
    walk.syncEulerFromCamera();
    $("hint").textContent = "WASD 步行 · 按住鼠标右键观察 · 靠近车辆驾驶";
  };
  $("reset").onclick = () => {
    Object.assign(state, { x: -3, z: 8, yaw: Math.PI, speed: 0, steer: 0 });
    clear();
    notice("车辆已回到海滨起点");
  };
  const pipeline = new T.RenderPipeline(renderer);
  const beauty = pass(scene, camera);
  const b = bloom(beauty.getTextureNode("output"), 0.2, 0.35, 1.4);
  b.resolutionScale = 0.5;
  pipeline.outputNode = beauty.add(b);
  new ResizeObserver(() => {
    if (!innerWidth || !innerHeight) return;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }).observe(document.documentElement);
  $("loading").remove();
  let last = performance.now(),
    frames = 0,
    elapsed = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now(),
      rawDelta = (now - last) / 1000,
      dt = Math.min(rawDelta, 0.05);
    last = now;
    if (mode === "walk") {
      walk.setMoveAxes(
        (down("KeyD", "ArrowRight") ? 1 : 0) -
          (down("KeyA", "ArrowLeft") ? 1 : 0),
        (down("KeyS", "ArrowDown") ? 1 : 0) - (down("KeyW", "ArrowUp") ? 1 : 0),
      );
      walk.update(dt);
      camera.position.x = T.MathUtils.clamp(camera.position.x, -10, 10.6);
      camera.position.z = T.MathUtils.clamp(camera.position.z, -282, 23);
      const distance = Math.hypot(
        camera.position.x - state.x,
        camera.position.z - state.z,
      );
      $("near").hidden = distance > 5.3;
    } else {
      if (running) {
        let remaining = dt;
        while (remaining > 0) {
          const h = Math.min(remaining, 1 / 120),
            prev = { ...state };
          stepVehicle(
            state,
            {
              forward: down("KeyW", "ArrowUp"),
              back: down("KeyS", "ArrowDown"),
              left: down("KeyA", "ArrowLeft"),
              right: down("KeyD", "ArrowRight"),
            },
            h,
          );
          if (!insideRoad(state.x, state.z, state.yaw)) {
            state.x = prev.x;
            state.z = prev.z;
            state.yaw = prev.yaw;
            state.speed = 0;
          }
          remaining -= h;
        }
      }
      blend = Math.min(1, blend + dt / 1.1);
      targetPos.set(
        state.x - Math.sin(state.yaw) * 8,
        3.4,
        state.z - Math.cos(state.yaw) * 8,
      );
      targetPos.x = T.MathUtils.clamp(targetPos.x, -8.8, 10);
      targetPos.z = T.MathUtils.clamp(targetPos.z, -283, 24);
      camera.position.lerp(targetPos, 1 - Math.exp(-dt * (blend < 1 ? 3 : 5)));
      lookTarget.set(
        state.x + Math.sin(state.yaw) * 5,
        1,
        state.z + Math.cos(state.yaw) * 5,
      );
      dummy.position.copy(camera.position);
      dummy.lookAt(lookTarget);
      desiredQ.copy(dummy.quaternion);
      camera.quaternion.slerp(desiredQ, 1 - Math.exp(-dt * 5));
      $("speed").textContent = Math.round(Math.abs(state.speed) * 3.6);
      $("engine").textContent = running
        ? state.speed < -0.1
          ? "REVERSE · 倒车"
          : "READY · 引擎运行"
        : "引擎未启动";
    }
    car.root.position.set(state.x, 0, state.z);
    car.root.rotation.y = state.yaw;
    car.root.updateMatrixWorld(true);
    car.update(dt, state.speed, state.steer, running, state.braking);
    cloud.update(camera, now / 1000);
    world.ground.update(dt);
    camera.updateMatrixWorld();
    world.ground.mesh.updateMatrixWorld();
    world.ground.updateReflection(renderer, camera);
    pipeline.render();
    frames++;
    elapsed += rawDelta;
    if (elapsed > 1) {
      document.body.dataset.fps = Math.round(frames / elapsed);
      frames = 0;
      elapsed = 0;
    }
    document.body.dataset.mode = mode;
    document.body.dataset.running = running;
    document.body.dataset.position = `${state.x.toFixed(2)},${state.z.toFixed(2)}`;
    document.body.dataset.steer = state.steer.toFixed(3);
  });
}
init().catch((e) => {
  console.error(e);
  $("loading").innerHTML = "<p>场景加载失败，请刷新或查看控制台。</p>";
});
