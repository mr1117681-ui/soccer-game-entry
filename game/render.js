// render.js — everything drawn on the canvas: the crowd, the players in
// their kits, the ball with its speed trail and shadow, goal flashes and
// the on-screen messages. Also syncs the DOM scoreboard and Tide Meter.

const Render = (() => {
  let crowd = [];
  let cheerTimer = 0;
  let flashTimer = 0;
  let flashColor = '#ffffff';

  function initCrowd() {
    crowd = [];
    // Dots of fans around all four sides of the pitch.
    for (let x = 10; x < Pitch.WIDTH - 10; x += 14) {
      crowd.push({ x: x, y: 14 + Math.random() * 18, phase: Math.random() * 6, color: randomFanColor() });
      crowd.push({ x: x, y: Pitch.HEIGHT - 14 - Math.random() * 18, phase: Math.random() * 6, color: randomFanColor() });
    }
    for (let y = 40; y < Pitch.HEIGHT - 40; y += 14) {
      crowd.push({ x: 12 + Math.random() * 16, y: y, phase: Math.random() * 6, color: randomFanColor() });
      crowd.push({ x: Pitch.WIDTH - 12 - Math.random() * 16, y: y, phase: Math.random() * 6, color: randomFanColor() });
    }
  }

  function randomFanColor() {
    const palette = ['#ffe95e', '#ff9d5c', '#7df9ff', '#ff7d9e', '#b8ff7d', '#ffffff', '#c9a6ff'];
    return palette[Math.floor(Math.random() * palette.length)];
  }

  function cheer() {
    cheerTimer = 2.0;
  }

  function flash(color) {
    flashTimer = 0.5;
    flashColor = color;
  }

  function draw(ctx, state, time, dt) {
    if (cheerTimer > 0) cheerTimer -= dt;
    if (flashTimer > 0) flashTimer -= dt;

    Pitch.draw(ctx, time);
    drawCrowd(ctx, time);
    drawBall(ctx, state.ball);
    state.homeSquad.players.forEach((p) => drawPlayer(ctx, p, state));
    state.awaySquad.players.forEach((p) => drawPlayer(ctx, p, state));
    drawMessage(ctx, state.match);
    if (flashTimer > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashTimer * 0.5;
      ctx.fillRect(0, 0, Pitch.WIDTH, Pitch.HEIGHT);
      ctx.globalAlpha = 1;
    }
    syncHud(state);
  }

  function drawCrowd(ctx, time) {
    const excited = cheerTimer > 0;
    crowd.forEach((fan) => {
      const bounce = excited ? Math.abs(Math.sin(time * 12 + fan.phase)) * 10 : Math.sin(time * 2 + fan.phase) * 1.5;
      ctx.fillStyle = fan.color;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - bounce, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPlayer(ctx, player, state) {
    const team = player.team === 'home' ? Teams.HOME : Teams.AWAY;
    const isControlled = state.controlled === player;
    const isCarrier = state.carrier === player;

    // Ring under the controlled player and under the ball carrier.
    if (isControlled) {
      ctx.strokeStyle = '#ffe95e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isCarrier) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(player.x + 3, player.y + player.radius - 2, player.radius, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body: shirt circle with a darker shorts band.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.shorts;
    ctx.fillRect(player.x - player.radius, player.y + 2, player.radius * 2, 6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y - 1);

    // Stamina bar above the controlled player.
    if (isControlled) {
      const w = 30;
      const h = 4;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(player.x - w / 2, player.y - player.radius - 12, w, h);
      ctx.fillStyle = player.stamina > 30 ? '#7dff9e' : '#ff5c5c';
      ctx.fillRect(player.x - w / 2, player.y - player.radius - 12, w * (player.stamina / 100), h);
    }
  }

  function drawBall(ctx, ball) {
    // Speed trail: fading dots behind a fast ball.
    const speed = Physics.speed(ball);
    if (speed > 200) {
      ball.trail.forEach((pos, i) => {
        const alpha = (i / ball.trail.length) * 0.5;
        ctx.fillStyle = ball.tideShot
          ? 'rgba(255, 233, 94, ' + alpha + ')'
          : 'rgba(255, 255, 255, ' + alpha + ')';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - pos.z, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Shadow on the grass, shrinking as the ball rises.
    const shadowScale = Math.max(0.4, 1 - ball.z / 220);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 2, ball.radius * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // The ball itself, lifted by its height above the grass.
    const bx = ball.x;
    const by = ball.y - ball.z;
    ctx.fillStyle = ball.tideShot ? '#ffe95e' : '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Classic pentagon patches so the ball reads at speed.
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - 5, by - 4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + 5, by + 3, 2, 0, Math.PI * 2);
    ctx.fill();
    if (ball.tideShot) {
      ctx.strokeStyle = '#ffe95e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, ball.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawMessage(ctx, match) {
    if (!match.message || match.messageTimer <= 0) return;
    ctx.save();
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffe95e';
    ctx.fillText(match.message, Pitch.CENTER_X, 110);
    ctx.restore();
  }

  // Keep the DOM scoreboard, clock and Tide Meter in step with the match.
  function syncHud(state) {
    const match = state.match;
    const home = document.getElementById('score-home');
    const away = document.getElementById('score-away');
    const clock = document.getElementById('clock');
    const half = document.getElementById('half-label');
    const fill = document.getElementById('tide-fill');
    const stamina = document.getElementById('stamina-value');
    if (home) home.textContent = String(match.scoreHome);
    if (away) away.textContent = String(match.scoreAway);
    if (clock) clock.textContent = Match.clockText(match);
    if (half) half.textContent = match.state === 'fulltime' ? 'FULL TIME' : Match.halfLabel(match);
    if (fill) fill.style.width = match.tide + '%';
    if (stamina && state.controlled) {
      stamina.textContent = String(Math.round(state.controlled.stamina));
    }
  }

  return { initCrowd, cheer, flash, draw };
})();
