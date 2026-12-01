// The simulation: waves, enemy behaviour, combat, scoring, lives. Pure logic, no drawing.
import { COLORS, TUNING } from "./config.js";
import { createEffects, burst, shards, popup, deathRing, addShake, updateEffects } from "./effects.js";
import { spawnPlayer, spawnEnemy, spawnBolt, portalPosition } from "./entities.js";
import { integrate, clampToArena, circlesHit, distance, angleTo, isGraze, steerToward } from "./physics.js";
import * as sfx from "./audio.js";

export function createWorld(rng) {
  return {
    rng,
    time: 0,
    player: spawnPlayer(),
    enemies: [],
    bolts: [],
    spawnQueue: [],
    spawnTimer: 0,
    wave: 0,
    waveState: "banner",
    waveTimer: 0,
    bannerText: "",
    score: 0,
    bestScore: 0,
    multiplier: 1,
    multiplierTimer: 0,
    streak: 0,
    lives: TUNING.startLives,
    bombs: TUNING.bombStart,
    kills: 0,
    grazes: 0,
    nextExtraLife: TUNING.extraLifeEvery,
    fx: createEffects(),
    hitStop: 0,
    over: false,
    events: [],
  };
}

// Wave composition: a budget that grows, with new kinds unlocking on schedule.
export function waveComposition(wave) {
  const mix = [];
  const drifters = 5 + wave * 2;
  for (let i = 0; i < drifters; i++) mix.push("drifter");
  if (wave >= 2) for (let i = 0; i < 1 + Math.floor(wave / 2); i++) mix.push("splitter");
  if (wave >= 3) for (let i = 0; i < 1 + Math.floor(wave / 2); i++) mix.push("weaver");
  if (wave >= 4) for (let i = 0; i < Math.floor(wave / 2); i++) mix.push("lancer");
  if (wave >= 5) for (let i = 0; i < 1 + Math.floor((wave - 5) / 3); i++) mix.push("bulwark");
  return mix;
}

export function startWave(world, wave) {
  world.wave = wave;
  const mix = waveComposition(wave);
  // Shuffle with the world rng so spawn order is seeded and fair.
  for (let i = mix.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng.next() * (i + 1));
    [mix[i], mix[j]] = [mix[j], mix[i]];
  }
  world.spawnQueue = mix;
  world.spawnTimer = 0.4;
  world.waveState = "active";
  world.bannerText = "WAVE " + wave;
  world.waveTimer = 1.6;
  if (wave > 1 && wave % 3 === 1 && world.bombs < TUNING.bombMax) {
    world.bombs += 1;
    popup(world.fx, world.player.x, world.player.y - 40, "+1 BOMB", COLORS.gold, 20);
  }
  sfx.playWaveJingle();
}

export function enemiesRemaining(world) {
  return world.enemies.length + world.spawnQueue.length;
}

function addScore(world, points, x, y, label) {
  const gained = points * world.multiplier;
  world.score += gained;
  if (label) popup(world.fx, x, y, label + " +" + gained.toLocaleString("en-US"), COLORS.hud, 16);
  if (world.score >= world.nextExtraLife) {
    world.nextExtraLife += TUNING.extraLifeEvery;
    world.lives += 1;
    popup(world.fx, world.player.x, world.player.y - 46, "EXTRA LIFE", COLORS.gold, 24);
    sfx.playExtraLife();
  }
  return gained;
}

function registerKill(world, enemy) {
  world.kills += 1;
  world.streak += 1;
  world.multiplierTimer = TUNING.multiplierDecayTime;
  if (world.streak % TUNING.streakPerMultiplier === 0 && world.multiplier < TUNING.multiplierMax) {
    world.multiplier += 1;
    popup(world.fx, world.player.x, world.player.y - 34, "x" + world.multiplier, COLORS.gold, 26);
  }
  addScore(world, enemy.points, enemy.x, enemy.y - 10, null);
  popup(world.fx, enemy.x, enemy.y - 12, "+" + (enemy.points * world.multiplier).toLocaleString("en-US"), COLORS.hud, 15);
}

