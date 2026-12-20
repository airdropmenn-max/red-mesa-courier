// Flight model and the three courier missions: thread the rings, drop the
// cargo on the ranch target, then grease the landing back home. Fuel,
// damage and the stall keep every leg honest.
import { WORLD, RINGS, terrainHeight, clamp } from './mesa-world.js';

export const MISSIONS = [
  { id: 'rings', title: 'MISSION 1 · RING RUN', goal: 'Thread all 5 glowing rings down the canyon' },
  { id: 'cargo', title: 'MISSION 2 · CARGO DROP', goal: 'Press SPACE over the ranch target to drop the crate' },
  { id: 'landing', title: 'MISSION 3 · FINAL · LANDING', goal: 'Land on the home runway — gentle wins the grade' },
];

export function newFlight() {
  return {
    x: WORLD.start.x, y: WORLD.start.y, z: WORLD.start.z,
    heading: WORLD.start.heading, pitch: 0.02, roll: 0,
    speed: 64, throttle: 0.72, vy: 0,
    fuel: 100, damage: 0, score: 0, time: 0,
    mission: 0, ring: 0, cargo: 'aboard', crate: null,
    landed: false, finished: false, crashed: 0,
    message: '', messageUntil: 0, grade: '', stall: false,
    camera: 'chase', paused: false, started: false,
    dropScore: 0, landingScore: 0, ringScore: 0,
  };
}

export function say(f, text, seconds = 3.2) {
  f.message = text;
  f.messageUntil = f.time + seconds;
}

export function targetOf(f) {
  if (f.mission === 0) { const r = RINGS[f.ring]; return { x: r.x, y: r.y, z: r.z, label: `RING ${f.ring + 1}/5` }; }
  if (f.mission === 1) return { x: WORLD.ranch.x, y: WORLD.ranch.y + 4, z: WORLD.ranch.z, label: 'RANCH TARGET' };
  return { x: WORLD.runway.x, y: WORLD.runway.y + 6, z: 500, label: 'HOME RUNWAY' };
}

export function dropCargo(f) {
  if (f.mission !== 1 || f.cargo !== 'aboard') return false;
  f.cargo = 'falling';
  f.crate = {
    x: f.x, y: f.y - 6, z: f.z,
    vx: Math.sin(f.heading) * f.speed * 0.82,
    vz: -Math.cos(f.heading) * f.speed * 0.82, vy: -2,
  };
  say(f, 'Cargo away! Watch the parachute…');
  return true;
}

function gradeWord(points) {
  return points >= 92 ? 'S — BUTTER' : points >= 80 ? 'A — GREASED' :
    points >= 65 ? 'B — SOLID' : points >= 48 ? 'C — FIRM' : 'D — ARRIVED';
}

function finishLanding(f, sink, centre, speedAtTouch) {
  const points = Math.round(clamp(
    100 - Math.max(0, sink - 1.2) * 9 - centre * 1.5 - Math.max(0, speedAtTouch - 46) * 0.8, 5, 100));
  f.landingScore = points;
  f.grade = gradeWord(points);
  f.score += points * 4;
  f.finished = true;
  say(f, `Touchdown! Landing grade ${f.grade} (${points}/100)`, 8);
}

