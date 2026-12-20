// Painterly canyon renderer: a perspective heightfield with strata-banded
// mesas, a turquoise river ribbon, and warm haze swallowing the far rim.
// Drawn far-to-near every frame; no images, no network, just canvas paths.
import { WORLD, RINGS, PROPS, BUILDINGS, terrainHeight, riverX, hash2, clamp, mix } from './mesa-world.js';

const W = 1280, H = 800, FOCAL = 905;

export function makeCamera(f, shot) {
  const back = f.camera === 'cockpit' ? 0 : 46;
  const up = f.camera === 'cockpit' ? 4 : 15;
  return {
    x: f.x - Math.sin(f.heading) * back,
    y: f.y + up,
    z: f.z + Math.cos(f.heading) * back,
    heading: f.heading, pitch: f.pitch, roll: f.roll,
    horizon: H * 0.44 + f.pitch * 340,
    shot,
  };
}

// World point -> screen. Returns null behind the camera.
export function project(cam, x, y, z) {
  const dx = x - cam.x, dz = z - cam.z;
  const sin = Math.sin(cam.heading), cos = Math.cos(cam.heading);
  const depth = dx * sin - dz * cos;
  if (depth < 4) return null;
  const side = dx * cos + dz * sin;
  const sx = W / 2 + (side / depth) * FOCAL;
  const sy = cam.horizon - ((y - cam.y) / depth) * FOCAL;
  // The whole world leans against the bank, like a real horizon does.
  const tilt = -cam.roll * 0.55;
  const cx = sx - W / 2, cy = sy - H / 2;
  return {
    x: W / 2 + cx * Math.cos(tilt) - cy * Math.sin(tilt),
    y: H / 2 + cx * Math.sin(tilt) + cy * Math.cos(tilt),
    depth, scale: FOCAL / depth,
  };
}

const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const HAZE = [246, 205, 158];

// Strata palette: sand valley, rust walls, cream mesa caps, olive scrub.
function groundColour(h, slope, jitter) {
  let c;
  if (h < 14) c = [222, 176, 112];
  else if (h < 55) c = blend([216, 160, 96], [196, 112, 66], (h - 14) / 41);
  else if (h < 150) c = blend([208, 126, 76], [186, 92, 60], (h - 55) / 95);
  else if (h < 265) c = blend([192, 100, 66], [224, 162, 110], (h - 150) / 115);
  else c = blend([214, 150, 102], [236, 196, 150], clamp((h - 265) / 160, 0, 1));
  // Sediment bands stripe every wall.
  const band = 0.955 + 0.07 * Math.sin(h * 0.42);
  // Flat ground near the water grows scrub-green.
  if (h < 30 && slope < 0.16) c = blend(c, [128, 138, 78], 0.42);
  const shade = clamp(1.04 - slope * 0.12, 0.88, 1.05) * band * (0.99 + jitter * 0.02);
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

function drawSky(ctx, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2e6fb8'); g.addColorStop(0.34, '#7db8dd');
  g.addColorStop(0.52, '#cfe3e2'); g.addColorStop(0.62, '#f6cd9e');
  g.addColorStop(1, '#e8a56b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Low golden sun, upper right, with a soft halo.
  const sun = { x: W * 0.79 - cam.heading * 160, y: 118 };
  const halo = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 230);
  halo.addColorStop(0, 'rgba(255,244,200,0.95)');
  halo.addColorStop(0.18, 'rgba(255,220,150,0.55)');
  halo.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.fillStyle = halo; ctx.fillRect(sun.x - 240, sun.y - 240, 480, 480);
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, 7); ctx.fill();
  // Drifting flat-bottomed desert clouds, parallaxed by heading.
  ctx.fillStyle = 'rgba(255,252,246,0.92)';
  for (let i = 0; i < 9; i++) {
    const cx = ((hash2(i, 3) * 2400 - cam.heading * 420 - t * (4 + i)) % 1700 + 1700) % 1700 - 210;
    const cy = 52 + hash2(i, 5) * 170, s = 0.65 + hash2(i, 9) * 1.15;
    for (const [ox, oy, r] of [[-62, 8, 30], [-30, -6, 40], [6, -14, 48], [44, -4, 38], [74, 9, 27], [0, 10, 42]]) {
      ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(244,196,158,0.16)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 16 * s, 52 * s, 7 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,252,246,0.92)';
  }
}

