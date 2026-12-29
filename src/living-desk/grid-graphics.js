// All cues use resting grid indices. Mapping through the live grid keeps ink
// attached to divisions as the surface reflows.
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x * x * (3 - 2 * x);
const ink = '#f4e5c4', mustard = '#c5a05b', clay = '#b87858';
const left = 126, top = 124, cell = 80;
const point = (i, j) => [left + i * cell, top + j * cell];
const fmt = n => Math.round(n * 100) / 100;

export function createGridGraphics(svg, grid) {
  const mapped = (i, j) => {
    const [x, y] = point(i, j);
    const p = grid.map(x, y);
    return [fmt(p.x), fmt(p.y)];
  };
  const path = pts => pts.map(([x,y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('');
  const stroke = (pts, color = ink, width = 5.5, opacity = 1, progress = 1) =>
    `<path d="${path(pts)}" fill="none" stroke="${color}" stroke-width="${width}"
      opacity="${clamp(opacity)}" stroke-linecap="round" stroke-linejoin="round"
      pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - clamp(progress)}"/>`;
  const dot = (p, r, color, opacity, ring = false) =>
    `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${ring ? 'none' : color}"
      stroke="${color}" stroke-width="${ring ? 3.5 : 0}" opacity="${clamp(opacity)}"/>`;
  const fill = (a, b, color, opacity) =>
    `<rect x="${a[0]}" y="${a[1]}" width="${Math.max(0,b[0]-a[0])}"
      height="${Math.max(0,b[1]-a[1])}" fill="${color}" opacity="${clamp(opacity)}"/>`;

  function draw(cue, t) {
    const { type, box } = cue;
    const { x, y, w = 1, h = 1 } = box;
    const p = clamp((t - cue.start) / Math.min(.95, cue.end - cue.start));
    // Short entrances and exits leave the middle of each cue still.
    const alpha = ease(clamp((t - cue.start) / .09)) * ease(clamp((cue.end - t) / .22));
    if (!alpha) return '';
    const a = mapped(x,y), b = mapped(x+w,y), c = mapped(x+w,y+h), d = mapped(x,y+h);
    let out = '';
    if (type === 'Trace') {
      const pts = [mapped(Math.min(12,x+w+2), y+h), c, b, a];
      const travel = ease(clamp((p - .10) / .48));
      out += stroke(pts, ink, 6, alpha, travel);
      out += dot(pts[0], 7, mustard, alpha);
      const arrival = clamp((p - .56) / .24);
      out += dot(a, 8 + 9 * arrival, ink, alpha * (1 - arrival), true);
      out += dot(a, 5, ink, alpha * ease(clamp((p-.55)/.1)));
    } else if (type === 'Highlight') {
      const u = clamp(p / .24);
      const snap = 1 - (1-u) ** 3 * Math.cos(u * Math.PI * .7);
      const len = 24 * snap;
      const offset = 7 * (1-snap);
      out += fill(a,c,mustard,.25 * alpha * ease(clamp((p-.10)/.18)));
      for (const [q, dx, dy] of [[a,1,1],[b,-1,1],[c,-1,-1],[d,1,-1]]) {
        const r = [q[0]-dx*offset,q[1]-dy*offset];
        out += stroke([[r[0]+dx*len,r[1]],r,[r[0],r[1]+dy*len]], ink, 6, alpha);
      }
    } else if (type === 'Outline') {
      const travel = ease(clamp(p / .40));
      out += stroke([a,b,c], ink, 5.5, alpha, travel);
      out += stroke([a,d,c], ink, 5.5, alpha, travel);
    } else if (type === 'Measure') {
      const anchors = ease(clamp(p / .16));
      const grow = ease(clamp((p-.10)/.32));
      const yy = Math.max(48, a[1] - 30);
      out += dot(a, 6, ink, alpha * anchors, true) + dot(b, 6, ink, alpha * anchors, true);
      out += stroke([a,[a[0],yy]], ink, 3.5, alpha, grow);
      out += stroke([b,[b[0],yy]], ink, 3.5, alpha, grow);
      out += stroke([[a[0],yy],[b[0],yy]], mustard, 3.5, alpha, grow);
      for (let i=0;i<=8;i++) {
        const k = ease(clamp((p-.38-i*.018)/.10));
        const xx = a[0] + (b[0]-a[0])*i/8;
        out += stroke([[xx,yy],[xx,yy+(i%2 ? 6 : 11)*k]], ink, 3, alpha*k);
      }
    } else if (type === 'Focus') {
      const amount = ease(clamp(p/.22));
      out += stroke([mapped(0,y),mapped(12,y)], ink, 5.5, alpha*amount);
      out += stroke([mapped(x,0),mapped(x,19)], ink, 5.5, alpha*amount);
      out += dot(a, 7, mustard, alpha*amount);
      return { out, focus: alpha * amount };
    } else if (type === 'Spread') {
      const cells = [];
      for(let j=Math.max(0,y-2);j<Math.min(19,y+h+2);j++)
        for(let i=Math.max(0,x-2);i<Math.min(12,x+w+2);i++) {
          const dist = Math.abs(i-x)+Math.abs(j-y);
          cells.push({i,j,dist});
        }
      cells.sort((l,r)=>l.dist-r.dist || l.j-r.j || l.i-r.i);
      for (const {i,j,dist} of cells) {
        const v = ease(clamp((p-.06-dist*.065)/.12));
        out += fill(mapped(i,j),mapped(i+1,j+1),dist%3===0 ? clay : mustard,alpha*v*.28);
      }
    }
    return { out, focus: 0 };
  }

  return {
    seek(t, cues) {
      let markup = '', focus = 0;
      for (const cue of cues) {
        if (t <= cue.start || t >= cue.end) continue;
        const result = draw(cue, t);
        if (!result) continue;
        markup += result.out;
        focus = Math.max(focus, result.focus);
      }
      if (svg.innerHTML !== markup) svg.innerHTML = markup;
      grid.setFocus(focus);
    }
  };
}
