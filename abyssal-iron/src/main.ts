import './styles.css';
import { createGame } from './game/createGame';
import { mountShellOverlay } from './game/ui/shellOverlay';

const gameRoot = document.querySelector<HTMLElement>('#game-root');
const uiRoot = document.querySelector<HTMLElement>('#ui-root');

if (!gameRoot || !uiRoot) {
  throw new Error('Abyssal Iron game root elements are missing.');
}

mountShellOverlay(uiRoot);

const game = createGame(gameRoot);

window.addEventListener('beforeunload', () => {
  game.destroy(true);
});
