// Flight model: throttle and turn discipline matter. Banking turns the
// plane, pitching trades speed for height, slow + nose-up stalls, and
// the fjord wind shoves you sideways on the later legs.
import { TUNING } from './config.js';

export function createFlightState(x, y, z) {
  return {
    pos: { x, y, z },
    heading: 0,            // radians, 0 = north (-z), clockwise from above
    pitch: 0,              // radians, + = nose up
    bank: 0,               // radians, + = banked right
    speed: TUNING.startSpeed,
    throttle: 0.62,
    vy: 0,
    stalled: false,
    engineBoost: 1,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function stepFlight(s, input, wind, dt) {
  // Throttle lever.
  s.throttle = clamp(s.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  // Bank toward the stick, spring back to level when released.
  const targetBank = input.roll * TUNING.maxBank;
  s.bank += (targetBank - s.bank) * Math.min(1, dt * (input.roll ? 3.4 : 2.2));

  // Pitch toward the stick with the same spring.
  const targetPitch = input.pitch * TUNING.maxPitch;
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * 2.6);

  // Turn rate grows with bank, shrinks when slow.
  const authority = clamp(s.speed / 55, 0.45, 1.15);
  s.heading += Math.sin(s.bank) * TUNING.turnRate * authority * dt;

  // Energy: thrust pushes speed up, climbing bleeds it, diving gains it.
  const thrust = (s.throttle - 0.42) * 15 * s.engineBoost;
  const gravityTrade = -Math.sin(s.pitch) * 21;
  const drag = (s.speed - 48) * 0.16;
  s.speed = clamp(s.speed + (thrust + gravityTrade - drag) * dt,
    TUNING.minSpeed * 0.72, TUNING.maxSpeed * s.engineBoost);

  // Stall: too slow with the nose up, the wing lets go.
  s.stalled = s.speed < TUNING.stallSpeed && s.pitch > 0.12;
  const lift = s.stalled ? 0.25 : 1;

  const forward = Math.cos(s.pitch) * s.speed;
  s.vy = Math.sin(s.pitch) * s.speed * lift - (s.stalled ? 17 : 0);
  s.pos.x += (Math.sin(s.heading) * forward + wind.x) * dt;
  s.pos.z += (-Math.cos(s.heading) * forward + wind.z) * dt;
  s.pos.y += s.vy * dt;
  return s;
}

export function headingDegrees(s) {
  const deg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  return Math.round(deg);
}

export function knots(s) { return Math.round(s.speed * 1.944); }

// Bearing from the plane to a target, as a signed turn hint in degrees.
export function bearingHint(s, tx, tz) {
  const want = Math.atan2(tx - s.pos.x, -(tz - s.pos.z));
  let diff = want - s.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.round(diff * 180 / Math.PI);
}

export function distanceTo(s, tx, tz) {
  return Math.hypot(tx - s.pos.x, tz - s.pos.z);
}
