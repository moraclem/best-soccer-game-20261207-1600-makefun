// Ball physics and goal detection: friction, bounces, shots that rise.
// One clear job: move the ball and say when it crossed a goal line.
// The ball's `z` is its height above the grass: a shot lifts it, and the
// renderer draws the ball higher with a shrinking shadow, so a shot reads.

import { PITCH, TUNING, pitchRect } from './config.js';

export function createBall(x, y) {
  return { x, y, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, lastTouch: null, trail: [] };
}

export function kick(ball, dx, dy, power, lift, kicker) {
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * power;
  ball.vy = (dy / len) * power;
  ball.vz = lift || 0;
  ball.lastTouch = kicker || null;
  ball.trail.length = 0;
}

// Move the ball one frame. Returns 'home' | 'away' when a goal is scored,
// 'post' when it clanged off a post, or null.
export function stepBall(ball, dt) {
  const r = pitchRect();
  const goalTop = PITCH.h / 2 - PITCH.goalH / 2;
  const goalBot = PITCH.h / 2 + PITCH.goalH / 2;

  // Trail only while the ball is actually travelling, so a ball sitting
  // at kickoff leaves no stray line behind it.
  if (Math.hypot(ball.vx, ball.vy) > 2) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 0.55 * dt; // gravity pulls a rising shot back down
  if (ball.z < 0) { ball.z = 0; ball.vz = 0; }

  const f = Math.pow(TUNING.ballFriction, dt);
  ball.vx *= f; ball.vy *= f;
  if (Math.hypot(ball.vx, ball.vy) < TUNING.ballStop) { ball.vx = 0; ball.vy = 0; }
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.02 * dt;

  const inMouth = (y) => y > goalTop && y < goalBot;

  // Left goal line (away team attacks left): a goal only through the mouth.
  if (ball.x - TUNING.ballRadius < r.x) {
    if (inMouth(ball.y) && ball.z < 26) return 'away';
    ball.x = r.x + TUNING.ballRadius;
    if (Math.abs(ball.vx) > 4 && (ball.y < goalTop + 6 || ball.y > goalBot - 6)) {
      ball.vx = Math.abs(ball.vx) * 0.7; return 'post';
    }
    ball.vx = Math.abs(ball.vx) * 0.62;
  }
  // Right goal line (home team attacks right).
  if (ball.x + TUNING.ballRadius > r.x + r.w) {
    if (inMouth(ball.y) && ball.z < 26) return 'home';
    ball.x = r.x + r.w - TUNING.ballRadius;
    if (Math.abs(ball.vx) > 4 && (ball.y < goalTop + 6 || ball.y > goalBot - 6)) {
      ball.vx = -Math.abs(ball.vx) * 0.7; return 'post';
    }
    ball.vx = -Math.abs(ball.vx) * 0.62;
  }
  // Top and bottom touchlines.
  if (ball.y - TUNING.ballRadius < r.y) { ball.y = r.y + TUNING.ballRadius; ball.vy = Math.abs(ball.vy) * 0.62; }
  if (ball.y + TUNING.ballRadius > r.y + r.h) { ball.y = r.y + r.h - TUNING.ballRadius; ball.vy = -Math.abs(ball.vy) * 0.62; }
  return null;
}

// Keep a player inside the pitch (goalkeepers may step a little behind the line).
export function clampToPitch(p, pad) {
  const r = pitchRect();
  const m = pad ?? TUNING.playerRadius;
  p.x = Math.max(r.x + m, Math.min(r.x + r.w - m, p.x));
  p.y = Math.max(r.y + m, Math.min(r.y + r.h - m, p.y));
}

export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
