// Coastline Cup tuning: pitch, teams, players and match rules.
// One clear job: every number the game balances on lives here.

export const PITCH = {
  w: 960, h: 600,
  margin: 34,            // grass border inside the canvas
  goalW: 14, goalH: 150,
  line: '#eaf6ee',
};

export const MATCH_SECONDS = 150; // 2:30 — a full match that can end

export const TEAMS = {
  home: {
    key: 'home', name: 'Ember Coast Rovers', short: 'EMB',
    kit: '#e8452c', kitTrim: '#ffd166', socks: '#7a1d0e',
    attackDir: 1, // attacks to the right
  },
  away: {
    key: 'away', name: 'Tidepool United', short: 'TID',
    kit: '#1d9db5', kitTrim: '#eaf6ee', socks: '#0b4a5c',
    attackDir: -1, // attacks to the left
  },
};

// Formation spots as fractions of the pitch (x along attack, y across).
// Each side fields 5: goalkeeper + 2 defenders + 1 midfielder + 1 striker.
export const FORMATION = [
  { role: 'GK',  x: 0.05, y: 0.50, speed: 3.1 },
  { role: 'DEF', x: 0.24, y: 0.24, speed: 3.4 },
  { role: 'DEF', x: 0.24, y: 0.76, speed: 3.4 },
  { role: 'MID', x: 0.48, y: 0.50, speed: 3.8 },
  { role: 'ST',  x: 0.70, y: 0.50, speed: 4.0 },
];

export const PLAYER_NAMES = {
  home: ['Marlo Venn', 'Ivo Kett', 'Sana Rook', 'Dara Flint', 'Joss Ember'],
  away: ['Tomas Wren', 'Lena Murr', 'Kai Brack', 'Noor Sable', 'Finn Tide'],
};

export const TUNING = {
  playerRadius: 13,
  ballRadius: 8,
  walkSpeed: 3.4,
  sprintSpeed: 5.2,
  sprintDrain: 0.55,   // stamina per frame while sprinting
  staminaRegen: 0.22,  // stamina per frame while not sprinting
  tiredBelow: 25,      // stamina under this slows a player down
  passSpeed: 11,
  shotSpeed: 15,
  ballFriction: 0.985,
  ballStop: 0.25,
  captureRadius: 20,   // how close a player must be to trap the ball
  tackleRadius: 22,
  tackleCooldown: 45,  // frames before the same player can tackle again
  aiPressRadius: 260,
  gkDiveSpeed: 6.5,
  goalCelebrationFrames: 170, // how long a goal celebration freezes play
};

export function pitchRect() {
  return {
    x: PITCH.margin, y: PITCH.margin,
    w: PITCH.w - PITCH.margin * 2,
    h: PITCH.h - PITCH.margin * 2,
  };
}
