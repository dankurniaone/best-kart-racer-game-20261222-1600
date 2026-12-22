// Keyboard input with held keys and one-frame presses.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'item', KeyE: 'item', KeyX: 'item',
  ShiftLeft: 'drift', ShiftRight: 'drift', KeyZ: 'drift',
  KeyP: 'pause', Escape: 'pause',
  KeyR: 'restart',
  Enter: 'confirm',
  KeyM: 'mute',
};

export class Input {
  constructor(target) {
    this.held = new Set();
    this.fresh = new Set();
    window.addEventListener('keydown', (event) => {
      const action = KEYMAP[event.code];
      if (!action) return;
      event.preventDefault();
      if (!this.held.has(action)) this.fresh.add(action);
      this.held.add(action);
    });
    window.addEventListener('keyup', (event) => {
      const action = KEYMAP[event.code];
      if (action) this.held.delete(action);
    });
    window.addEventListener('blur', () => this.held.clear());
    target.tabIndex = 0;
  }

  down(action) { return this.held.has(action); }
  pressed(action) { return this.fresh.has(action); }
  endFrame() { this.fresh.clear(); }
}
