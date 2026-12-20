// Polar-night sky: gradient dome, stars, moon and three aurora ribbons
// that ripple overhead. Dawn warms the horizon as the clock runs down.

export function buildSky(THREE) {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 4; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#02061a');
  grad.addColorStop(0.45, '#0a1e3d');
  grad.addColorStop(0.72, '#17456b');
  grad.addColorStop(0.9, '#3d6a8a');
  grad.addColorStop(1, '#8a6a72');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(5200, 24, 16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), side: THREE.BackSide, fog: false }));
  dome.position.z = -3300;
  group.add(dome);

  // Stars, denser overhead.
  const starCount = 1400;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const a = (i * 2.399963) % (Math.PI * 2);
    const elev = 0.12 + ((i * 7919) % 1000) / 1000 * 1.35;
    const r = 4900;
    starPos[i * 3] = Math.cos(a) * Math.cos(elev) * r;
    starPos[i * 3 + 1] = Math.sin(elev) * r;
    starPos[i * 3 + 2] = -3300 + Math.sin(a) * Math.cos(elev) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  group.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xdff2ff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 })));

  // Moon with a soft halo.
  const moon = new THREE.Mesh(new THREE.CircleGeometry(150, 32),
    new THREE.MeshBasicMaterial({ color: 0xf4f8ff, fog: false }));
  moon.position.set(-2600, 2300, -7200);
  moon.lookAt(0, 200, 0);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(330, 32),
    new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.16, fog: false }));
  halo.position.copy(moon.position).z -= 10;
  halo.lookAt(0, 200, 0);
  group.add(moon, halo);

  const ribbons = [];
  const ribbonCols = [0x2effa8, 0x27d8c8, 0x7a5cff];
  ribbonCols.forEach((col, r) => {
    const geo = new THREE.PlaneGeometry(5600, 340 + r * 110, 90, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0.26 - r * 0.05,
      side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-500 + r * 420, 1180 + r * 300, -4600 - r * 500);
    mesh.rotation.x = 0.55;
    mesh.userData.base = geo.attributes.position.array.slice();
    mesh.userData.phase = r * 1.9;
    ribbons.push(mesh);
    group.add(mesh);
  });

  return { group, ribbons };
}

export function rippleAurora(ribbons, t) {
  for (const mesh of ribbons) {
    const pos = mesh.geometry.attributes.position;
    const base = mesh.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const wave = Math.sin(x * 0.0016 + t * 0.55 + mesh.userData.phase) * 130
                 + Math.sin(x * 0.0042 - t * 0.9) * 46;
      pos.setY(i, base[i * 3 + 1] + wave);
      pos.setZ(i, Math.cos(x * 0.0012 + t * 0.4 + mesh.userData.phase) * 160);
    }
    pos.needsUpdate = true;
    mesh.material.opacity = 0.16 + Math.sin(t * 0.35 + mesh.userData.phase) * 0.055;
  }
}

// Snowfall for the squall leg: a Points cloud recycled around the plane.
export function buildSnow(THREE) {
  const count = 900;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = ((i * 331) % 700) - 350;
    pos[i * 3 + 1] = (i * 197) % 320;
    pos[i * 3 + 2] = ((i * 149) % 700) - 350;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffffff, size: 1.5, transparent: true, opacity: 0.85 }));
  snow.visible = false;
  return snow;
}

export function updateSnow(snow, planePos, dt, windX) {
  if (!snow.visible) return;
  snow.position.set(planePos.x, planePos.y - 140, planePos.z);
  const pos = snow.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i) - dt * 42;
    let x = pos.getX(i) + dt * (windX * 2.2 + Math.sin(i + y * 0.05) * 6);
    if (y < 0) y += 320;
    if (x > 350) x -= 700; else if (x < -350) x += 700;
    pos.setY(i, y); pos.setX(i, x);
  }
  pos.needsUpdate = true;
}
