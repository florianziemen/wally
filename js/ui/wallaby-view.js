// The wallaby on the main page: greets the user when the page opens.
// His size follows the last week's exercise.

import { fightState } from '../fight.js';
import { greeting } from '../motivation.js';
import { activeSeason } from '../seasons.js';
import { wallySize } from '../stats.js';
import { byId, showWally } from './dom.js';

/**
 * @param {import('../store.js').Store} store
 * @param {() => Date} [now]
 */
export function initWallabyView(store, now = () => new Date()) {
  const box = byId('wb-home');
  const render = () => {
    const { log } = store.state;
    showWally(box, fightState(log, now()).zombie, activeSeason(now())?.outfit, wallySize(log, now()));
  };
  store.subscribe(render);
  render();
  byId('wb-home-text').textContent = greeting(store.state.log, now());
  byId('wb-close').addEventListener('click', () => {
    box.hidden = true;
  });
}
