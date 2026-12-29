import './components.css';
import {createIcon} from './icons.js';

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/** Native controls, explicit callbacks, no storage, global listeners or application state. */
export function createButton({label, onClick, pressed, disabled = false, title = label}) {
  const button = element('button', 'pb-button', label);
  button.type = 'button';
  button.title = title;
  button.disabled = disabled;
  button.setAttribute('aria-label', label);
  if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

/** Icon-only native button; label is mandatory and also provides its tooltip. */
export function createIconButton({icon, label, ...options}) {
  if (!label) throw new TypeError('Icon buttons require an accessible label');
  const button = createButton({label,...options});
  button.classList.add('pb-icon-button');
  button.replaceChildren(createIcon(icon));
  return button;
}

/** onChange(value, event): numbers for range/number, booleans for checkbox, strings otherwise. */
export function createField({label, type = 'text', value = '', options = [], min, max, step, disabled = false, onChange}) {
  const field = element('label', 'pb-field');
  field.dataset.type = type;
  field.append(element('span', '', label));
  const input = element(type === 'select' ? 'select' : 'input', 'pb-input');
  if (type === 'select') {
    for (const option of options) {
      const [key, text] = Array.isArray(option) ? option : [option, option];
      input.append(new Option(text, key));
    }
  } else input.type = type;
  for (const [key, number] of Object.entries({min, max, step})) if (number !== undefined) input[key] = String(number);
  if (type === 'checkbox') input.checked = Boolean(value);
  else input.value = String(value);
  input.disabled = disabled;
  input.setAttribute('aria-label', label);
  input.addEventListener(['checkbox', 'select'].includes(type) ? 'change' : 'input', event => {
    const next = type === 'checkbox' ? input.checked : ['number', 'range'].includes(type) ? input.valueAsNumber : input.value;
    if (typeof next === 'number' && !Number.isFinite(next)) return;
    onChange?.(next, event);
  });
  field.append(input);
  return {element: field, input};
}

export function createSection({label, open = false}) {
  const section = element('details', 'pb-section');
  section.open = open;
  section.append(element('summary', '', label));
  const body = element('div', 'pb-section-body');
  section.append(body);
  return {element: section, body};
}

export function createStatus({text = '', error = false} = {}) {
  const status = element('p', 'pb-status');
  status.setAttribute('role', 'status');
  const update = ({text = '', error = false}) => {
    status.textContent = text;
    status.dataset.error = String(error);
  };
  update({text, error});
  return {element: status, update};
}

/** Controlled presentation only. Owner decides restart/seek/pause semantics. */
export function createTransport({onToggle, onRestart, onSeek, formatTime}) {
  const root = element('div', 'pb-transport');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Playback controls');
  const play = createIconButton({icon:'play',label: 'Play', onClick: onToggle});
  const restart = createIconButton({icon:'restart',label: 'Restart', onClick: onRestart});
  const seek = createField({label: 'Playback position', type: 'range', min: 0, max: 0, step: .001, value: 0, onChange: onSeek});
  const clock = element('output', '');
  root.append(play, restart, seek.element, clock);
  const update = ({time = 0, duration = 0, paused = true, ready = false}) => {
    const label = paused ? 'Play' : 'Pause';
    if (play.getAttribute('aria-label') !== label) play.replaceChildren(createIcon(paused ? 'play' : 'pause'));
    play.setAttribute('aria-label', label);
    play.title = label;
    play.disabled = restart.disabled = seek.input.disabled = !ready;
    seek.input.max = String(duration);
    seek.input.value = String(time);
    clock.textContent = `${formatTime(time)} / ${formatTime(duration)}`;
  };
  update({});
  return {element: root, update};
}
