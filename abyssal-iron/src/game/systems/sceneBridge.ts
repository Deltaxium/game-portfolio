import type { GameState } from './state';

export type SceneBridge = {
  getState: () => GameState;
};

export function createSceneBridge(state: GameState): SceneBridge {
  return {
    getState: () => state,
  };
}
