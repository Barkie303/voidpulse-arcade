// Keyboard and mouse state with edge detection. Produces the same input shape the autopilot uses.
export function createInput(canvas, toArena) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 480, y: 300, down: false, rightDown: false };
  let clicked = false;

  window.addEventListener("keydown", (event) => {
    const code = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) event.preventDefault();
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("mousemove", (event) => {
    const p = toArena(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener("mousedown", (event) => {
    if (event.button === 0) { mouse.down = true; clicked = true; }
    if (event.button === 2) { mouse.rightDown = true; pressed.add("MouseRight"); }
  });
  window.addEventListener("mouseup", (event) => {
    if (event.button === 0) mouse.down = false;
    if (event.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  return {
    // Called once per fixed step; returns the input frame and clears one-shot edges.
    read() {
      let moveX = 0;
      let moveY = 0;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;
      if (keys.has("KeyW") || keys.has("ArrowUp")) moveY -= 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) moveY += 1;
      const frame = {
        moveX,
        moveY,
        aimX: mouse.x,
        aimY: mouse.y,
        fire: mouse.down || keys.has("Space"),
        dash: pressed.has("ShiftLeft") || pressed.has("ShiftRight") || pressed.has("MouseRight"),
        bomb: pressed.has("KeyE"),
        pause: pressed.has("KeyP"),
        mute: pressed.has("KeyM"),
        start: pressed.has("Enter") || clicked,
        restart: pressed.has("KeyR") || pressed.has("Enter") || clicked,
      };
      pressed.clear();
      clicked = false;
      return frame;
    },
  };
}

export function idleInput() {
  return { moveX: 0, moveY: 0, aimX: 480, aimY: 200, fire: false, dash: false, bomb: false, pause: false, mute: false, start: false, restart: false };
}