function killEnemy(world, enemy, byBomb = false) {
  const color = COLORS[enemy.kind] || COLORS.hud;
  burst(world.fx, world.rng, enemy.x, enemy.y, color, enemy.kind === "bulwark" ? 46 : 16, enemy.kind === "bulwark" ? 380 : 260);
  shards(world.fx, world.rng, enemy.x, enemy.y, color, enemy.kind === "bulwark" ? 14 : 6);
  deathRing(world.fx, enemy.x, enemy.y, color, enemy.radius * 2.4);
  addShake(world.fx, enemy.kind === "bulwark" ? 7 : 2);
  sfx.playExplosion(enemy.kind === "bulwark");
  registerKill(world, enemy);
  if (enemy.kind === "splitter" && !byBomb) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + world.rng.range(-0.3, 0.3);
      const shard = spawnEnemy("shard", enemy.x + Math.cos(a) * 16, enemy.y + Math.sin(a) * 16, world.rng, world.wave);
      shard.materialize = 0;
      shard.vx = Math.cos(a) * 190;
      shard.vy = Math.sin(a) * 190;
      world.enemies.push(shard);
    }
  }
  if (world.kills % 6 === 0) world.hitStop = Math.max(world.hitStop, 0.045);
}

function hurtPlayer(world) {
  const p = world.player;
  if (p.invuln > 0 || p.iframes > 0 || !p.alive) return;
  burst(world.fx, world.rng, p.x, p.y, COLORS.playerAccent, 34, 340);
  shards(world.fx, world.rng, p.x, p.y, COLORS.player, 10);
  deathRing(world.fx, p.x, p.y, COLORS.danger, 60);
  addShake(world.fx, 12);
  world.fx.hurtFlash = 1;
  sfx.playHurt();
  world.lives -= 1;
  world.multiplier = 1;
  world.streak = 0;
  world.multiplierTimer = 0;
  if (world.lives < 0) {
    world.over = true;
    world.bestScore = Math.max(world.bestScore, world.score);
    sfx.playGameOver();
    return;
  }
  p.alive = false;
  p.respawnTimer = 1.1;
}

function updatePlayer(world, input, dt) {
  const p = world.player;
  if (!p.alive) {
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0 && !world.over) {
      p.alive = true;
      p.x = 480;
      p.y = 380;
      p.vx = 0;
      p.vy = 0;
      p.invuln = TUNING.invulnTime;
      world.bolts = world.bolts.filter((b) => b.friendly);
      burst(world.fx, world.rng, p.x, p.y, COLORS.playerAccent, 20, 220);
    }
    return;
  }
  p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  p.invuln = Math.max(0, p.invuln - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.fireTimer = Math.max(0, p.fireTimer - dt);

  const len = Math.hypot(input.moveX, input.moveY) || 1;
  const mx = input.moveX / len;
  const my = input.moveY / len;

  if (input.dash && p.dashCooldown <= 0) {
    const dx = input.moveX !== 0 || input.moveY !== 0 ? mx : Math.cos(p.angle);
    const dy = input.moveX !== 0 || input.moveY !== 0 ? my : Math.sin(p.angle);
    p.vx = dx * TUNING.dashSpeed;
    p.vy = dy * TUNING.dashSpeed;
    p.dashTimer = TUNING.dashTime;
    p.iframes = Math.max(p.iframes, TUNING.dashIframes);
    p.dashCooldown = TUNING.dashCooldown;
    sfx.playDash();
  }

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    burst(world.fx, world.rng, p.x, p.y, COLORS.playerAccent, 2, 60);
  } else {
    p.vx += mx * TUNING.playerAccel * dt * (input.moveX || input.moveY ? 1 : 0);
    p.vy += my * TUNING.playerAccel * dt * (input.moveX || input.moveY ? 1 : 0);
    const damp = Math.exp(-TUNING.playerDamping * dt);
    p.vx *= damp;
    p.vy *= damp;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > TUNING.playerMaxSpeed) {
      p.vx = (p.vx / speed) * TUNING.playerMaxSpeed;
      p.vy = (p.vy / speed) * TUNING.playerMaxSpeed;
    }
  }
  integrate(p, dt);
  clampToArena(p);

  p.trail.push({ x: p.x, y: p.y, angle: p.angle });
  if (p.trail.length > 14) p.trail.shift();
  if (Math.hypot(p.vx, p.vy) > 60 && world.rng.chance(0.7)) {
    const back = p.angle + Math.PI;
    world.fx.particles.push({
      x: p.x + Math.cos(back) * 12, y: p.y + Math.sin(back) * 12,
      vx: Math.cos(back) * 70 + world.rng.range(-18, 18), vy: Math.sin(back) * 70 + world.rng.range(-18, 18),
      life: 0.3, maxLife: 0.3, size: 2.4, color: COLORS.playerAccent,
    });
  }

  if (input.fire && p.fireTimer <= 0) {
    p.fireTimer = 1 / TUNING.fireRate;
    const spread = 0.045;
    const ox = Math.cos(p.angle + Math.PI / 2) * 7;
    const oy = Math.sin(p.angle + Math.PI / 2) * 7;
    world.bolts.push(spawnBolt(p.x + ox, p.y + oy, p.angle - spread, TUNING.boltSpeed, true));
    world.bolts.push(spawnBolt(p.x - ox, p.y - oy, p.angle + spread, TUNING.boltSpeed, true));
    burst(world.fx, world.rng, p.x + Math.cos(p.angle) * 16, p.y + Math.sin(p.angle) * 16, COLORS.bolt, 2, 90);
    sfx.playLaser();
  }

  if (input.bomb && world.bombs > 0) {
    world.bombs -= 1;
    world.fx.flash = 1;
    addShake(world.fx, 10);
    sfx.playBomb();
    world.bolts = world.bolts.filter((b) => b.friendly);
    for (const e of world.enemies) {
      if (e.materialize > 0) continue;
      e.hp -= TUNING.bombDamage;
      e.hitFlash = 0.15;
    }
    burst(world.fx, world.rng, p.x, p.y, COLORS.gold, 60, 520);
  }
}

