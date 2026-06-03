export class InputController {
  constructor(target = window) {
    this.handlers = new Set();
    this.touchStart = null;
    this.swipeThreshold = 28;

    target.addEventListener("keydown", (e) => this._onKey(e));
    target.addEventListener("touchstart", (e) => this._onTouchStart(e), { passive: false });
    target.addEventListener("touchend", (e) => this._onTouchEnd(e), { passive: false });
  }

  onAction(handler) {
    this.handlers.add(handler);
  }

  _emit(action) {
    for (const handler of this.handlers) handler(action);
  }

  _onKey(e) {
    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        this._emit("left");
        break;
      case "ArrowRight":
      case "KeyD":
        this._emit("right");
        break;
      case "ArrowUp":
      case "KeyW":
      case "Space":
        e.preventDefault();
        this._emit("jump");
        break;
      case "ArrowDown":
      case "KeyS":
        this._emit("slide");
        break;
      case "Enter":
        this._emit("confirm");
        break;
      default:
        return;
    }
  }

  _onTouchStart(e) {
    const t = e.changedTouches[0];
    this.touchStart = { x: t.clientX, y: t.clientY };
  }

  _onTouchEnd(e) {
    if (!this.touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - this.touchStart.x;
    const dy = t.clientY - this.touchStart.y;
    this.touchStart = null;

    if (Math.abs(dx) < this.swipeThreshold && Math.abs(dy) < this.swipeThreshold) {
      this._emit("tap");
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      this._emit(dx > 0 ? "right" : "left");
    } else {
      this._emit(dy > 0 ? "slide" : "jump");
    }
  }
}
