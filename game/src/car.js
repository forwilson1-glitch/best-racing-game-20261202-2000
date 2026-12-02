// One car: arcade physics with a drift mode. The car moves along its heading,
// steering bites harder the faster it goes, and holding the handbrake drops
// lateral grip so the tail steps out — faster through a hairpin, slower if
// you hold it too long. Off the asphalt the car drags and rattles.

import { CAR, TRACK } from './config.js';
import { isOnTrack, boostAt, gridPose } from './track.js';

export function createCar(driver, x, y, angle) {
  return {
    driver,
    x, y, angle,
    speed: 0,
    velX: 0, velY: 0,
    steer: 0,
    drifting: false,
    boosting: false,
    offTrack: false,
    lap: 1,
    progress: 0,
    totalProgress: 0,
    halfPassed: false,
    finished: false,
    finishTime: 0,
    lapStart: 0,
    lastLap: 0,
    bestLap: 0,
    trackIndex: 0,
    skid: 0,
    wobble: 0,
  };
}

/** Place a car on the grid, staggered behind the start line. */
export function placeOnGrid(car, track, slot) {
  const pose = gridPose(track, slot);
  car.x = pose.x;
  car.y = pose.y;
  car.angle = pose.angle;
  car.trackIndex = track.count - 20;
  car.halfPassed = false;
  car.speed = 0;
  car.velX = 0;
  car.velY = 0;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * Advance one car one fixed step. `input` is { throttle, brake, steer, drift }
 * with steer in [-1, 1]. Returns events: { crossedLine, boost }.
 */
export function stepCar(car, input, dt, track, raceTime) {
  const near = isOnTrack(track, car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  car.offTrack = !near.onTrack;

  const topSpeed = car.driver.topSpeed * (car.offTrack ? 0.45 : 1);
  const accel = car.driver.accel;
  if (input.throttle) car.speed += accel * dt;
  if (input.brake) {
    car.speed -= (car.speed > 10 ? CAR.brake : CAR.reverseAccel) * dt;
    if (car.speed < 0 && input.brake) car.speed = Math.max(car.speed, -CAR.maxReverse);
  }
  // Drag: gentle on the road, heavy in the grass, harsher still while drifting.
  const drag = CAR.drag + (car.offTrack ? CAR.offTrackDrag : 0) + (car.drifting ? 0.35 : 0);
  car.speed -= car.speed * drag * dt;
  if (Math.abs(car.speed) < 2 && !input.throttle && !input.brake) car.speed = 0;
  car.speed = clamp(car.speed, -CAR.maxReverse, topSpeed);

  car.drifting = Boolean(input.drift && Math.abs(car.speed) > 120);
  const steerRate = (car.drifting ? CAR.driftSteer : CAR.steer) * car.driver.cornering;
  const speedFactor = clamp(Math.abs(car.speed) / 320, 0, 1);
  const targetSteer = input.steer * steerRate * speedFactor * Math.sign(car.speed || 1);
  car.steer += (targetSteer - car.steer) * Math.min(1, 10 * dt);
  car.angle += car.steer * dt * (car.drifting ? 1.25 : 1);

  // Velocity follows the heading, but drifting keeps some of the old slide.
  const grip = car.drifting ? CAR.driftGrip : CAR.grip;
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const forwardSpeed = car.velX * forwardX + car.velY * forwardY;
  const sideX = car.velX - forwardSpeed * forwardX;
  const sideY = car.velY - forwardSpeed * forwardY;
  const decay = Math.exp(-grip * dt);
  car.velX = forwardSpeed * forwardX + sideX * decay;
  car.velY = forwardSpeed * forwardY + sideY * decay;
  const newForward = car.velX * forwardX + car.velY * forwardY;
  car.velX += (car.speed - newForward) * forwardX;
  car.velY += (car.speed - newForward) * forwardY;
  car.x += car.velX * dt;
  car.y += car.velY * dt;

  // Boost strips: a short shove past the car's own top speed.
  car.boosting = boostAt(track, near.distance, near.lateral);
  if (car.boosting && car.speed > 0) {
    car.speed = Math.min(car.speed + 420 * dt, topSpeed * 1.22);
  }

  car.skid = car.drifting ? Math.min(1, car.skid + dt * 4) : Math.max(0, car.skid - dt * 3);
  car.wobble = car.offTrack ? Math.min(1, car.wobble + dt * 6) : Math.max(0, car.wobble - dt * 4);

  // Lap counting: progress wraps past the start line — but only count it
  // once the car has been past halfway round, so the grid slot behind the
  // line cannot score a free lap at the green light. Halfway counts only
  // when the car drives through it forwards: the grid's first reading jumps
  // from 0 to near the total length (behind the line), which must not arm it.
  const prev = car.progress;
  car.progress = near.distance;
  if (prev < track.totalLength * 0.5 && car.progress >= track.totalLength * 0.5 && car.progress - prev < track.totalLength * 0.5) car.halfPassed = true;
  let crossedLine = false;
  if (car.halfPassed && prev > track.totalLength * 0.9 && car.progress < track.totalLength * 0.1) {
    crossedLine = true;
    car.halfPassed = false;
    if (!car.finished) {
      const lapTime = raceTime - car.lapStart;
      if (car.lap > 1 || lapTime > 5) {
        car.lastLap = lapTime;
        if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
      }
      car.lap += 1;
      car.lapStart = raceTime;
    }
  }
  car.totalProgress = (car.lap - 1) * track.totalLength + car.progress;
  return { crossedLine, boost: car.boosting };
}

/** Push two overlapping cars apart so the field cannot drive through itself. */
export function separateCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = 44;
  if (dist === 0 || dist >= min) return;
  const push = (min - dist) / 2;
  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const swap = (a.speed + b.speed) / 2;
  a.speed = a.speed * 0.7 + swap * 0.3;
  b.speed = b.speed * 0.7 + swap * 0.3;
}
