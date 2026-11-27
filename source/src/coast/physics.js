export function stepVehicle(state, input, dt) {
  const forward = input.forward,
    back = input.back;
  const target =
    (((input.left ? 1 : 0) - (input.right ? 1 : 0)) * 0.48) /
    (1 + Math.abs(state.speed) * 0.055);
  state.steer += (target - state.steer) * (1 - Math.exp(-dt * 6));
  state.braking = back && state.speed > 0.1;
  if (forward) {
    state.reverseHold = 0;
    state.speed += (state.speed < -0.1 ? 13 : 6.8) * dt;
  } else if (back) {
    if (state.speed > 0.1) {
      state.speed = Math.max(0, state.speed - 15 * dt);
      if (state.speed === 0) state.reverseHold = 0.25;
    } else if ((state.reverseHold ?? 0) > 0) {
      state.speed = 0;
      state.reverseHold -= dt;
    } else state.speed -= 3.4 * dt;
  } else state.speed *= Math.exp(-dt * 0.55);
  state.speed = Math.max(-5, Math.min(24, state.speed));
  if (Math.abs(state.speed) < 0.025) state.speed = 0;
  state.yaw += (state.speed / 3.25) * Math.tan(state.steer) * dt;
  state.x += Math.sin(state.yaw) * state.speed * dt;
  state.z += Math.cos(state.yaw) * state.speed * dt;
}
export function insideRoad(x, z, yaw) {
  const sx = Math.sin(yaw),
    cz = Math.cos(yaw);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const px = x + a * 1.48 * cz + b * 2.8 * sx,
        pz = z - a * 1.48 * sx + b * 2.8 * cz;
      if (px < -7.05 || px > 8.05 || pz > 24.5 || pz < -284.5) return false;
    }
  return true;
}
export function findExitPosition(state) {
  const candidates = [];
  for (const side of [-1, 1]) {
    candidates.push({x: state.x + side * Math.cos(state.yaw) * 2.6, z: state.z - side * Math.sin(state.yaw) * 2.6});
  }
  for (const side of [-1, 1]) candidates.push({x:state.x + side * Math.sin(state.yaw) * 4.1,z:state.z + side * Math.cos(state.yaw) * 4.1});
  const safe = candidates.filter(p => p.x > -6.8 && p.x < 7.8 && p.z > -283 && p.z < 23);
  safe.sort((a,b) => Math.min(b.x+6.8,7.8-b.x,b.z+283,23-b.z)-Math.min(a.x+6.8,7.8-a.x,a.z+283,23-a.z));
  return safe[0] ?? candidates[0];
}
