import test from "node:test";
import assert from "node:assert/strict";
import { stepVehicle, insideRoad, findExitPosition } from "../src/coast/physics.js";
const initial = () => ({ x: 0, z: 0, yaw: Math.PI, speed: 0, steer: 0 });
function simulate(fps, seconds, input, state = initial()) {
  for (let frame = 0; frame < fps * seconds; frame++) {
    let left = 1 / fps;
    while (left > 1e-9) {
      const dt = Math.min(left, 1 / 120);
      stepVehicle(state, input, dt);
      left -= dt;
    }
  }
  return state;
}
test("30/60/120 fps produce consistent acceleration, position and steering", () => {
  const a = simulate(30, 3, { forward: true, left: true });
  for (const fps of [60, 120]) {
    const b = simulate(fps, 3, { forward: true, left: true });
    assert.ok(Math.abs(a.x - b.x) < 0.03);
    assert.ok(Math.abs(a.z - b.z) < 0.03);
    assert.ok(Math.abs(a.speed - b.speed) < 0.001);
  }
});
test("braking stops first and holds before reversing", () => {
  const s = initial();
  s.speed = 6;
  simulate(120, 0.4, { back: true }, s);
  assert.equal(s.speed, 0);
  simulate(120, 0.15, { back: true }, s);
  assert.equal(s.speed, 0);
  simulate(120, 0.6, { back: true }, s);
  assert.ok(s.speed < 0);
});
test("coasting slows, steering centers and velocity is bounded", () => {
  const s = simulate(120, 10, { forward: true, left: true });
  assert.equal(s.speed, 24);
  simulate(120, 3, {}, s);
  assert.ok(s.speed < 5);
  assert.ok(Math.abs(s.steer) < 0.001);
  const r = simulate(120, 10, { back: true });
  assert.equal(r.speed, -5);
});
test("rotated car footprint cannot cross curbs or either terminal", () => {
  assert.ok(insideRoad(0, -100, Math.PI));
  assert.ok(!insideRoad(7, -100, Math.PI));
  assert.ok(!insideRoad(-6.5, -100, Math.PI / 2));
  assert.ok(!insideRoad(0, 23, Math.PI));
  assert.ok(!insideRoad(0, -283, Math.PI));
});

test('exit remains outside the car and away from quay/curbs at rotated edge positions',()=>{for(const x of [-5.5,0,6.5])for(const z of [-280,0,20])for(const yaw of [0,Math.PI/2,Math.PI,2.2]){if(!insideRoad(x,z,yaw))continue;const p=findExitPosition({x,z,yaw});const dx=p.x-x,dz=p.z-z;const lx=dx*Math.cos(yaw)-dz*Math.sin(yaw),lz=dx*Math.sin(yaw)+dz*Math.cos(yaw);assert.ok(Math.abs(lx)>1.8||Math.abs(lz)>3);assert.ok(p.x>-6.8&&p.x<7.8&&p.z>-283&&p.z<23);}});