export function stepFlight(f, input, dt) {
  if (f.finished && f.landed) { f.speed = Math.max(0, f.speed - 14 * dt); }
  f.time += dt;
  const ground = terrainHeight(f.x, f.z);

  // Controls: roll banks into the turn, pitch trades speed for height.
  const rollTarget = clamp(input.roll, -1, 1) * 0.92;
  f.roll += (rollTarget - f.roll) * Math.min(1, dt * 3.4);
  f.pitch = clamp(f.pitch + input.pitch * dt * 0.85, -0.62, 0.58);
  if (!input.pitch) f.pitch += (0.015 - f.pitch) * dt * 0.55;
  f.throttle = clamp(f.throttle + input.throttle * dt * 0.55, 0, 1);

  f.stall = f.speed < 34 && !f.landed;
  const turnRate = Math.sin(f.roll) * 0.62 * clamp(f.speed / 60, 0.35, 1.25);
  f.heading += turnRate * dt * (f.stall ? 0.45 : 1);

  // Engine, drag, gravity along the flight path.
  const thrust = f.fuel > 0 ? f.throttle * 30 : 0;
  f.speed = clamp(f.speed + (thrust - 0.0042 * f.speed * f.speed - Math.sin(f.pitch) * 17) * dt, 0, 118);
  if (f.fuel > 0) f.fuel = Math.max(0, f.fuel - dt * (0.16 + f.throttle * 0.34));
  else if (!f.landed) say(f, 'Tanks dry — glide her home!', 1.2);

  let climb = Math.sin(f.pitch) * f.speed;
  if (f.stall) climb -= (34 - f.speed) * 0.55; // the nose drops, the ground rises
  f.vy += (climb - f.vy) * Math.min(1, dt * 2.2);

  f.x += Math.sin(f.heading) * f.speed * dt;
  f.z += -Math.cos(f.heading) * f.speed * dt;
  f.y += f.vy * dt;
  f.y = Math.min(f.y, WORLD.ceiling);

  // Ring threading: crossing the ring plane near its centre scores.
  if (f.mission === 0) {
    const r = RINGS[f.ring];
    const d = Math.hypot(f.x - r.x, f.y - r.y, f.z - r.z);
    if (d < r.radius) {
      const centred = Math.round(clamp(115 - d * 1.6, 45, 100));
      f.ringScore += centred; f.score += centred * 3; f.ring++;
      if (f.ring >= RINGS.length) {
        f.mission = 1;
        say(f, 'All five rings! Now deliver the crate to the ranch — SPACE to drop.', 5);
      } else say(f, `Ring ${f.ring} threaded · ${centred} pts — next ring ahead!`);
    }
  }

  // The crate falls under its parachute, drifting with a canyon breeze.
  if (f.cargo === 'falling' && f.crate) {
    const c = f.crate;
    c.vy = Math.max(c.vy - 22 * dt, -13);
    c.vx += (4.5 - c.vx) * dt * 0.5; c.vz += (1.5 - c.vz) * dt * 0.5;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    const cg = terrainHeight(c.x, c.z);
    if (c.y <= cg + 3) {
      c.y = cg + 3; f.cargo = 'delivered';
      const off = Math.hypot(c.x - WORLD.ranch.x, c.z - WORLD.ranch.z);
      f.dropScore = Math.round(clamp(100 - off * 0.55, 5, 100));
      f.score += f.dropScore * 4;
      f.mission = 2;
      say(f, off < 45 ? `Bullseye delivery! ${f.dropScore} pts — now bring her home.` :
        `Crate down ${Math.round(off)} m from the target · ${f.dropScore} pts — land her home.`, 5);
    }
  }

  // Ground contact: a runway landing, a rough field, or a prang.
  if (f.y <= ground + 5 && !f.landed) {
    const r = WORLD.runway;
    const onStrip = Math.abs(f.x - r.x) < r.width / 2 + 6 && f.z > r.zFar - 30 && f.z < r.zNear + 30;
    const sink = Math.max(0, -f.vy);
    if (onStrip && sink < 9 && f.speed < 82) {
      f.y = ground + 5; f.landed = true; f.pitch = 0; f.roll = 0;
      if (f.mission === 2) finishLanding(f, sink, Math.abs(f.x - r.x), f.speed);
      else say(f, 'Down safe. Throttle up (SHIFT) and climb away to continue.', 4);
    } else if (sink < 4.5 && f.speed < 52 && ground < 40) {
      f.y = ground + 5; f.landed = true; f.damage = clamp(f.damage + 12, 0, 100);
      say(f, 'Rough field landing — she can still fly. SHIFT to take off.', 4);
    } else {
      f.crashed++; f.damage = clamp(f.damage + 34, 0, 100);
      f.x = WORLD.start.x; f.y = WORLD.start.y + 40; f.z = WORLD.start.z;
      f.heading = WORLD.start.heading; f.speed = 62; f.pitch = 0.03; f.roll = 0;
      f.score = Math.max(0, f.score - 150);
      say(f, f.damage >= 100 ? 'She is bent but flying — the courier never quits!' :
        'Pranged into the mesa! Back in the air, −150 pts.', 4);
      if (f.damage >= 100) f.damage = 55;
    }
  }
  if (f.landed && f.throttle > 0.62 && f.speed > 40) {
    f.landed = false; say(f, 'Airborne again!');
  }
  if (f.landed) { f.y = terrainHeight(f.x, f.z) + 5; f.vy = 0; }
  return f;
}
