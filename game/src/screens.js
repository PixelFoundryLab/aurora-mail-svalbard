// Title, upgrade draft and end screens — big type over the live scene.
import { STOPS, UPGRADES } from './config.js';
import { finalGrade } from './missions.js';

export function titleScreen() {
  const route = STOPS.map((s) => s.name).join(' → ');
  return `<h1>AURORA MAIL</h1><h2>SVALBARD DAWN RUN</h2>
    <p>Polar night, 78°N. Four outposts are waiting for their mail and the
    sun rises in five minutes. Thread the aurora gates down the fjord,
    drop a pod over each village, then put her down on the ice strip
    by the lighthouse.</p>
    <p class="keys">${route}</p>
    <p class="keys">←→ bank &nbsp;·&nbsp; ↑↓ pitch &nbsp;·&nbsp; SHIFT / CTRL throttle &nbsp;·&nbsp; SPACE drop pod<br>
    Slow + nose-up stalls. Wind, snow and fuel all bite on the later legs.</p>
    <div class="cta">PRESS SPACE TO FLY</div>`;
}

export function upgradeScreen(stopName, legIndex) {
  const cards = UPGRADES.map((u, i) =>
    `<div class="upgrade"><div class="num">${i + 1}</div><div class="name">${u.name}</div><div class="desc">${u.desc}</div></div>`).join('');
  return `<h2>MAIL DELIVERED — ${stopName}</h2>
    <p>Leg ${legIndex + 1} of 4 done. The ground crew offers one refit before you climb out again:</p>
    <div class="upgrades">${cards}</div>
    <p class="keys">Press 1, 2 or 3</p>`;
}

export function winScreen(run) {
  const { grade, total, title } = finalGrade(run);
  return `<h1>DAWN DELIVERED</h1><h2>${title} · GRADE ${grade}</h2>
    <p class="big">${total.toLocaleString('en-US')} POINTS</p>
    <p>Gates threaded ${run.ringsFlown} · Mail pods on target ${run.dropsHit}/4 ·
    Hull ${Math.max(0, Math.round(run.hull))}% · Fuel ${Math.max(0, Math.round(run.fuel))} ·
    Dawn margin ${Math.max(0, Math.round(run.clock))}s</p>
    <p>The lighthouse keeper waves from the gallery as the sun clears the
    ridge. Every outpost on the fjord has its letters.</p>
    <div class="cta">PRESS R TO FLY AGAIN</div>`;
}

export function loseScreen(run) {
  return `<h1 style="color:#ff8a7a">DOWN IN THE FJORD</h1><h2>${run.loseReason}</h2>
    <p class="big">${run.score.toLocaleString('en-US')} POINTS</p>
    <p>Gates threaded ${run.ringsFlown} · Mail pods on target ${run.dropsHit}/4 ·
    Reached leg ${Math.min(4, run.legIndex + 1)} of 4</p>
    <p>The rescue boat is already casting off. The mail, mostly, is dry.</p>
    <div class="cta">PRESS R TO TRY AGAIN</div>`;
}

export function landingScreen() {
  return `<h2>FINAL APPROACH</h2>
    <p>Ice strip ahead, edge lamps lit. Line up on the centreline, keep her
    under <b>75 kt</b>, sink gently — a hard arrival bends the skis.</p>
    <div class="cta">SPACE TO CONTINUE</div>`;
}