function drawTerrain(ctx, cam) {
  const rows = 64, cols = 96;
  const sin = Math.sin(cam.heading), cos = Math.cos(cam.heading);
  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const depth = 24 * Math.pow(1.108, r); // exponential rows to the rim
    const half = depth * 1.02 + 60;
    const row = [];
    for (let c = 0; c <= cols; c++) {
      const side = -half + (2 * half * c) / cols;
      const wx = cam.x + sin * depth + cos * side;
      const wz = cam.z - cos * depth + sin * side;
      const wy = terrainHeight(wx, wz);
      row.push({ wx, wy, wz, p: project(cam, wx, wy, wz), depth });
    }
    grid.push(row);
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = 0; c < cols; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r + 1][c + 1], e = grid[r + 1][c];
      if (!a.p || !b.p || !d.p || !e.p) continue;
      const h = (a.wy + b.wy + d.wy + e.wy) / 4;
      const slope = Math.abs(e.wy - a.wy) / Math.max(18, e.depth - a.depth) +
        Math.abs(b.wy - a.wy) / Math.max(18, (a.depth * 2) / cols);
      const grain = 0.5 + 0.5 * Math.sin(a.wx * 0.011 + a.wz * 0.017) * Math.sin(a.wz * 0.009 - a.wx * 0.013);
      let col = groundColour(h, slope, grain);
      col = blend(col, HAZE, clamp((a.depth - 700) / 2600, 0, 0.78));
      ctx.fillStyle = rgb(col);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(d.p.x, d.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgb(col); ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
}

function ribbon(ctx, cam, points, width, colour) {
  for (let i = points.length - 2; i >= 0; i--) {
    const [x1, y1, z1] = points[i], [x2, y2, z2] = points[i + 1];
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * width / 2, pz = (dx / len) * width / 2;
    const corners = [
      project(cam, x1 - px, y1, z1 - pz), project(cam, x1 + px, y1, z1 + pz),
      project(cam, x2 + px, y2, z2 + pz), project(cam, x2 - px, y2, z2 - pz),
    ];
    if (corners.some((p) => !p)) continue;
    ctx.fillStyle = typeof colour === 'function' ? colour(i) : colour;
    ctx.beginPath();
    corners.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.fill();
  }
}

function drawRiver(ctx, cam, t) {
  const pts = [];
  for (let z = 1400; z >= -3600; z -= 90) pts.push([riverX(z), 2.6, z]);
  ribbon(ctx, cam, pts, 82, 'rgba(232,196,140,0.85)');
  ribbon(ctx, cam, pts, 50, (i) => i % 2 ? '#2fa8a0' : '#37b8ac');
  // Sun glitter down the middle of the water.
  const sparkle = pts.map(([x, y, z], i) => [x + Math.sin(i * 2.7 + t * 1.6) * 9, y + 0.7, z]);
  ribbon(ctx, cam, sparkle, 13, 'rgba(190,245,235,0.55)');
}

