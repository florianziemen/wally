// Start button, steppers, presets and the sound toggle.

import { breakLength, clock, short } from '../format.js';
import { parseFieldInput, workoutSeconds } from '../settings.js';
import { byId } from './dom.js';

/** @typedef {import('../settings.js').NumericField} NumericField */

/** Hold a stepper this long before it starts repeating. */
const HOLD_DELAY_MS = 400;
/** Repeat interval while held, and the faster one after FAST_AFTER steps. */
const REPEAT_MS = 150;
const FAST_REPEAT_MS = 50;
const FAST_AFTER = 8;

/**
 * A tap runs step once; holding the button runs it repeatedly, faster after a
 * few steps. The click that follows a hold is swallowed so it doesn't add one more.
 * @param {HTMLButtonElement} button
 * @param {() => void} step
 */
function holdRepeat(button, step) {
  /** @type {ReturnType<typeof setTimeout>|undefined} */
  let timer;
  let held = false;
  let count = 0;
  const stop = () => clearTimeout(timer);
  const repeat = () => {
    held = true;
    step();
    count += 1;
    timer = setTimeout(repeat, count > FAST_AFTER ? FAST_REPEAT_MS : REPEAT_MS);
  };
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    stop();
    held = false;
    count = 0;
    timer = setTimeout(repeat, HOLD_DELAY_MS);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, stop);
  button.addEventListener('click', () => {
    if (held) held = false;
    else step();
  });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** @param {import('../store.js').Store} store */
export function initSettingsView(store) {
  const sound = byId('sound');

  for (const b of document.querySelectorAll('.stepper button')) {
    const btn = /** @type {HTMLButtonElement} */ (b);
    const field = /** @type {NumericField} */ (btn.dataset.f);
    const delta = Number(btn.dataset.d);
    holdRepeat(btn, () => store.updateSettings({ [field]: store.state.settings[field] + delta }));
  }

  /** @type {HTMLInputElement[]} */
  const inputs = [...document.querySelectorAll('.stepper input.val')].map(
    (i) => /** @type {HTMLInputElement} */ (i),
  );
  for (const input of inputs) {
    const field = /** @type {NumericField} */ (input.dataset.f);
    input.addEventListener('focus', () => {
      input.value = String(store.state.settings[field]);
      input.select();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'Escape') {
        input.value = String(store.state.settings[field]);
        input.blur();
      }
    });
    input.addEventListener('blur', () => {
      const value = parseFieldInput(field, input.value);
      if (value != null && value !== store.state.settings[field]) store.updateSettings({ [field]: value });
      else render();
    });
  }

  for (const b of document.querySelectorAll('[data-preset]')) {
    const [work, rest, rounds] = /** @type {HTMLElement} */ (b).dataset.preset.split(',').map(Number);
    b.addEventListener('click', () => store.updateSettings({ work, rest, rounds }));
  }

  sound.addEventListener('change', () => {
    store.updateSettings({ sound: /** @type {HTMLInputElement} */ (sound).checked });
  });

  function render() {
    const s = store.state.settings;
    const multi = s.sets > 1;
    const group = store.currentGroup();

    /** @type {Record<NumericField, string>} */
    const shown = {
      work: short(s.work),
      rest: s.rest ? short(s.rest) : 'none',
      rounds: String(s.rounds),
      sets: String(s.sets),
      setRest: s.setRest ? breakLength(s.setRest) : 'none',
    };
    // Leave a field alone while it is being typed in.
    for (const input of inputs) {
      if (input !== document.activeElement)
        input.value = shown[/** @type {NumericField} */ (input.dataset.f)];
    }
    byId('breakRow').classList.toggle('dim', !multi);

    const big = byId('startBig');
    big.textContent = `${multi ? `${s.sets} × ` : ''}${s.rounds} × ${short(s.work)}`;
    big.classList.toggle('compact', multi);

    const parts = [];
    if (group) parts.push(group.name);
    if (multi) {
      const brk = s.setRest ? `${breakLength(s.setRest)} break` : 'no extra break';
      parts.push(`${s.sets} sets of ${s.rounds}, ${brk}`);
    }
    parts.push(s.rest ? `${short(s.rest)} rest` : 'No rest');
    parts.push(`${clock(workoutSeconds(s))} total`, 'tap to start');
    byId('startSub').textContent = parts.join(' · ');

    /** @type {HTMLInputElement} */ (sound).checked = s.sound;
  }

  store.subscribe(render);
  render();
}
