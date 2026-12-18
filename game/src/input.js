// Keyboard + mouse input: a small action queue the loop drains each frame,
// plus the pointer position for card hover. Keys 1-5 play a hand card,
// Space/Enter ends the turn (or starts on the title screen), R restarts,
// P pauses, M mutes.
export const ACTION_CONFIRM = 1;
export const ACTION_END_TURN = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  let actions = 0;
  const played = []; // hand indexes queued by keys 1-5
  const mouse = { x: -1, y: -1, clicked: false, clickX: 0, clickY: 0 };

  function keydown(e) {
    if (e.repeat) return;
    const k = e.key;
    if (k === 'Enter' || k === ' ') { actions |= ACTION_CONFIRM | ACTION_END_TURN; e.preventDefault(); }
    else if (k === 'p' || k === 'P' || k === 'Escape') actions |= ACTION_PAUSE;
    else if (k === 'r' || k === 'R') actions |= ACTION_RESTART;
    else if (k === 'm' || k === 'M') actions |= ACTION_MUTE;
    else if (k >= '1' && k <= '5') played.push(Number(k) - 1);
  }

  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  function mousemove(e) {
    const p = toLocal(e);
    mouse.x = p.x; mouse.y = p.y;
  }

  function mousedown(e) {
    const p = toLocal(e);
    mouse.x = p.x; mouse.y = p.y;
    mouse.clicked = true; mouse.clickX = p.x; mouse.clickY = p.y;
  }

  window.addEventListener('keydown', keydown);
  canvas.addEventListener('mousemove', mousemove);
  canvas.addEventListener('mousedown', mousedown);

  return {
    mouse,
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takePlayed() {
      return played.splice(0, played.length);
    },
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
  };
}
