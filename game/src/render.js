// All drawing: the void arena, neon vector sprites, HUD, title and game-over screens.
import { ARENA, COLORS, TUNING } from "./config.js";
import { enemiesRemaining } from "./world.js";

const FONT = "Arial, Helvetica, sans-serif";

// A fixed starfield (three parallax layers) generated once from a constant seed.
const stars = [];
{
  let s = 1234567;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 170; i++) {
    stars.push({ x: rnd() * ARENA.width, y: rnd() * ARENA.height, layer: i % 3, size: 0.8 + rnd() * 1.9, tw: rnd() * 6.28 });
  }
}

export function drawBackground(ctx, time) {
  ctx.fillStyle = COLORS.void;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
  ctx.strokeStyle = COLORS.grid;
  ctx.globalAlpha = 0.35 + pulse * 0.25;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.margin; x <= ARENA.width - ARENA.margin; x += 48) {
    ctx.moveTo(x, ARENA.margin);
    ctx.lineTo(x, ARENA.height - ARENA.margin);
  }
  for (let y = ARENA.margin; y <= ARENA.height - ARENA.margin; y += 48) {
    ctx.moveTo(ARENA.margin, y);
    ctx.lineTo(ARENA.width - ARENA.margin, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (const star of stars) {
    const drift = (time * (4 + star.layer * 7)) % ARENA.height;
    const y = (star.y + drift) % ARENA.height;
    ctx.globalAlpha = 0.35 + star.layer * 0.25 + 0.2 * Math.sin(time * 2 + star.tw);
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#2b4a9e";
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.margin, ARENA.margin, ARENA.width - ARENA.margin * 2, ARENA.height - ARENA.margin * 2);
}

function polygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function glowShape(ctx, draw, color, fill = true) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  draw();
  if (fill) ctx.fill(); else ctx.stroke();
  ctx.restore();
}

export function drawEnemy(ctx, e, time) {
  const color = e.hitFlash > 0 ? "#ffffff" : COLORS[e.kind];
  if (e.materialize > 0) {
    // Warning portal: a shrinking ring the player can read and avoid.
    const t = 1 - e.materialize / TUNING.spawnWarnTime;
    ctx.save();
    ctx.globalAlpha = 0.35 + t * 0.6;
    ctx.strokeStyle = COLORS[e.kind];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * (2.2 - t * 1.2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.x, e.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = COLORS[e.kind];
    ctx.fill();
    ctx.restore();
    return;
  }
  if (e.kind === "lancer" && e.telegraph > 0) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 40);
    ctx.strokeStyle = COLORS.danger;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(Math.atan2(e.vy, e.vx)) * 0, e.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === "drifter") {
    glowShape(ctx, () => polygon(ctx, 0, 0, e.radius, 4, e.age * e.spin), color);
  } else if (e.kind === "splitter") {
    glowShape(ctx, () => polygon(ctx, 0, 0, e.radius, 6, e.age * 0.7), color);
    ctx.fillStyle = COLORS.void;
    polygon(ctx, 0, 0, e.radius * 0.45, 6, -e.age * 0.7);
    ctx.fill();
  } else if (e.kind === "shard") {
    glowShape(ctx, () => polygon(ctx, 0, 0, e.radius, 3, Math.atan2(e.vy, e.vx)), color);
  } else if (e.kind === "weaver") {
    glowShape(ctx, () => {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0.5, Math.PI * 2 - 0.5);
      ctx.arc(e.radius * 0.45, 0, e.radius * 0.72, Math.PI * 2 - 0.7, 0.7, true);
      ctx.closePath();
    }, color);
  } else if (e.kind === "lancer") {
    glowShape(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); }, color, false);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === "bulwark") {
    glowShape(ctx, () => polygon(ctx, 0, 0, e.radius, 5, e.age * 0.35), color);
    ctx.fillStyle = COLORS.void;
    polygon(ctx, 0, 0, e.radius * 0.55, 5, -e.age * 0.5);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (e.maxHp > 2 && e.hp < e.maxHp) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(e.x - e.radius, e.y - e.radius - 11, e.radius * 2, 5);
    ctx.fillStyle = color;
    ctx.fillRect(e.x - e.radius, e.y - e.radius - 11, e.radius * 2 * (e.hp / e.maxHp), 5);
  }
}

