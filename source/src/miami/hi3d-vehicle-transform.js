// Driving owns a planar +Z heading. Restoring a quaternion near PI can encode
// the same pose as Euler X/Z=PI; replacing only Euler Y then reverses the car.
export function syncVehicleTransform(root,state){
 root.position.set(state.x,0,state.z);
 root.rotation.set(0,state.yaw,0);
 root.updateMatrixWorld(true);
}
