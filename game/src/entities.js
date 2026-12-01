// Entity factories: the player ship, the six enemy kinds, and bolts.
import { ARENA, ENEMY_STATS, TUNING } from "./config.js";

export function spawnPlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height / 2 + 80,
    vx: 0,
    vy: 0,
    radius: TUNING.playerRadius,
    angle: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    iframes: 0,
    invuln: 0,
    alive: true,
    respawnTimer: 0,
    trail: [],
  };
}

export function spawnEnemy(kind, x, y, rng, wave) {
  const base = ENEMY_STATS[kind];
  const hpScale = 1 + Math.max(0, wave - 5) * 0.08;
  const speedScale = 1 + Math.min(0.45, wave * 0.02);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: base.radius,
    hp: Math.max(1, Math.round(base.hp * hpScale)),
    maxHp: Math.max(1, Math.round(base.hp * hpScale)),
    speed: base.speed * speedScale * rng.range(0.9, 1.1),
    points: base.points,
    materialize: TUNING.spawnWarnTime,
    age: 0,
    phase: rng.range(0, Math.PI * 2),
    fireTimer: rng.range(1.2, 2.4),
    telegraph: 0,
    dashTimer: rng.range(1.4, 2.6),
    hitFlash: 0,
    spin: rng.range(-1.4, 1.4),
  };
}

export function spawnBolt(x, y, angle, speed, friendly) {
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: friendly ? TUNING.boltRadius : 5,
    friendly,
    life: friendly ? TUNING.boltLife : 3.2,
    grazed: false,
  };
}

// A spawn portal position: on a ring away from the player so materialization always reads fair.
export function portalPosition(rng, player) {
  for (let attempt = 0; attempt < 24; attempt++) {
    const x = rng.range(ARENA.margin + 20, ARENA.width - ARENA.margin - 20);
    const y = rng.range(ARENA.margin + 50, ARENA.height - ARENA.margin - 20);
    const dx = x - player.x;
    const dy = y - player.y;
    if (dx * dx + dy * dy > 190 * 190) return { x, y };
  }
  return { x: ARENA.width / 2, y: 90 };
}
