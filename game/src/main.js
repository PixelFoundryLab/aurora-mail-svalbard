// Aurora Mail — Svalbard Dawn Run. Scene, chase camera, mission loop,
// collisions and screenshot presets. Systems live in their own modules.
import * as THREE from '../vendor/three.bundle.min.js';
import { STOPS, LEGS, TUNING, SCORE } from './config.js';
import { buildTerrain, buildRunway, terrainHeight, channelCenter } from './terrain.js';
import { buildSky, rippleAurora, buildSnow, updateSnow } from './sky.js';
import { buildMailPlane, spinPropeller } from './plane.js';
import { makeGateRing, pulseGate, markGateFlown, makeDropZone, makeFuelCan, bobFuelCan, makeFallingPod } from './objectives.js';
import { createFlightState, stepFlight, knots, distanceTo } from './flightPhysics.js';
import { planLeg, createRun, applyUpgrade, legObjectiveText } from './missions.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildRouteStrip, buildCompass, showBanner, updateHud, showScreen } from './hud.js';
import { titleScreen, upgradeScreen, winScreen, loseScreen, landingScreen } from './screens.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0d2440, 900, 5200);
const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 12000);

scene.add(new THREE.HemisphereLight(0x8fc8ff, 0x1c2c3e, 0.95));
const moonlight = new THREE.DirectionalLight(0xcfe6ff, 1.5);
moonlight.position.set(-1400, 2200, -2600);
scene.add(moonlight);
const auroraGlow = new THREE.DirectionalLight(0x2effa8, 0.35);
auroraGlow.position.set(600, 1800, -4200);
scene.add(auroraGlow);

scene.add(buildTerrain(THREE));
const sky = buildSky(THREE);
scene.add(sky.group);
const snow = buildSnow(THREE);
scene.add(snow);
const finalStrip = buildRunway(THREE, STOPS[4].x, STOPS[4].z + 330);
scene.add(finalStrip);
const strip = finalStrip.userData.runway;

const { group: planeMesh, prop, pod: bellyPod } = buildMailPlane(THREE);
planeMesh.rotation.order = 'YXZ';
scene.add(planeMesh);

const input = createInput();
const audio = createAudio();
buildRouteStrip();
buildCompass();

let run = createRun();
let flight = createFlightState(STOPS[0].x, TUNING.startAlt, STOPS[0].z + 420);
let plan = planLeg(0);
let legGroup = null;
let ringMeshes = [], dropZone = null, fuelCanMesh = null;
let fallingPods = [];
let invuln = 0, stallBeep = 0, elapsed = 0;
const camPos = new THREE.Vector3(0, 210, 520);

function buildLegObjects() {
  if (legGroup) scene.remove(legGroup);
  legGroup = new THREE.Group();
  ringMeshes = plan.rings.map((ring, i) => {
    const mesh = makeGateRing(THREE, new THREE.Vector3(ring.x, ring.y, ring.z), i === 0);
    const next = plan.rings[i + 1] || plan.to;
    mesh.rotation.y = -Math.atan2(next.x - ring.x, -(next.z - ring.z));
    legGroup.add(mesh);
    return mesh;
  });
  dropZone = makeDropZone(THREE, plan.to);
  legGroup.add(dropZone);
  fuelCanMesh = makeFuelCan(THREE, new THREE.Vector3(plan.fuelCan.x, plan.fuelCan.y, plan.fuelCan.z));
  legGroup.add(fuelCanMesh);
  scene.add(legGroup);
  snow.visible = run.legIndex === 2 && run.phase === 'flying';
  bellyPod.visible = true;
}

function windNow() {
  const spec = LEGS[Math.min(3, run.legIndex)];
  return { x: spec.windX + Math.sin(elapsed * 0.7) * spec.gust, z: 0 };
}
function windLabel() {
  const w = windNow().x;
  if (Math.abs(w) < 2) return 'CALM';
  return (w > 0 ? '→ ' : '← ') + Math.abs(Math.round(w * 1.94)) + ' kt';
}

function startRun() {
  run = createRun();
  flight = createFlightState(STOPS[0].x, TUNING.startAlt, STOPS[0].z + 420);
  plan = planLeg(0);
  fallingPods.forEach((p) => scene.remove(p));
  fallingPods = [];
  run.phase = 'flying';
  buildLegObjects();
  showScreen('');
  showBanner('LEG 1 — ' + LEGS[0].weather, 2.2);
  audio.unlock();
}

function lose(reason) {
  run.phase = 'lost';
  run.loseReason = reason;
  audio.crash();
  audio.engine(0, 0, false);
  showScreen(loseScreen(run));
}