function updateEnemy(world, e, dt) {
  e.age += dt;
  e.hitFlash = Math.max(0, e.hitFlash - dt);
  if (e.materialize > 0) {
    e.materialize -= dt;
    return;
  }
  const p = world.player;
  const target = p.alive ? p : { x: 480, y: 300 };
  const d = distance(e, target);

  if (e.kind === "drifter") {
    const wobble = Math.sin(e.age * 3.1 + e.phase) * 0.5;
    const a = angleTo(e, target) + wobble * 0.35;
    e.vx += (Math.cos(a) * e.speed - e.vx) * Math.min(1, 2.4 * dt);
    e.vy += (Math.sin(a) * e.speed - e.vy) * Math.min(1, 2.4 * dt);
  } else if (e.kind === "splitter") {
    steerToward(e, target, e.speed, dt, 1.6);
  } else if (e.kind === "shard") {
    steerToward(e, target, e.speed, dt, 3.4);
  } else if (e.kind === "weaver") {
    e.dashTimer -= dt;
    const a = angleTo(e, target);
    const perp = a + Math.PI / 2;
    const weave = Math.sin(e.age * 4.2 + e.phase) * 150;
    e.vx += (Math.cos(a) * e.speed + Math.cos(perp) * weave - e.vx) * Math.min(1, 3 * dt);
    e.vy += (Math.sin(a) * e.speed + Math.sin(perp) * weave - e.vy) * Math.min(1, 3 * dt);
    if (e.dashTimer <= 0) {
      e.dashTimer = world.rng.range(1.6, 2.8);
      e.vx += Math.cos(a) * 320;
      e.vy += Math.sin(a) * 320;
    }
  } else if (e.kind === "lancer") {
    const want = 250;
    if (d > want + 30) steerToward(e, target, e.speed, dt, 2.2);
    else if (d < want - 30) steerToward(e, { x: e.x * 2 - target.x, y: e.y * 2 - target.y }, e.speed, dt, 2.2);
    else {
      const a = angleTo(e, target) + Math.PI / 2;
      e.vx += (Math.cos(a) * e.speed * 0.6 - e.vx) * Math.min(1, 2 * dt);
      e.vy += (Math.sin(a) * e.speed * 0.6 - e.vy) * Math.min(1, 2 * dt);
    }
    e.fireTimer -= dt;
    if (e.fireTimer <= 0.5 && e.telegraph === 0 && p.alive) e.telegraph = 0.5;
    if (e.telegraph > 0) {
      e.telegraph -= dt;
      if (e.telegraph <= 0) {
        e.fireTimer = world.rng.range(2.0, 3.0);
        world.bolts.push(spawnBolt(e.x, e.y, angleTo(e, target), 290, false));
        sfx.playLaser();
      }
    }
  } else if (e.kind === "bulwark") {
    steerToward(e, target, e.speed, dt, 0.8);
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      e.fireTimer = 2.5;
      const base = world.rng.range(0, Math.PI * 2);
      for (let i = 0; i < 10; i++) {
        world.bolts.push(spawnBolt(e.x, e.y, base + (i / 10) * Math.PI * 2, 175, false));
      }
      sfx.playExplosion(false);
    }
  }
  integrate(e, dt);
  clampToArena(e);
}