function drawRunway(ctx, cam, t) {
  const r = WORLD.runway;
  const strip = [[r.x, r.y, r.zNear + 60], [r.x, r.y, r.zFar - 60]];
  ribbon(ctx, cam, strip, r.width + 16, '#8a6a4a');
  ribbon(ctx, cam, strip, r.width, '#4c423c');
  // Centreline dashes and threshold bars.
  for (let z = r.zNear - 24; z > r.zFar + 10; z -= 64) {
    ribbon(ctx, cam, [[r.x, r.y + 0.6, z], [r.x, r.y + 0.6, z - 30]], 3.4, '#f4ead2');
  }
  for (const z of [r.zNear - 8, r.zFar + 8]) {
    for (let k = -2; k <= 2; k++) {
      ribbon(ctx, cam, [[r.x + k * 8, r.y + 0.6, z], [r.x + k * 8, r.y + 0.6, z + (z > 600 ? -26 : 26)]], 4.4, '#fbf4e0');
    }
  }
  // Edge lights twinkling amber, and the windsock by the apron.
  for (let z = r.zNear; z >= r.zFar; z -= 72) {
    for (const side of [-1, 1]) {
      const p = project(cam, r.x + side * (r.width / 2 + 5), r.y + 2, z);
      if (!p || p.depth > 1900) continue;
      ctx.fillStyle = Math.sin(t * 3 + z) > 0 ? '#ffd97a' : '#e8a83e';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(2.6 * p.scale, 1.4, 6), 0, 7); ctx.fill();
    }
  }
  const sock = project(cam, 118, r.y, 735);
  if (sock && sock.depth < 1500) {
    const s = sock.scale;
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = Math.max(1.5, 0.7 * s);
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - 26 * s); ctx.stroke();
    ctx.fillStyle = '#e86a2a';
    ctx.beginPath();
    ctx.moveTo(sock.x, sock.y - 26 * s);
    ctx.lineTo(sock.x + (20 + Math.sin(t * 4) * 3) * s, sock.y - 22.5 * s);
    ctx.lineTo(sock.x, sock.y - 19 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawRanchTarget(ctx, cam, t) {
  const { x, z, y } = WORLD.ranch;
  for (const [rad, col] of [[64, '#f2e3c2'], [46, '#c93b2e'], [28, '#f2e3c2'], [13, '#c93b2e']]) {
    const pts = [];
    for (let a = 0; a <= 20; a++) {
      const th = (a / 20) * Math.PI * 2;
      pts.push([x + Math.cos(th) * rad, y + 0.8, z + Math.sin(th) * rad]);
    }
    // Filled disc via triangle fan through the projected centre.
    const c = project(cam, x, y + 0.8, z);
    if (!c) return;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(c.x, c.y);
    for (const [px, py, pz] of pts) { const p = project(cam, px, py, pz); if (p) ctx.lineTo(p.x, p.y); }
    ctx.closePath(); ctx.fill();
  }
  // Beacon of light so the drop zone reads from altitude.
  const base = project(cam, x, y, z), top = project(cam, x, y + 190, z);
  if (base && top) {
    const g = ctx.createLinearGradient(0, top.y, 0, base.y);
    g.addColorStop(0, 'rgba(255,214,110,0)');
    g.addColorStop(1, `rgba(255,214,110,${0.24 + 0.1 * Math.sin(t * 2.4)})`);
    ctx.fillStyle = g;
    const w = clamp(30 * base.scale, 4, 90);
    ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
  }
}

function drawRings(ctx, cam, f, t) {
  RINGS.forEach((ring, i) => {
    const done = i < f.ring || f.mission > 0;
    if (done && f.mission > 0) return; // threaded rings retire from the sky
    const active = f.mission === 0 && i === f.ring;
    const p = project(cam, ring.x, ring.y, ring.z);
    if (!p || p.depth > 3400) return;
    const rad = ring.radius * p.scale;
    if (rad < 3) return;
    const pulse = active ? 1 + Math.sin(t * 4) * 0.045 : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.shadowColor = active ? '#ffcf5e' : 'rgba(255,190,90,.6)';
    ctx.shadowBlur = active ? 26 : 10;
    ctx.strokeStyle = done ? 'rgba(120,220,170,0.55)' : active ? '#ffd35e' : 'rgba(255,196,96,0.75)';
    ctx.lineWidth = clamp(rad * 0.11, 2, 15);
    ctx.beginPath(); ctx.arc(0, 0, rad * pulse, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,250,230,0.9)';
    ctx.lineWidth = clamp(rad * 0.035, 1, 5);
    ctx.beginPath(); ctx.arc(0, 0, rad * pulse, 0, 7); ctx.stroke();
    // Chevron studs around the rim point the way through.
    ctx.fillStyle = active ? '#fff3cf' : 'rgba(255,230,180,.8)';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + t * (active ? 0.7 : 0.15);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rad * pulse, Math.sin(a) * rad * pulse, clamp(rad * 0.05, 1.4, 6), 0, 7);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawProp(ctx, cam, prop) {
  const p = project(cam, prop.x, prop.y, prop.z);
  if (!p || p.depth < 95 || p.depth > 1750) return;
  const s = Math.min(p.scale, 5.2) * prop.s * 0.62;
  if (s < 0.12) return;
  ctx.save(); ctx.translate(p.x, p.y);
  if (prop.kind === 'cactus') {
    ctx.strokeStyle = '#3f7a4a'; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, 3.4 * s);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -17 * s); ctx.stroke();
    ctx.lineWidth = Math.max(1.6, 2.5 * s);
    ctx.beginPath();
    ctx.moveTo(0, -10 * s); ctx.lineTo(-6 * s, -10 * s); ctx.lineTo(-6 * s, -15 * s);
    ctx.moveTo(0, -12 * s); ctx.lineTo(6 * s, -12 * s); ctx.lineTo(6 * s, -18 * s);
    ctx.stroke();
  } else if (prop.kind === 'tree') {
    ctx.strokeStyle = '#5a4030'; ctx.lineWidth = Math.max(1.6, 2.2 * s);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -11 * s); ctx.stroke();
    ctx.fillStyle = '#4d7d3c';
    for (const [ox, oy, r] of [[0, -17, 10], [-8, -12, 7], [8, -13, 7.5]]) {
      ctx.beginPath(); ctx.arc(ox * s, oy * s, r * s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(140,180,90,0.75)';
    ctx.beginPath(); ctx.arc(-3 * s, -19 * s, 6 * s, 0, 7); ctx.fill();
  } else if (prop.kind === 'rock') {
    ctx.fillStyle = '#9a5a40';
    ctx.beginPath();
    ctx.moveTo(-8 * s, 0); ctx.lineTo(-4 * s, -7 * s); ctx.lineTo(3 * s, -9 * s);
    ctx.lineTo(8 * s, -3 * s); ctx.lineTo(7 * s, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(230,170,120,0.8)';
    ctx.beginPath(); ctx.moveTo(-4 * s, -7 * s); ctx.lineTo(3 * s, -9 * s); ctx.lineTo(2 * s, -4 * s); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(110,124,66,0.9)';
    for (const [ox, r] of [[-5, 4.5], [0, 6], [5, 4.5]]) {
      ctx.beginPath(); ctx.arc(ox * s, -r * s * 0.55, r * s, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBuilding(ctx, cam, b, t) {
  const y = terrainHeight(b.x, b.z);
  const p = project(cam, b.x, y, b.z);
  if (!p || p.depth < 20 || p.depth > 2600) return;
  const s = Math.min(p.scale, 2.1), w = b.w * s, h = b.h * s;
  ctx.save(); ctx.translate(p.x, p.y);
  if (b.kind === 'windmill') {
    ctx.strokeStyle = '#6a5138'; ctx.lineWidth = Math.max(1.4, 1.1 * s);
    ctx.beginPath();
    ctx.moveTo(-7 * s, 0); ctx.lineTo(0, -h); ctx.lineTo(7 * s, 0);
    ctx.moveTo(-5 * s, -h * 0.45); ctx.lineTo(5 * s, -h * 0.45); ctx.stroke();
    ctx.save(); ctx.translate(0, -h); ctx.rotate(t * 1.4);
    ctx.strokeStyle = '#e8ddc4'; ctx.lineWidth = Math.max(1.2, 0.9 * s);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 15 * s, Math.sin(a) * 15 * s); ctx.stroke();
    }
    ctx.restore();
  } else {
    const wall = b.kind === 'barn' ? '#a83a2c' : b.kind === 'hangar' ? '#7d8a8c' : '#e6d3ae';
    const roof = b.kind === 'hangar' ? '#54686c' : '#7a4630';
    ctx.fillStyle = 'rgba(60,30,18,0.28)';
    ctx.beginPath(); ctx.ellipse(w * 0.14, 2, w * 0.62, h * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = wall; ctx.fillRect(-w / 2, -h * 0.72, w, h * 0.72);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.58, -h * 0.72); ctx.lineTo(0, -h); ctx.lineTo(w * 0.58, -h * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,224,150,0.95)'; // lit windows
    const cols = Math.max(2, Math.round(b.w / 22));
    for (let i = 0; i < cols; i++) {
      ctx.fillRect(-w / 2 + (i + 0.5) * (w / cols) - 2.6 * s, -h * 0.5, 5.2 * s, 7 * s);
    }
    if (b.kind === 'hangar') {
      ctx.fillStyle = '#3d4c4e';
      ctx.fillRect(-w * 0.34, -h * 0.62, w * 0.68, h * 0.62);
      ctx.strokeStyle = 'rgba(230,240,240,0.5)'; ctx.lineWidth = Math.max(1, s);
      for (let i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(-w * 0.34 + i * w * 0.136, -h * 0.62);
        ctx.lineTo(-w * 0.34 + i * w * 0.136, 0); ctx.stroke();
      }
    }
    if (b.kind === 'tower') {
      ctx.fillStyle = '#2e4a52'; ctx.fillRect(-w * 0.62, -h, w * 1.24, h * 0.3);
      ctx.fillStyle = 'rgba(170,230,240,0.9)'; ctx.fillRect(-w * 0.55, -h * 0.96, w * 1.1, h * 0.2);
    }
  }
  ctx.restore();
}

function drawCrate(ctx, cam, f, t) {
  if (!f.crate || f.cargo === 'aboard') return;
  const c = f.crate;
  const p = project(cam, c.x, c.y, c.z);
  if (!p) return;
  const s = clamp(p.scale, 0.25, 3.2);
  ctx.save(); ctx.translate(p.x, p.y);
  if (f.cargo === 'falling') {
    // Striped parachute canopy swaying above the crate.
    const sway = Math.sin(t * 2.2) * 4 * s;
    ctx.strokeStyle = 'rgba(70,50,35,0.85)'; ctx.lineWidth = Math.max(1, 0.8 * s);
    for (const ox of [-17, -6, 6, 17]) {
      ctx.beginPath(); ctx.moveTo(ox * s + sway, -34 * s); ctx.lineTo(0, -8 * s); ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f2e3c2' : '#c93b2e';
      ctx.beginPath();
      ctx.ellipse(sway, -34 * s, 21 * s, 11 * s, 0, Math.PI * (i / 5), Math.PI * ((i + 1) / 5));
      ctx.lineTo(sway, -34 * s); ctx.closePath(); ctx.fill();
    }
  }
  ctx.fillStyle = '#a8743c'; ctx.fillRect(-10 * s, -9 * s, 20 * s, 17 * s);
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = Math.max(1.2, 1.4 * s);
  ctx.strokeRect(-10 * s, -9 * s, 20 * s, 17 * s);
  ctx.beginPath();
  ctx.moveTo(-10 * s, -9 * s); ctx.lineTo(10 * s, 8 * s);
  ctx.moveTo(10 * s, -9 * s); ctx.lineTo(-10 * s, 8 * s); ctx.stroke();
  ctx.restore();
}

export function drawWorld(ctx, cam, f, t) {
  drawSky(ctx, cam, t);
  drawTerrain(ctx, cam);
  drawRiver(ctx, cam, t);
  drawRunway(ctx, cam, t);
  drawRanchTarget(ctx, cam, t);
  // Props and buildings sorted far-to-near so nearer ones overlap.
  const items = [];
  for (const prop of PROPS) {
    const d = Math.hypot(prop.x - cam.x, prop.z - cam.z);
    if (d < 1800) items.push({ d, prop });
  }
  for (const b of BUILDINGS) items.push({ d: Math.hypot(b.x - cam.x, b.z - cam.z), b });
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.prop ? drawProp(ctx, cam, it.prop) : drawBuilding(ctx, cam, it.b, t);
  drawRings(ctx, cam, f, t);
  drawCrate(ctx, cam, f, t);
  // Warm vignette pulls the eye to the aeroplane.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(60,20,8,0)'); v.addColorStop(1, 'rgba(60,20,8,0.30)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
