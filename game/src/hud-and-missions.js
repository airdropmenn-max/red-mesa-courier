// The heads-up display: big ALT / SPD / HDG numerals that survive a
// thumbnail, a compass tape, the current mission card, fuel and damage
// bars, and a target marker that always points the courier home.
import { MISSIONS, targetOf } from './flight-model.js';
import { clamp } from './mesa-world.js';

function card(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(26,16,12,0.86)';
  ctx.strokeStyle = 'rgba(255,211,94,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}

const headingDeg = (f) => ((f.heading * 180 / Math.PI) % 360 + 360) % 360;

function compass(ctx, f) {
  const cx = 640, y = 24, w = 352;
  card(ctx, cx - w / 2, y, w, 52);
  const hdg = headingDeg(f);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 4, y + 3, w - 8, 46, 11); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (deg - hdg > 180 ? deg - hdg - 360 : deg - hdg < -180 ? deg - hdg + 360 : deg - hdg) * 3.4;
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    ctx.fillStyle = names[deg] ? '#ffd35e' : 'rgba(246,231,200,0.75)';
    ctx.font = names[deg] ? 'bold 24px Georgia, serif' : 'bold 17px Georgia, serif';
    ctx.fillText(names[deg] ?? (deg % 30 === 0 ? String(deg / 10).padStart(2, '0') : '·'), x, y + 34);
    ctx.fillRect(x - 1, y + 40, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.moveTo(cx - 9, y); ctx.lineTo(cx + 9, y); ctx.lineTo(cx, y + 13);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillStyle='rgba(26,16,12,0.72)'; ctx.beginPath(); ctx.roundRect(cx-52,y+56,104,26,9); ctx.fill(); ctx.fillStyle='#ffe9c4'; ctx.fillText(`HDG ${String(Math.round(hdg)).padStart(3, '0')}°`, cx, y + 74);
}

function bigNumbers(ctx, f) {
  const alt = Math.max(0, Math.round(f.y * 3.28));
  const spd = Math.round(f.speed * 1.94);
  const hdg = Math.round(headingDeg(f));
  card(ctx, 24, 648, 392, 128);
  const cells = [
    ['ALT', String(alt), 'FT'], ['SPD', String(spd), 'KT'],
    ['HDG', String(hdg).padStart(3, '0') + '°', ''],
  ];
  cells.forEach(([label, value, unit], i) => {
    const x = 48 + i * 128;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd35e'; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(label, x, 684);
    ctx.fillStyle = '#fff6de'; ctx.font = 'bold 47px Georgia, serif';
    ctx.fillText(value, x, 736);
    const vw = ctx.measureText(value).width;
    ctx.fillStyle = 'rgba(246,231,200,0.8)'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(unit, x + vw + 5, 736);
  });
  // Vertical-speed needle beside the numbers.
  const vs = clamp(f.vy * 3.28, -60, 60);
  ctx.fillStyle = vs >= 0 ? '#8fe3a8' : '#ff9a7a';
  ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`${vs >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(vs))} ft/s`, 48, 764);
}

function bars(ctx, f) {
  card(ctx, 908, 648, 348, 128);
  const rows = [
    ['FUEL', f.fuel / 100, f.fuel < 22 ? '#ff5a3c' : '#ffd35e', `${Math.round(f.fuel)}%`],
    ['HULL', 1 - f.damage / 100, f.damage > 60 ? '#ff5a3c' : '#8fe3a8', `${100 - Math.round(f.damage)}%`],
    ['THROTTLE', f.throttle, '#7ec8e3', `${Math.round(f.throttle * 100)}%`],
  ];
  rows.forEach(([label, frac, colour, text], i) => {
    const y = 678 + i * 36;
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9c4';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(label, 932, y + 6);
    ctx.fillStyle = 'rgba(246,231,200,0.18)';
    ctx.beginPath(); ctx.roundRect(1042, y - 9, 132, 17, 8); ctx.fill();
    ctx.fillStyle = colour;
    if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(1042, y - 9, 132 * clamp(frac, 0, 1), 17, 8); ctx.fill(); }
    ctx.fillStyle = '#fff6de'; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(text, 1184, y + 6);
  });
}

