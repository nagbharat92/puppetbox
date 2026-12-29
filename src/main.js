import './demo-navigation.js';
import './style.css';
import { SPRITES, cellForCue } from './mapping.js';
import { cueAt, clamp, formatTime } from './timing.js';

const $ = id => document.getElementById(id);
const audio = $('audio');
let samples = [], selected = null, ready = false, rows = 2, columns = 4;
let manualCell = null, activeCell = 0, activeCue = 'X', frame = 0;
let loadSequence = 0, offset = 0, cueElements = [];
let sheetWidth = 1200, sheetHeight = 675;

function fail(error) {
  console.error(error);
  $('status').textContent = `Could not prepare playback: ${error.message}. Reload assets to retry.`;
  $('retry').hidden = false;
}
async function fetchOK(url, type = 'json') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} (${response.status})`);
  return response[type]();
}
function updateSprite(cell, cue) {
  cell = clamp(cell, 0, rows * columns - 1);
  activeCell = cell; activeCue = cue;
  const col = cell % columns, row = Math.floor(cell / columns);
  // A fixed clipped viewport, with only source-image position changing.
  $('face').style.left = `${-col * 100}%`;
  $('face').style.top = `${-row * 100}%`;
  const name = SPRITES[cell]?.name ?? `Cell ${cell + 1}`;
  $('portrait').setAttribute('aria-label', `Bharat, ${name}`);
  $('portrait').dataset.cell = cell;
  $('pose-name').textContent = name;
  $('cue-label').textContent = cue;
  $('cue-shape').textContent = name;
  $('preview-mode').textContent = manualCell === null ? 'Timeline driven' : 'Manual preview';
  [...$('sheet-grid').children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === cell)));
}
function renderClock() {
  if (!selected) return;
  const time = audio.currentTime;
  if (manualCell === null) updateSprite(cellForCue(cueAt(selected.cues, time, offset)), cueAt(selected.cues, time, offset));
  $('playhead').style.left = `${clamp(time / selected.duration, 0, 1) * 100}%`;
  $('current-time').textContent = formatTime(time);
  $('timeline').setAttribute('aria-valuenow', time.toFixed(3));
  $('timeline').setAttribute('aria-valuetext', `${formatTime(time)} of ${formatTime(selected.duration)}`);
  cueElements.forEach(({ element, cue }) => element.classList.toggle('active', manualCell === null && time - offset >= cue.start && time - offset < cue.end));
}
function tick() { renderClock(); if (!audio.paused) frame = requestAnimationFrame(tick); }
function setTransport() {
  const playing = !audio.paused;
  $('play-text').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  $('play-icon').innerHTML = playing ? '<path d="M4 3h3v10H4zm5 0h3v10H9z" fill="currentColor"/>' : '<path d="M4 2.5 13 8l-9 5.5Z" fill="currentColor"/>';
  [...$('sheet-grid').children].forEach(button => button.disabled = playing);
}
async function togglePlayback() {
  if (!ready) return;
  if (!audio.paused) { audio.pause(); return; }
  manualCell = null;
  if (audio.ended || audio.currentTime >= selected.duration - .001) audio.currentTime = 0;
  renderClock();
  try { await audio.play(); } catch (error) { $('status').textContent = `Playback did not start: ${error.message}. Try Play again.`; }
}
audio.addEventListener('play', () => { cancelAnimationFrame(frame); setTransport(); tick(); });
audio.addEventListener('pause', () => { cancelAnimationFrame(frame); setTransport(); renderClock(); });
audio.addEventListener('ended', () => { manualCell = null; setTransport(); renderClock(); });
audio.addEventListener('seeked', renderClock);
audio.addEventListener('timeupdate', () => { if (audio.paused) renderClock(); });
audio.addEventListener('error', () => { if (audio.error) fail(new Error(`Audio error ${audio.error.code}`)); });
$('play').addEventListener('click', togglePlayback);
$('retry').addEventListener('click', () => location.reload());
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  // Buttons have native Space activation; suppress that to avoid double toggles.
  event.preventDefault(); togglePlayback();
});

function buildSheetGrid() {
  $('sheet-grid').replaceChildren();
  $('sheet-grid').style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
  $('sheet-grid').style.gridTemplateRows = `repeat(${rows}, 1fr)`;
  $('face').style.width = `${columns * 100}%`;
  $('face').style.height = `${rows * 100}%`;
  const cellRatio = (sheetWidth / columns) / (sheetHeight / rows);
  $('portrait').style.aspectRatio = cellRatio;
  $('portrait').style.setProperty('--cell-ratio', cellRatio);
  for (let i = 0; i < rows * columns; i++) {
    const button = document.createElement('button');
    const name = SPRITES[i]?.name ?? `Cell ${i + 1}`;
    button.type = 'button'; button.title = name;
    button.setAttribute('aria-label', `Preview cell ${i + 1}: ${name}`);
    button.innerHTML = `<span>${i + 1}</span>`;
    button.addEventListener('click', () => { if (!audio.paused) return; manualCell = i; updateSprite(i, 'Manual'); renderClock(); });
    $('sheet-grid').append(button);
  }
  $('grid-summary').textContent = `${columns} × ${rows}`;
  updateSprite(manualCell ?? cellForCue(activeCue), manualCell === null ? activeCue : 'Manual');
  setTransport();
}
for (const id of ['rows', 'columns']) $(id).addEventListener('change', () => {
  const value = Number($(id).value);
  if (!Number.isFinite(value)) { $(id).value = id === 'rows' ? rows : columns; return; }
  const count = clamp(Math.round(value), 1, 8); $(id).value = count;
  if (id === 'rows') rows = count; else columns = count;
  if (manualCell !== null) manualCell = clamp(manualCell, 0, rows * columns - 1);
  buildSheetGrid(); renderClock();
});
$('speed').addEventListener('change', () => audio.playbackRate = Number($('speed').value));
$('loop').addEventListener('change', () => audio.loop = $('loop').checked);
$('offset').addEventListener('input', () => {
  const value = Number($('offset').value);
  if (!Number.isFinite(value)) return;
  offset = clamp(value, -1000, 1000) / 1000;
  buildCues(); renderClock();
});
$('offset').addEventListener('change', () => $('offset').value = Math.round(offset * 1000));

function buildRuler() {
  if (!selected) return;
  $('ruler').replaceChildren();
  const width = $('timeline').clientWidth;
  const interval = width / selected.duration > 150 ? .5 : 1;
  for (let t = 0; t < selected.duration - .12; t += interval) {
    const mark = document.createElement('span');
    mark.style.left = `${t / selected.duration * 100}%`; mark.textContent = `${t.toFixed(t % 1 ? 1 : 0)}`;
    $('ruler').append(mark);
  }
  const end = document.createElement('span');end.className = 'end-mark';end.textContent = `${selected.duration.toFixed(2)}s`;$('ruler').append(end);
}
function drawWaveform() {
  if (!selected) return;
  const canvas = $('waveform'), rect = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d');ctx.scale(dpr, dpr);
  ctx.strokeStyle = '#424242';ctx.lineWidth = 1;ctx.beginPath();ctx.moveTo(0, rect.height / 2);ctx.lineTo(rect.width, rect.height / 2);ctx.stroke();
  const peaks = selected.peaks, max = Math.max(.1, ...peaks.flat().map(Math.abs));
  ctx.strokeStyle = '#b0b0b0';ctx.lineWidth = Math.max(1, rect.width / peaks.length);
  ctx.beginPath();
  peaks.forEach(([min, maxPeak], i) => { const x = i / peaks.length * rect.width;ctx.moveTo(x, rect.height / 2 - maxPeak / max * rect.height * .42);ctx.lineTo(x, rect.height / 2 - min / max * rect.height * .42); });
  ctx.stroke();
}
function buildCues() {
  if (!selected) return;
  $('cues').replaceChildren();cueElements = [];
  selected.cues.forEach(cue => {
    const start = clamp(cue.start + offset, 0, selected.duration), end = clamp(cue.end + offset, 0, selected.duration);
    if (end <= start) return;
    const element = document.createElement('div');element.className = 'cue';
    element.dataset.value = cue.value;
    element.style.left = `${start / selected.duration * 100}%`;element.style.width = `${(end - start) / selected.duration * 100}%`;
    element.textContent = cue.value;element.title = `${cue.value} · ${SPRITES[cellForCue(cue.value)].name} · ${start.toFixed(3)}–${end.toFixed(3)}s`;
    $('cues').append(element);cueElements.push({ element, cue });
  });
}
function seek(time) {
  if (!ready) return;
  audio.pause();manualCell = null;audio.currentTime = clamp(time, 0, selected.duration);renderClock();
}
const timeline = $('timeline');
function seekPointer(event) {
  const rect = timeline.getBoundingClientRect();seek((event.clientX - rect.left) / rect.width * selected.duration);
}
let dragging = false;
timeline.addEventListener('pointerdown', event => {
  if (!ready || event.button !== 0) return;
  event.preventDefault();dragging = true;timeline.focus({ preventScroll: true });timeline.setPointerCapture(event.pointerId);seekPointer(event);
});
timeline.addEventListener('pointermove', event => { if (dragging) seekPointer(event); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) timeline.addEventListener(name, () => dragging = false);
timeline.addEventListener('keydown', event => {
  if (!ready) return;
  const step = event.shiftKey ? .5 : .05;
  if (event.key === 'ArrowLeft') seek(audio.currentTime - step);
  else if (event.key === 'ArrowRight') seek(audio.currentTime + step);
  else if (event.key === 'Home') seek(0);
  else if (event.key === 'End') seek(selected.duration);
  else return;
  event.preventDefault();
});

async function selectSample(index) {
  const sequence = ++loadSequence;ready = false;audio.pause();manualCell = null;
  selected = samples[index];$('play').disabled = true;
  $('status').textContent = 'Loading recording…';
  audio.src = selected.blobURL;audio.load();
  audio.playbackRate = Number($('speed').value);audio.loop = $('loop').checked;
  $('transcript').textContent = selected.transcript;
  $('speaker').textContent = `CMU ARCTIC · ${selected.speaker}`;
  $('source').href = selected.sourcePage;
  $('duration').textContent = formatTime(selected.duration);
  timeline.setAttribute('aria-valuemax', selected.duration.toFixed(3));
  buildCues();buildRuler();drawWaveform();updateSprite(0, 'X');renderClock();
  await new Promise((resolve, reject) => {
    const cleanup = () => {audio.removeEventListener('loadedmetadata', success);audio.removeEventListener('error', failure);clearTimeout(timer);};
    const success = () => {cleanup();resolve();}, failure = () => {cleanup();reject(new Error('Recording could not load'));};
    const timer = setTimeout(() => {cleanup();reject(new Error('Recording load timed out'));}, 10000);
    audio.addEventListener('loadedmetadata', success);audio.addEventListener('error', failure);
    if (audio.readyState >= 1) success();
  });
  if (sequence !== loadSequence) return;
  // WAV clock and exact duration take precedence over rounded Rhubarb metadata.
  selected.duration = audio.duration;
  ready = true;$('play').disabled = false;
  $('status').textContent = 'Local assets ready';
  updateSprite(0, 'X');setTransport();
}
$('sample').addEventListener('change', () => selectSample(Number($('sample').value)).catch(fail));
new ResizeObserver(() => { buildRuler();drawWaveform(); }).observe(timeline);
async function init() {
  const image = $('face');await image.decode();sheetWidth = image.naturalWidth;sheetHeight = image.naturalHeight;buildSheetGrid();
  const manifest = await fetchOK('/assets/audio/samples_v01.json');
  samples = await Promise.all(manifest.map(async sample => {
    const [cues, waveform, blob] = await Promise.all([fetchOK(sample.base + 'cues.json'),fetchOK(sample.base + 'waveform.json'),fetchOK(sample.base + 'speech.wav', 'blob')]);
    return { ...sample, cues: cues.mouthCues, peaks: waveform.peaks, blobURL: URL.createObjectURL(blob) };
  }));
  $('sample').replaceChildren(...samples.map((sample, i) => {const option = document.createElement('option');option.value = i;option.textContent = sample.title;return option;}));
  $('sample').disabled = false;await selectSample(0);
}
init().catch(fail);