function completeLeg() {
  if (run.legIndex >= 3) {
    run.phase = 'landing';
    showBanner('ALL MAIL AWAY — LAND AT THE LIGHT', 2.6);
    showScreen(landingScreen());
    return;
  }
  run.phase = 'upgrade';
  audio.upgrade();
  showScreen(upgradeScreen(plan.to.name, run.legIndex));
}

function nextLeg(upgradeId) {
  applyUpgrade(run, flight, upgradeId);
  run.legIndex += 1;
  plan = planLeg(run.legIndex);
  buildLegObjects();
  run.phase = 'flying';
  showScreen('');
  showBanner(`LEG ${run.legIndex + 1} — ${LEGS[run.legIndex].weather}`, 2.4);
}

function dropPod() {
  if (plan.dropped || run.pods <= 0) return;
  if (plan.rings.some((r) => !r.flown)) { showBanner('THREAD THE GATES FIRST', 1.2); return; }
  plan.dropped = true;
  run.pods -= 1;
  bellyPod.visible = false;
  const vel = new THREE.Vector3(
    Math.sin(flight.heading) * flight.speed * 0.55, flight.vy * 0.4,
    -Math.cos(flight.heading) * flight.speed * 0.55);
  const pod = makeFallingPod(THREE,
    new THREE.Vector3(flight.pos.x, flight.pos.y - 3, flight.pos.z), vel);
  fallingPods.push(pod);
  scene.add(pod);
  audio.drop();
  showBanner('MAIL AWAY!', 1.2);
}

function updatePods(dt) {
  for (const pod of fallingPods) {
    const v = pod.userData.vel;
    v.y = Math.max(-17, v.y - 26 * dt);
    v.x += (windNow().x * 0.8 - v.x) * dt * 0.35;
    v.z += (0 - v.z) * dt * 0.35;
    pod.position.addScaledVector(v, dt);
    pod.rotation.z = Math.sin(elapsed * 2.4) * 0.16;
    pod.userData.beacon.material.color.setHex(Math.sin(elapsed * 9) > 0 ? 0xffe9a8 : 0xff5a4d);
    if (pod.position.y <= 10 && !pod.userData.landed) {
      pod.userData.landed = true;
      const dist = Math.hypot(pod.position.x - plan.to.x, pod.position.z - plan.to.z);
      if (dist <= TUNING.dropRadius) {
        const bullseye = dist <= TUNING.dropRadius * 0.3;
        run.score += SCORE.drop + (bullseye ? SCORE.dropBullseye : 0);
        run.dropsHit += 1;
        plan.dropScored = true;
        showBanner(bullseye ? 'BULLSEYE DROP +' + (SCORE.drop + SCORE.dropBullseye) : 'MAIL DELIVERED +' + SCORE.drop, 2);
        audio.splash(true);
      } else {
        showBanner('POD IN THE SNOW — ' + Math.round(dist) + ' m OFF', 2);
        audio.splash(false);
      }
      setTimeout(() => { if (run.phase === 'flying') completeLeg(); }, 900);
    }
  }
}

function checkRings(prevZ) {
  plan.rings.forEach((ring, i) => {
    if (ring.flown) return;
    const crossed = prevZ > ring.z && flight.pos.z <= ring.z;
    const distXY = Math.hypot(flight.pos.x - ring.x, flight.pos.y - ring.y);
    if (crossed && distXY <= TUNING.ringRadius) {
      ring.flown = true;
      run.ringsFlown += 1;
      const center = distXY <= 15;
      run.score += SCORE.ring + (center ? SCORE.ringCenter : 0);
      markGateFlown(THREE, ringMeshes[i]);
      showBanner(center ? 'DEAD CENTRE +' + (SCORE.ring + SCORE.ringCenter) : 'GATE +' + SCORE.ring, 1.3);
      audio.gate(center);
      const nextIdx = plan.rings.findIndex((r) => !r.flown);
      if (nextIdx >= 0) {
        const old = ringMeshes[nextIdx];
        const fresh = makeGateRing(THREE, old.position.clone(), true);
        fresh.rotation.y = old.rotation.y;
        legGroup.remove(old); legGroup.add(fresh);
        ringMeshes[nextIdx] = fresh;
      }
    } else if (flight.pos.z < ring.z - 160) {
      ring.flown = true;
      markGateFlown(THREE, ringMeshes[i]);
      showBanner('GATE MISSED', 1.1);
    }
  });
}

function checkFuelCan() {
  if (plan.fuelCan.taken || !fuelCanMesh) return;
  const d = Math.hypot(flight.pos.x - plan.fuelCan.x, flight.pos.y - plan.fuelCan.y, flight.pos.z - plan.fuelCan.z);
  if (d < 42) {
    plan.fuelCan.taken = true;
    fuelCanMesh.visible = false;
    run.fuel = Math.min(run.maxFuel, run.fuel + 35);
    run.score += SCORE.fuelCan;
    showBanner('FUEL +35', 1.3);
    audio.fuel();
  }
}

