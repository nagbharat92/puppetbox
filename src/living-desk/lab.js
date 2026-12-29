import './lab.css';
import './type.css';
import { loadTypeFonts } from './type-fonts.js';
import { createLivingType } from './type-renderer.js';
import { Play, Pause, RotateCcw, Repeat2 } from 'lucide';
import { deskStudy } from './studies.js';
import { createLivingGrid } from './living-grid.js';
import { createGridGraphics } from './grid-graphics.js';
import { createDeskLight } from './living-light.js';
import { createNodeStack, icon } from './node-stack.js';
import { drawPoster, posterWords } from './type-posters.js';

const byId = id => document.getElementById(id);
const frame = byId('frame'), stage = byId('stage');
const scrub = byId('scrub'), play = byId('play'), loop = byId('loop');
const light = createDeskLight(byId('desk-light'));
let study = deskStudy('Play Showcase');
let grid, graphics, typography;
let position = 0, playing = false, looping = true, scrubbing = false, lastTime;
let lastTransform = '';
let drawnPoster = -1;
let typeReady = false;
let enabled = { Workbench:true, 'Living Light':true, Camera:true, 'Living Grid':true, 'Living Type':true };
const framingScale = 1.55;

function installGrid() {
  drawnPoster = -1;
  grid = createLivingGrid(byId('markings'), study.gridEvents);
  graphics = createGridGraphics(byId('grid-graphics'), grid);
  typography = createLivingType(byId('living-type'), grid);
}
function format(s) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2,'0')}`;
}
function render(t) {
  position = Math.max(0, Math.min(study.duration, t));
  const { x, y, angle, zoom } = study.cameraAt(enabled.Camera ? position : 0);
  const transform = `translate(-50%, -50%) scale(${zoom * framingScale}) rotate(${angle}deg) translate(${-x}px, ${-y}px)`;
  if (lastTransform !== transform) {
    stage.style.transform = transform;
    lastTransform = transform;
  }
  grid.seek(position);
  graphics.seek(study.poster !== undefined ? 1.5 : position, study.cues ?? []);
  stage.classList.toggle('poster-active', study.poster !== undefined);
  if ((study.typeAt || study.poster !== undefined) && enabled['Living Type'])
    grid.setFocus(study.poster !== undefined ? .6 : .23);
  if (study.poster !== undefined && typeReady) {
    if (drawnPoster !== study.poster) {
      drawPoster(byId('living-type'), study.poster);
      drawnPoster = study.poster;
    }
  } else typography.seek(position, typeReady ? study.typeAt?.(position) : null);
  const decoded = light.seek(position, playing && !scrubbing && enabled['Living Light'] && enabled.Workbench);
  scrub.value = String(position);
  byId('time').value = `${format(position)} / ${format(study.duration)}`;
  return decoded;
}
function setPlaying(value) {
  playing = value;
  lastTime = undefined;
  play.innerHTML = icon(playing ? Pause : Play, 18);
  play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  light.seek(position, playing && !scrubbing && enabled['Living Light'] && enabled.Workbench);
}
function toggle() {
  if (!playing && position >= study.duration) render(0);
  setPlaying(!playing);
}
function selectStudy(name) {
  setPlaying(false);
  study = deskStudy(name);
  light.setDuration(study.duration);
  scrub.max = String(study.duration);
  installGrid();
  render(0);
  if (study.poster === undefined) setPlaying(true);
}
function applyNodes(state) {
  enabled = state;
  stage.classList.toggle('workbench-off', !enabled.Workbench);
  stage.classList.toggle('light-off', !enabled['Living Light']);
  stage.classList.toggle('grid-off', !enabled['Living Grid']);
  stage.classList.toggle('type-off', !enabled['Living Type']);
  render(position);
}
light.setDuration(study.duration);
scrub.max = String(study.duration);
installGrid();
createNodeStack(byId('node-stack'), selectStudy, applyNodes);
byId('restart').innerHTML = icon(RotateCcw, 17);
loop.innerHTML = icon(Repeat2, 17);
play.innerHTML = icon(Play, 18);
play.addEventListener('click', toggle);
byId('restart').addEventListener('click', () => { render(0); lastTime = undefined; });
loop.addEventListener('click', () => {
  looping = !looping;
  loop.setAttribute('aria-pressed', String(looping));
});
scrub.addEventListener('pointerdown', () => {
  scrubbing = true;
  light.seek(position, false);
});
function finishScrub() {
  if (!scrubbing) return;
  scrubbing = false;
  lastTime = undefined;
  light.seek(position, playing && enabled['Living Light'] && enabled.Workbench);
}
window.addEventListener('pointerup', finishScrub);
window.addEventListener('pointercancel', finishScrub);
scrub.addEventListener('input', () => { render(Number(scrub.value)); lastTime = undefined; });
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !['INPUT','BUTTON','TEXTAREA'].includes(e.target.tagName)) {
    e.preventDefault(); toggle();
  }
});
function tick(now) {
  if (playing && !scrubbing) {
    if (lastTime !== undefined) {
      let next = position + (now - lastTime) / 1000;
      if (next >= study.duration) {
        if (looping) next %= study.duration;
        else { next = study.duration; setPlaying(false); }
      }
      render(next);
    }
    lastTime = now;
  }
  requestAnimationFrame(tick);
}
new ResizeObserver(([entry]) => {
  frame.style.transform = `scale(${entry.contentRect.width / 1080})`;
}).observe(byId('preview'));
render(0);
const fontsReady = loadTypeFonts(posterWords).then(() => {
  typeReady = true;
  typography.invalidate();
  render(position);
});
requestAnimationFrame(tick);
window.livingDesk = {
  get duration() { return study.duration; },
  async seek(t) { setPlaying(false); await fontsReady; return render(t); },
  get time() { return position; }
};
