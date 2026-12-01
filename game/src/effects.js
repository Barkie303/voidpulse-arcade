// Juice: particle bursts, floating score popups, death rings, and screen shake.
export function createEffects() {
  return { particles: [], popups: [], rings: [], shake: 0, flash: 0, hurtFlash: 0 };
}

export function burst(fx, rng, x, y, color, count = 16, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const v = rng.range(speed * 0.25, speed);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rng.range(0.25, 0.7),
      maxLife: 0.7,
      size: rng.range(1.6, 3.6),
      color,
    });
  }
  if (fx.particles.length > 700) fx.particles.splice(0, fx.particles.length - 700);
}

export function shards(fx, rng, x, y, color, count = 7) {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const v = rng.range(90, 300);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rng.range(0.3, 0.8),
      maxLife: 0.8,
      size: rng.range(3, 6),
      color,
      shard: true,
      spin: rng.range(-9, 9),
      angle: a,
    });
  }
}

export function popup(fx, x, y, text, color = "#eafcff", size = 17) {
  fx.popups.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 });
  if (fx.popups.length > 40) fx.popups.shift();
}

export function deathRing(fx, x, y, color, radius) {
  fx.rings.push({ x, y, color, radius, life: 0.35, maxLife: 0.35 });
}

export function addShake(fx, amount) {
  fx.shake = Math.min(16, fx.shake + amount);
}

export function updateEffects(fx, dt) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    if (p.shard) p.angle += p.spin * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const p of fx.popups) {
    p.life -= dt;
    p.y -= 42 * dt;
  }
  fx.popups = fx.popups.filter((p) => p.life > 0);
  for (const r of fx.rings) r.life -= dt;
  fx.rings = fx.rings.filter((r) => r.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 42);
  fx.flash = Math.max(0, fx.flash - dt * 3.2);
  fx.hurtFlash = Math.max(0, fx.hurtFlash - dt * 2.4);
}
