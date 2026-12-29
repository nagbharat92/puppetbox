import { createElement, Layers, Sun, Camera, Grid3X3, ChevronDown, ChevronRight, Power, Clapperboard, Type } from 'lucide';
import { nodes } from './studies.js';
import { posterNames } from './type-posters.js';

export const icon = (shape, size = 18) => createElement(shape, {
  width: size, height: size, 'stroke-width': 1.7, 'aria-hidden': 'true'
}).outerHTML;

const symbols = [Layers, Sun, Camera, Grid3X3, Type];
export function createNodeStack(host, onStudy, onToggle) {
  let expanded = 'Living Type', selected = 'Play Showcase';
  const enabled = Object.fromEntries(nodes.map(n => [n.name,true]));
  function paint() {
    host.innerHTML = `<div class="stack-title">Living Desk</div>
      <div class="node-list">${nodes.map((node,i) => {
        const open = expanded === node.name, on = enabled[node.name];
        return `<section class="node ${on ? '' : 'node-off'}">
          <div class="node-row">
            <button class="node-header" data-expand="${node.name}" aria-expanded="${open}">
              ${icon(open ? ChevronDown : ChevronRight,15)}${icon(symbols[i],17)}
              <span>${node.name}</span>
            </button>
            <button class="node-power" data-toggle="${node.name}" aria-label="${on ? 'Disable' : 'Enable'} ${node.name}"
              aria-pressed="${on}" title="${on ? 'Disable' : 'Enable'} ${node.name}">${icon(Power,15)}</button>
          </div>
          ${open ? `<div class="behavior-list">${node.behaviors.map(b =>
            `<button class="behavior ${selected === b ? 'selected' : ''}" data-study="${b}"
              aria-pressed="${selected === b}">${b}</button>`).join('')}
            ${node.name === 'Living Type' ? `<div class="study-heading">Composition Studies</div>
              ${posterNames.map(b => `<button class="behavior ${selected === b ? 'selected' : ''}" data-study="${b}"
                aria-pressed="${selected === b}">${b}</button>`).join('')}` : ''}</div>` : ''}
        </section>`;
      }).join('')}</div>
      <div class="showcase-row"><button class="showcase ${selected === 'Showcase' ? 'selected' : ''}"
        data-study="Showcase" aria-pressed="${selected === 'Showcase'}">${icon(Clapperboard,17)} Showcase</button></div>`;
  }
  host.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.expand) {
      const name = button.dataset.expand;
      expanded = expanded === name ? '' : name;
      paint(); host.querySelector(`[data-expand="${name}"]`)?.focus();
    } else if (button.dataset.toggle) {
      const name = button.dataset.toggle;
      enabled[name] = !enabled[name];
      onToggle({...enabled}); paint();
      host.querySelector(`[data-toggle="${name}"]`)?.focus();
    } else if (button.dataset.study) {
      selected = button.dataset.study;
      const owner = nodes.find(n => n.behaviors.includes(selected));
      if (owner) { enabled[owner.name] = true; onToggle({...enabled}); }
      onStudy(selected); paint();
      host.querySelector(`[data-study="${selected}"]`)?.focus();
    }
  });
  paint();
  return { get enabled() { return {...enabled}; } };
}
