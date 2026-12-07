// Coastline Cup: the match itself. Owns the state machine (title → play →
// goal → play → full-time), the clock, kickoffs, control switching, and the
// deterministic ?shot= states the screenshots are taken from. The other
// files do the drawing, physics, AI and sound; this file runs the match.

import { MATCH_SECONDS, PITCH, TEAMS, TUNING, pitchRect } from './config.js';
import { closestToBall, makeTeams, passBall, shootBall, stepAI, tryTackle } from './ai.js';
import { createBall, dist, kick, stepBall } from './physics.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { playBounce, playCheer, playGroan, playKick, playWhistle, unlockAudio } from './audio.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const banner = document.getElementById('banner');
const overlay = document.getElementById('overlay');
const feed = document.getElementById('feed');
const input = createInput(canvas);

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // start | play | goal | end | null

function say(text) { feed.textContent = text; }
function showBanner(html, ms) {
  banner.innerHTML = html;
  banner.classList.remove('hidden');
  if (ms) setTimeout(() => banner.classList.add('hidden'), ms);
}
function hideBanner() { banner.classList.add('hidden'); }

function makeMatch() {
  const players = makeTeams();
  const r = pitchRect();
  return {
    players,
    ball: createBall(r.x + r.w / 2, r.y + r.h / 2),
    score: { home: 0, away: 0 },
    timeLeft: MATCH_SECONDS,
    phase: 'title', // title | play | goal | fulltime
    phaseAt: 0,
    frame: 0,
    cheerUntil: 0,
    ballOwner: null,
    controlled: null,
    kickoffTeam: 'home',
    events: [],
  };
}

let match = makeMatch();

