// physics.js — the ball: kicking, passing, shooting, bouncing off the
// posts and the field edges, and the rising-ball (z height) that makes a
// shot visibly lift off the grass.

const Physics = (() => {
  const BALL_RADIUS = 9;
  const FRICTION = 0.985; // per frame at 60 fps, scaled by dt below
  const STOP_SPEED = 6;
  const PASS_SPEED = 420;
  const SHOT_SPEED = 640;
  const TIDE_SHOT_SPEED = 820;
  const GRAVITY = 520; // pulls a rising ball back down

  function makeBall() {
    return {
      x: Pitch.CENTER_X,
      y: Pitch.CENTER_Y,
      z: 0, // height above the grass
      vz: 0,
      vx: 0,
      vy: 0,
      radius: BALL_RADIUS,
      trail: [], // recent positions, drawn as a speed trail
      tideShot: false,
    };
  }

  function resetBall(ball) {
    ball.x = Pitch.CENTER_X;
    ball.y = Pitch.CENTER_Y;
    ball.z = 0;
    ball.vz = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail = [];
    ball.tideShot = false;
  }

  function kickToward(ball, tx, ty, speed, lift) {
    const dx = tx - ball.x;
    const dy = ty - ball.y;
    const dist = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / dist) * speed;
    ball.vy = (dy / dist) * speed;
    ball.vz = lift || 0;
    ball.tideShot = speed >= TIDE_SHOT_SPEED;
  }

  function passBall(ball, from, target, lead) {
    const tx = target.x + (lead ? target.vx * 0.25 : 0);
    const ty = target.y + (lead ? target.vy * 0.25 : 0);
    kickToward(ball, tx, ty, PASS_SPEED, 40);
  }

  function shootBall(ball, goalX, tideShot) {
    const aimY = Pitch.CENTER_Y + (Math.random() - 0.5) * 90;
    const speed = tideShot ? TIDE_SHOT_SPEED : SHOT_SPEED;
    kickToward(ball, goalX, aimY, speed, tideShot ? 260 : 170);
  }

  function update(ball, dt) {
    // Remember the trail for the speed effect.
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 10) ball.trail.shift();

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Height: a lifted ball rises then falls back to the grass.
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= GRAVITY * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
        ball.tideShot = false;
      }
    }

    // Friction, frame-rate independent.
    const damp = Math.pow(FRICTION, dt * 60);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED) {
      ball.vx = 0;
      ball.vy = 0;
    }

    bounceOffWalls(ball);
  }

  function bounceOffWalls(ball) {
    // Top and bottom touchlines bounce the ball back in.
    if (ball.y < Pitch.TOP + ball.radius) {
      ball.y = Pitch.TOP + ball.radius;
      ball.vy = Math.abs(ball.vy) * 0.7;
    }
    if (ball.y > Pitch.BOTTOM - ball.radius) {
      ball.y = Pitch.BOTTOM - ball.radius;
      ball.vy = -Math.abs(ball.vy) * 0.7;
    }
    // End lines bounce too, except inside the goal mouth, where the
    // ball may cross the line and score.
    const inMouth = ball.y > Pitch.GOAL_TOP && ball.y < Pitch.GOAL_BOTTOM;
    if (!inMouth) {
      if (ball.x < Pitch.LEFT + ball.radius) {
        ball.x = Pitch.LEFT + ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.7;
      }
      if (ball.x > Pitch.RIGHT - ball.radius) {
        ball.x = Pitch.RIGHT - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.7;
      }
    }
    // Goal posts: the ball pings off the two posts of each goal.
    bounceOffPost(ball, Pitch.LEFT, Pitch.GOAL_TOP);
    bounceOffPost(ball, Pitch.LEFT, Pitch.GOAL_BOTTOM);
    bounceOffPost(ball, Pitch.RIGHT, Pitch.GOAL_TOP);
    bounceOffPost(ball, Pitch.RIGHT, Pitch.GOAL_BOTTOM);
  }

  function bounceOffPost(ball, px, py) {
    const dx = ball.x - px;
    const dy = ball.y - py;
    const dist = Math.hypot(dx, dy);
    const min = ball.radius + 4;
    if (dist > 0 && dist < min) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = px + nx * min;
      ball.y = py + ny * min;
      const dot = ball.vx * nx + ball.vy * ny;
      ball.vx -= 2 * dot * nx;
      ball.vy -= 2 * dot * ny;
      ball.vx *= 0.8;
      ball.vy *= 0.8;
    }
  }

  // Soft collision: a player body pushes the ball away a little.
  function collidePlayerBall(ball, player) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const dist = Math.hypot(dx, dy);
    const min = ball.radius + player.radius;
    if (dist > 0 && dist < min && ball.z < 20) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = player.x + nx * min;
      ball.y = player.y + ny * min;
      const push = Math.hypot(player.vx, player.vy) * 0.4 + 40;
      ball.vx += nx * push;
      ball.vy += ny * push;
    }
  }

  function speed(ball) {
    return Math.hypot(ball.vx, ball.vy);
  }

  return {
    BALL_RADIUS, PASS_SPEED, SHOT_SPEED, TIDE_SHOT_SPEED,
    makeBall, resetBall, kickToward, passBall, shootBall, update,
    collidePlayerBall, speed,
  };
})();
