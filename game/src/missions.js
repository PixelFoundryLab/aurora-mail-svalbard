// Mission flow: four mail legs between five outposts, then the landing.
// Each leg threads gate rings, drops one pod, and offers an upgrade.
import { STOPS, LEGS, TUNING } from './config.js';
import { channelCenter } from './terrain.js';

export function planLeg(legIndex) {
  const from = STOPS[legIndex];
  const to = STOPS[legIndex + 1];
  const spec = LEGS[legIndex];
  const rings = [];
  for (let i = 0; i < spec.rings; i++) {
    const t = (i + 1) / (spec.rings + 1);
    const z = from.z + (to.z - from.z) * t;
    // Gates hug the fjord channel, swaying bank to bank.
    const x = channelCenter(z) + spec.sway[i];
    rings.push({ x, y: spec.ringAlt[i], z, flown: false });
  }
  // One fuel can floats off the racing line each leg — a detour decision.
  const fuelZ = from.z + (to.z - from.z) * 0.55;
  const fuelCan = { x: channelCenter(fuelZ) - spec.sway[0] * 1.6, y: 120, z: fuelZ, taken: false };
  return { from, to, spec, rings, fuelCan, dropped: false, dropScored: false };
}

export function createRun() {
  return {
    legIndex: 0,
    phase: 'title',        // title | flying | upgrade | landing | won | lost
    score: 0,
    fuel: 100,
    maxFuel: 100,
    hull: 100,
    pods: 4,
    clock: TUNING.dawnSeconds,
    ringsFlown: 0,
    dropsHit: 0,
    upgradesTaken: [],
    shield: false,
    message: '',
    loseReason: '',
  };
}

export function applyUpgrade(run, flight, upgradeId) {
  run.upgradesTaken.push(upgradeId);
  if (upgradeId === 'tank') { run.maxFuel += 45; run.fuel = Math.min(run.maxFuel, run.fuel + 45); }
  if (upgradeId === 'hull') { run.hull = Math.min(100, run.hull + 40); run.shield = true; }
  if (upgradeId === 'engine') { flight.engineBoost = 1.18; }
}

export function legObjectiveText(run, plan) {
  if (run.phase === 'landing') return 'LAND ON THE ICE STRIP — SLOW, LEVEL, ALIGNED';
  const next = plan.rings.find((r) => !r.flown);
  if (next) {
    const idx = plan.rings.indexOf(next) + 1;
    return `GATE ${idx}/${plan.rings.length} → ${plan.to.name}`;
  }
  if (!plan.dropped) return `DROP THE MAIL OVER ${plan.to.name} — SPACE`;
  return `MAIL AWAY — HEAD FOR ${plan.to.name}`;
}

export function finalGrade(run) {
  const total = run.score + Math.max(0, Math.round(run.clock)) * 4;
  if (run.dropsHit === 4 && run.ringsFlown >= 14) return { grade: 'S', total, title: 'AURORA ACE' };
  if (run.dropsHit >= 3) return { grade: 'A', total, title: 'DAWN COURIER' };
  if (run.dropsHit >= 2) return { grade: 'B', total, title: 'FJORD POSTIE' };
  return { grade: 'C', total, title: 'NIGHT OWL' };
}
