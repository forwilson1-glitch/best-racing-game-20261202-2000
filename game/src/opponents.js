// The AI drivers: each one chases a point ahead on the centreline, in its own
// lane, braking for the bend it can see coming. Styles differ — Mara dives
// late and hard, Kenji carries corner speed, Lena launches off the line —
// and a gentle rubber band keeps the field close for a whole race.

import { TRACK } from './config.js';
import { pointAt, curvatureAhead } from './track.js';

function angleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/** One AI decision: throttle, brake, steer and drift for this step. */
export function driveAI(car, track, leaderProgress, raceTime) {
  const driver = car.driver;
  const look = 130 + Math.abs(car.speed) * 0.45;
  const ahead = pointAt(track, car.progress + look);
  const bend = curvatureAhead(track, car.trackIndex, Math.floor(look / (track.totalLength / track.count)));
  const bendAhead = curvatureAhead(track, car.trackIndex, Math.floor((look + 260) / (track.totalLength / track.count)));

  // Aim at the racing line: centreline shifted into the driver's own lane,
  // cutting toward the inside of the bend ahead.
  const laneShift = driver.lane - Math.sign(bendAhead || bend) * Math.min(30, Math.abs(bendAhead) * 90);
  const aimX = ahead.x - Math.sin(ahead.angle) * laneShift;
  const aimY = ahead.y + Math.cos(ahead.angle) * laneShift;
  const wantAngle = Math.atan2(aimY - car.y, aimX - car.x);
  const turn = angleDiff(wantAngle, car.angle);
  const steer = Math.max(-1, Math.min(1, turn * 2.4));

  // Corner speed: slow for the bend ahead, faster on the straight. Aggressive
  // drivers brake later and carry more speed through the turn.
  const corner = Math.abs(bend) + Math.abs(bendAhead) * 0.6;
  let cornerSpeed = 560 - Math.min(300, corner * 900);
  cornerSpeed *= 0.88 + driver.aggression * 0.16;
  // Rubber band: a car far behind the leader gets a little extra pace, a car
  // far ahead loses a little, so the field stays close for a whole race.
  // Capped tighter than the raw gap so a spin never gifts a free win.
  const gap = leaderProgress - car.totalProgress;
  const band = Math.max(-30, Math.min(55, gap * 0.015));
  const targetSpeed = cornerSpeed * (driver.topSpeed / 560) + band;

  const throttle = car.speed < targetSpeed;
  const brake = car.speed > targetSpeed + 60;
  // Drift the hairpin: only the aggressive drivers, only when the bend is sharp.
  const drift = driver.aggression > 0.7 && Math.abs(bendAhead) > 0.09 && car.speed > 300;
  return { throttle, brake, steer, drift };
}
