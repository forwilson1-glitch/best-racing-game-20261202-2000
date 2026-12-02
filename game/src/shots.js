// Screenshot scenes behind ?shot=start|corner|boost|finish. Each one plays
// the real rules forward from a fresh grid for a fixed number of steps, the
// player steered by a simple autopilot (follow the centreline, brake for
// bends), so the frame is what a short race really looks like and the same
// seed always gives the same frame.

import { STEP } from './config.js';
import { driveAI } from './opponents.js';
import { SCREEN_COUNTDOWN, SCREEN_FINISH, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';

const SAMPLE = STEP;

/** Steer the player car along the racing line, braking for sharp bends. */
function autopilot(car, track, leaderProgress) {
  return driveAI(car, track, leaderProgress, 0);
}

/**
 * Set the race to the named scene and return the screen to draw over it.
 * `race` is the object main.js builds: { cars, player, track, reset, step }.
 */
export function stageShot(name, race) {
  race.reset();
  const player = race.player;
  if (name === 'start') {
    // Grid, lights about to go: run the countdown most of the way down.
    race.screen = SCREEN_COUNTDOWN;
    race.countdown = 0.5;
    return { screen: SCREEN_COUNTDOWN };
  }
  // All other scenes: green light, race on. Timings picked so each frame
  // shows the named moment: the boost strip at ~8 s, the hairpin at ~12 s,
  // and the finish needs the whole race (the loop stops when it is over).
  race.screen = SCREEN_PLAY;
  race.countdown = 0;
  race.raceTime = 0;
  const seconds = name === 'corner' ? 12 : name === 'boost' ? 8 : 150;
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const leader = Math.max(...race.cars.map((c) => c.totalProgress));
    for (const car of race.cars) {
      const input = car === player ? autopilot(car, race.track, leader) : driveAI(car, race.track, leader, race.raceTime);
      race.stepCar(car, input, SAMPLE);
    }
    race.afterStep(SAMPLE);
    if (name === 'finish' && player.finished) break;
    if (race.cars.every((c) => c.finished)) break;
  }
  if (name === 'finish' && !player.finished) {
    // The autopilot was too slow to finish in the window: jump the player to
    // the final straight so the frame still shows the chequered line ahead.
    race.placeNearFinish(player);
    race.screen = SCREEN_PLAY;
  }
  if (player.finished) race.screen = SCREEN_FINISH;
  return { screen: race.screen };
}
