export type ActionName = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'cancel' | 'menu' | 'inventory';
export const DEFAULT_KEYS: Record<ActionName, string[]> = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  confirm: ['Enter', 'Space', 'KeyE'], cancel: ['Escape', 'Backspace'], menu: ['Escape', 'KeyM'], inventory: ['KeyI', 'KeyB'],
};
export const ACTION_NAMES: Record<ActionName, string> = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', confirm: 'Confirm / interact', cancel: 'Cancel / back', menu: 'Menu', inventory: 'Inventory' };
export const keyLabel = (c: string) => c.replace(/^Key|^Digit/, '').replace(/^Arrow(.*)/, (_m, d) => ({ Up: '↑', Down: '↓', Left: '←', Right: '→' })[d as string] ?? d);