function missionCard(ctx, f) {
  const m = MISSIONS[f.mission];
  card(ctx, 24, 24, 404, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd35e'; ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText(m.title, 46, 60);
  ctx.fillStyle = '#fff6de'; ctx.font = '19px Georgia, serif';
  const goal = f.mission === 0 ? `Thread the gold rings — ${f.ring} of 5 done` :
    f.mission === 1 ? (f.cargo === 'aboard' ? 'SPACE over the ranch drops the crate' : 'Crate falling — watch it land!') :
    'Land home gently to win the grade';
  ctx.fillText(goal, 46, 90);
  // Progress pips: rings, then crate, then wheels.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = f.mission > 0 || i < f.ring ? '#8fe3a8' : 'rgba(246,231,200,0.35)';
    ctx.beginPath(); ctx.arc(52 + i * 30, 112, 8, 0, 7); ctx.fill();
  }
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = f.mission > 1 ? '#8fe3a8' : 'rgba(246,231,200,0.6)';
  ctx.fillText('▣ CARGO', 206, 118);
  ctx.fillStyle = f.finished ? '#8fe3a8' : 'rgba(246,231,200,0.6)';
  ctx.fillText('✈ LAND', 316, 118);
}

function scoreCard(ctx, f) {
  card(ctx, 1024, 24, 232, 84);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd35e'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('SCORE', 1232, 52);
  ctx.fillStyle = '#fff6de'; ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(String(f.score), 1232, 92);
  const mm = String(Math.floor(f.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(f.time % 60)).padStart(2, '0');
  ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = 'rgba(246,231,200,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText(`${mm}:${ss}`, 1046, 52);
}

export function drawHud(ctx, f, cam, project, t) {
  missionCard(ctx, f);
  compass(ctx, f);
  scoreCard(ctx, f);
  if (f.camera === 'cockpit') {
    // The panel gauges carry the numbers; a slim pill repeats ALT/SPD big.
    card(ctx, 468, 112, 344, 44);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff6de';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(`ALT ${Math.max(0, Math.round(f.y * 3.28))} FT · SPD ${Math.round(f.speed * 1.94)} KT`, 640, 142);
  } else {
    bigNumbers(ctx, f);
    bars(ctx, f);
  }

  // Target marker with distance; an edge arrow when it leaves the frame.
  const target = targetOf(f);
  const dist = Math.round(Math.hypot(f.x - target.x, f.z - target.z));
  const p = project(cam, target.x, target.y, target.z);
  ctx.textAlign = 'center';
  if (p) {
    const mx = clamp(p.x, 110, 1170), my = clamp(p.y, 150, 585);
    ctx.strokeStyle = '#ffd35e'; ctx.lineWidth = 3;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-17, -17, 34, 34); ctx.restore();
    ctx.fillStyle = 'rgba(26,16,12,0.82)';
    ctx.beginPath(); ctx.roundRect(mx - 92, my - 66, 184, 34, 9); ctx.fill();
    ctx.fillStyle = '#ffe9c4'; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(`${target.label} · ${dist} m`, mx, my - 43);
  } else {
    const bearing = Math.atan2(target.x - f.x, -(target.z - f.z));
    let rel = bearing - f.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const ax = clamp(640 + rel * 560, 90, 1190);
    ctx.fillStyle = '#ffd35e';
    ctx.save(); ctx.translate(ax, 150); ctx.rotate(clamp(rel, -1.4, 1.4));
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(15, 12); ctx.lineTo(-15, 12);
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.font = 'bold 19px Georgia, serif'; ctx.fillStyle = '#ffe9c4';
    ctx.fillText(`${target.label} · ${dist} m`, ax, 196);
  }

  // Centre reticle, subtle.
  ctx.strokeStyle = 'rgba(255,246,222,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(640, 400, 17, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 372); ctx.lineTo(640, 388); ctx.moveTo(640, 412); ctx.lineTo(640, 428);
  ctx.moveTo(612, 400); ctx.lineTo(628, 400); ctx.moveTo(652, 400); ctx.lineTo(668, 400);
  ctx.stroke();

  if (f.stall && Math.sin(t * 9) > -0.2) {
    ctx.fillStyle = 'rgba(160,26,18,0.88)';
    ctx.beginPath(); ctx.roundRect(490, 196, 300, 52, 12); ctx.fill();
    ctx.fillStyle = '#fff6de'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('⚠ STALL — NOSE DOWN', 640, 232);
  }
  if (f.message && f.time < f.messageUntil) {
    ctx.font = 'bold 25px Georgia, serif';
    const w = Math.min(980, ctx.measureText(f.message).width + 56);
    ctx.fillStyle = 'rgba(26,16,12,0.82)';
    ctx.strokeStyle = 'rgba(255,211,94,0.6)'; ctx.lineWidth = 1.6;
    const my = f.camera === 'cockpit' ? 486 : 600;
    ctx.beginPath(); ctx.roundRect(640 - w / 2, my, w, 46, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(f.message, 640, my + 31);
  }
  if (f.camera !== 'cockpit') {
    ctx.font = '16px Georgia, serif'; ctx.fillStyle = 'rgba(255,246,222,0.78)';
    ctx.fillText('W/S pitch · A/D bank · SHIFT/CTRL throttle · SPACE drop · C cockpit · drag mouse to steer', 640, 792);
  }
}

export function drawTitle(ctx, f, t) {
  ctx.fillStyle = 'rgba(24,12,8,0.44)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(26,16,12,0.82)';
  ctx.strokeStyle = 'rgba(255,211,94,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(290, 168, 700, 430, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd35e'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('✦  CANYON AIR MAIL  ✦', 640, 228);
  ctx.fillStyle = '#fff6de'; ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('RED MESA', 640, 308);
  ctx.fillText('COURIER', 640, 386);
  ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Thread 5 rings · drop the ranch cargo · grease the landing', 640, 438);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = 'rgba(246,231,200,0.88)';
  ctx.fillText('W/S pitch · A/D bank · SHIFT/CTRL throttle · SPACE drop cargo', 640, 480);
  ctx.fillText('C cockpit · mouse drag steers · wheel = throttle · R restart', 640, 510);
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,211,94,${pulse})`;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('— PRESS ENTER OR CLICK TO FLY —', 640, 566);
}

export function drawFinish(ctx, f) {
  ctx.fillStyle = 'rgba(24,12,8,0.5)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(26,16,12,0.88)';
  ctx.strokeStyle = 'rgba(255,211,94,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(340, 170, 600, 440, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd35e'; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('✦  DELIVERY COMPLETE  ✦', 640, 232);
  ctx.fillStyle = '#fff6de'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(`GRADE ${f.grade}`, 640, 312);
  ctx.font = '23px Georgia, serif'; ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`Rings ${f.ringScore}/500 · Cargo drop ${f.dropScore}/100 · Landing ${f.landingScore}/100`, 640, 372);
  ctx.fillText(`Final score ${f.score} · time ${Math.floor(f.time / 60)}:${String(Math.floor(f.time % 60)).padStart(2, '0')} · prangs ${f.crashed}`, 640, 412);
  ctx.fillText(f.fuel > 25 ? 'Fuel to spare — the ranch sends its thanks.' : 'Home on fumes, exactly as a courier should.', 640, 452);
  ctx.fillStyle = '#ffd35e'; ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('PRESS R TO FLY THE ROUTE AGAIN', 640, 540);
}
