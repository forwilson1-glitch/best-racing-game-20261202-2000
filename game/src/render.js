// The world painter: grass with mowing stripes and trees, the asphalt ribbon
// with kerbs and centre dashes, glowing boost strips, the chequered start
// line, skid marks, speed lines and the four cars, each told apart by colour
// and silhouette. A camera follows the player; the HUD is drawn elsewhere.

import { PALETTE, TRACK, WORLD } from './config.js';
import { pointAt } from './track.js';

const SKIDS = [];
const TREES = [];
const ROCKS = [];

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Scatter trees and rocks once, keeping them off the road. */
export function buildScenery(track) {
  TREES.length = 0;
  ROCKS.length = 0;
  const rand = seededRandom(20261202);
  for (let i = 0; i < 90; i += 1) {
    const x = 60 + rand() * (WORLD.width - 120);
    const y = 60 + rand() * (WORLD.height - 120);
    let near = null;
    let best = Infinity;
    for (let k = 0; k < track.count; k += 24) {
      const p = track.points[k];
      const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
      if (d < best) { best = d; near = k; }
    }
    if (best < (TRACK.halfWidth + 60) * (TRACK.halfWidth + 60)) continue;
    if (rand() < 0.8) TREES.push({ x, y, r: 16 + rand() * 18, shade: rand() });
    else ROCKS.push({ x, y, r: 8 + rand() * 10 });
  }
}

export function addSkid(x, y, angle) {
  SKIDS.push({ x, y, angle, life: 1 });
  if (SKIDS.length > 240) SKIDS.splice(0, SKIDS.length - 240);
}

function drawTrackPath(ctx, track, width, stroke) {
  ctx.beginPath();
  const pts = track.points;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawKerbs(ctx, track) {
  const step = Math.floor(track.count / 90);
  for (let i = 0; i < track.count; i += step) {
    const p = track.points[i];
    const angle = track.angles[i];
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    for (const side of [-1, 1]) {
      const cx = p[0] + nx * side * (TRACK.halfWidth - 2);
      const cy = p[1] + ny * side * (TRACK.halfWidth - 2);
      ctx.fillStyle = (Math.floor(i / step) % 2 === 0) ? PALETTE.kerbRed : PALETTE.kerbWhite;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillRect(-14, -7, 28, 14);
      ctx.restore();
    }
  }
}

function drawBoostPads(ctx, track) {
  for (const frac of TRACK.boosts) {
    const p = pointAt(track, frac * track.totalLength);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = PALETTE.boostGlow;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-10, -TRACK.halfWidth + 6, 20, TRACK.width - 12);
    ctx.fillStyle = PALETTE.boost;
    ctx.globalAlpha = 1;
    ctx.fillRect(-4, -TRACK.halfWidth + 6, 8, TRACK.width - 12);
    ctx.restore();
  }
}

