// main.js — the game loop and wiring: possession, the human's controls,
// passing and shooting, goal detection and restarting the match.

const Game = (() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const state = {
    homeSquad: Teams.makeSquad(Teams.HOME),
    awaySquad: Teams.makeSquad(Teams.AWAY),
    ball: Physics.makeBall(),
    match: Match.makeMatch(),
    controlled: null,
    carrier: null,
    time: 0,
    lastPassTarget: null,
    lastPasser: null,
  };

  function allPlayers() {
    return state.homeSquad.players.concat(state.awaySquad.players);
  }

  function startMatch() {
    state.match = Match.makeMatch();
    Match.startKickoff(state.match, state.homeSquad, state.awaySquad, state.ball);
    state.controlled = AI.closestTo(state.homeSquad, state.ball.x, state.ball.y);
    state.carrier = null;
    state.lastPassTarget = null;
    state.lastPasser = null;
  }

  function switchPlayer() {
    const next = AI.closestTo(state.homeSquad, state.ball.x, state.ball.y);
    if (next) state.controlled = next;
  }

  function bestPassTarget(passer) {
    // The team-mate furthest up the pitch who is not marked tightly.
    const dir = Teams.HOME.attackDirection;
    let best = null;
    let bestScore = -Infinity;
    state.homeSquad.players.forEach((mate) => {
      if (mate === passer) return;
      const forward = (mate.x - passer.x) * dir;
      const nearestFoe = AI.closestTo(state.awaySquad, mate.x, mate.y);
      const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - mate.x, nearestFoe.y - mate.y) : 999;
      const score = forward + foeDist * 1.5;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    });
    return best;
  }

  function doPass(passer, target) {
    if (!target || passer.kickCooldown > 0) return;
    Physics.passBall(state.ball, passer, target, true);
    passer.kickCooldown = 0.5;
    state.lastPassTarget = target;
    state.lastPasser = passer;
    state.carrier = null;
    AudioFX.pass();
  }

  function doShoot(shooter) {
    if (shooter.kickCooldown > 0) return;
    const tide = state.match.tideReady;
    const goalX = Teams.HOME.attackDirection === 1 ? Pitch.RIGHT : Pitch.LEFT;
    Physics.shootBall(state.ball, goalX, tide);
    if (tide) Match.useTideShot(state.match);
    shooter.kickCooldown = 0.8;
    state.carrier = null;
    AudioFX.kick();
  }

  function humanControl(dt) {
    const player = state.controlled;
    if (!player) return;

    const vec = Input.moveVector();
    const sprint = Input.sprinting();
    if (vec.x !== 0 || vec.y !== 0) {
      const tx = player.x + vec.x * 100;
      const ty = player.y + vec.y * 100;
      Teams.moveToward(player, tx, ty, dt, sprint);
    } else {
      player.sprinting = false;
      player.stamina = Math.min(100, player.stamina + 14 * dt);
    }

    if (Input.takeSwitch()) switchPlayer();

    const hasBall = state.carrier === player;
    if (Input.takePass() && hasBall) {
      doPass(player, bestPassTarget(player));
    }
    if (Input.takeShoot() && hasBall) {
      doShoot(player);
    }

    const click = Input.takeClick();
    if (click && hasBall) {
      if (click.shoot) {
        doShoot(player);
      } else {
        // Click-pass: pass toward the clicked spot's nearest team-mate.
        const mate = AI.closestTo(state.homeSquad, click.x, click.y);
        if (mate && mate !== player) {
          doPass(player, mate);
        } else {
          Physics.kickToward(state.ball, click.x, click.y, Physics.PASS_SPEED, 40);
          player.kickCooldown = 0.5;
          state.carrier = null;
          AudioFX.pass();
        }
      }
    }
  }

  function tick(dt) {
    state.time += dt;
    const match = state.match;

    Match.update(match, dt, state.homeSquad, state.awaySquad, state.ball);

    if (match.state === 'playing') {
      Physics.update(state.ball, dt);
      allPlayers().forEach((p) => {
        Teams.applyKickCooldown(p, dt);
        Physics.collidePlayerBall(state.ball, p);
      });

      // Possession: who has the ball now?
      const previousCarrier = state.carrier;
      state.carrier = AI.ballCarrier(allPlayers(), state.ball);
      if (state.carrier) {
        // The ball sticks to the carrier's feet while they dribble.
        state.ball.x = state.carrier.x + state.carrier.facing * 16;
        state.ball.y = state.carrier.y + 10;
        state.ball.vx = 0;
        state.ball.vy = 0;
        // A completed pass fills the Tide Meter.
        if (state.lastPassTarget === state.carrier && state.lastPasser && state.lastPasser !== state.carrier) {
          Match.registerPass(match, state.lastPasser, state.carrier);
          state.lastPassTarget = null;
          state.lastPasser = null;
        }
        // The AI takes its turn with the ball.
        if (state.carrier.team === 'away') {
          AI.decideWithBall(state.carrier, state.awaySquad, state.ball, false);
        }
      } else if (previousCarrier && state.lastPassTarget) {
        // The pass was intercepted or ran loose; it no longer counts.
        state.lastPassTarget = null;
        state.lastPasser = null;
      }

      // Keep the controlled player near the action.
      if (state.controlled && state.controlled.team === 'home' && state.carrier && state.carrier.team === 'away') {
        const nearest = AI.closestTo(state.homeSquad, state.ball.x, state.ball.y);
        if (nearest && nearest !== state.controlled) state.controlled = nearest;
      }

      humanControl(dt);
      allPlayers().forEach((p) => {
        if (p === state.controlled) return;
        const squad = p.team === 'home' ? state.homeSquad : state.awaySquad;
        AI.tick(p, squad, null, state.carrier, state.ball, dt);
      });

      // Goal?
      const crossed = Pitch.goalCrossed(state.ball);
      if (crossed) {
        const side = crossed === 'right' ? 'right' : 'left';
        Render.cheer();
        Render.flash(crossed === 'right' ? '#19e3ff' : '#ff6b4a');
        Match.scoreGoal(match, side, state.homeSquad, state.awaySquad, state.ball);
      }
    }

    // Clamp everyone inside the field.
    allPlayers().forEach((p) => {
      const clamped = Pitch.clampToField(p.x, p.y, p.radius);
      p.x = clamped.x;
      p.y = clamped.y;
    });

    Render.draw(ctx, state, state.time, dt);
  }

  let lastTime = 0;
  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
    lastTime = timestamp;
    tick(dt);
    window.requestAnimationFrame(loop);
  }

  function boot() {
    Render.initCrowd();
    Input.attach(canvas, startMatch);
    startMatch();
    window.requestAnimationFrame(loop);
  }

  boot();
  return { state, startMatch };
})();
