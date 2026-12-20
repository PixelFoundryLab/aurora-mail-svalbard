// The mail plane: a ski-equipped bush plane built from primitives —
// red fuselage, cream wings, spinning prop, mail pod slung underneath.

export function buildMailPlane(THREE) {
  const plane = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.45, metalness: 0.25 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf3e3c2, roughness: 0.55, metalness: 0.1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22303e, roughness: 0.6, metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fdcff, roughness: 0.12, metalness: 0.7, emissive: 0x1c4a66 });

  // Fuselage: tapered tube nose (-z) to tail (+z).
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.42, 11.5, 14), red);
  body.rotation.x = Math.PI / 2;
  plane.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.08, 14, 12), red);
  nose.position.z = -5.6; nose.scale.z = 1.25;
  plane.add(nose);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 12), cream);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -7.3;
  plane.add(spinner);

  // Cockpit canopy with a lit interior glow.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.02, 14, 12), glass);
  canopy.position.set(0, 0.82, -1.7);
  canopy.scale.set(0.92, 0.72, 1.9);
  plane.add(canopy);

  // High wing with cream tips and struts.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.28, 2.7), red);
  wing.position.set(0, 1.32, -1.5);
  plane.add(wing);
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 2.7), cream);
    tip.position.set(side * 7.9, 1.32, -1.5);
    plane.add(tip);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 6), dark);
    strut.position.set(side * 2.6, 0.35, -1.5);
    strut.rotation.z = side * 0.98;
    plane.add(strut);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff4444 : 0x44ff88 }));
    nav.position.set(side * 9.25, 1.32, -1.5);
    plane.add(nav);
  }

  // Tail feathers.
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 1.9), cream);
  tailWing.position.set(0, 0.55, 5.3);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 2.2), red);
  fin.position.set(0, 1.55, 5.3);
  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.8, 2.2), cream);
  finStripe.position.set(0, 2.35, 5.3);
  plane.add(tailWing, fin, finStripe);

  // Propeller: two blades plus a translucent blur disc.
  const prop = new THREE.Group();
  prop.position.z = -7.15;
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.4 });
  for (const rot of [0, Math.PI / 2]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.4, 0.12), bladeMat);
    blade.rotation.z = rot;
    prop.add(blade);
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.25, 28),
    new THREE.MeshBasicMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
  prop.add(disc);
  plane.add(prop);

  // Skis on legs, for the ice strip.
  for (const side of [-1, 1]) {
    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 5.6), dark);
    ski.position.set(side * 1.7, -2.15, -0.6);
    const skiTip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 1.2), dark);
    skiTip.position.set(side * 1.7, -1.95, -3.7);
    skiTip.rotation.x = -0.5;
    plane.add(ski, skiTip);
    for (const zz of [-2.2, 0.9]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.9, 6), dark);
      leg.position.set(side * 1.55, -1.25, zz);
      leg.rotation.z = side * 0.22;
      plane.add(leg);
    }
  }

  // Mail pod slung under the belly; hidden once dropped this leg.
  const pod = new THREE.Group();
  const podBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 2.6, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xffb84d, roughness: 0.5, emissive: 0x4a2c00 }));
  podBody.rotation.x = Math.PI / 2;
  const podBand = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.14, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.5 }));
  pod.add(podBody, podBand);
  pod.position.set(0, -1.75, 0.4);
  plane.add(pod);

  // Landing light cone for the final approach.
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 85, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.x = -Math.PI / 2 - 0.1;
  beam.position.set(0, -2.5, -46);
  plane.add(beam);

  plane.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { group: plane, prop, pod, beam };
}

export function spinPropeller(prop, throttle, dt) {
  prop.rotation.z += dt * (14 + throttle * 55);
}
