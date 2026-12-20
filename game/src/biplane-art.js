// The aeroplane herself: a scarlet mail biplane drawn big in three-quarter
// chase view, banking with the turn, prop a blurred disc, contrails curling
// off both wingtips — and the lit cockpit you can swap to with C.
import { clamp } from './mesa-world.js';

const RED = '#c22f24', RED_D = '#8e1f18', CREAM = '#f6e7c8', WOOD = '#7a4a28';

function wing(ctx, x1, y1, x2, y2, chord, colour) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const nx = (-dy / len) * chord / 2, ny = (dx / len) * chord / 2;
  const g = ctx.createLinearGradient(x1, y1 - chord, x1, y1 + chord);
  g.addColorStop(0, '#e84a38'); g.addColorStop(0.55, colour); g.addColorStop(1, RED_D);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x1 + nx, y1 + ny);
  ctx.quadraticCurveTo((x1 + x2) / 2 + nx * 1.12, (y1 + y2) / 2 + ny * 1.12, x2 + nx, y2 + ny);
  ctx.quadraticCurveTo(x2 + dx / len * 16, y2 + dy / len * 16, x2 - nx, y2 - ny);
  ctx.quadraticCurveTo((x1 + x2) / 2 - nx, (y1 + y2) / 2 - ny, x1 - nx, y1 - ny);
  ctx.quadraticCurveTo(x1 - dx / len * 16, y1 - dy / len * 16, x1 + nx, y1 + ny);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,16,12,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  // Rib stitching and cream tips with a courier roundel.
  ctx.strokeStyle = 'rgba(255,220,190,0.28)'; ctx.lineWidth = 1.4;
  for (let i = 1; i < 9; i++) {
    const t = i / 9, px = x1 + dx * t, py = y1 + dy * t;
    ctx.beginPath(); ctx.moveTo(px + nx * 0.92, py + ny * 0.92);
    ctx.lineTo(px - nx * 0.92, py - ny * 0.92); ctx.stroke();
  }
  for (const t of [0.06, 0.94]) {
    const px = x1 + dx * t, py = y1 + dy * t;
    ctx.fillStyle = CREAM;
    ctx.beginPath(); ctx.arc(px, py, chord * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e6fb8';
    ctx.beginPath(); ctx.arc(px, py, chord * 0.19, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd35e';
    ctx.beginPath(); ctx.arc(px, py, chord * 0.09, 0, 7); ctx.fill();
  }
}

function propBlur(ctx, x, y, r, t, throttle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.32);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
  g.addColorStop(0, 'rgba(60,40,28,0.10)');
  g.addColorStop(0.78, 'rgba(70,48,32,0.34)');
  g.addColorStop(0.96, 'rgba(50,34,24,0.58)');
  g.addColorStop(1, 'rgba(50,34,24,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.34, r, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(246,231,200,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.34, r, 0, -0.6, 1.1); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.34, r, 0, Math.PI - 0.6, Math.PI + 1.1); ctx.stroke();
  ctx.strokeStyle = 'rgba(46,30,20,0.5)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const a = t * (9 + throttle * 26);
  for (const off of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + off) * r * 0.3, Math.sin(a + off) * r * 0.92);
    ctx.lineTo(Math.cos(a + off + 0.5) * r * 0.3, Math.sin(a + off + 0.5) * r * 0.92);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath(); ctx.ellipse(x, y, 13, 16, 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd35e';
  ctx.beginPath(); ctx.ellipse(x - 3, y - 4, 5, 7, 0.3, 0, 7); ctx.fill();
}

export function drawBiplane(ctx, f, t) {
  const bob = Math.sin(t * 2.1) * 5;
  ctx.save();
  ctx.translate(640, 492 + bob);
  ctx.rotate(-f.roll * 0.82 + Math.sin(t * 1.7) * 0.012);
  const lift = clamp(f.pitch, -0.5, 0.5) * -46;
  ctx.translate(0, lift);

  // Contrails: twin ribbons of vapour curling off the wingtips.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 44; i++) {
      const k = i / 44;
      const px = side * (258 + k * 140) + Math.sin(t * 3 + i * 0.45) * 6 * k;
      const py = -128 + k * 200 + Math.cos(t * 2.4 + i * 0.36) * 5 * k;
      ctx.fillStyle = `rgba(255,250,240,${0.17 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(px, py, 4 + k * 19, 0, 7); ctx.fill();
    }
  }

  // Tail feathers first, furthest from the eye.
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(-196, 58); ctx.quadraticCurveTo(-262, 6, -252, -38);
  ctx.quadraticCurveTo(-216, -22, -186, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-252, -38); ctx.quadraticCurveTo(-232, -30, -220, -6);
  ctx.quadraticCurveTo(-240, -8, -252, -38); ctx.fill();
  wing(ctx, -286, 44, -128, 84, 34, RED);

  // Lower wing, then the fuselage sweeping up to the nose.
  wing(ctx, -238, 26, 196, -34, 46, RED);
  const body = ctx.createLinearGradient(-200, 90, 230, -90);
  body.addColorStop(0, RED_D); body.addColorStop(0.45, '#d63a2a');
  body.addColorStop(0.8, '#e8503c'); body.addColorStop(1, '#b52a20');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-212, 66);
  ctx.quadraticCurveTo(-120, 26, -30, 6);
  ctx.quadraticCurveTo(90, -22, 196, -52);
  ctx.quadraticCurveTo(238, -62, 240, -38);
  ctx.quadraticCurveTo(236, -8, 168, 8);
  ctx.quadraticCurveTo(40, 42, -90, 66);
  ctx.quadraticCurveTo(-176, 84, -212, 66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,16,12,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // Cream cheatline and the courier's winged-envelope badge.
  ctx.strokeStyle = CREAM; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-196, 52); ctx.quadraticCurveTo(0, 8, 196, -34); ctx.stroke();
  ctx.save(); ctx.translate(-96, 30); ctx.rotate(-0.16);
  ctx.fillStyle = CREAM; ctx.fillRect(-26, -15, 52, 30);
  ctx.strokeStyle = '#b52a20'; ctx.lineWidth = 3; ctx.strokeRect(-26, -15, 52, 30);
  ctx.beginPath(); ctx.moveTo(-26, -15); ctx.lineTo(0, 4); ctx.lineTo(26, -15); ctx.stroke();
  ctx.restore();
  // Exhaust stubs breathing faint puffs.
  for (let i = 0; i < 5; i++) {
    const k = ((t * 1.8 + i / 5) % 1);
    ctx.fillStyle = `rgba(240,235,228,${0.3 * (1 - k)})`;
    ctx.beginPath(); ctx.arc(196 - k * 90, 16 + k * 34, 5 + k * 15, 0, 7); ctx.fill();
  }

  // Open cockpit: leather coaming, the pilot, her streaming scarf.
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.ellipse(38, -34, 52, 19, -0.14, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c1c12';
  ctx.beginPath(); ctx.ellipse(38, -36, 44, 15, -0.14, 0, 7); ctx.fill();
  const scarf = Math.sin(t * 9) * 6;
  ctx.strokeStyle = '#ffd35e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(32, -56);
  ctx.quadraticCurveTo(-4, -64 + scarf, -42, -50 + scarf * 1.5); ctx.stroke();
  ctx.fillStyle = '#3f6a5e'; // shoulders / flying jacket
  ctx.beginPath(); ctx.ellipse(30, -44, 23, 16, -0.1, 0, 7); ctx.fill();
  ctx.fillStyle = '#eeb98f'; // face in profile, looking ahead
  ctx.beginPath(); ctx.arc(48, -72, 19, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3a20'; // leather helmet cap, face left in the sun
  ctx.beginPath(); ctx.ellipse(44, -84, 19, 12, -0.15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(26, -86, 9, 20);
  ctx.fillStyle = '#c98a5e'; // nose and cheek catch the sun
  ctx.beginPath(); ctx.arc(64, -68, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2c1c12'; ctx.lineWidth = 4; // goggles
  ctx.beginPath(); ctx.moveTo(32, -76); ctx.lineTo(64, -74); ctx.stroke();
  ctx.fillStyle = '#bfe6f2';
  ctx.beginPath(); ctx.ellipse(59, -74, 7.5, 6, 0, 0, 7); ctx.fill();

  // Upper wing on its cabane, struts and rigging wires between the planes.
  ctx.strokeStyle = WOOD; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[-150, 8, -168, -96], [-118, 2, -128, -102],
    [92, -30, 76, -128], [126, -36, 118, -134], [10, -34, -6, -116], [52, -40, 42, -122]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40,26,18,0.55)'; ctx.lineWidth = 1.6;
  for (const [x1, y1, x2, y2] of [[-168, -96, -118, 2], [-150, 8, -128, -102],
    [76, -128, 126, -36], [92, -30, 118, -134]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  wing(ctx, -292, -104, 268, -158, 56, RED);

  // Fixed landing gear with spatted wheels, ready for the strip.
  ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(66, 26); ctx.lineTo(52, 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(118, 14); ctx.lineTo(112, 92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(52, 96); ctx.lineTo(112, 92); ctx.stroke();
  for (const [wx, wy] of [[50, 104], [114, 100]]) {
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.ellipse(wx, wy - 8, 17, 26, 0.1, 0, 7); ctx.fill();
    ctx.fillStyle = '#241a14';
    ctx.beginPath(); ctx.ellipse(wx, wy + 8, 15, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.beginPath(); ctx.arc(wx, wy + 8, 6, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-196, 72); ctx.lineTo(-206, 100); ctx.stroke();
  ctx.fillStyle = '#241a14';
  ctx.beginPath(); ctx.arc(-208, 104, 9, 0, 7); ctx.fill();

  // Polished cowling ring where the fuselage meets the prop disc.
  ctx.fillStyle = '#e8ddc4';
  ctx.beginPath(); ctx.ellipse(232, -44, 17, 34, 0.28, 0, 7); ctx.fill();
  ctx.fillStyle = RED_D;
  ctx.beginPath(); ctx.ellipse(236, -44, 11, 26, 0.28, 0, 7); ctx.fill();
  propBlur(ctx, 252, -44, 118, t, f.throttle);
  ctx.restore();
}

// --- Cockpit: windscreen, nose and a panel of lit brass-rimmed gauges. ---
function gauge(ctx, x, y, r, label, frac, text) {
  ctx.fillStyle = '#2a1d13';
  ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 7); ctx.stroke();
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 4, x, y, r);
  face.addColorStop(0, '#fff6de'); face.addColorStop(1, '#e8d3a4');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = '#c22f24'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * r * 0.78, y + Math.sin(na) * r * 0.78); ctx.stroke();
  ctx.fillStyle = '#2a1d13';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  ctx.font = `bold ${Math.max(13, r * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.fillStyle = '#4a3423';
  ctx.fillText(label, x, y + r * 0.62);
  ctx.font = `bold ${Math.max(15, r * 0.42)}px Georgia, serif`;
  ctx.fillStyle = '#8e1f18';
  ctx.fillText(text, x, y - r * 0.3);
}

export function drawCockpit(ctx, f, t) {
  // Nose and prop ahead, upper wing shading the top of the windscreen.
  ctx.save();
  ctx.translate(640, 880); ctx.rotate(-f.roll * 0.35);
  const nose = ctx.createLinearGradient(0, -460, 0, 0);
  nose.addColorStop(0, '#e8503c'); nose.addColorStop(1, RED_D);
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(-128, 30); ctx.quadraticCurveTo(-92, -320, -36, -448);
  ctx.lineTo(36, -448); ctx.quadraticCurveTo(92, -320, 128, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = CREAM; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, -448); ctx.lineTo(0, -80); ctx.stroke();
  propBlur(ctx, 0, -462, 168, t, f.throttle);
  ctx.restore();

  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(60, 8); ctx.quadraticCurveTo(640, -34, 1220, 8);
  ctx.lineTo(1220, 36); ctx.quadraticCurveTo(640, -4, 60, 36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,190,0.3)';
  ctx.fillRect(60, 31, 1160, 4);

  // Windscreen frame and ring sight.
  ctx.strokeStyle = 'rgba(42,29,19,0.9)'; ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(150, 800); ctx.quadraticCurveTo(210, 300, 430, 168);
  ctx.lineTo(850, 168); ctx.quadraticCurveTo(1070, 300, 1130, 800);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,78,0.95)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 330, 44, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 272); ctx.lineTo(640, 306); ctx.moveTo(640, 354); ctx.lineTo(640, 388);
  ctx.moveTo(582, 330); ctx.lineTo(616, 330); ctx.moveTo(664, 330); ctx.lineTo(698, 330);
  ctx.stroke();

  // Instrument panel: dark leather, warm lamp glow, six lit gauges.
  const panel = ctx.createLinearGradient(0, 540, 0, 800);
  panel.addColorStop(0, '#4a3220'); panel.addColorStop(0.12, '#38261a'); panel.addColorStop(1, '#211610');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(90, 800); ctx.quadraticCurveTo(120, 566, 400, 540);
  ctx.lineTo(880, 540); ctx.quadraticCurveTo(1160, 566, 1190, 800);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 3; ctx.stroke();
  const glow = ctx.createRadialGradient(640, 640, 60, 640, 640, 560);
  glow.addColorStop(0, 'rgba(255,196,96,0.20)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow; ctx.fillRect(90, 530, 1100, 270);

  const alt = Math.max(0, Math.round(f.y * 3.28));
  const spd = Math.round(f.speed * 1.94);
  const hdg = Math.round(((f.heading * 180 / Math.PI) % 360 + 360) % 360);
  gauge(ctx, 330, 652, 72, 'ALT FT', alt / 2400, String(alt));
  gauge(ctx, 510, 640, 78, 'SPEED KT', spd / 230, String(spd));
  // Artificial horizon in the middle, leaning with the bank.
  ctx.save();
  ctx.beginPath(); ctx.arc(690, 640, 78, 0, 7); ctx.clip();
  ctx.translate(690, 640); ctx.rotate(-f.roll * 0.8);
  ctx.fillStyle = '#5f9fd8'; ctx.fillRect(-110, -110 - f.pitch * 90, 220, 110);
  ctx.fillStyle = '#a85f38'; ctx.fillRect(-110, -f.pitch * 90, 220, 110);
  ctx.fillStyle = '#fff6de'; ctx.fillRect(-110, -2 - f.pitch * 90, 220, 4);
  ctx.restore();
  ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(690, 640, 80, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd35e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(648, 640); ctx.lineTo(678, 640);
  ctx.moveTo(702, 640); ctx.lineTo(732, 640); ctx.stroke();
  gauge(ctx, 872, 652, 72, 'HDG °', hdg / 360, String(hdg).padStart(3, '0'));
  gauge(ctx, 330, 758, 38, 'FUEL', f.fuel / 100, `${Math.round(f.fuel)}%`);
  gauge(ctx, 950, 758, 38, 'RPM', f.throttle, `${Math.round(f.throttle * 100)}%`);
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c98a';
  ctx.fillText('· RED MESA COURIER ·', 640, 764);
}
