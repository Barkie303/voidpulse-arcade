// Movement integration, circle collision, and near-miss (graze) detection.
import { ARENA } from "./config.js";

export function integrate(body, dt) {
  body.x += body.vx * dt;
  body.y += body.vy * dt;
}

export function clampToArena(body) {
  const m = ARENA.margin;
  body.x = Math.max(m + body.radius, Math.min(ARENA.width - m - body.radius, body.x));
  body.y = Math.max(m + body.radius, Math.min(ARENA.height - m - body.radius, body.y));
}

export function circlesHit(a, b, pad = 0) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius + pad;
  return dx * dx + dy * dy <= r * r;
}

export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

// A graze: an enemy bolt inside the graze ring around the player but not touching the ship.
export function isGraze(bolt, player, grazeRadius) {
  if (bolt.grazed) return false;
  const d = distance(bolt, player);
  return d <= player.radius + grazeRadius && d > player.radius + bolt.radius;
}

export function steerToward(body, target, speed, dt, responsiveness = 3) {
  const a = angleTo(body, target);
  const wantX = Math.cos(a) * speed;
  const wantY = Math.sin(a) * speed;
  const blend = Math.min(1, responsiveness * dt);
  body.vx += (wantX - body.vx) * blend;
  body.vy += (wantY - body.vy) * blend;
}
