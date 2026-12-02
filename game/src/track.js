// The track: a closed Catmull-Rom spline through the control points, sampled
// into a dense polyline once. Everything else (progress, off-track checks,
// boost pads, the start line, the minimap) reads off those samples.

import { TRACK } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Build the sampled centreline: points, per-sample angle, cumulative length. */
export function buildTrack() {
  const pts = TRACK.points;
  const n = pts.length;
  const samples = [];
  const perSeg = Math.max(8, Math.floor(TRACK.samples / n));
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let k = 0; k < perSeg; k += 1) {
      samples.push(catmullRom(p0, p1, p2, p3, k / perSeg));
    }
  }
  const count = samples.length;
  const angles = new Float64Array(count);
  const cum = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % count];
    angles[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const totalLength = cum[count];
  return { points: samples, angles, cum, count, totalLength };
}

/** Point + tangent at a distance along the track (wraps around the loop). */
export function pointAt(track, distance) {
  let d = ((distance % track.totalLength) + track.totalLength) % track.totalLength;
  let lo = 0;
  let hi = track.count;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const i = lo % track.count;
  const segLen = track.cum[i + 1] - track.cum[i] || 1;
  const t = (d - track.cum[i]) / segLen;
  const a = track.points[i];
  const b = track.points[(i + 1) % track.count];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: track.angles[i], index: i };
}

/**
 * Nearest sample to (x, y), searched in a window around `hint` so it stays
 * cheap and never jumps to the far side of the loop. Returns the sample
 * index, the distance along the track and the lateral offset from the line.
 */
export function nearestOnTrack(track, x, y, hint) {
  const window = 90;
  let best = hint;
  let bestDist = Infinity;
  for (let k = -window; k <= window; k += 1) {
    const i = ((hint + k) % track.count + track.count) % track.count;
    const p = track.points[i];
    const dx = p[0] - x;
    const dy = p[1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  const p = track.points[best];
  const angle = track.angles[best];
  const lateral = (x - p[0]) * -Math.sin(angle) + (y - p[1]) * Math.cos(angle);
  return { index: best, distance: track.cum[best], lateral, radial: Math.sqrt(bestDist) };
}

/** True when the car is on the asphalt (inside the road's half width). */
export function isOnTrack(track, x, y, hint) {
  const near = nearestOnTrack(track, x, y, hint);
  return { ...near, onTrack: Math.abs(near.lateral) <= TRACK.halfWidth };
}

/** True when the car is crossing one of the glowing boost strips. */
export function boostAt(track, distance, lateral) {
  if (Math.abs(lateral) > TRACK.halfWidth) return false;
  const frac = ((distance % track.totalLength) + track.totalLength) % track.totalLength / track.totalLength;
  for (const b of TRACK.boosts) {
    const diff = Math.abs(frac - b);
    if (Math.min(diff, 1 - diff) < 0.006) return true;
  }
  return false;
}

/** Curvature ahead: how sharply the road bends over the next stretch. */
export function curvatureAhead(track, index, lookAhead) {
  const a0 = track.angles[index];
  const a1 = track.angles[(index + lookAhead) % track.count];
  let diff = a1 - a0;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return diff;
}

/**
 * Where a grid slot starts: staggered behind the line, alternating sides,
 * so the field lines up two abreast instead of nose to tail.
 */
export function gridPose(track, slot) {
  const back = 60 + slot * 55;
  const side = slot % 2 === 0 ? -34 : 34;
  const start = track.points[0];
  const angle = track.angles[0];
  return {
    x: start[0] - Math.cos(angle) * back - Math.sin(angle) * side,
    y: start[1] - Math.sin(angle) * back + Math.cos(angle) * side,
    angle,
  };
}
