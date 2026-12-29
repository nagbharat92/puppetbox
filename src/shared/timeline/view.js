import './view.css';
import {clampTime, formatTime, pointerTime, rulerTicks} from './geometry.js';

/**
 * Controlled ruler/waveform/playhead. No audio, RAF, storage, production model,
 * event editing, snapping or global keyboard listener. Explicit update after resize.
 * Peaks are existing normalized mono magnitudes; no decoding or analysis here.
 */
export function createTimelineView({onSeek, onScrub, onScrubEnd, label = 'Narration timeline'}) {
  const root = document.createElement('div');
  root.className = 'pb-timeline';
  root.tabIndex = 0;
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-label', label);
  const ruler = document.createElement('div');
  ruler.className = 'pb-ruler';
  ruler.setAttribute('aria-hidden', 'true');
  const wave = document.createElement('canvas');
  wave.className = 'pb-waveform';
  wave.setAttribute('aria-hidden', 'true');
  const playhead = document.createElement('div');
  playhead.className = 'pb-playhead';
  playhead.setAttribute('aria-hidden', 'true');
  root.append(ruler, wave, playhead);
  let state, pointerId = null;
  const seek = event => {
    if (!state?.ready) return;
    const time=pointerTime(event.clientX, root.getBoundingClientRect(), state.scale, state.duration);
    onSeek?.(time);onScrub?.(time);
  };
  root.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !state?.ready) return;
    pointerId = event.pointerId;
    root.setPointerCapture(pointerId);
    seek(event);
  });
  root.addEventListener('pointermove', event => { if (event.pointerId === pointerId) seek(event); });
  const finish = event => { if (event.pointerId === pointerId) {pointerId = null;onScrubEnd?.();} };
  root.addEventListener('pointerup', finish);
  root.addEventListener('pointercancel', finish);
  root.addEventListener('lostpointercapture', finish);
  root.addEventListener('keydown', event => {
    if(event.key==='Escape'&&pointerId!==null){pointerId=null;onScrubEnd?.();event.preventDefault();return;}
    if (!state?.ready || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const time = event.key === 'Home' ? 0 : event.key === 'End' ? state.duration :
      state.time + (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? .5 : .05);
    const bounded=clampTime(time,state.duration);onSeek?.(bounded);onScrub?.(bounded);
  });
  const updateTime = time => {
    if (!state) return;
    state.time = clampTime(time, state.duration);
    root.setAttribute('aria-valuenow', String(state.time));
    root.setAttribute('aria-valuetext', formatTime(state.time));
    playhead.style.left = state.scale.timeToX(state.time) + 'px';
  };
  const update = ({time = 0, duration = 0, scale, peaks = [], ready = false}) => {
    state = {time, duration, scale, ready};
    root.setAttribute('aria-valuemin', '0');
    root.setAttribute('aria-valuemax', String(duration));
    root.setAttribute('aria-disabled', String(!ready));
    updateTime(time);
    ruler.replaceChildren(...rulerTicks(duration, scale).map(tick => {
      const node = document.createElement('span');
      node.className = 'pb-tick';
      node.style.left = tick.x + 'px';
      node.textContent = formatTime(tick.time, 1);
      return node;
    }));
    const ratio = window.devicePixelRatio || 1;
    wave.width = Math.max(1, Math.round(wave.clientWidth * ratio));
    wave.height = Math.max(1, Math.round(wave.clientHeight * ratio));
    const context = wave.getContext('2d');
    context.strokeStyle = getComputedStyle(wave).getPropertyValue('--pb-waveform-color').trim() || getComputedStyle(root).getPropertyValue('--pb-muted').trim();
    context.lineWidth = ratio;
    context.beginPath();
    peaks.forEach((peak, index) => {
      const x = (scale.timeToX(index / peaks.length * duration) - scale.origin) * ratio;
      const magnitude = Math.max(0, Math.min(1, Number.isFinite(peak) ? peak : 0)) * wave.height * .4;
      context.moveTo(x, wave.height / 2 - magnitude);
      context.lineTo(x, wave.height / 2 + magnitude);
    });
    context.stroke();
  };
  return {element: root, update, updateTime};
}
