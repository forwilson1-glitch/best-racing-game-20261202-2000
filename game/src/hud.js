// The HUD: a top bar with lap, position, speed and time, a minimap, the
// start lights, and the title / pause / results screens. Everything sits
// off the road — the track stays visible underneath.

import { PALETTE, FONT, FONT_DISPLAY, TOTAL_LAPS, TRACK } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FINISH = 'finish';

export function formatTime(seconds) {
  if (!seconds || !Number.isFinite(seconds)) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,21,29,0.82)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function standings(cars) {
  return [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
}

export function drawHUD(ctx, canvas, state) {
  const { cars, player, track, raceTime, screen, countdown } = state;
  const w = canvas.width;
  const h = canvas.height;
  const scale = Math.min(w / 1280, h / 800);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const W = 1280;
  const H = 800;
  const order = standings(cars);
  const position = order.indexOf(player) + 1;
  const kmh = Math.round(Math.abs(player.speed) * 0.42);

  // ---- Top bar ----
  panel(ctx, 16, 14, 560, 64);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LAP', 34, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT_DISPLAY}`;
  ctx.fillText(`${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 34, 66);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('POSITION', 150, 34);
  ctx.fillStyle = position === 1 ? PALETTE.accent : PALETTE.text;
  ctx.font = `700 30px ${FONT_DISPLAY}`;
  ctx.fillText(`${position}${position === 1 ? 'st' : position === 2 ? 'nd' : position === 3 ? 'rd' : 'th'}`, 150, 66);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('TIME', 280, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(formatTime(raceTime), 280, 64);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('BEST LAP', 420, 34);
  ctx.fillStyle = PALETTE.ok;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(formatTime(player.bestLap), 420, 63);

  // ---- Speed readout, bottom right ----
  panel(ctx, W - 236, H - 96, 220, 80);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('SPEED', W - 34, H - 66);
  ctx.fillStyle = player.boosting ? PALETTE.boost : PALETTE.text;
  ctx.font = `700 44px ${FONT_DISPLAY}`;
  ctx.fontVariantNumeric = 'tabular-nums';
  ctx.fillText(String(kmh), W - 92, H - 26);
  ctx.font = `600 14px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('km/h', W - 34, H - 30);
  if (player.boosting) {
    ctx.fillStyle = PALETTE.boost;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('BOOST!', W - 126, H - 104);
  }
  if (player.offTrack) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('OFF TRACK — SLOW!', W - 126, H - 104);
  }

  // ---- Standings, left edge ----
  panel(ctx, 16, 96, 168, 30 + order.length * 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STANDINGS', 30, 118);
  order.forEach((car, i) => {
    const y = 140 + i * 26;
    ctx.fillStyle = car.driver.color;
    ctx.beginPath();
    ctx.arc(30, y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car === player ? PALETTE.text : PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`${i + 1}. ${car.driver.name}`, 44, y);
  });

  // ---- Minimap, bottom left ----
  const mapW = 190;
  const mapH = 126;
  const mx = 16;
  const my = H - 16 - mapH;
  panel(ctx, mx, my, mapW, mapH);
  const sx = mapW / 2400;
  const sy = mapH / 1600;
  ctx.save();
  ctx.translate(mx, my);
  ctx.beginPath();
  ctx.moveTo(track.points[0][0] * sx, track.points[0][1] * sy);
  for (const p of track.points) ctx.lineTo(p[0] * sx, p[1] * sy);
  ctx.closePath();
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 5;
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.driver.color;
    ctx.beginPath();
    ctx.arc(car.x * sx, car.y * sy, car === player ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (car === player) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();

  // ---- Start lights ----
  if (screen === SCREEN_COUNTDOWN) {
    const lit = countdown < 0.6 ? 3 : countdown < 1.2 ? 2 : countdown < 1.8 ? 1 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 190, 150, 380, 130);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < lit ? '#ff3b30' : '#3a3f46';
      ctx.beginPath();
      ctx.arc(W / 2 - 110 + i * 110, 200, 34, 0, Math.PI * 2);
      ctx.fill();
      if (i < lit) {
        ctx.fillStyle = 'rgba(255,59,48,0.35)';
        ctx.beginPath();
        ctx.arc(W / 2 - 110 + i * 110, 200, 44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(lit === 3 ? 'GO!' : 'GET READY…', W / 2, 262);
  }

  // ---- Title screen ----
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('A U R O R A   R I D G E', W / 2, 218);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 76px ${FONT_DISPLAY}`;
    ctx.fillText('GRAND PRIX', W / 2, 300);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText('3 laps · 4 drivers · one ridge road — brake late, drift the hairpin,', W / 2, 344);
    ctx.fillText('ride the glowing boost strips and beat Mara, Kenji and Lena home.', W / 2, 372);
    panel(ctx, W / 2 - 250, 410, 500, 118);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText('↑ / W  accelerate      ↓ / S  brake & reverse', W / 2, 448);
    ctx.fillText('← → / A D  steer      SPACE  drift', W / 2, 478);
    ctx.fillText('Mouse: hold to drive, steer by pointer · P  pause', W / 2, 508);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('Press ENTER or click to race', W / 2, 590);
  }

  // ---- Pause ----
  if (screen === SCREEN_PAUSED) {
    ctx.fillStyle = 'rgba(10,14,20,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 54px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, 380);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 19px ${FONT}`;
    ctx.fillText('Press P or Enter to keep racing', W / 2, 420);
  }

  // ---- Results ----
  if (screen === SCREEN_FINISH) {
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 300, 170, 600, 380);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('RACE COMPLETE', W / 2, 214);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 52px ${FONT_DISPLAY}`;
    ctx.fillText(position === 1 ? 'YOU WIN!' : `P${position} — ${order[0].driver.name} WINS`, W / 2, 282);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText(`Your time ${formatTime(player.finishTime)}   ·   Best lap ${formatTime(player.bestLap)}`, W / 2, 322);
    order.forEach((car, i) => {
      const y = 366 + i * 32;
      ctx.fillStyle = car.driver.color;
      ctx.beginPath();
      ctx.arc(W / 2 - 210, y - 5, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = car === player ? PALETTE.text : PALETTE.muted;
      ctx.font = `600 18px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}. ${car.driver.name}`, W / 2 - 190, y);
      ctx.textAlign = 'right';
      ctx.fillText(car.finished ? formatTime(car.finishTime) : `Lap ${Math.min(car.lap, TOTAL_LAPS)}`, W / 2 + 220, y);
    });
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Press ENTER to race again', W / 2, 522);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
