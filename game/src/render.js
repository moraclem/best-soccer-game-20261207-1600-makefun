// Everything drawn on the canvas: pitch, crowd, players, ball, scoreboard.
// One clear job: turn the match state into a picture that reads at a glance.

import { PITCH, TEAMS, TUNING, pitchRect } from './config.js';

// A fixed crowd: each fan has a seat, a shirt colour and a cheer phase.
const CROWD = [];
(function seedCrowd() {
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const palette = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#118ab2', '#ff8c42'];
  for (let i = 0; i < 420; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = 8 + rnd() * (PITCH.w - 16); y = 4 + rnd() * 22; }
    else if (side === 1) { x = 8 + rnd() * (PITCH.w - 16); y = PITCH.h - 26 + rnd() * 22; }
    else if (side === 2) { x = 4 + rnd() * 22; y = 34 + rnd() * (PITCH.h - 68); }
    else { x = PITCH.w - 26 + rnd() * 22; y = 34 + rnd() * (PITCH.h - 68); }
    CROWD.push({ x, y, c: palette[Math.floor(rnd() * palette.length)], ph: rnd() * 6.28 });
  }
})();

function drawPitch(ctx, frame) {
  const r = pitchRect();
  // Grass stripes.
  ctx.fillStyle = '#1d7a3d';
  ctx.fillRect(0, 0, PITCH.w, PITCH.h);
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = '#227f42';
      ctx.fillRect(r.x + (i * r.w) / 10, r.y, r.w / 10, r.h);
    }
  }
  // Touchlines, halfway line, centre circle and spot.
  ctx.strokeStyle = PITCH.line; ctx.lineWidth = 3;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PITCH.line;
  ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? r.x : r.x + r.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 130), r.y + r.h / 2 - 105, 130, 210);
    ctx.strokeRect(Math.min(x0, x0 + dir * 52), r.y + r.h / 2 - 62, 52, 124);
    ctx.beginPath(); ctx.arc(x0 + dir * 92, r.y + r.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Goals: white posts and a net behind each line.
  drawGoal(ctx, r.x, r.y + r.h / 2, -1, frame);
  drawGoal(ctx, r.x + r.w, r.y + r.h / 2, 1, frame);
}

function drawGoal(ctx, x, cy, dir, frame) {
  const half = PITCH.goalH / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + dir * (4 + i * 3), cy - half);
    ctx.lineTo(x + dir * (4 + i * 3), cy + half);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, cy - half); ctx.lineTo(x + dir * 16, cy - half);
  ctx.lineTo(x + dir * 16, cy + half); ctx.lineTo(x, cy + half);
  ctx.stroke();
}

function drawCrowd(ctx, frame, cheering) {
  for (const fan of CROWD) {
    const jump = cheering ? Math.abs(Math.sin(frame / 6 + fan.ph)) * 7 : 0;
    ctx.fillStyle = fan.c;
    ctx.fillRect(fan.x, fan.y - jump, 5, 5);
    // Cheering fans throw their arms up.
    if (cheering && jump > 4) {
      ctx.fillStyle = fan.c;
      ctx.fillRect(fan.x - 2, fan.y - jump - 4, 2, 4);
      ctx.fillRect(fan.x + 5, fan.y - jump - 4, 2, 4);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(fan.x, fan.y + 4 - jump, 5, 2);
  }
  // Advertising boards between crowd and pitch.
  ctx.fillStyle = '#0b3d22';
  ctx.fillRect(0, 28, PITCH.w, 4);
  ctx.fillRect(0, PITCH.h - 32, PITCH.w, 4);
}

function drawPlayer(ctx, p, frame) {
  const team = TEAMS[p.team];
  const tired = p.stamina < TUNING.tiredBelow;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 11, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Body: kit circle with trim ring, number, and a direction tick.
  ctx.fillStyle = team.kit;
  ctx.beginPath(); ctx.arc(p.x, p.y, TUNING.playerRadius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.kitTrim; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, TUNING.playerRadius - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.index + 1), p.x, p.y);
  // Facing tick.
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * 17, p.y + p.faceY * 17);
  ctx.stroke();
  // Controlled player: gold ring + name tag. Tired player: grey puff.
  if (p.controlled) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, TUNING.playerRadius + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText(p.name, p.x, p.y - 26);
    // Stamina bar under the controlled player.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 20, p.y + 20, 40, 6);
    ctx.fillStyle = p.stamina < TUNING.tiredBelow ? '#ef476f' : '#06d6a0';
    ctx.fillRect(p.x - 19, p.y + 21, 38 * (p.stamina / 100), 4);
  }
  if (tired && !p.controlled) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '10px Verdana, sans-serif';
    ctx.fillText('…', p.x, p.y - 22);
  }
}

function drawBall(ctx, ball) {
  // Trail: the pass that travels leaves a fading line behind it.
  if (ball.trail.length > 2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
    for (const t of ball.trail) ctx.lineTo(t.x, t.y);
    ctx.stroke();
  }
  // Shadow stays on the grass; the ball rises above it when shot.
  const lift = ball.z * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 8 - Math.min(4, ball.z * 0.08), 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, TUNING.ballRadius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, TUNING.ballRadius, 0, Math.PI * 2); ctx.stroke();
  // Pentagons that spin with the ball, so it reads at speed.
  ctx.fillStyle = '#222';
  const a = ball.spin;
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(ang) * 4, ball.y - lift + Math.sin(ang) * 4, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const { home, away } = TEAMS;
  const w = 460, h = 46, x = (PITCH.w - w) / 2, y = 6;
  ctx.fillStyle = 'rgba(6,26,16,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = home.kit;
  ctx.fillRect(x + 8, y + 8, 18, 18);
  ctx.fillStyle = '#fff';
  ctx.fillText(`${home.short}  ${match.score.home}`, x + 32, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillStyle = away.kit;
  ctx.fillRect(x + w - 26, y + 8, 18, 18);
  ctx.fillStyle = '#fff';
  ctx.fillText(`${match.score.away}  ${away.short}`, x + w - 32, y + h / 2 + 1);
  // Clock in the middle, red in the final 30 seconds.
  const left = Math.max(0, match.timeLeft);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.textAlign = 'center';
  ctx.fillStyle = left <= 30 && match.phase === 'play' ? '#ff6b6b' : '#ffd166';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(`${mm}:${ss}`, x + w / 2, y + h / 2 + 1);
  // Team names under the board, small.
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillStyle = '#cfe8d6';
  ctx.textAlign = 'left';
  ctx.fillText(home.name, x + 8, y + h + 12);
  ctx.textAlign = 'right';
  ctx.fillText(away.name, x + w - 8, y + h + 12);
}

// One frame: crowd, pitch, players (sorted by y), ball, scoreboard.
export function render(ctx, match, frame) {
  ctx.clearRect(0, 0, PITCH.w, PITCH.h);
  const cheering = match.cheerUntil > frame;
  drawCrowd(ctx, frame, cheering);
  drawPitch(ctx, frame);
  const players = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of players) drawPlayer(ctx, p, frame);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  // "GOAL!" flash lives in the DOM banner; the canvas keeps a thin gold
  // frame while the crowd cheers so the moment reads even shrunk.
  if (cheering) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, PITCH.w - 6, PITCH.h - 6);
  }
}