function drawStartLine(ctx, track) {
  const p = pointAt(track, 0);
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const cell = 15;
  for (let row = -2; row < 2; row += 1) {
    for (let col = -5; col < 5; col += 1) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#f5f1e6';
      ctx.fillRect(row * cell, col * cell, cell, cell);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.translate(p.x + nx * (TRACK.halfWidth + 46), p.y + ny * (TRACK.halfWidth + 46));
  ctx.rotate(p.angle + Math.PI / 2);
  ctx.fillText('START / FINISH', 0, 0);
  ctx.restore();
}

function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  if (car.wobble > 0) ctx.translate((Math.random() - 0.5) * 3 * car.wobble, (Math.random() - 0.5) * 3 * car.wobble);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 26, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a long nose, a cabin, a rear wing — the silhouette that tells
  // one car from another at a glance.
  ctx.fillStyle = car.driver.dark;
  ctx.fillRect(-24, -13, 48, 26);
  ctx.fillStyle = car.driver.color;
  ctx.beginPath();
  ctx.roundRect(-22, -11, 44, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#1b2430';
  ctx.beginPath();
  ctx.roundRect(-6, -9, 16, 18, 5);
  ctx.fill();
  ctx.fillStyle = car.driver.color;
  ctx.fillRect(-24, -12, 5, 24);
  ctx.fillStyle = '#10151d';
  ctx.fillRect(14, -11, 5, 5);
  ctx.fillRect(14, 6, 5, 5);
  ctx.fillRect(-23, -11, 4, 5);
  ctx.fillRect(-23, 6, 4, 5);
  // Headlights and the driver's number on the roof.
  ctx.fillStyle = '#fff8c9';
  ctx.fillRect(21, -9, 3, 4);
  ctx.fillRect(21, 5, 3, 4);
  ctx.fillStyle = '#10151d';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(car.driver.short.slice(0, 1), -1, 0);
  if (isPlayer) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-26, -15, 52, 30, 9);
    ctx.stroke();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let camera = { x: 0, y: 0, zoom: 0.85 };
  let cameraSnapped = false;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    /** Paint one frame: world first, then the caller draws the HUD on top. */
    drawWorld(track, cars, player, dt) {
      const w = canvas.width;
      const h = canvas.height;
      const scale = Math.min(w / 1280, h / 800);
      camera.zoom += (0.82 - camera.zoom) * 0.02;
      // Snap straight onto the player on the first frame: screenshot scenes
      // paint only twice, so a slow lerp from the origin would leave the
      // player at the edge of the frame.
      if (!cameraSnapped) {
        camera.x = player.x;
        camera.y = player.y;
        camera.zoom = 0.82;
        cameraSnapped = true;
      }
      camera.x += (player.x - camera.x) * 0.12;
      camera.y += (player.y - camera.y) * 0.12;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.grassDark;
      ctx.fillRect(0, 0, w, h);
      ctx.setTransform(scale * camera.zoom, 0, 0, scale * camera.zoom, w / 2 - camera.x * scale * camera.zoom, h / 2 - camera.y * scale * camera.zoom);

      // Mown stripes across the grass.
      ctx.fillStyle = PALETTE.grassLight;
      for (let y = 0; y < WORLD.height; y += 160) ctx.fillRect(0, y, WORLD.width, 80);
      ctx.strokeStyle = PALETTE.grassEdge;
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, WORLD.width - 40, WORLD.height - 40);

      for (const rock of ROCKS) {
        ctx.fillStyle = PALETTE.rock;
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const tree of TREES) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(tree.x + 6, tree.y + 8, tree.r, tree.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tree.shade > 0.5 ? PALETTE.treeLight : PALETTE.tree;
        ctx.beginPath();
        ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // The road: wide dark edge, asphalt, kerbs, centre dashes, boost pads.
      drawTrackPath(ctx, track, TRACK.width + 16, PALETTE.asphaltEdge);
      drawTrackPath(ctx, track, TRACK.width, PALETTE.asphalt);
      drawKerbs(ctx, track);
      ctx.setLineDash([34, 44]);
      drawTrackPath(ctx, track, 5, PALETTE.line);
      ctx.setLineDash([]);
      drawBoostPads(ctx, track);
      drawStartLine(ctx, track);

      // Skid marks fade out behind the cars.
      for (let i = SKIDS.length - 1; i >= 0; i -= 1) {
        const s = SKIDS[i];
        s.life -= dt * 0.25;
        if (s.life <= 0) { SKIDS.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = s.life * 0.55;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.fillStyle = '#141414';
        ctx.fillRect(-16, -11, 32, 4);
        ctx.fillRect(-16, 7, 32, 4);
        ctx.restore();
      }

      // Cars, slowest first so the leader paints on top.
      const ordered = [...cars].sort((a, b) => a.totalProgress - b.totalProgress);
      for (const car of ordered) drawCar(ctx, car, car === player);

      // Speed lines when the player is flat out.
      if (Math.abs(player.speed) > 480) {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const r = 160 + Math.random() * 200;
          const x = player.x + Math.cos(a) * r;
          const y = player.y + Math.sin(a) * r;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - Math.cos(player.angle) * 40, y - Math.sin(player.angle) * 40);
          ctx.stroke();
        }
      }
    },
    get context() { return ctx; },
    get canvas() { return canvas; },
  };
}
