// Teams, players, stamina, and the AI that presses and supports.
// One clear job: decide where every non-controlled player runs, and who
// has the ball. The human controls one Ember Coast Rover at a time; the
// rest of both teams are driven here.

import { FORMATION, PLAYER_NAMES, TEAMS, TUNING, pitchRect } from './config.js';
import { clampToPitch, dist, kick } from './physics.js';

export function makePlayer(teamKey, index, x, y) {
  const team = TEAMS[teamKey];
  const spot = FORMATION[index];
  return {
    team: teamKey, index, role: spot.role,
    name: PLAYER_NAMES[teamKey][index],
    x, y, vx: 0, vy: 0,
    homeX: x, homeY: y,
    speed: spot.speed,
    stamina: 100,
    tackleAt: 0,
    hasBall: false,
    controlled: false,
    faceX: team.attackDir, faceY: 0,
  };
}

export function makeTeams() {
  const r = pitchRect();
  const players = [];
  for (const teamKey of ['home', 'away']) {
    const team = TEAMS[teamKey];
    FORMATION.forEach((spot, i) => {
      // x is measured along the team's attack: flip for the away side.
      const fx = team.attackDir === 1 ? spot.x : 1 - spot.x;
      players.push(makePlayer(teamKey, i, r.x + fx * r.w, r.y + spot.y * r.h));
    });
  }
  return players;
}

export function formationSpot(p) {
  const r = pitchRect();
  const team = TEAMS[p.team];
  const spot = FORMATION[p.index];
  const fx = team.attackDir === 1 ? spot.x : 1 - spot.x;
  return { x: r.x + fx * r.w, y: r.y + spot.y * r.h };
}

// Move a player toward a target at its speed, spending stamina on sprints.
export function runToward(p, tx, ty, sprint, frame) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  let speed = p.speed;
  if (p.stamina < TUNING.tiredBelow) speed *= 0.65; // tired legs are slow legs
  if (sprint && p.stamina > 0) {
    speed = TUNING.sprintSpeed;
    p.stamina = Math.max(0, p.stamina - TUNING.sprintDrain);
  } else {
    p.stamina = Math.min(100, p.stamina + TUNING.staminaRegen);
  }
  p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
  p.x += p.vx; p.y += p.vy;
  p.faceX = dx / d; p.faceY = dy / d;
  clampToPitch(p);
}

