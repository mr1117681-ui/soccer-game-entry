// teams.js — the two squads: kits, formations, players and stamina.
// Neon Tide (home, cyan) attacks right; Coral Surge (away, coral) attacks left.

const Teams = (() => {
  const PLAYER_RADIUS = 13;
  const BASE_SPEED = 165; // pixels per second, walking pace
  const SPRINT_SPEED = 245;
  const MAX_STAMINA = 100;
  const SPRINT_DRAIN = 26; // stamina per second while sprinting
  const STAMINA_RECOVER = 14; // stamina per second while not sprinting

  const HOME = {
    id: 'home',
    name: 'NEON TIDE',
    short: 'NTD',
    shirt: '#19e3ff',
    shorts: '#0a2a4a',
    socks: '#19e3ff',
    attackDirection: 1, // attacks the right goal
  };

  const AWAY = {
    id: 'away',
    name: 'CORAL SURGE',
    short: 'CSG',
    shirt: '#ff6b4a',
    shorts: '#3a0d05',
    socks: '#ff6b4a',
    attackDirection: -1, // attacks the left goal
  };

  // 5-a-side formation: goalkeeper, two defenders, two forwards.
  // x is a fraction of the pitch length from the team's own goal.
  const FORMATION = [
    { role: 'GK', x: 0.05, y: 0.50, number: 1 },
    { role: 'DF', x: 0.28, y: 0.25, number: 2 },
    { role: 'DF', x: 0.28, y: 0.75, number: 3 },
    { role: 'FW', x: 0.55, y: 0.32, number: 9 },
    { role: 'FW', x: 0.55, y: 0.68, number: 10 },
  ];

  function makePlayer(team, slot, index) {
    return {
      team: team.id,
      role: slot.role,
      number: slot.number,
      homeX: slot.x,
      homeY: slot.y,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      stamina: MAX_STAMINA,
      sprinting: false,
      hasBall: false,
      kickCooldown: 0,
      facing: team.attackDirection,
      index: index,
    };
  }

  function makeSquad(team) {
    const players = FORMATION.map((slot, i) => makePlayer(team, slot, i));
    return { team: team, players: players };
  }

  // Place every player at their formation spot, mirrored for the away team.
  function placeForKickoff(squad, attackingRight) {
    const fieldW = Pitch.RIGHT - Pitch.LEFT;
    const fieldH = Pitch.BOTTOM - Pitch.TOP;
    squad.players.forEach((p) => {
      const fx = attackingRight ? p.homeX : 1 - p.homeX;
      p.x = Pitch.LEFT + fx * fieldW;
      p.y = Pitch.TOP + p.homeY * fieldH;
      p.vx = 0;
      p.vy = 0;
      p.hasBall = false;
      p.kickCooldown = 0;
      p.facing = attackingRight ? 1 : -1;
    });
  }

  // Move a player toward a target at the given speed, updating stamina.
  function moveToward(player, tx, ty, dt, sprint) {
    const dx = tx - player.x;
    const dy = ty - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const wantSprint = sprint && player.stamina > 5;
    const speed = wantSprint ? SPRINT_SPEED : BASE_SPEED;
    const tired = 0.55 + 0.45 * (player.stamina / MAX_STAMINA);
    const step = Math.min(dist, speed * tired * dt);
    player.x += (dx / dist) * step;
    player.y += (dy / dist) * step;
    player.facing = dx >= 0 ? 1 : -1;
    player.sprinting = wantSprint;
    if (wantSprint) {
      player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN * dt);
    } else {
      player.stamina = Math.min(MAX_STAMINA, player.stamina + STAMINA_RECOVER * dt);
    }
  }

  function applyKickCooldown(player, dt) {
    if (player.kickCooldown > 0) player.kickCooldown -= dt;
  }

  return {
    HOME, AWAY, PLAYER_RADIUS, BASE_SPEED, SPRINT_SPEED, MAX_STAMINA,
    makeSquad, placeForKickoff, moveToward, applyKickCooldown,
  };
})();
