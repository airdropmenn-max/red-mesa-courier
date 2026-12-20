// Bootstrap and frame loop. Also stages the four screenshot scenes via
// ?shot=cover|cockpit|cargo|landing — real game states, frozen mid-flight,
// so every screenshot is an honest render of this code.
import { newFlight, stepFlight, dropCargo, say, targetOf } from './flight-model.js';
import { makeCamera, drawWorld, project } from './canyon-renderer.js';
import { drawBiplane, drawCockpit } from './biplane-art.js';
import { drawHud, drawTitle, drawFinish } from './hud-and-missions.js';
import { makeInput } from './input-controls.js';
import { makeSound } from './sound-engine.js';
import { terrainHeight } from './mesa-world.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const sound = makeSound();
let flight = newFlight();
let shotTime = null;

const SHOTS = {
  cover(f) {
    Object.assign(f, { started: true, x: 215, y: 198, z: 565, heading: -0.3, roll: -0.36, pitch: 0.05, speed: 66, throttle: 0.8, time: 12.4, score: 0 });
    say(f, 'Ring 1 ahead — thread the gold!', 99);
    return 12.4;
  },
  cockpit(f) {
    Object.assign(f, {
      started: true, camera: 'cockpit', x: -10, y: 192, z: -60, heading: -0.24,
      roll: 0.2, pitch: 0.03, speed: 68, throttle: 0.76, ring: 1, score: 285, time: 47.8, fuel: 88,
    });
    say(f, 'Instruments lit, canyon ahead — ring 2 coming up.', 99);
    return 47.8;
  },
  cargo(f) {
    Object.assign(f, {
      started: true, mission: 1, ring: 5, x: -20, y: 305, z: -2080, heading: -0.5,
      roll: 0.22, pitch: -0.2, speed: 58, throttle: 0.62, score: 1320, time: 132.6, fuel: 67,
      cargo: 'falling',
      crate: { x: -262, y: 228, z: -2305, vx: 4, vz: 1, vy: -12 },
    });
    say(f, 'Cargo away — parachute open over the ranch!', 99);
    return 132.6;
  },
  landing(f) {
    Object.assign(f, {
      started: true, mission: 2, ring: 5, cargo: 'delivered', dropScore: 86,
      x: 58, y: 44, z: 1010, heading: 0.02, roll: 0.07, pitch: -0.055,
      speed: 45, throttle: 0.3, vy: -3.1, score: 2140, time: 214.2, fuel: 33, damage: 12,
    });
    say(f, 'Final approach — runway ahead, gentle sink…', 99);
    return 214.2;
  },
};

const shotName = new URLSearchParams(location.search).get('shot') ||
  (location.hash.match(/shot=(\w+)/) || [])[1];
if (shotName && SHOTS[shotName]) shotTime = SHOTS[shotName](flight);

const input = makeInput(canvas, {
  start() {
    if (!flight.started) { flight = newFlight(); flight.started = true; say(flight, 'Thread the five gold rings down the canyon!'); }
    sound.start();
  },
  drop() { if (dropCargo(flight)) sound.start(); },
  camera() { flight.camera = flight.camera === 'chase' ? 'cockpit' : 'chase'; },
  restart() { const cam = flight.camera; flight = newFlight(); flight.started = true; flight.camera = cam; },
  pause() { flight.paused = !flight.paused; },
  mute() { say(flight, sound.toggleMute() ? 'Sound off' : 'Sound on', 1.6); },
});

let watched = { ring: 0, mission: 0, cargo: 'aboard', crashed: 0 };
function watchEvents() {
  if (flight.ring > watched.ring && flight.mission === 0) sound.ring();
  if (flight.mission > watched.mission && flight.mission === 1) sound.ring();
  if (flight.cargo === 'delivered' && watched.cargo !== 'delivered') sound.delivered();
  if (flight.crashed > watched.crashed) sound.thud();
  if (flight.landed && flight.finished && !watched.finished) sound.delivered();
  watched = { ring: flight.ring, mission: flight.mission, cargo: flight.cargo, crashed: flight.crashed, finished: flight.finished };
}

function render(t) {
  const cam = makeCamera(flight);
  drawWorld(ctx, cam, flight, t);
  if (flight.camera === 'cockpit') {
    drawCockpit(ctx, flight, t);
  } else {
    // The aeroplane's shadow races along the canyon floor beneath her.
    const ground = terrainHeight(flight.x, flight.z);
    const shadow = project(cam, flight.x + 26, ground + 2, flight.z - 10);
    if (shadow && flight.y - ground < 420) {
      const s = Math.max(24, 150 - (flight.y - ground) * 0.32);
      ctx.fillStyle = 'rgba(50,22,14,0.34)';
      ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, s, s * 0.24, -flight.roll * 0.5, 0, 7); ctx.fill();
      ctx.fillRect(shadow.x - s * 0.08, shadow.y - s * 0.3, s * 0.16, s * 0.55);
    }
    drawBiplane(ctx, flight, t);
  }
  drawHud(ctx, flight, cam, project, t);
  if (!flight.started) drawTitle(ctx, flight, t);
  else if (flight.finished && flight.speed < 9) drawFinish(ctx, flight);
  if (flight.paused) {
    ctx.fillStyle = 'rgba(24,12,8,0.55)'; ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#fff6de'; ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P TO FLY ON', 640, 410);
  }
}

let last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shotTime !== null) {
    render(shotTime);
  } else {
    if (!flight.paused) {
      clock += dt;
      // Fixed substeps keep the flight model stable at any refresh rate.
      const steps = Math.max(1, Math.round(dt / (1 / 120)));
      const vector = input.read();
      for (let i = 0; i < steps; i++) stepFlight(flight, vector, dt / steps);
      watchEvents();
      sound.update(flight);
    }
    render(clock);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Deterministic hooks for headless playtesting: same model, same renderer.
window.__courier = {
  get state() { return flight; },
  start() { flight.started = true; },
  step(seconds, vector = { roll: 0, pitch: 0, throttle: 0 }) {
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) stepFlight(flight, vector, 1 / 60);
    return { ...flight, crate: flight.crate && { ...flight.crate } };
  },
  drop() { return dropCargo(flight); },
  target() { return targetOf(flight); },
  render() { render(flight.time); },
};
