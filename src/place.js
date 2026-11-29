import * as THREE from 'three';

const Y = new THREE.Vector3(0, 1, 0);
const ang = (v) => Math.atan2(-v.z, v.x);

// Compute local transform (relative to the breadboard group) putting part pins into holes.
export function boardTransform(bb, inst, map) {
  const names = Object.keys(map);
  const p1 = inst.pins[names[0]].pos;
  const h1 = bb.holeLocal(map[names[0]]);
  let yaw = 0;
  if (names.length > 1) {
    const p2 = inst.pins[names[1]].pos, h2 = bb.holeLocal(map[names[1]]);
    yaw = ang(new THREE.Vector3().subVectors(h2, h1)) - ang(new THREE.Vector3().subVectors(p2, p1));
  }
  const rp1 = p1.clone().applyAxisAngle(Y, yaw);
  return { position: h1.clone().sub(rp1), yaw };
}

export function placeOnBoard(bb, inst, map) {
  const t = boardTransform(bb, inst, map);
  inst.group.position.copy(t.position);
  inst.group.rotation.set(0, t.yaw, 0);
  bb.group.add(inst.group);
  inst.boardMap = { ...map };
  inst.parentBoard = bb;
  return t;
}
