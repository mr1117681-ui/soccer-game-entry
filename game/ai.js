// ai.js — how the eleven other players think: pressing the ball carrier,
// supporting runs, goalkeeper positioning, and who controls the ball.

const AI = (() => {
  // Find the closest player of a squad to a point.
  function closestTo(squad, x, y) {
    let best = null;
    let bestDist = Infinity;
    squad.players.forEach((p) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    });
    return best;
  }

  // The ball carrier: the player nearest a slow, low ball.
  function ballCarrier(allPlayers, ball) {
    if (Physics.speed(ball) > 120 || ball.z > 25) return null;
    let best = null;
    let bestDist = Infinity;
    allPlayers.forEach((p) => {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    });
    return bestDist < 30 ? best : null;
  }

  // A loose ball is up for grabs: nearest players chase it.
  function looseBallChase(player, ball, dt) {
    Teams.moveToward(player, ball.x, ball.y, dt, true);
  }

  // Defending: the nearest two outfielders press the carrier, the rest
  // fall back toward their own goal side.
  function defend(player, squad, carrier, ball, dt) {
    const mates = squad.players.filter((p) => p !== player && p.role !== 'GK');
    const rank = mates
      .slice()
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))
      .indexOf(player);
    if (carrier && rank >= 0 && rank < 2) {
      // Press: run at the carrier, slightly ahead to cut the pass lane.
      const tx = carrier.x + (ball.x - carrier.x) * 0.2;
      const ty = carrier.y + (ball.y - carrier.y) * 0.2;
      Teams.moveToward(player, tx, ty, dt, true);
    } else {
      holdShape(player, squad, ball, dt);
    }
  }

  // Attacking without the ball: make a run ahead of the play.
  function supportRun(player, squad, carrier, ball, dt) {
    const dir = squad.team.attackDirection;
    const aheadX = ball.x + dir * 130;
    const laneY = player.homeY * (Pitch.BOTTOM - Pitch.TOP) + Pitch.TOP;
    const tx = Math.max(Pitch.LEFT + 30, Math.min(Pitch.RIGHT - 30, aheadX));
    const ty = laneY * 0.6 + ball.y * 0.4;
    Teams.moveToward(player, tx, ty, dt, false);
  }

  // Drift back toward the formation spot, shaded toward the ball.
  function holdShape(player, squad, ball, dt) {
    const fieldW = Pitch.RIGHT - Pitch.LEFT;
    const fieldH = Pitch.BOTTOM - Pitch.TOP;
    const dir = squad.team.attackDirection;
    const fx = dir === 1 ? player.homeX : 1 - player.homeX;
    const homeX = Pitch.LEFT + fx * fieldW;
    const homeY = Pitch.TOP + player.homeY * fieldH;
    const tx = homeX * 0.65 + ball.x * 0.35;
    const ty = homeY * 0.65 + ball.y * 0.35;
    Teams.moveToward(player, tx, ty, dt, false);
  }

  // Goalkeeper: stay on the goal line, tracking the ball's height.
  function goalkeep(player, squad, ball, dt) {
    const dir = squad.team.attackDirection;
    const goalX = dir === 1 ? Pitch.LEFT + 12 : Pitch.RIGHT - 12;
    const targetY = Pitch.CENTER_Y + (ball.y - Pitch.CENTER_Y) * 0.45;
    Teams.moveToward(player, goalX, targetY, dt, false);
  }

  // One AI tick for a single non-controlled player.
  function tick(player, squad, opponents, carrier, ball, dt) {
    if (player.role === 'GK') {
      goalkeep(player, squad, ball, dt);
      return;
    }
    const myTeamHasBall = carrier && carrier.team === player.team;
    const loose = !carrier;
    if (loose) {
      const nearest = closestTo(squad, ball.x, ball.y);
      if (nearest === player) {
        looseBallChase(player, ball, dt);
      } else {
        holdShape(player, squad, ball, dt);
      }
      return;
    }
    if (myTeamHasBall) {
      if (carrier === player) {
        // AI carrier dribbles toward the enemy goal.
        const dir = squad.team.attackDirection;
        const goalX = dir === 1 ? Pitch.RIGHT - 20 : Pitch.LEFT + 20;
        Teams.moveToward(player, goalX, Pitch.CENTER_Y, dt, false);
      } else {
        supportRun(player, squad, carrier, ball, dt);
      }
    } else {
      defend(player, squad, carrier, ball, dt);
    }
  }

  // The AI shoots when close to goal, passes when a team-mate is open.
  function decideWithBall(player, squad, ball, tideReady) {
    const dir = squad.team.attackDirection;
    const goalX = dir === 1 ? Pitch.RIGHT : Pitch.LEFT;
    const distToGoal = Math.abs(goalX - ball.x);
    if (distToGoal < 260 && player.kickCooldown <= 0) {
      Physics.shootBall(ball, goalX, tideReady);
      player.kickCooldown = 0.8;
      AudioFX.kick();
      return 'shot';
    }
    if (Math.random() < 0.012 && player.kickCooldown <= 0) {
      const mates = squad.players.filter((p) => p !== player && p.role !== 'GK');
      const target = mates[Math.floor(Math.random() * mates.length)];
      Physics.passBall(ball, player, target, true);
      player.kickCooldown = 0.6;
      AudioFX.pass();
      return 'pass';
    }
    return null;
  }

  return { closestTo, ballCarrier, tick, decideWithBall };
})();
