// input.js — keyboard and mouse controls. The human plays Neon Tide:
// WASD/arrows to move, X to pass, Space to shoot, Shift to sprint,
// Tab to switch player, click the pitch to pass there, Shift+click to shoot.

const Input = (() => {
  const keys = {};
  let clickTarget = null; // {x, y, shoot} set by a mouse click, consumed once
  let switchPressed = false;
  let passPressed = false;
  let shootPressed = false;

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  function attach(canvas, onRestart) {
    window.addEventListener('keydown', (e) => {
      const k = keyName(e);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!keys[k]) {
        if (k === 'Tab') switchPressed = true;
        if (k === 'x') passPressed = true;
        if (k === ' ') shootPressed = true;
        if (k === 'r' || k === 'R') onRestart();
      }
      keys[k] = true;
      AudioFX.unlock();
    });
    window.addEventListener('keyup', (e) => {
      keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      AudioFX.unlock();
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      clickTarget = {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
        shoot: e.shiftKey,
      };
    });
  }

  // Movement vector from the held keys, normalised.
  function moveVector() {
    let x = 0;
    let y = 0;
    if (keys['a'] || keys['ArrowLeft']) x -= 1;
    if (keys['d'] || keys['ArrowRight']) x += 1;
    if (keys['w'] || keys['ArrowUp']) y -= 1;
    if (keys['s'] || keys['ArrowDown']) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    return { x: x, y: y };
  }

  function sprinting() {
    return Boolean(keys['Shift']);
  }

  function takeSwitch() {
    const v = switchPressed;
    switchPressed = false;
    return v;
  }

  function takePass() {
    const v = passPressed;
    passPressed = false;
    return v;
  }

  function takeShoot() {
    const v = shootPressed;
    shootPressed = false;
    return v;
  }

  function takeClick() {
    const v = clickTarget;
    clickTarget = null;
    return v;
  }

  return {
    attach, moveVector, sprinting,
    takeSwitch, takePass, takeShoot, takeClick,
  };
})();