function centreSpot() {
  const r = pitchRect();
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function kickoff(teamKey) {
  const players = makeTeams();
  match.players = players;
  const c = centreSpot();
  match.ball = createBall(c.x, c.y);
  match.ballOwner = null;
  match.kickoffTeam = teamKey;
  // The kickoff team's striker takes the ball at the centre spot.
  const taker = players.find((p) => p.team === teamKey && p.role === 'ST');
  taker.x = c.x - TEAMS[teamKey].attackDir * 24;
  taker.y = c.y;
  match.ballOwner = taker;
  taker.hasBall = true;
  match.ball.x = taker.x; match.ball.y = taker.y;
  setControl(closestToBall(players, 'home', match.ball));
}

function setControl(p) {
  for (const q of match.players) q.controlled = false;
  if (p) { p.controlled = true; match.controlled = p; }
}

function startMatch() {
  match.phase = 'play';
  match.phaseAt = match.frame;
  overlay.classList.add('hidden');
  playWhistle(false);
  say('Kick-off! Ember Coast Rovers get us under way. Space to pass, K or click to shoot.');
}

function endMatch() {
  match.phase = 'fulltime';
  match.phaseAt = match.frame;
  playWhistle(true);
  const { home, away } = match.score;
  const winner = home === away ? null : home > away ? TEAMS.home : TEAMS.away;
  const line = winner
    ? `${winner.name} win the Coastline Cup, ${home}–${away}!`
    : `It finishes level at ${home}–${away} — honours even on the coast.`;
  overlay.innerHTML =
    `<h1>FULL TIME</h1><div class="big">${home} – ${away}</div>` +
    `<p>${line}</p><p>Ember Coast Rovers ${home} · Tidepool United ${away}</p>` +
    `<button id="again">Play again (R)</button>`;
  overlay.classList.remove('hidden');
  document.getElementById('again').addEventListener('click', restartMatch);
  say(`Full time: Ember Coast Rovers ${home}, Tidepool United ${away}. ${winner ? winner.name + ' take the cup.' : 'A draw.'}`);
}

function restartMatch() {
  match = makeMatch();
  kickoff('home');
  overlay.classList.add('hidden');
  showTitle();
}

function showTitle() {
  match.phase = 'title';
  overlay.innerHTML =
    `<h1>COASTLINE CUP</h1>` +
    `<p><b>Ember Coast Rovers</b> vs <b>Tidepool United</b> — five-a-side on the coast, ` +
    `2:30 on the clock. Pass to shape the move, sprint wisely, and shoot when the sea breeze is behind you.</p>` +
    `<p>Move <b>WASD / arrows</b> · <b>Space</b> pass · <b>Shift</b> sprint · <b>K</b> or <b>click</b> shoot</p>` +
    `<button id="kickoff">Kick off</button>`;
  overlay.classList.remove('hidden');
  document.getElementById('kickoff').addEventListener('click', () => { unlockAudio(); startMatch(); });
  say('Welcome to the Coastline Cup — kick off when ready.');
}

// A goal: freeze play, let the crowd roar, then kick off again.
function onGoal(scoringTeam) {
  const scorer = scoringTeam === 'home' ? TEAMS.home : TEAMS.away;
  match.score[scoringTeam]++;
  match.phase = 'goal';
  match.phaseAt = match.frame;
  match.cheerUntil = match.frame + 150;
  match.ballOwner = null;
  playCheer();
  showBanner(`GOAL!<small>${scorer.name} — ${match.score.home} : ${match.score.away}</small>`, 2600);
  say(`GOAL! ${scorer.name} score — the crowd is on its feet. ${match.score.home}–${match.score.away}.`);
}

function stepPlay() {
  const dt = 1;
  const frame = match.frame;
  // Clock: one second is 60 frames.
  if (frame % 60 === 0) match.timeLeft -= 1;
  if (match.timeLeft <= 0) { endMatch(); return; }

  const ball = match.ball;
  const me = match.controlled;

  // Control switches to the home player nearest the ball when it is loose.
  if (!match.ballOwner) {
    const near = closestToBall(match.players, 'home', ball);
    if (near && dist(near, ball) < 120) setControl(near);
  } else if (match.ballOwner.team === 'home') {
    setControl(match.ballOwner);
  }

  // Human input drives the controlled Rover.
  if (me) {
    const sprinting = input.sprint && me.stamina > 0;
    const mx = input.moveX, my = input.moveY;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      // Move toward the input direction at walk or sprint speed, with
      // stamina deciding whether the sprint has any legs left in it.
      const speed = sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
      const eff = me.stamina < TUNING.tiredBelow ? speed * 0.65 : speed;
      if (sprinting) me.stamina = Math.max(0, me.stamina - TUNING.sprintDrain);
      else me.stamina = Math.min(100, me.stamina + TUNING.staminaRegen);
      me.x += (mx / len) * eff; me.y += (my / len) * eff;
      me.faceX = mx / len; me.faceY = my / len;
      const r = pitchRect();
      me.x = Math.max(r.x + 13, Math.min(r.x + r.w - 13, me.x));
      me.y = Math.max(r.y + 13, Math.min(r.y + r.h - 13, me.y));
    } else {
      me.stamina = Math.min(100, me.stamina + TUNING.staminaRegen);
    }
    // Carry the ball with the owner.
    if (match.ballOwner === me) {
      ball.x = me.x + me.faceX * 20;
      ball.y = me.y + me.faceY * 20;
      ball.vx = 0; ball.vy = 0;
    }
    if (input.passPressed && match.ballOwner === me) {
      const target = passBall(ball, me, match.players);
      if (target) { playKick(false); say(`${me.name} slips it to ${target.name}.`); }
    }
    if (input.shootPressed && match.ballOwner === me) {
      const r = pitchRect();
      const aim = input.shootAt || { x: r.x + r.w, y: r.y + r.h / 2 + (Math.random() - 0.5) * 60 };
      shootBall(ball, me, aim.x, aim.y);
      playKick(true);
      say(`${me.name} shoots!`);
    }
    // A pass or shot releases the ball: it is loose from this frame on,
    // so the carrier glue above must not snap it back next frame.
    if (match.ballOwner && !match.ballOwner.hasBall) match.ballOwner = null;
  }

  // AI runs everyone else; a ball carrier dribbles with the ball glued.
  // A carrier that just passed or shot has hasBall false: the ball is loose.
  stepAI(match.players, ball, frame, match.ballOwner);
  if (match.ballOwner && !match.ballOwner.hasBall) match.ballOwner = null;
  if (match.ballOwner && match.ballOwner !== me) {
    const o = match.ballOwner;
    ball.x = o.x + o.faceX * 20;
    ball.y = o.y + o.faceY * 20;
    ball.vx = 0; ball.vy = 0;
  }

  // Loose ball: anyone close enough traps it.
  if (!match.ballOwner && Math.hypot(ball.vx, ball.vy) < 9) {
    for (const p of match.players) {
      if (dist(p, ball) < TUNING.captureRadius) {
        match.ballOwner = p; p.hasBall = true;
        ball.vx = 0; ball.vy = 0;
        break;
      }
    }
  }
  // Defenders can poke it away from a carrier.
  const tackler = tryTackle(match.players, ball, match.ballOwner, frame);
  if (tackler) { match.ballOwner = null; playBounce(); say(`${tackler.name} wins it back for Tidepool.`); }

  // Ball physics, goals, posts.
  const result = stepBall(ball, dt);
  if (result === 'home' || result === 'away') { onGoal(result); return; }
  if (result === 'post') { playBounce(); say('Off the woodwork! So close.'); }

  // Keep the human's stamina honest: a sprint with no stamina is a jog.
  input.consumeEdges();
}

