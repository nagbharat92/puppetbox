// Measure native font axes once after loading. Animation samples this table
// without layout reads, rounded cache keys, or per-frame font probes.
const NS = 'http://www.w3.org/2000/svg';
const widths = [50, 62.5, 75, 87.5, 100, 125, 150];
const weights = [100, 200, 300, 400, 500, 600, 650, 700, 750, 800, 850, 900];
const words = ['GOOD','THINGS','TAKE','TIME.','MAKE','ROOM.','FOR','PLAY.'];
const tables = new Map();
export const fontFamilies = Object.freeze({
  display: 'Anybody', hand: 'Caveat', mono: 'IBM Plex Mono'
});

function measureWord(word, probe) {
  probe.textContent = word;
  return weights.map(weight => widths.map(width => {
    probe.style.fontWeight = String(weight);
    probe.style.fontVariationSettings = `"wdth" ${width}, "wght" ${weight}`;
    const b = probe.getBBox();
    return { x:b.x/1000, y:b.y/1000, width:b.width/1000, height:b.height/1000 };
  }));
}

function cacheWords(loadedWords) {
  const svg = document.createElementNS(NS,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;visibility:hidden;overflow:visible';
  const probe = document.createElementNS(NS,'text');
  probe.setAttribute('font-size','1000');
  probe.style.cssText = 'font-family:Anybody;text-rendering:geometricPrecision;font-kerning:normal';
  svg.append(probe); document.body.append(svg);
  for (const word of loadedWords) tables.set(word, measureWord(word, probe));
  svg.remove();
}

export async function loadTypeFonts(extraWords = []) {
  await Promise.all([
    document.fonts.load('850 100px Anybody', words.join(' ')),
    document.fonts.load('500 48px Caveat', 'just because.'),
    document.fonts.load('400 24px "IBM Plex Mono"', 'LD / 01')
  ]);
  cacheWords([...new Set([...words,...extraWords])]);
}

const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
function bracket(values, value) {
  const v = clamp(value,values[0],values.at(-1));
  let i = 0;
  while (i < values.length - 2 && v > values[i+1]) i++;
  return [i,(v-values[i])/(values[i+1]-values[i])];
}

// Metrics are in em units. Bilinear interpolation is continuous at table edges.
export function measureDisplay(word, width, weight, tracking = 0) {
  if (!tables.has(word)) cacheWords([word]);
  const table = tables.get(word);
  const [i,u] = bracket(widths,width), [j,v] = bracket(weights,weight);
  const out = {};
  for (const key of ['x','y','width','height']) {
    const a = table[j][i][key]*(1-u) + table[j][i+1][key]*u;
    const b = table[j+1][i][key]*(1-u) + table[j+1][i+1][key]*u;
    out[key] = a*(1-v) + b*v;
  }
  out.width += tracking * [...word].length;
  return out;
}

// Width and height are linear between adjacent width-axis samples at a
// fixed weight. Solve the aspect ratio directly within that interval.
export function fitDisplayWidth(word, weight, tracking, ratio, min, max) {
  const stops = [min,...widths.filter(w => w > min && w < max),max];
  let lo = stops[0], a = measureDisplay(word,lo,weight,tracking);
  if (a.width/a.height >= ratio) return lo;
  for (const hi of stops.slice(1)) {
    const b = measureDisplay(word,hi,weight,tracking);
    if (b.width/b.height >= ratio) {
      const denominator = (b.width-a.width)-ratio*(b.height-a.height);
      const u = denominator ? clamp((ratio*a.height-a.width)/denominator,0,1) : 0;
      return lo+(hi-lo)*u;
    }
    lo = hi; a = b;
  }
  return max;
}