function checkGround(dt) {
  const ground = Math.max(terrainHeight(flight.pos.x, flight.pos.z), 0);
  const onStrip = Math.abs(flight.pos.x - strip.x) < strip.width / 2 + 6
    && Math.abs(flight.pos.z - strip.z) < strip.length / 2;
  if (run.phase === 'landing' && onStrip && flight.pos.y <= strip.topY + 3.4) {
    const gentle = flight.vy > -9 && knots(flight) < 88 && Math.abs(flight.bank) < 0.4;
    if (gentle) {
      run.phase = 'won';
      run.score += SCORE.landing;
      audio.dawn();
      audio.engine(0, 0, false);
      showScreen(winScreen(run));
    } else if (invuln <= 0) {
      damage(30, 'HARD ARRIVAL!');
      flight.pos.y = strip.topY + 26;
      flight.pitch = 0.18;
    }
    return;
  }
  if (flight.pos.y < ground + 3.2 && invuln <= 0) {
    if (ground <= 1) { lose('DITCHED IN THE FJORD'); return; }
    damage(24, 'CLIPPED THE RIDGE!');
    flight.pos.y = ground + 30;
    flight.pitch = Math.max(flight.pitch, 0.22);
    flight.speed = Math.max(34, flight.speed * 0.82);
  }
  invuln = Math.max(0, invuln - dt);
}

function damage(amount, label) {
  if (run.shield) { run.shield = false; showBanner('ICE HULL ABSORBED IT', 1.4); invuln = 2; return; }
  run.hull -= amount;
  invuln = 2;
  showBanner(label + ' HULL ' + Math.max(0, Math.round(run.hull)) + '%', 1.6);
  audio.thud();
  if (run.hull <= 0) lose('HULL GAVE OUT OVER THE ICE');
}

function stepGame(dt) {
  const pressed = input.consume();
  if (run.phase === 'title') {
    if (pressed.confirm || pressed.any) startRun();
    return;
  }
  if (run.phase === 'won' || run.phase === 'lost') return;
  if (run.phase === 'upgrade') {
    if (pressed.digit) nextLeg(['tank', 'hull', 'engine'][pressed.digit - 1]);
    return;
  }
  if (run.phase === 'landing' && pressed.confirm) showScreen('');

  const steer = input.poll();
  if (run.fuel <= 0) { flight.throttle = Math.max(0, flight.throttle - dt * 0.4); steer.throttleDelta = 0; }
  const prevZ = flight.pos.z;
  stepFlight(flight, steer, windNow(), dt);
  flight.pos.x = Math.max(-1250, Math.min(1250, flight.pos.x));
  flight.pos.y = Math.min(560, flight.pos.y);

  run.clock -= dt;
  run.fuel -= dt * TUNING.fuelBurn * (0.3 + flight.throttle * 0.95);
  if (run.fuel <= 0 && run.phase === 'flying') showBanner('TANKS DRY — GLIDE FOR A FUEL CAN', 2);
  if (pressed.drop && run.phase === 'flying') dropPod();

  checkRings(prevZ);
  checkFuelCan();
  updatePods(dt);
  checkGround(dt);
  if (flight.stalled) { stallBeep -= dt; if (stallBeep <= 0) { audio.stall(); stallBeep = 0.55; } }
  audio.engine(flight.throttle, flight.speed, true);
}

function syncPlaneMesh() {
  planeMesh.position.set(flight.pos.x, flight.pos.y, flight.pos.z);
  planeMesh.rotation.y = -flight.heading;
  planeMesh.rotation.x = flight.pitch;
  planeMesh.rotation.z = -flight.bank;
}

function updateCamera(dt) {
  const back = 34, up = 11;
  const target = new THREE.Vector3(
    flight.pos.x - Math.sin(flight.heading) * back,
    flight.pos.y + up,
    flight.pos.z + Math.cos(flight.heading) * back);
  camPos.lerp(target, Math.min(1, dt * 3.2));
  camera.position.copy(camPos);
  camera.lookAt(
    flight.pos.x + Math.sin(flight.heading) * 90,
    flight.pos.y + 4 + flight.pitch * 40,
    flight.pos.z - Math.cos(flight.heading) * 90);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && (run.phase === 'won' || run.phase === 'lost')) startRun();
  if (run.phase === 'upgrade' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    nextLeg(['tank', 'hull', 'engine'][Number(e.code.slice(-1)) - 1]);
  }
});

