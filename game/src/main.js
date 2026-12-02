// Aurora Ridge Grand Prix — boot and the one loop. The world advances in
// fixed 1/60 s steps; the renderer paints what is there. Screens: title,
// countdown, play, paused, finish.
//
// ?shot=start|corner|boost|finish stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.

import { STEP, TOTAL_LAPS, DRIVERS } from './config.js';
import { buildTrack } from './track.js';
import { createCar, placeOnGrid, stepCar, separateCars } from './car.js';
import { driveAI } from './opponents.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, buildScenery, addSkid } from './render.js';
import { drawHUD, SCREEN_TITLE, SCREEN_COUNTDOWN, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_FINISH } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const COUNTDOWN_SECONDS = 2.4;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = buildTrack();
buildScenery(track);

const cars = DRIVERS.map((driver) => createCar(driver, 0, 0, 0));
const player = cars[0];
const audio = createAudio();
const renderer = createRenderer(canvas);
const input = createInput(canvas);

const race = {
  cars,
  player,
  track,
  raceTime: 0,
  countdown: COUNTDOWN_SECONDS,
  screen: SCREEN_TITLE,
  reset() {
    this.raceTime = 0;
    this.countdown = COUNTDOWN_SECONDS;
    this.screen = SCREEN_TITLE;
    cars.forEach((car, i) => {
      placeOnGrid(car, track, i);
      car.lap = 1;
      car.progress = 0;
      car.totalProgress = 0;
      car.finished = false;
      car.finishTime = 0;
      car.lapStart = 0;
      car.lastLap = 0;
      car.bestLap = 0;
    });
  },
  stepCar(car, driverInput, dt) {
    const events = stepCar(car, driverInput, dt, track, this.raceTime);
    if (events.crossedLine && car === player && car.lap > 1 && car.lap <= TOTAL_LAPS) audio.lapChime();
    if (car.drifting && Math.abs(car.speed) > 200) {
      addSkid(car.x - Math.cos(car.angle) * 12, car.y - Math.sin(car.angle) * 12, car.angle);
    }
    return events;
  },
  afterStep(dt) {
    this.raceTime += dt;
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) separateCars(cars[i], cars[j]);
    }
    for (const car of cars) {
      if (!car.finished && car.lap > TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = this.raceTime;
        if (car === player) audio.finishFanfare();
      }
    }
  },
  placeNearFinish(car) {
    const spot = track.points[Math.floor(track.count * 0.97)];
    const angle = track.angles[Math.floor(track.count * 0.97)];
    car.x = spot[0];
    car.y = spot[1];
    car.angle = angle;
    car.speed = 380;
    car.trackIndex = Math.floor(track.count * 0.97);
    car.lap = TOTAL_LAPS;
    car.progress = track.totalLength * 0.97;
    car.totalProgress = (TOTAL_LAPS - 1) * track.totalLength + car.progress;
  },
};

race.reset();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    renderer.drawWorld(track, cars, player, STEP);
    drawHUD(renderer.context, renderer.canvas, { cars, player, track, raceTime: race.raceTime, screen: scene.screen, countdown: race.countdown });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastBeep = -1;
  let scrapeCooldown = 0;

  function startRace() {
    race.reset();
    screen = SCREEN_COUNTDOWN;
    race.countdown = COUNTDOWN_SECONDS;
    lastBeep = -1;
    audio.unlock();
    announce('Lights out in a moment. Get ready.');
  }

  function finishRace() {
    screen = SCREEN_FINISH;
    announce(`Race over. You finished ${[...cars].sort((a, b) => b.totalProgress - a.totalProgress).indexOf(player) + 1}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_FINISH) startRace();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Racing.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Racing.');
      }
    }
  }

  function step() {
    if (screen === SCREEN_COUNTDOWN) {
      race.countdown -= STEP;
      const lit = race.countdown < 0.6 ? 3 : race.countdown < 1.2 ? 2 : race.countdown < 1.8 ? 1 : 0;
      if (lit !== lastBeep) {
        lastBeep = lit;
        audio.countBeep(lit === 3);
      }
      if (race.countdown <= 0) {
        screen = SCREEN_PLAY;
        race.raceTime = 0;
        announce('Go!');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const leader = Math.max(...cars.map((c) => c.totalProgress));
    for (const car of cars) {
      const driverInput = car === player ? input.drive() : driveAI(car, track, leader, race.raceTime);
      race.stepCar(car, driverInput, STEP);
    }
    race.afterStep(STEP);
    audio.engine(Math.abs(player.speed) / 560, player.drifting);
    scrapeCooldown -= STEP;
    if (player.drifting && scrapeCooldown <= 0) {
      audio.scrape();
      scrapeCooldown = 0.25;
    }
    if (player.finished) finishRace();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_COUNTDOWN || screen === SCREEN_PLAY)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_COUNTDOWN && screen !== SCREEN_PLAY) accumulator = 0;
    renderer.drawWorld(track, cars, player, STEP);
    drawHUD(renderer.context, renderer.canvas, { cars, player, track, raceTime: race.raceTime, screen, countdown: race.countdown });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Aurora Ridge Grand Prix. Press Enter or click to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
