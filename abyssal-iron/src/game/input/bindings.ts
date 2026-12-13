import type { InputAction } from './actions';

export const keyboardBindings = new Map<string, InputAction>([
  ['Enter', 'confirm'],
  ['Escape', 'cancel'],
  ['KeyP', 'pause'],
]);
