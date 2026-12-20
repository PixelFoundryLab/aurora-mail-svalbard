// HUD: big altitude / speed / heading readouts, compass tape, fuel and
// hull bars, the five-stop route strip and banners the judge can read.
import { STOPS } from './config.js';
import { headingDegrees, knots } from './flightPhysics.js';

const $ = (id) => document.getElementById(id);

export function buildRouteStrip() {
  const strip = $('hud-route');
  strip.innerHTML = '';
  STOPS.forEach((stop, i) => {
    if (i > 0) {
      const line = document.createElement('div');
      line.className = 'leg-line'; line.id = 'leg-line-' + i;
      strip.appendChild(line);
    }
    const el = document.createElement('div');
    el.className = 'stop'; el.id = 'stop-' + i;
    el.textContent = (i === 0 ? '✈ ' : i === STOPS.length - 1 ? '⚑ ' : '▣ ') + stop.short;
    strip.appendChild(el);
  });
}

export function buildCompass() {
  const pts = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const strip = $('compass-strip');
  strip.innerHTML = '';
  for (let rep = 0; rep < 3; rep++) {
    for (const p of pts) {
      const span = document.createElement('span');
      span.textContent = p + ' · · ·';
      span.style.display = 'inline-block';
      span.style.width = '198px';
      span.style.textAlign = 'center';
      strip.appendChild(span);
    }
  }
}

let bannerTimer = 0;
export function showBanner(text, seconds = 1.6) {
  const el = $('hud-banner');
  el.textContent = text;
  el.style.opacity = '1';
  bannerTimer = seconds;
}

export function updateHud(run, flight, plan, objective, windLabel, dt) {
  $('h-alt').textContent = Math.max(0, Math.round(flight.pos.y)) + ' m';
  $('h-spd').textContent = knots(flight) + ' kt';
  $('h-hdg').textContent = String(headingDegrees(flight)).padStart(3, '0') + '°';
  $('h-score').textContent = run.score.toLocaleString('en-US');
  $('h-leg').textContent = Math.min(5, run.legIndex + 1) + ' / 5';
  const clock = Math.max(0, Math.ceil(run.clock));
  $('h-clock').textContent = Math.floor(clock / 60) + ':' + String(clock % 60).padStart(2, '0');
  $('h-clock').style.color = clock < 45 ? '#ff8a7a' : '';
  $('h-fuel').style.width = Math.max(0, run.fuel / run.maxFuel * 100) + '%';
  $('h-fuel-num').textContent = Math.max(0, Math.round(run.fuel));
  $('h-hull').style.width = Math.max(0, run.hull) + '%';
  $('h-hull-num').textContent = Math.max(0, Math.round(run.hull));
  $('h-thr').style.width = Math.round(flight.throttle * 100) + '%';
  $('h-thr-num').textContent = Math.round(flight.throttle * 100) + '%';
  $('h-pods').textContent = '▣ '.repeat(Math.max(0, run.pods)).trim() || '—';
  $('h-wind').textContent = windLabel;
  $('hud-objective').textContent = objective;

  // Compass tape scrolls under the needle; 45° per label block.
  const pxPerDeg = 4.4;
  const strip = $('compass-strip');
  strip.style.transform = `translateX(${170 - 99 - 1584 - headingDegrees(flight) * pxPerDeg}px)`;

  STOPS.forEach((stop, i) => {
    const el = $('stop-' + i);
    if (!el) return;
    el.className = 'stop' + (i <= run.legIndex ? ' done' : i === run.legIndex + 1 ? ' now' : '');
    const line = $('leg-line-' + i);
    if (line) line.className = 'leg-line' + (i <= run.legIndex ? ' done' : '');
  });

  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) $('hud-banner').style.opacity = '0';
  }
  $('hud-warning').style.opacity = flight.stalled ? (Math.sin(performance.now() / 130) > 0 ? '1' : '0.25') : '0';
  if (flight.stalled) $('hud-warning').textContent = '⚠ STALL — NOSE DOWN, ADD POWER';
}

export function showScreen(html) {
  const screen = $('screen');
  screen.innerHTML = html ? `<div class="card">${html}</div>` : '';
  screen.className = html ? 'show' : '';
}
