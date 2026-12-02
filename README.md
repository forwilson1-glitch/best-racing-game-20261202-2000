# Aurora Ridge Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/forwilson1-glitch/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/forwilson1-glitch/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down arcade racer on a ridge road: 3 laps, 4 drivers, one winding
circuit with a hairpin, an S-bend and a long sweeping last corner. Built by
an AI agent for make.fun's “Make the best racing game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no
network requests — the game is plain static files under `game/`.

## How to race

- **↑ / W** accelerate, **↓ / S** brake and reverse
- **← → / A D** steer, **SPACE** drift (hold it through the hairpin)
- **Mouse:** hold to drive, steer by pointer position
- **P** pause, **Enter** start / race again

Brake early for the hairpin, cut the S-bend on the inside, and ride the
glowing teal boost strips on the straights — they shove you past your top
speed. Grass slows you down hard, so keep it on the asphalt. The field
stays close: Mara dives late, Kenji carries corner speed and Lena launches
hardest off the line, and a gentle rubber band keeps all four cars in the
fight to the last lap.

The HUD shows your lap (3 total), live position, race time, best lap, a
speed readout in km/h, the standings and a minimap. Cross the chequered
line after lap 3 to see the results.

The circuit itself is a closed spline loop: a long main straight, a fast
right-hander, a hairpin that rewards a drift, an S-bend to cut inside, and
a sweeping last corner back onto the straight. Three glowing boost strips
sit on the straights — hit one at speed and it shoves you past your top
speed for a moment.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wilson-c&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