// Screenshot presets: deterministic, content-dense moments for the dossier.
function setupShot(name) {
  startRun();
  if (name === 'title') {
    run.phase = 'title';
    flight.pos = { x: channelCenter(-500), y: 210, z: -80 };
    flight.bank = 0.42; flight.pitch = 0.1;
    showBanner(' ', 0.01);
    showScreen(titleScreen());
  } else if (name === 'cover') {
    run.legIndex = 1; plan = planLeg(1); buildLegObjects();
    plan.rings[0].flown = true; markGateFlown(THREE, ringMeshes[0]);
    run.score = 1450; run.ringsFlown = 4; run.dropsHit = 1; run.pods = 3;
    const r = plan.rings[1];
    flight.pos = { x: r.x - 26, y: r.y + 6, z: r.z + 150 };
    flight.heading = Math.atan2(r.x - flight.pos.x, -(r.z - flight.pos.z));
    flight.bank = 0.5; flight.pitch = 0.06; flight.speed = 64; flight.throttle = 0.78;
    run.fuel = 76; run.hull = 88; run.clock = 214;
    showBanner('GATE +250', 99);
  } else if (name === 'storm') {
    run.legIndex = 2; plan = planLeg(2); buildLegObjects();
    plan.rings.forEach((r, i) => { r.flown = true; markGateFlown(THREE, ringMeshes[i]); });
    run.score = 3300; run.ringsFlown = 11; run.dropsHit = 2; run.pods = 2;
    flight.pos = { x: plan.to.x + 190, y: 235, z: plan.to.z + 430 };
    flight.heading = Math.atan2(plan.to.x - flight.pos.x, -(plan.to.z - flight.pos.z));
    flight.bank = -0.38; flight.pitch = -0.05; flight.speed = 58;
    run.fuel = 44; run.hull = 71; run.clock = 132;
    showBanner('DROP THE MAIL — SPACE', 99);
  } else if (name === 'landing') {
    run.legIndex = 3; plan = planLeg(3); buildLegObjects();
    plan.rings.forEach((r, i) => { r.flown = true; markGateFlown(THREE, ringMeshes[i]); });
    run.phase = 'landing';
    run.score = 5200; run.ringsFlown = 16; run.dropsHit = 4; run.pods = 0;
    if (dropZone) dropZone.visible = false;
    flight.pos = { x: strip.x + 6, y: 118, z: strip.z + 430 };
    flight.heading = 0; flight.bank = 0.14; flight.pitch = -0.09;
    flight.speed = 36; flight.throttle = 0.3;
    run.fuel = 31; run.hull = 83; run.clock = 74;
    showBanner('FINAL APPROACH — 70 KT', 99);
  }
  syncPlaneMesh();
  camPos.set(flight.pos.x - Math.sin(flight.heading) * 34, flight.pos.y + 11,
    flight.pos.z + Math.cos(flight.heading) * 34);
  updateCamera(1);
}

buildLegObjects();
showScreen(titleScreen());
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!shot) stepGame(dt);
  else if (run.phase === 'flying' || run.phase === 'landing') {
    // Gentle autopilot drift so preset shots still feel alive.
    flight.pos.x += Math.sin(flight.heading) * flight.speed * dt * 0.35;
    flight.pos.z += -Math.cos(flight.heading) * flight.speed * dt * 0.35;
  }
  spinPropeller(prop, flight.throttle, dt);
  rippleAurora(sky.ribbons, elapsed);
  updateSnow(snow, flight.pos, dt, windNow().x);
  const nextIdx = plan.rings.findIndex((r) => !r.flown);
  ringMeshes.forEach((mesh, i) => pulseGate(mesh, elapsed, i === nextIdx));
  if (dropZone) {
    dropZone.userData.marker.rotation.y = elapsed * 0.9;
    dropZone.userData.marker.position.y = 215 + Math.sin(elapsed * 1.6) * 7;
    dropZone.userData.pillar.material.opacity = 0.08 + Math.sin(elapsed * 2.4) * 0.035;
  }
  if (fuelCanMesh && fuelCanMesh.visible) bobFuelCan(fuelCanMesh, elapsed);
  syncPlaneMesh();
  updateCamera(dt);
  const objective = run.phase === 'title' ? 'AURORA MAIL — SVALBARD DAWN RUN'
    : legObjectiveText(run, plan) + (run.phase === 'flying' && nextIdx >= 0
      ? ' · ' + Math.round(distanceTo(flight, plan.rings[nextIdx].x, plan.rings[nextIdx].z)) + ' m' : '');
  updateHud(run, flight, plan, objective, windLabel(), dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
document.getElementById('status').textContent = 'Aurora Mail ready';