function stepGoal() {
  // Celebration freeze: players mill, the ball sits in the net.
  if (match.frame - match.phaseAt > TUNING.goalCelebrationFrames) {
    hideBanner();
    kickoff(match.score.home >= match.score.away ? 'away' : 'home');
    match.phase = 'play';
    match.phaseAt = match.frame;
    playWhistle(false);
    say('Play resumes from the centre spot.');
  }
  input.consumeEdges();
}

function loop() {
  match.frame++;
  if (match.phase === 'play') stepPlay();
  else if (match.phase === 'goal') stepGoal();
  else if (match.phase === 'title' && input.anyKey) {
    // Any key or click on the title screen kicks off.
    unlockAudio();
    startMatch();
    input.anyKey = false;
  } else if (match.phase === 'fulltime' && input.restartPressed) {
    restartMatch();
  }
  if (match.phase === 'title' || match.phase === 'fulltime') input.consumeEdges();
  render(ctx, match, match.frame);
  requestAnimationFrame(loop);
}

// ---- Deterministic screenshot states (real game states, same render path) ----
function applyShotMode() {
  if (!shotMode) return;
  if (shotMode === 'start') {
    kickoff('home');
    showTitle();
  } else if (shotMode === 'play') {
    kickoff('home');
    match.phase = 'play';
    overlay.classList.add('hidden');
    // Stage a mid-play moment: Rovers midfielder carries it up the wing,
    // a pass already travelling toward the striker.
    const mid = match.players.find((p) => p.team === 'home' && p.role === 'MID');
    const st = match.players.find((p) => p.team === 'home' && p.role === 'ST');
    const r = pitchRect();
    mid.x = r.x + r.w * 0.42; mid.y = r.y + r.h * 0.62;
    st.x = r.x + r.w * 0.66; st.y = r.y + r.h * 0.38;
    const tide = match.players.find((p) => p.team === 'away' && p.role === 'MID');
    tide.x = r.x + r.w * 0.52; tide.y = r.y + r.h * 0.55;
    match.ballOwner = null;
    for (const p of match.players) p.hasBall = false;
    kick(match.ball, st.x - mid.x, st.y - mid.y, TUNING.passSpeed, 0, mid);
    match.ball.x = r.x + r.w * 0.52; match.ball.y = r.y + r.h * 0.52;
    match.timeLeft = 96;
    setControl(mid);
    say('Dara Flint drives forward — Rovers building down the wing.');
  } else if (shotMode === 'goal') {
    kickoff('home');
    match.phase = 'play';
    overlay.classList.add('hidden');
    match.score.home = 1;
    match.cheerUntil = match.frame + 100000;
    // The kickoff taker owns the ball at the centre spot: release it, or
    // the carrier glue snaps the staged ball back to the centre.
    match.ballOwner = null;
    for (const p of match.players) p.hasBall = false;
    const r = pitchRect();
    match.ball.x = r.x + r.w - 6; match.ball.y = r.y + r.h / 2 - 20; match.ball.z = 8;
    showBanner('GOAL!<small>Ember Coast Rovers — 1 : 0</small>');
    say('GOAL! Joss Ember scores — the crowd is on its feet. 1–0.');
  } else if (shotMode === 'end') {
    match.score.home = 2; match.score.away = 1;
    match.timeLeft = 0;
    endMatch();
  }
}

// Boot.
kickoff('home');
showTitle();
applyShotMode();
requestAnimationFrame(loop);
