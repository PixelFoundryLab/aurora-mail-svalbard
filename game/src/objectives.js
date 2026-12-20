// Objectives the pilot can read at a glance: glowing gate rings with
// light pillars, a bullseye drop zone over each outpost, fuel cans.
import { TUNING } from './config.js';

export function makeGateRing(THREE, pos, isNext) {
  const g = new THREE.Group();
  const color = isNext ? 0x2effa8 : 0x2e9fd8;
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(TUNING.ringRadius, 1.7, 12, 42),
    new THREE.MeshBasicMaterial({ color }));
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(TUNING.ringRadius, 42),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: isNext ? 0.13 : 0.05, side: THREE.DoubleSide, depthWrite: false }));
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 420, 10, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.20, depthWrite: false, side: THREE.DoubleSide }));
  pillar.position.y = -210;
  // Chevrons pointing through the gate.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const chev = new THREE.Mesh(new THREE.ConeGeometry(3.4, 9, 4),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
    chev.position.set(Math.cos(a) * (TUNING.ringRadius + 7), Math.sin(a) * (TUNING.ringRadius + 7), 0);
    chev.rotation.z = a - Math.PI / 2;
    g.add(chev);
  }
  g.add(torus, inner, pillar);
  g.position.copy(pos);
  g.userData = { torus, inner, pillar, baseY: pos.y };
  return g;
}

export function pulseGate(ring, t, isNext) {
  const s = isNext ? 1 + Math.sin(t * 4.2) * 0.045 : 1;
  ring.scale.set(s, s, 1);
  ring.userData.inner.material.opacity = isNext ? 0.11 + Math.sin(t * 4.2) * 0.05 : 0.05;
}

export function markGateFlown(THREE, ring) {
  ring.userData.torus.material = new THREE.MeshBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: 0.45 });
  ring.userData.inner.material.opacity = 0.03;
  ring.userData.pillar.visible = false;
}

export function makeDropZone(THREE, stop) {
  const g = new THREE.Group();
  const rings = [
    [TUNING.dropRadius, 0xffd166], [TUNING.dropRadius * 0.62, 0xffffff], [TUNING.dropRadius * 0.3, 0xff5a4d],
  ];
  for (const [r, col] of rings) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 2.6, 8, 48),
      new THREE.MeshBasicMaterial({ color: col }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(stop.x, 9, stop.z);
    g.add(ring);
  }
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(TUNING.dropRadius * 0.55, TUNING.dropRadius * 0.8, 460, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide }));
  pillar.position.set(stop.x, 235, stop.z);
  g.add(pillar);
  // Floating envelope marker over the bullseye.
  const marker = new THREE.Group();
  const env = new THREE.Mesh(new THREE.BoxGeometry(17, 11, 1.6),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  const flap = new THREE.Mesh(new THREE.ConeGeometry(8.6, 6.4, 4),
    new THREE.MeshBasicMaterial({ color: 0xffb84d }));
  flap.rotation.x = Math.PI; flap.rotation.y = Math.PI / 4; flap.scale.z = 0.24;
  flap.position.y = 1.6;
  marker.add(env, flap);
  marker.position.set(stop.x, 215, stop.z);
  g.add(marker);
  g.userData = { pillar, marker };
  return g;
}

export function makeFuelCan(THREE, pos) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(7, 9.5, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xd8452e, roughness: 0.5, emissive: 0x3d0d04 }));
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.3, 3.7),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 7.4, 3.7),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.9, 8, 30),
    new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.75 }));
  g.add(body, cross1, cross2, halo);
  g.position.copy(pos);
  g.userData = { halo, baseY: pos.y };
  return g;
}

export function bobFuelCan(can, t) {
  can.position.y = can.userData.baseY + Math.sin(t * 2.1 + can.position.x) * 3.2;
  can.rotation.y = t * 1.4;
  can.userData.halo.rotation.x = Math.sin(t * 1.7) * 0.7;
}

// A dropped mail pod: capsule with a little parachute, falls with drift.
export function makeFallingPod(THREE, pos, vel) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 4.2, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xffb84d, roughness: 0.5, emissive: 0x4a2c00 }));
  body.rotation.x = Math.PI / 2;
  const chute = new THREE.Mesh(new THREE.ConeGeometry(6.5, 3.6, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xff5a4d, roughness: 0.8, side: THREE.DoubleSide }));
  chute.position.y = 7.5;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  beacon.position.y = 2.6;
  g.add(body, chute, beacon);
  g.position.copy(pos);
  g.userData = { vel: vel.clone(), beacon };
  return g;
}
