// Svalbard fjord terrain: a winding water channel between snow ridges,
// outpost villages with lit windows, and the final ice runway.
import { STOPS } from './config.js';

export function channelCenter(z) { return Math.sin(z * 0.00042) * 300 + Math.sin(z * 0.0011) * 90; }

function ridgeNoise(x, z) {
  return Math.sin(x * 0.011 + z * 0.004) * 26 + Math.sin(x * 0.023 - z * 0.009) * 14
       + Math.sin((x + z) * 0.005) * 34 + Math.cos(z * 0.017 + x * 0.003) * 10;
}

export function terrainHeight(x, z) {
  const d = Math.abs(x - channelCenter(z));
  const shore = Math.max(0, d - 230);
  let h = Math.pow(shore / 260, 1.65) * 150 + ridgeNoise(x, z) * Math.min(1, shore / 300);
  // Flatten pads under each outpost so villages and the strip sit level.
  for (const s of STOPS) {
    const sd = Math.hypot(x - s.x, z - s.z);
    if (sd < 260) h = h * (sd / 260) + 6 * (1 - sd / 260);
  }
  // Flatten the ice-strip corridor north of the lighthouse.
  const stripX = STOPS[4].x, stripZ = STOPS[4].z + 330;
  const dx = Math.abs(x - stripX), dz = Math.abs(z - stripZ);
  if (dx < 280 && dz < 760) {
    const tx = dx < 95 ? 0 : (dx - 95) / 185;
    const tz = dz < 280 ? 0 : (dz - 280) / 480;
    const t = Math.min(1, Math.max(tx, tz));
    h = h * t + 5 * (1 - t);
  }
  return h;
}

function vertexColor(h, slope, out) {
  if (h < 4) out.setRGB(0.16, 0.22, 0.30);                    // dark shore rock
  else if (h < 46) out.setRGB(0.35, 0.42, 0.52);              // blue-grey scree
  else if (slope > 0.85) out.setRGB(0.42, 0.48, 0.58);        // bare rock faces
  else out.setRGB(0.88, 0.93, 1.0);                           // snowfields
  return out;
}

export function buildTerrain(THREE) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(3000, 8200, 120, 240);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) - 3300;
    const h = terrainHeight(x, z);
    pos.setZ(i, z);
    pos.setY(i, Math.max(h, -8));
    const slope = Math.abs(terrainHeight(x + 18, z) - h) / 18;
    vertexColor(h, slope, c);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  group.add(land);

  // Fjord water: dark glass with a moonlit sheen.
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 8200),
    new THREE.MeshStandardMaterial({ color: 0x0a2e44, roughness: 0.22, metalness: 0.55 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.5, -3300);
  group.add(water);

  // Drifting ice floes in the channel.
  const floeMat = new THREE.MeshStandardMaterial({ color: 0xdcecf7, roughness: 0.8 });
  for (let i = 0; i < 90; i++) {
    const z = 500 - i * 82 - ((i * 37) % 40);
    const x = channelCenter(z) + ((i * 173) % 340) - 170;
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(14 + (i % 5) * 7, 18 + (i % 5) * 7, 2.2, 7), floeMat);
    floe.position.set(x, 1, z);
    floe.rotation.y = i * 1.7;
    group.add(floe);
  }

  for (const stop of STOPS) group.add(buildOutpost(THREE, stop));
  return group;
}

function buildOutpost(THREE, stop) {
  const g = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ color: stop.kind === 'ghosttown' ? 0x5a4a42 : 0x7a3b2e, roughness: 0.9 });
  const roof = new THREE.MeshStandardMaterial({ color: 0xe8f0f8, roughness: 0.85 });
  const lit = new THREE.MeshBasicMaterial({ color: 0xffc966 });
  const houses = stop.kind === 'lighthouse' ? 2 : 9;
  for (let i = 0; i < houses; i++) {
    const hx = stop.x + ((i * 67) % 150) - 75, hz = stop.z + ((i * 41) % 120) - 60;
    const w = 16 + (i % 3) * 5, d = 12 + (i % 2) * 5, hgt = 9 + (i % 4) * 2.5;
    const house = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), wall);
    house.position.set(hx, 6 + hgt / 2, hz);
    house.rotation.y = (i % 5) * 0.35;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 6, 4), roof);
    cap.position.set(hx, 6 + hgt + 3, hz);
    cap.rotation.y = Math.PI / 4 + house.rotation.y;
    g.add(house, cap);
    for (let win = 0; win < 3; win++) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), lit);
      pane.position.set(hx - w / 3 + win * (w / 3), 9 + (win % 2) * 3, hz + d / 2 + 0.2);
      g.add(pane);
    }
  }
  if (stop.kind === 'lighthouse') g.add(buildLighthouse(THREE, stop));
  if (stop.kind === 'depot') g.add(buildRunway(THREE, stop.x, stop.z + 130));
  return g;
}

export function buildRunway(THREE, x, z) {
  const g = new THREE.Group();
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(52, 340),
    new THREE.MeshStandardMaterial({ color: 0x4d6a82, roughness: 0.55 }));
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(x, 7.4, z);
  g.add(strip);
  const threshMat = new THREE.MeshBasicMaterial({ color: 0xff8a3d });
  for (const end of [-1, 1]) {
    const thresh = new THREE.Mesh(new THREE.PlaneGeometry(52, 14), threshMat);
    thresh.rotation.x = -Math.PI / 2;
    thresh.position.set(x, 7.7, z + end * 158);
    g.add(thresh);
  }
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 9; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 16), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 7.8, z - 150 + i * 38);
    g.add(dash);
  }
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
  for (let i = 0; i < 12; i++) {
    for (const side of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), edgeMat);
      lamp.position.set(x + side * 25, 8, z - 165 + i * 30);
      g.add(lamp);
    }
  }
  g.userData.runway = { x, z, length: 340, width: 46, topY: 6.6 };
  return g;
}

function buildLighthouse(THREE, stop) {
  const g = new THREE.Group();
  const bands = [0xd8452e, 0xf2f2f2, 0xd8452e, 0xf2f2f2];
  bands.forEach((col, i) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(7 - i * 0.8, 7.8 - i * 0.8, 13, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }));
    seg.position.set(stop.x + 60, 12 + i * 13, stop.z - 40);
    g.add(seg);
  });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(4.4, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  lamp.position.set(stop.x + 60, 66, stop.z - 40);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(26, 340, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffedb5, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2.25;
  beam.position.set(stop.x + 60 + 150, 58, stop.z - 40);
  const pivot = new THREE.Group();
  pivot.position.set(stop.x + 60, 66, stop.z - 40);
  beam.position.set(160, -8, 0);
  pivot.add(beam);
  g.add(lamp, pivot);
  g.userData.beamPivot = pivot;
  return g;
}
