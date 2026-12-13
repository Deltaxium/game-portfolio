export type InputAction = 'confirm' | 'cancel' | 'pause';

export type InputIntent = {
  action: InputAction;
  pressed: boolean;
};
