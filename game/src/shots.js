// The autopilot (demo mode and screenshot staging) and the four staged screenshot scenes.
// Scenes run the real simulation under a fixed seed, then freeze: screenshots are true renders.
import { ARENA, TUNING } from "./config.js";
import { spawnEnemy } from "./entities.js";
import { distance } from "./physics.js";
import { createWorld, startWave, updateWorld } from "./world.js";
import { popup } from "./effects.js";
import { idleInput } from "./input.js";

const STEP = 1 / 60;

// Autopilot: kite away from the nearest threat, aim at the nearest enemy, dash out of bolt paths,
// and spend a bomb when the arena closes in. It plays the real game with the real input shape.
export function autopilotInput(world) {
  const input = idleInput();
  const p = world.player;
  if (!p.alive) return input;
  let nearest = null;
  let nearestD = Infinity;
  for (const e of world.enemies) {
    if (e.materialize > 0) continue;
    const d = distance(e, p);
    if (d < nearestD) { nearestD = d; nearest = e; }
  }
  let moveX = 0;
  let moveY = 0;
  // Flee nearby enemies, harder the closer they are.
  for (const e of world.enemies) {
    if (e.materialize > 0) continue;
    const d = distance(e, p);
    if (d < 210) {
      const w = (210 - d) / 210;
      moveX += ((p.x - e.x) / (d || 1)) * w * 2.2;
      moveY += ((p.y - e.y) / (d || 1)) * w * 2.2;
    }
  }
  // Dodge enemy bolts sideways.
  let boltThreat = false;
  for (const b of world.bolts) {
    if (b.friendly) continue;
    const d = distance(b, p);
    if (d < 130) {
      boltThreat = true;
      moveX += (-b.vy / 300) * 1.6;
      moveY += (b.vx / 300) * 1.6;
      moveX += ((p.x - b.x) / (d || 1)) * 0.8;
      moveY += ((p.y - b.y) / (d || 1)) * 0.8;
    }
  }
  // Drift back toward the middle so the pilot never corners itself.
  moveX += (ARENA.width / 2 - p.x) / ARENA.width * 0.7;
  moveY += (ARENA.height / 2 - p.y) / ARENA.height * 0.7;
  // Orbit the target a little: keeps bolts missing and grazes flowing.
  if (nearest) {
    const a = Math.atan2(p.y - nearest.y, p.x - nearest.x) + Math.PI / 2;
    moveX += Math.cos(a) * 0.55;
    moveY += Math.sin(a) * 0.55;
    const lead = nearestD / TUNING.boltSpeed;
    input.aimX = nearest.x + nearest.vx * lead;
    input.aimY = nearest.y + nearest.vy * lead;
    input.fire = nearestD < 560;
  } else {
    input.aimX = p.x + 120;
    input.aimY = p.y - 60;
  }
  const len = Math.hypot(moveX, moveY);
  if (len > 0.25) {
    input.moveX = moveX / len;
    input.moveY = moveY / len;
  }
  if (boltThreat && p.dashCooldown <= 0 && nearestD < 150) input.dash = true;
  const closeCount = world.enemies.filter((e) => e.materialize <= 0 && distance(e, p) < 150).length;
  if (closeCount >= 5 && world.bombs > 0) input.bomb = true;
  return input;
}

function runSteps(world, steps, usePilot = true) {
  for (let i = 0; i < steps; i++) {
    updateWorld(world, usePilot ? autopilotInput(world) : idleInput(), STEP);
    if (world.over) break;
  }
}

function topUpField(world, kinds) {
  for (const kind of kinds) {
    const e = spawnEnemy(kind, world.rng.range(120, 840), world.rng.range(110, 480), world.rng, world.wave);
    e.materialize = 0;
    world.enemies.push(e);
  }
}

// cover: wave 6 mid-action, multiplier x7, dense field, particles and popups in flight.
export function stageCover(rng) {
  const world = createWorld(rng);
  startWave(world, 6);
  world.player.invuln = 999;
  runSteps(world, 540);
  topUpField(world, ["drifter", "drifter", "drifter", "weaver", "weaver", "splitter", "splitter", "lancer", "lancer", "shard", "shard", "shard"]);
  for (const e of world.enemies) if (e.kind === "lancer") e.fireTimer = 0.05;
  world.score = 48250;
  world.multiplier = 7;
  world.multiplierTimer = TUNING.multiplierDecayTime;
  world.streak = 34;
  world.kills = Math.max(world.kills, 96);
  world.lives = 3;
  world.bombs = 2;
  world.waveTimer = 0;
  world.bannerText = "";
  runSteps(world, 22);
  world.score = 48250;
  world.multiplier = 7;
  world.multiplierTimer = TUNING.multiplierDecayTime * 0.82;
  world.player.invuln = 0;
  world.player.iframes = 0;
  world.fx.popups = [];
  popup(world.fx, world.player.x, world.player.y - 30, "GRAZE +175", "#ffd94d", 19);
  popup(world.fx, world.player.x + 90, world.player.y - 60, "+700", "#eafcff", 16);
  return world;
}

// late: wave 12 with two Bulwarks and Lancer bolts mid-flight.
export function stageLate(rng) {
  const world = createWorld(rng);
  startWave(world, 12);
  world.player.invuln = 999;
  runSteps(world, 420);
  topUpField(world, ["bulwark", "bulwark", "lancer", "lancer", "weaver", "drifter", "splitter"]);
  for (const e of world.enemies) if (e.kind === "lancer" || e.kind === "bulwark") e.fireTimer = 0.05;
  world.score = 96400;
  world.multiplier = 5;
  world.multiplierTimer = TUNING.multiplierDecayTime * 0.6;
  world.lives = 2;
  world.bombs = 1;
  world.waveTimer = 0;
  world.bannerText = "";
  runSteps(world, 34);
  world.score = 96400;
  world.multiplier = 5;
  world.multiplierTimer = TUNING.multiplierDecayTime * 0.6;
  world.lives = 2;
  world.bombs = 1;
  world.player.invuln = 0;
  world.player.iframes = 0;
  world.fx.popups = [];
  popup(world.fx, world.player.x, world.player.y - 30, "GRAZE +125", "#ffd94d", 18);
  return world;
}

// over: the game-over screen with a strong final score at wave 11.
export function stageOver(rng) {
  const world = createWorld(rng);
  startWave(world, 11);
  world.player.invuln = 999;
  runSteps(world, 300);
  topUpField(world, ["drifter", "weaver", "bulwark", "lancer"]);
  runSteps(world, 20);
  world.score = 128450;
  world.bestScore = 128450;
  world.kills = 412;
  world.grazes = 87;
  world.lives = -1;
  world.over = true;
  world.player.alive = false;
  world.bannerText = "";
  world.waveTimer = 0;
  return world;
}

export function stageShot(name, rng) {
  if (name === "cover") return { world: stageCover(rng), state: "play" };
  if (name === "late") return { world: stageLate(rng), state: "play" };
  if (name === "over") return { world: stageOver(rng), state: "over" };
  const world = createWorld(rng);
  world.bestScore = 96400;
  return { world, state: "title" };
}
