// Mat SVG coordinates map to the physical stage through the fixed mat transform.
const bounds = { left: 126, right: 1086, top: 124, bottom: 1644 };
const cell = 80;
const scaleX = 1120 / 1212, scaleY = 1633.74 / 1768;
const angle = -5 * Math.PI / 180;
const cos = Math.cos(angle), sin = Math.sin(angle);

export function matToStage(x, y) {
  const u = (x - 606) * scaleX, v = (y - 884) * scaleY;
  return { x: 1700 + u * cos - v * sin, y: 1700 + u * sin + v * cos };
}

// A target is a stage-space rectangle. Its width and height describe the
// opening along the mat's axes, and x/y locate its top-left in stage space.
export function stageRegionFromMat(x, y, width, height) {
  const center = matToStage(x, y);
  const w = width * scaleX, h = height * scaleY;
  return { x: center.x - w / 2, y: center.y - h / 2, width: w, height: h };
}

function regionInMat(rect) {
  const u = rect.x + rect.width / 2 - 1700;
  const v = rect.y + rect.height / 2 - 1700;
  return {
    x: 606 + (u * cos + v * sin) / scaleX,
    y: 884 + (-u * sin + v * cos) / scaleY,
    width: rect.width / scaleX, height: rect.height / scaleY
  };
}
const divisions = (a, b) => Array.from({ length: Math.round((b - a) / cell) + 1 }, (_, i) => a + i * cell);
export const restingGrid = () => ({
  x: divisions(bounds.left, bounds.right), y: divisions(bounds.top, bounds.bottom)
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);
const release = t => t * t * t * (t * (6 * t - 15) + 10);
const minGap = 26;

// Allocate a side's available length, taking most of the change from the
// nearest cells. Saturated cells retain a minimum width.
function distribute(old, length, nearEnd) {
  const widths = old.slice();
  let remaining = length - widths.reduce((a, b) => a + b, 0);
  let active = widths.map((_, i) => i);
  for (let pass = 0; pass < widths.length + 1 && Math.abs(remaining) > 1e-7 && active.length; pass++) {
    const weight = i => Math.exp(-(nearEnd ? widths.length - 1 - i : i) / 2.1);
    const total = active.reduce((sum, i) => sum + weight(i), 0);
    let used = 0;
    const next = [];
    for (const i of active) {
      const proposed = widths[i] + remaining * weight(i) / total;
      const value = Math.max(minGap, proposed);
      used += value - widths[i];
      widths[i] = value;
      if (proposed > minGap + 1e-7 || remaining > 0) next.push(i);
    }
    remaining -= used;
    active = next;
  }
  return widths;
}

function reflowAxis(current, center, size) {
  const first = current[0], last = current.at(-1), count = current.length - 1;
  // Choose the division by its resting index, so an earlier opening cannot
  // swallow the next target when the two regions are adjacent.
  const index = clamp(Math.floor((center - first) / cell), 2, count - 3);
  const width = clamp(size, cell, last - first - (count - 1) * minGap);
  const left = clamp(center - width / 2, first + index * minGap,
    last - (count - index - 1) * minGap - width);
  const right = left + width;
  // Close the previous opening as the next target takes shape. Retain
  // compressed divisions as the starting allocation for this reflow.
  const widths = current.slice(1).map((v, i) => Math.min(cell, v - current[i]));
  const before = distribute(widths.slice(0, index), left - first, true);
  const after = distribute(widths.slice(index + 1), last - right, false);
  const result = [first];
  for (const w of [...before, width, ...after]) result.push(result.at(-1) + w);
  result[result.length - 1] = last;
  return { lines: result, index };
}

export function reflowGrid(current, stageRect) {
  const r = regionInMat(stageRect);
  const x = reflowAxis(current.x, r.x, r.width);
  const y = reflowAxis(current.y, r.y, r.height);
  return { x: x.lines, y: y.lines, focus: [x.index, y.index] };
}

// Each track starts from the preceding result. No default-grid reset occurs
// between openings. Only the final move explicitly targets the resting grid.
export function makeGridTrack(events) {
  let current = restingGrid();
  const moves = events.map(({ start, rect }) => {
    const from = current;
    const to = rect ? reflowGrid(from, rect) : restingGrid();
    current = to;
    return { start, from, to, progress: events.find(e => e.start === start)?.progress };
  });
  return t => {
    let state = restingGrid();
    for (const move of moves) {
      if (t < move.start) return state;
      if (t >= move.start + .98) { state = move.to; continue; }
      const sample = axis => {
        const a = move.from[axis], b = move.to[axis];
        const focus = move.to.focus?.[axis === 'x' ? 0 : 1] ?? (a.length - 1) / 2;
        const values = a.map((v, i) => {
          if (i === 0 || i === a.length - 1) return v;
          const delay = Math.min(.08, Math.abs(i - focus - .5) * .009);
          const u = t - move.start - delay;
          let p;
          if (move.progress) p = move.progress(t-delay);
          else if (u <= 0) p = 0;
          else if (u < .10) p = -.016 * smooth(u / .10);
          else if (u < .55) p = -.016 + (1.028 + .016) * release((u - .10) / .45);
          else if (u < .88) p = 1.028 - .028 * smooth((u - .55) / .33);
          else p = 1;
          return v + (b[i] - v) * p;
        });
        // Keep the small stagger and overshoot from ever crossing divisions.
        for (let i = 1; i < values.length - 1; i++)
          values[i] = clamp(values[i], values[i - 1] + minGap,
            values.at(-1) - (values.length - 1 - i) * minGap);
        return values;
      };
      return { x: sample('x'), y: sample('y') };
    }
    return state;
  };
}

function mapDivision(value, base, positions) {
  const i = clamp(Math.floor((value - base[0]) / cell), 0, base.length - 2);
  const f = (value - base[i]) / cell;
  return positions[i] + (positions[i + 1] - positions[i]) * f;
}

export function createLivingGrid(svg, events) {
  const base = restingGrid(), sample = makeGridTrack(events);
  const ns = 'http://www.w3.org/2000/svg';
  svg.innerHTML = `
    <g id="printed-grid" fill="none" stroke="#f4f1df"></g>
    <g id="printed-ruler" fill="none" stroke="#f4f1df">
      <path d="M40 40H1172V1728H40Z" stroke-width="2"/></g>
    <g id="printed-numbers" fill="#f4f1df" font-family="Arial, Helvetica, sans-serif"
      font-size="24" font-weight="500" text-anchor="middle" dominant-baseline="central"></g>`;
  const gridGroup = svg.querySelector('#printed-grid');
  const rulerGroup = svg.querySelector('#printed-ruler');
  const numberGroup = svg.querySelector('#printed-numbers');
  const lines = [], labels = [];
  const path = (parent, width, coords) => {
    const el = document.createElementNS(ns,'path');
    el.setAttribute('stroke-width',String(width));
    parent.append(el); lines.push({el,coords});
  };
  const label = (value, coords, angle = 0) => {
    const el = document.createElementNS(ns,'text');
    el.textContent = String(value);
    numberGroup.append(el); labels.push({el,coords,angle});
  };
  for (let i=0;i<base.x.length;i++) {
    path(gridGroup,2.5,(x,y) => [x[i],bounds.top,x[i],bounds.bottom]);
  }
  for (let i=0;i<base.y.length;i++) {
    path(gridGroup,2.5,(x,y) => [bounds.left,y[i],bounds.right,y[i]]);
  }
  for (let i=0;i<=48;i++) {
    const length = i%4===0 ? 24 : i%2===0 ? 16 : 9, w = i%4===0 ? 2.2 : 1.4;
    const u = x => mapDivision(bounds.left+i*20,base.x,x);
    path(rulerGroup,w,(x,y) => [u(x),bounds.top,u(x),bounds.top-length]);
    path(rulerGroup,w,(x,y) => [u(x),bounds.bottom,u(x),bounds.bottom+length]);
    if (i%8===0) {
      label(i/2,x => [u(x),70]);
      label(i/2,x => [u(x),1698]);
    }
  }
  for (let i=0;i<=76;i++) {
    const length = i%4===0 ? 24 : i%2===0 ? 16 : 9, w = i%4===0 ? 2.2 : 1.4;
    const v = y => mapDivision(bounds.top+i*20,base.y,y);
    path(rulerGroup,w,(x,y) => [bounds.left,v(y),bounds.left-length,v(y)]);
    path(rulerGroup,w,(x,y) => [bounds.right,v(y),bounds.right+length,v(y)]);
    if (i%8===0 && i>0 && i<76) {
      label(i/2,(x,y) => [70,v(y)],-90);
      label(i/2,(x,y) => [1142,v(y)],90);
    }
  }
  let current = base, previous = '', focus = 0;
  return {
    map(x,y) { return { x:mapDivision(x,base.x,current.x), y:mapDivision(y,base.y,current.y) }; },
    setFocus(amount) {
      if (amount === focus) return;
      focus = amount;
      gridGroup.setAttribute('opacity',String(1-.72*amount));
    },
    seek(t) {
      const state = sample(t);
      current = state;
      const key = state.x.join(',')+'|'+state.y.join(',');
      if (key === previous) return;
      previous = key;
      for (const {el,coords} of lines) {
        const [x1,y1,x2,y2] = coords(state.x,state.y);
        const d = `M${x1} ${y1}L${x2} ${y2}`;
        if (el.getAttribute('d') !== d) el.setAttribute('d',d);
      }
      for (const {el,coords,angle} of labels) {
        const [x,y] = coords(state.x,state.y);
        el.setAttribute('x',String(x)); el.setAttribute('y',String(y));
        if (angle) el.setAttribute('transform',`rotate(${angle} ${x} ${y})`);
      }
    }
  };
}
