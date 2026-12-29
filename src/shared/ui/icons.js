import {createElement, FolderOpen, ImagePlus, PanelRightClose, PanelRightOpen, AudioLines, Pencil, ChevronDown, Clapperboard} from 'lucide';
const extraIcons = {folder:FolderOpen, image:ImagePlus, 'panel-close':PanelRightClose, 'panel-open':PanelRightOpen, audio:AudioLines, edit:Pencil, down:ChevronDown, film:Clapperboard};
import play from './icons/play.svg?raw';
import pause from './icons/pause.svg?raw';
import restart from './icons/skip-back.svg?raw';
import chevron from './icons/chevron-down.svg?raw';
import check from './icons/check.svg?raw';
import plus from './icons/plus.svg?raw';
import minus from './icons/minus.svg?raw';
import close from './icons/x.svg?raw';
import more from './icons/ellipsis.svg?raw';
import volume from './icons/volume-2.svg?raw';

import lock from './icons/lock.svg?raw';

const icons = {library:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m16 6 4 14M12 6v14M8 6v14M4 6v14"/></svg>`,lock,play,pause,restart,chevron,check,plus,minus,close,more,volume};
for(const [name,paths] of Object.entries({"previous": "<path d=\"m15 18-6-6 6-6\"/>", "next": "<path d=\"m9 18 6-6-6-6\"/>", "undo": "<path d=\"M3 10h11a7 7 0 0 1 0 14M3 10l5-5M3 10l5 5\"/>", "redo": "<path d=\"M21 10H10a7 7 0 0 0 0 14M21 10l-5-5M21 10l-5 5\"/>", "fit": "<path d=\"M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M8 12h8\"/>", "expand": "<path d=\"M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5\"/>", "duplicate": "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V4H4v12h4\"/>", "delete": "<path d=\"M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7\"/>"}))icons[name]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
/** Static licensed Lucide subset, never user-supplied SVG. */
export function createIcon(name) {
  if (extraIcons[name]) { const icon=createElement(extraIcons[name], {'aria-hidden':'true',focusable:'false'}); icon.classList.add('pb-icon'); return icon; }
  if (!icons[name]) throw new RangeError(`Unknown shared icon: ${name}`);
  const icon = new DOMParser().parseFromString(icons[name], 'image/svg+xml').documentElement;
  icon.classList.add('pb-icon');
  icon.setAttribute('aria-hidden','true');
  icon.setAttribute('focusable','false');
  return document.importNode(icon,true);
}