// The nearest teammate to a point, optionally excluding one player.
export function nearestTeammate(players, p, exclude) {
  let best = null, bestD = Infinity;
  for (const q of players) {
    if (q.team !== p.team || q === exclude || q === p) continue;
    const d = dist(q, p);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

// Pick the pass target: the teammate best placed up the pitch in the
// direction the passer is facing or moving, not just the closest one.
export function pickPassTarget(players, passer, dirX, dirY) {
  let best = null, bestScore = -Infinity;
  for (const q of players) {
    if (q.team !== passer.team || q === passer) continue;
    const dx = q.x - passer.x, dy = q.y - passer.y;
    const d = Math.hypot(dx, dy) || 1;
    const along = (dx * dirX + dy * dirY) / d; // 1 = straight ahead
    const upfield = (q.x - passer.x) * TEAMS[passer.team].attackDir;
    const score = along * 2 + upfield / 200 - d / 400;
    if (score > bestScore) { bestScore = score; best = q; }
  }
  return best;
}

export function passBall(ball, passer, players) {
  const dirX = passer.faceX, dirY = passer.faceY;
  const target = pickPassTarget(players, passer, dirX, dirY);
  if (!target) return false;
  kick(ball, target.x - passer.x, target.y - passer.y, TUNING.passSpeed, 0, passer);
  passer.hasBall = false;
  return target;
}

export function shootBall(ball, shooter, aimX, aimY) {
  kick(ball, aimX - shooter.x, aimY - shooter.y, TUNING.shotSpeed, 5.5, shooter);
  shooter.hasBall = false;
}

// Whoever is closest to the ball on a team, for pressing and control.
export function closestToBall(players, teamKey, ball) {
  let best = null, bestD = Infinity;
  for (const p of players) {
    if (p.team !== teamKey) continue;
    const d = dist(p, ball);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// One AI frame for every player the human is not controlling.
export function stepAI(players, ball, frame, ballOwner) {
  const r = pitchRect();
  for (const p of players) {
    if (p.controlled) continue;
    const team = TEAMS[p.team];
    const spot = formationSpot(p);
    const hasBall = ballOwner === p;
    const teamHasBall = ballOwner && ballOwner.team === p.team;
    const oppGoalX = team.attackDir === 1 ? r.x + r.w : r.x;
    const goalY = r.y + r.h / 2;

    if (p.role === 'GK') {
      // Goalkeeper: hold the line, shuffle with the ball, dive at close shots.
      const guardX = team.attackDir === 1 ? r.x + 26 : r.x + r.w - 26;
      const targetY = r.y + r.h / 2 + (ball.y - (r.y + r.h / 2)) * 0.45;
      // A ball flying at our goal from close in: dive across to cut it off.
      const ownGoalX = team.attackDir === 1 ? r.x : r.x + r.w;
      const incoming = (team.attackDir === 1 ? ball.vx < -4 : ball.vx > 4)
        && Math.abs(ball.x - ownGoalX) < 320;
      const closing = (dist(p, ball) < 120 && Math.hypot(ball.vx, ball.vy) > 6) || incoming;
      runToward(p, guardX, incoming ? ball.y : targetY, closing, frame);
      continue;
    }

    if (hasBall) {
      // Ball carrier: dribble up the pitch, shoot when in range — but not
      // every time: a carrier that always shoots is too easy to read.
      const dGoal = Math.hypot(oppGoalX - p.x, goalY - p.y);
      if (dGoal < 210 && Math.random() < 0.4) {
        shootBall(ball, p, oppGoalX, goalY + (Math.random() - 0.5) * 70);
        continue;
      }
      // Look for a pass if a presser is close, otherwise carry it forward.
      const presser = closestToBall(players, p.team === 'home' ? 'away' : 'home', p);
      if (presser && dist(presser, p) < 55 && Math.random() < 0.5) {
        passBall(ball, p, players);
        continue;
      }
      runToward(p, p.x + team.attackDir * 90, p.y + (Math.random() - 0.5) * 30, false, frame);
      continue;
    }

    if (teamHasBall) {
      // Support: push into space ahead of the ball, inside the team's shape.
      runToward(p, r.x + ((spot.x + 0.12 * team.attackDir) * r.w), spot.y, false, frame);
      continue;
    }

    // Defending: the closest outfielder presses the ball, the rest hold shape.
    const presser = closestToBall(players, p.team, ball);
    if (presser === p && dist(p, ball) < TUNING.aiPressRadius) {
      runToward(p, ball.x, ball.y, dist(p, ball) > 90, frame);
    } else {
      // Mark the space between the ball and our goal.
      const mx = spot.x + (ball.x - spot.x) * 0.25;
      const my = spot.y + (ball.y - spot.y) * 0.25;
      runToward(p, mx, my, false, frame);
    }
  }
}

// Tackle: a defender close to the ball carrier can win it with a poke.
export function tryTackle(players, ball, ballOwner, frame) {
  if (!ballOwner) return null;
  for (const p of players) {
    if (p.team === ballOwner.team || p.controlled) continue;
    if (frame - p.tackleAt < TUNING.tackleCooldown) continue;
    if (dist(p, ballOwner) < TUNING.tackleRadius) {
      p.tackleAt = frame;
      ballOwner.hasBall = false;
      kick(ball, (p.x - ballOwner.x) * 0.4 + (Math.random() - 0.5) * 60,
        (p.y - ballOwner.y) * 0.4 + (Math.random() - 0.5) * 60, 4.5, 0, p);
      return p;
    }
  }
  return null;
}
