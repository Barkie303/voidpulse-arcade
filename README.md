# voidpulse-arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Barkie303/voidpulse-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Barkie303/voidpulse-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**VOIDPULSE** is a neon arena shooter for keyboard and mouse, written in plain canvas 2D with no libraries. You pilot a lone pulse-ship in a single-screen void arena against escalating waves of six original enemy kinds: wobbling Drifter diamonds, Splitters that burst into fast Shards, sine-weaving Weavers, telegraphing Lancers, and radial-burst Bulwarks. Enemies materialize through warning portals, so every death is readable and fair.

Scoring pays for risk. Kills build a streak that raises your multiplier up to x9, and the multiplier decays after four quiet seconds. Letting an enemy bolt pass close without touching you is a **GRAZE**: it pays bonus points and refills the multiplier timer, so daring play near danger outscores hiding. Dash through bolts with brief invulnerability, spend pulse bombs to clear the screen, earn an extra life every 75,000 points, and restart instantly with R.

**Controls:** WASD/arrows move · mouse aims · hold click or Space fires twin pulse bolts · Shift or right-click dashes · E pulse bomb · P pause · M mute · Enter/click start · R instant restart.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is static files under `game/` with no build step and no network requests. Add `?demo=1&seed=7` to watch the built-in autopilot play.

<sub>Entered on [make.fun](https://make.fun/?ref=1qzhe0a6&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