export function drawPlayerShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.shadowColor = COLORS.playerAccent;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-11, 9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, -9);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerAccent;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, 4);
  ctx.lineTo(-5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  // Engine trail ghosts.
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    ctx.save();
    ctx.globalAlpha = (i / p.trail.length) * 0.22;
    drawPlayerShip(ctx, t.x, t.y, t.angle, 0.9);
    ctx.restore();
  }
  const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  drawPlayerShip(ctx, p.x, p.y, p.angle);
  ctx.restore();
  if (p.iframes > 0) {
    ctx.save();
    ctx.strokeStyle = COLORS.playerAccent;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBolts(ctx, world) {
  for (const b of world.bolts) {
    ctx.save();
    if (b.friendly) {
      ctx.shadowColor = COLORS.playerAccent;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = COLORS.bolt;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else {
      ctx.shadowColor = COLORS.enemyBolt;
      ctx.shadowBlur = 12;
      ctx.fillStyle = COLORS.enemyBolt;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd7e6";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawEffects(ctx, world) {
  const fx = world.fx;
  for (const r of fx.rings) {
    ctx.save();
    ctx.globalAlpha = r.life / r.maxLife;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * (1.6 - r.life / r.maxLife), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const p of fx.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    if (p.shard) {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = "center";
  for (const p of fx.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.6));
    ctx.font = "bold " + p.size + "px " + FONT;
    ctx.fillStyle = p.color;
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 4;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }
}

export function drawHud(ctx, world) {
  ctx.save();
  ctx.textBaseline = "top";
  // Score, top center, big enough to read in a thumbnail.
  ctx.textAlign = "center";
  ctx.font = "bold 15px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText("S C O R E", ARENA.width / 2, 8);
  ctx.font = "bold 40px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.shadowColor = COLORS.playerAccent;
  ctx.shadowBlur = 12;
  ctx.fillText(world.score.toLocaleString("en-US"), ARENA.width / 2, 24);
  ctx.shadowBlur = 0;
  // Multiplier and its decay bar.
  ctx.font = "bold 24px " + FONT;
  ctx.fillStyle = world.multiplier >= 5 ? COLORS.gold : COLORS.playerAccent;
  ctx.fillText("x" + world.multiplier, ARENA.width / 2, 66);
  const barW = 120;
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(ARENA.width / 2 - barW / 2, 94, barW, 5);
  ctx.fillStyle = COLORS.gold;
  const frac = world.multiplier > 1 ? Math.max(0, world.multiplierTimer / TUNING.multiplierDecayTime) : 0;
  ctx.fillRect(ARENA.width / 2 - barW / 2, 94, barW * frac, 5);
  // Lives, top left, as ship icons.
  ctx.textAlign = "left";
  ctx.font = "bold 14px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText("LIVES", 16, 10);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    drawPlayerShip(ctx, 30 + i * 30, 44, -Math.PI / 2, 0.85);
  }
  // Wave and enemies remaining, top right.
  ctx.textAlign = "right";
  ctx.font = "bold 30px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText("WAVE " + Math.max(1, world.wave), ARENA.width - 16, 10);
  ctx.font = "bold 16px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(enemiesRemaining(world) + " HOSTILES LEFT", ARENA.width - 16, 46);
  // Bombs, bottom left.
  ctx.textAlign = "left";
  ctx.font = "bold 14px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText("PULSE BOMBS [E]", 16, ARENA.height - 52);
  for (let i = 0; i < TUNING.bombMax; i++) {
    ctx.save();
    ctx.globalAlpha = i < world.bombs ? 1 : 0.18;
    ctx.fillStyle = COLORS.gold;
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(28 + i * 26, ARENA.height - 24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Dash cooldown, bottom right.
  ctx.textAlign = "right";
  ctx.font = "bold 14px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText("DASH [SHIFT]", ARENA.width - 16, ARENA.height - 52);
  const ready = world.player.dashCooldown <= 0;
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(ARENA.width - 136, ARENA.height - 30, 120, 8);
  ctx.fillStyle = ready ? COLORS.playerAccent : COLORS.hudDim;
  const dashFrac = ready ? 1 : 1 - world.player.dashCooldown / TUNING.dashCooldown;
  ctx.fillRect(ARENA.width - 136, ARENA.height - 30, 120 * dashFrac, 8);
  ctx.restore();
}

export function drawBanner(ctx, world) {
  if (!world.bannerText || world.waveTimer <= 0) return;
  const t = world.waveTimer;
  const alpha = t > 1.3 ? 1 : t / 1.3;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.textAlign = "center";
  ctx.font = "bold 54px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.shadowColor = COLORS.playerAccent;
  ctx.shadowBlur = 24;
  ctx.fillText(world.bannerText, ARENA.width / 2, ARENA.height / 2 - 70);
  ctx.restore();
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.fx.shake > 0) {
    const s = world.fx.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world.time);
  // Lancer telegraph lines point at the player.
  for (const e of world.enemies) {
    if (e.kind === "lancer" && e.telegraph > 0 && world.player.alive) {
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(world.time * 36);
      ctx.strokeStyle = COLORS.danger;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(world.player.x, world.player.y);
      ctx.stroke();
      ctx.restore();
    }
  }
  for (const e of world.enemies) drawEnemy(ctx, e, world.time);
  drawBolts(ctx, world);
  drawPlayer(ctx, world);
  drawEffects(ctx, world);
  ctx.restore();
  if (world.fx.flash > 0) {
    ctx.save();
    ctx.globalAlpha = world.fx.flash * 0.55;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.restore();
  }
  if (world.fx.hurtFlash > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(480, 300, 220, 480, 300, 560);
    grad.addColorStop(0, "rgba(255,30,70,0)");
    grad.addColorStop(1, "rgba(255,30,70," + (world.fx.hurtFlash * 0.55) + ")");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.restore();
  }
  drawHud(ctx, world);
  drawBanner(ctx, world);
}

export function drawTitle(ctx, world, time) {
  drawBackground(ctx, time);
  // A few decorative enemies drifting behind the wordmark.
  const demoKinds = ["drifter", "weaver", "splitter", "lancer", "bulwark", "shard"];
  demoKinds.forEach((kind, i) => {
    const x = 120 + i * 145;
    const y = 120 + Math.sin(time * 1.3 + i * 1.7) * 16;
    drawEnemy(ctx, { kind, x, y, radius: kind === "bulwark" ? 30 : 16, hp: 9, maxHp: 9, age: time, spin: 1, materialize: 0, hitFlash: 0, telegraph: 0, vx: 1, vy: 0 }, time);
  });
  drawPlayerShip(ctx, 480, 470 + Math.sin(time * 2) * 6, -Math.PI / 2, 1.6);
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 92px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.shadowColor = COLORS.playerAccent;
  ctx.shadowBlur = 30;
  ctx.fillText("VOIDPULSE", 480, 250);
  ctx.shadowBlur = 0;
  ctx.font = "bold 21px " + FONT;
  ctx.fillStyle = COLORS.playerAccent;
  ctx.fillText("GRAZE THE BOLTS. FEED THE MULTIPLIER. SURVIVE THE WAVES.", 480, 292);
  ctx.font = "18px " + FONT;
  ctx.fillStyle = COLORS.hud;
  const lines = [
    "WASD / ARROWS  move        MOUSE  aim        HOLD CLICK / SPACE  fire",
    "SHIFT / RIGHT-CLICK  dash through danger        E  pulse bomb",
    "Near misses (GRAZE) pay points and keep your multiplier alive.",
    "P  pause        M  mute        R  instant restart",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 480, 348 + i * 27));
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.font = "bold 28px " + FONT;
    ctx.fillStyle = COLORS.gold;
    ctx.fillText("CLICK OR PRESS ENTER", 480, 528);
  }
  if (world.bestScore > 0) {
    ctx.font = "bold 16px " + FONT;
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText("BEST  " + world.bestScore.toLocaleString("en-US"), 480, 560);
  }
  ctx.restore();
}

export function drawGameOver(ctx, world) {
  drawWorld(ctx, world);
  ctx.save();
  ctx.fillStyle = "rgba(3,4,12,0.72)";
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = "center";
  ctx.font = "bold 84px " + FONT;
  ctx.fillStyle = COLORS.danger;
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 28;
  ctx.fillText("GAME OVER", 480, 205);
  ctx.shadowBlur = 0;
  ctx.font = "bold 20px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText("FINAL SCORE", 480, 258);
  ctx.font = "bold 72px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.shadowColor = COLORS.playerAccent;
  ctx.shadowBlur = 18;
  ctx.fillText(world.score.toLocaleString("en-US"), 480, 330);
  ctx.shadowBlur = 0;
  ctx.font = "bold 24px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText("WAVE REACHED  " + world.wave + "      KILLS  " + world.kills + "      GRAZES  " + world.grazes, 480, 392);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText("BEST  " + Math.max(world.bestScore, world.score).toLocaleString("en-US"), 480, 432);
  ctx.font = "bold 26px " + FONT;
  ctx.fillStyle = COLORS.playerAccent;
  ctx.fillText("PRESS R TO RETRY", 480, 500);
  ctx.restore();
}

export function drawPaused(ctx, world) {
  drawWorld(ctx, world);
  ctx.save();
  ctx.fillStyle = "rgba(3,4,12,0.55)";
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = "center";
  ctx.font = "bold 56px " + FONT;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText("PAUSED", 480, 290);
  ctx.font = "bold 20px " + FONT;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText("P TO RESUME", 480, 340);
  ctx.restore();
}
