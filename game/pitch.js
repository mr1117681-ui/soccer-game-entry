// pitch.js — the field itself: dimensions, markings, goals, and drawing
// the striped night pitch with its lines, boxes and centre circle.

const Pitch = (() => {
  const WIDTH = 960;
  const HEIGHT = 600;
  const MARGIN = 46; // crowd apron around the playing area
  const LEFT = MARGIN;
  const TOP = MARGIN;
  const RIGHT = WIDTH - MARGIN;
  const BOTTOM = HEIGHT - MARGIN;
  const CENTER_X = (LEFT + RIGHT) / 2;
  const CENTER_Y = (TOP + BOTTOM) / 2;
  const GOAL_WIDTH = 150;
  const GOAL_DEPTH = 26;
  const GOAL_TOP = CENTER_Y - GOAL_WIDTH / 2;
  const GOAL_BOTTOM = CENTER_Y + GOAL_WIDTH / 2;

  function isInside(x, y) {
    return x >= LEFT && x <= RIGHT && y >= TOP && y <= BOTTOM;
  }

  function clampToField(x, y, radius) {
    return {
      x: Math.max(LEFT + radius, Math.min(RIGHT - radius, x)),
      y: Math.max(TOP + radius, Math.min(BOTTOM - radius, y)),
    };
  }

  // Which goal line the ball crossed, or null. Left goal belongs to the
  // away team (Coral Surge defends it); right goal to the home team.
  function goalCrossed(ball) {
    if (ball.y > GOAL_TOP && ball.y < GOAL_BOTTOM) {
      if (ball.x < LEFT - 4) return 'left';
      if (ball.x > RIGHT + 4) return 'right';
    }
    return null;
  }

  function draw(ctx, time) {
    drawGrass(ctx);
    drawMarkings(ctx);
    drawGoals(ctx, time);
  }

  function drawGrass(ctx) {
    ctx.fillStyle = '#0a7a3d';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // Mowing stripes across the playing area.
    const stripeWidth = (RIGHT - LEFT) / 12;
    for (let i = 0; i < 12; i++) {
      if (i % 2 === 0) continue;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(LEFT + i * stripeWidth, TOP, stripeWidth, BOTTOM - TOP);
    }
    // Neon floodlight glow at the corners.
    const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, 80, CENTER_X, CENTER_Y, 560);
    glow.addColorStop(0, 'rgba(120, 240, 255, 0.10)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawMarkings(ctx) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';

    // Outer boundary.
    ctx.strokeRect(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(CENTER_X, TOP);
    ctx.lineTo(CENTER_X, BOTTOM);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes and six-yard boxes, both ends.
    drawBox(ctx, LEFT, 110, 130, 200);
    drawBox(ctx, RIGHT - 130, 110, 130, 200);
    drawBox(ctx, LEFT, 60, 60, 100);
    drawBox(ctx, RIGHT - 60, 60, 60, 100);
    // Penalty spots.
    ctx.beginPath();
    ctx.arc(LEFT + 95, CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(RIGHT - 95, CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    drawCorner(ctx, LEFT, TOP, 0);
    drawCorner(ctx, RIGHT, TOP, Math.PI / 2);
    drawCorner(ctx, RIGHT, BOTTOM, Math.PI);
    drawCorner(ctx, LEFT, BOTTOM, Math.PI * 1.5);
  }

  function drawBox(ctx, x, y, w, h) {
    const boxTop = CENTER_Y - h;
    const boxBottom = CENTER_Y + h;
    ctx.strokeRect(x, boxTop, w, boxBottom - boxTop);
  }

  function drawCorner(ctx, x, y, startAngle) {
    ctx.beginPath();
    ctx.arc(x, y, 14, startAngle, startAngle + Math.PI / 2);
    ctx.stroke();
  }

  function drawGoals(ctx, time) {
    // Pulsing neon goal frames so the targets read at a glance.
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    drawOneGoal(ctx, LEFT - GOAL_DEPTH, GOAL_TOP, GOAL_DEPTH, GOAL_WIDTH, '#19e3ff', pulse);
    drawOneGoal(ctx, RIGHT, GOAL_TOP, GOAL_DEPTH, GOAL_WIDTH, '#ff6b4a', pulse);
  }

  function drawOneGoal(ctx, x, y, w, h, color, pulse) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.5 + 0.5 * pulse;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    // Net mesh.
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x, y + (h / 4) * i);
      ctx.lineTo(x + w, y + (h / 4) * i);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    WIDTH, HEIGHT, LEFT, TOP, RIGHT, BOTTOM, CENTER_X, CENTER_Y,
    GOAL_TOP, GOAL_BOTTOM, GOAL_DEPTH,
    isInside, clampToField, goalCrossed, draw,
  };
})();