export function updateWorld(world, input, rawDt) {
  let dt = rawDt;
  if (world.hitStop > 0) {
    world.hitStop -= rawDt;
    dt = rawDt * 0.12;
  }
  world.time += dt;
  updateEffects(world.fx, dt);
  if (world.over) return;

  // Multiplier decay: one step down after 4 quiet seconds.
  if (world.multiplier > 1) {
    world.multiplierTimer -= dt;
    if (world.multiplierTimer <= 0) {
      world.multiplier -= 1;
      world.multiplierTimer = TUNING.multiplierDecayTime;
      world.streak = 0;
    }
  }

  // Spawning through warning portals.
  if (world.waveState === "active" && world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = Math.max(0.28, 0.85 - world.wave * 0.04);
      const kind = world.spawnQueue.shift();
      const pos = portalPosition(world.rng, world.player);
      world.enemies.push(spawnEnemy(kind, pos.x, pos.y, world.rng, world.wave));
    }
  }
  world.waveTimer = Math.max(0, world.waveTimer - dt);

  updatePlayer(world, input, dt);
  for (const e of world.enemies) updateEnemy(world, e, dt);

  // Bolts.
  for (const b of world.bolts) {
    integrate(b, dt);
    b.life -= dt;
  }
  world.bolts = world.bolts.filter((b) => b.life > 0 && b.x > -30 && b.x < 990 && b.y > -30 && b.y < 630);

  const p = world.player;
  // Player bolts vs enemies.
  for (const b of world.bolts) {
    if (!b.friendly || b.life <= 0) continue;
    for (const e of world.enemies) {
      if (e.materialize > 0 || e.hp <= 0) continue;
      if (circlesHit(b, e)) {
        b.life = 0;
        e.hp -= 1;
        e.hitFlash = 0.1;
        burst(world.fx, world.rng, b.x, b.y, COLORS[e.kind] || COLORS.hud, 3, 150);
        break;
      }
    }
  }
  // Enemy bolts: graze first (reward daring), then hit.
  for (const b of world.bolts) {
    if (b.friendly || b.life <= 0 || !p.alive) continue;
    if (isGraze(b, p, TUNING.grazeRadius) && p.invuln <= 0) {
      b.grazed = true;
      world.grazes += 1;
      world.multiplierTimer = TUNING.multiplierDecayTime;
      const gained = addScore(world, TUNING.grazePoints, p.x, p.y - 24, null);
      popup(world.fx, p.x, p.y - 26, "GRAZE +" + gained, COLORS.gold, 16);
      sfx.playGraze();
    }
    if (circlesHit(b, p)) {
      b.life = 0;
      hurtPlayer(world);
    }
  }
  // Enemy bodies vs player.
  if (p.alive) {
    for (const e of world.enemies) {
      if (e.materialize > 0 || e.hp <= 0) continue;
      if (circlesHit(e, p, -2)) {
        e.hp = 0;
        e.countedDead = true;
        killEnemy(world, e);
        hurtPlayer(world);
        break;
      }
    }
  }
  // Resolve deaths.
  const dead = world.enemies.filter((e) => e.hp <= 0 && e.materialize <= 0);
  for (const e of dead) {
    if (!e.countedDead) { e.countedDead = true; killEnemy(world, e); }
  }
  world.enemies = world.enemies.filter((e) => e.hp > 0 || e.materialize > 0);

  // Wave clear.
  if (world.waveState === "active" && world.spawnQueue.length === 0 && world.enemies.length === 0 && !world.over) {
    const bonus = TUNING.waveClearBonusPerWave * world.wave;
    world.score += bonus;
    world.bannerText = "WAVE " + world.wave + " CLEAR  +" + bonus.toLocaleString("en-US");
    world.waveTimer = TUNING.waveCalmTime;
    world.waveState = "calm";
  } else if (world.waveState === "calm" && world.waveTimer <= 0) {
    startWave(world, world.wave + 1);
  }
}

export function resetWorld(world, rng) {
  const fresh = createWorld(rng);
  fresh.bestScore = world.bestScore;
  Object.assign(world, fresh);
  startWave(world, 1);
  return world;
}
