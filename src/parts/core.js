import * as THREE from 'three';

const pinProxyGeo = new THREE.SphereGeometry(0.13, 8, 6);
const pinProxyMat = new THREE.MeshBasicMaterial({ visible: false });

// Wrap a built group + pin table into a part instance.
// pins: { name: { pos: Vector3, dir?: Vector3, kind: 'male'|'female'|'hole'|'leg'|'pad', label?, func? } }
export function makePart(def, group, pins, extra = {}) {
  group.userData.partRoot = true;
  const inst = {
    def, group, pins, uid: null,
    internalNets: extra.internalNets || [],
    onBoard: extra.onBoard || false, // goes into breadboard holes
    lights: extra.lights || [],       // emissive materials to animate
    demo: extra.demo || null,
    ...extra,
  };
  group.userData.part = inst;
  const proxies = new THREE.Group();
  proxies.name = 'pinProxies';
  for (const [name, p] of Object.entries(pins)) {
    if (!p.dir) p.dir = new THREE.Vector3(0, 1, 0);
    if (extra.noProxies) continue;
    const s = new THREE.Mesh(pinProxyGeo, pinProxyMat);
    s.position.copy(p.pos);
    s.userData.pinOf = inst;
    s.userData.pinName = name;
    proxies.add(s);
  }
  group.add(proxies);
  return inst;
}

export function pinWorld(inst, name, target = new THREE.Vector3()) {
  const p = inst.pins[name];
  inst.group.updateWorldMatrix(true, false);
  return target.copy(p.pos).applyMatrix4(inst.group.matrixWorld);
}

export function pinWorldDir(inst, name, target = new THREE.Vector3()) {
  const p = inst.pins[name];
  const q = new THREE.Quaternion();
  inst.group.getWorldQuaternion(q);
  return target.copy(p.dir).applyQuaternion(q).normalize();
}
