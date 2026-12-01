// Boot, the fixed-timestep loop, and the title / play / pause / over state machine.
import { ARENA } from "./config.js";
import { createRng, hashSeed } from "./random.js";
import { createInput, idleInput } from "./input.js";
import { ensureAudio, toggleMute } from "./audio.js";
import { createWorld, startWave, updateWorld, resetWorld } from "./world.js";
import { drawWorld, drawTitle, drawGameOver, drawPaused } from "./render.js";
import { autopilotInput, stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seedParam = params.get("seed");
const rng = createRng(seedParam !== null ? hashSeed(seedParam) : (Date.now() % 2147483647));
const demo = params.get("demo") === "1";
const shot = params.get("shot");

let view = { scale: 1, offsetX: 0, offsetY: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / ARENA.width, canvas.height / ARENA.height);
  view = {
    scale,
    offsetX: (canvas.width - ARENA.width * scale) / 2,
    offsetY: (canvas.height - ARENA.height * scale) / 2,
  };
}
window.addEventListener("resize", resize);
resize();

function toArena(clientX, clientY) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  return {
    x: (clientX * dpr - view.offsetX) / view.scale,
    y: (clientY * dpr - view.offsetY) / view.scale,
  };
}

const input = createInput(canvas, toArena);
let world;
let state;
let frozen = false;
let titleTime = 0;

if (shot) {
  const staged = stageShot(shot, rng);
  world = staged.world;
  state = staged.state;
  frozen = true;
  titleTime = 3.4;
} else {
  world = createWorld(rng);
  state = demo ? "play" : "title";
  if (demo) startWave(world, 1);
}

function startGame() {
  ensureAudio();
  resetWorld(world, rng);
  state = "play";
}

const STEP = 1 / 60;
let accumulator = 0;
let last = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25;
  titleTime += elapsed;

  if (!frozen) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const human = input.read();
      if (human.mute) toggleMute();
      if (state === "title") {
        if (human.start || demo) startGame();
      } else if (state === "play") {
        if (human.pause && !demo) state = "pause";
        else updateWorld(world, demo ? autopilotInput(world) : human, STEP);
        if (world.over) state = "over";
      } else if (state === "pause") {
        if (human.pause) state = "play";
      } else if (state === "over") {
        if (human.restart) startGame();
      }
    }
  } else {
    input.read();
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#02030a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  if (state === "title") drawTitle(ctx, world, titleTime);
  else if (state === "over") drawGameOver(ctx, world);
  else if (state === "pause") drawPaused(ctx, world);
  else drawWorld(ctx, world);
}
requestAnimationFrame(frame);

// A tiny debug handle for automated checks (harmless in production).
window.__voidpulse = {
  get state() { return state; },
  get score() { return world.score; },
  get wave() { return world.wave; },
  get lives() { return world.lives; },
  get kills() { return world.kills; },
  get over() { return world.over; },
};
