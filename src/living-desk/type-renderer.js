import { measureDisplay, fitDisplayWidth } from './type-fonts.js';

const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const NS = 'http://www.w3.org/2000/svg';
const ivory = '#f2e3bd', ink = '#28372b', clay = '#a65f41';

// Solve continuously using cached native-axis metrics. Size is uniform and
// anchors are computed in mat space, before the camera transform.
export function fittedWord(word, box, style = {}) {
  const weight = style.weight ?? 850, tracking = style.tracking ?? .012;
  const ratio = box.w / box.h;
  const min = style.minWidth ?? 62, max = style.maxWidth ?? 105;
  const fittedWidth = fitDisplayWidth(word,weight,tracking,ratio,min,max);
  const width = clamp(fittedWidth + (style.widthBias ?? 0),min,max);
  const b = measureDisplay(word,width,weight,tracking);
  const size = Math.min(box.w / b.width, box.h / b.height, style.fontSize ?? Infinity);
  const align = style.align === 'center' ? .5 : style.align === 'right' ? 1 : 0;
  const x = box.x - b.x*size + (box.w-b.width*size)*align;
  const y = box.y + (box.h-b.height*size)/2 - b.y*size;
  const text = (dx,dy,paint) => ({
    tag:'text', text:word, attrs:{
      x:x+dx, y:y+dy, 'font-family':'Anybody', 'font-size':size,
      'font-weight':weight, 'letter-spacing':tracking*size,
      style:`font-variation-settings:"wdth" ${width},"wght" ${weight};text-rendering:geometricPrecision;font-kerning:normal`,
      ...paint
    }
  });
  const out = [];
  if (style.echo) {
    const step = style.echo === 'subtle' ? 5 : 13;
    out.push(text(step*2,step*2,{fill:'none',stroke:ink,'stroke-width':2,opacity:.38}));
    out.push(text(step,step,{fill:'none',stroke:ivory,'stroke-width':1.7,opacity:.68}));
  }
  out.push(text(0,0,style.outline
    ? {fill:'none',stroke:style.color ?? ivory,'stroke-width':2.4,'stroke-linejoin':'round'}
    : {fill:style.color ?? ivory}));
  return out;
}

// Explicit line breaks preserve authored hierarchy while fitting a rectangle.
export function fitTextLines(lines, box, style = {}) {
  const rows = Array.isArray(lines) ? lines : String(lines).split('\n');
  const gap = style.lineGap ?? .035;
  const height = box.h / (rows.length + gap * (rows.length - 1));
  // A centered multiline block shares a size and a fixed horizontal anchor.
  let settings = style;
  if (rows.length > 1 && style.align === 'center') {
    const sizes = rows.map(line => {
      const weight = style.weight ?? 850, tracking = style.tracking ?? .012;
      const width = clamp(fitDisplayWidth(line,weight,tracking,box.w/height,
        style.minWidth ?? 62,style.maxWidth ?? 105)+(style.widthBias ?? 0),
        style.minWidth ?? 62,style.maxWidth ?? 105);
      const b = measureDisplay(line,width,weight,tracking);
      return Math.min(box.w/b.width,height/b.height);
    });
    settings = { ...style, fontSize:Math.min(...sizes) };
  }
  return rows.flatMap((line, i) => fittedWord(line, {
    x:box.x, y:box.y+i*height*(1+gap), w:box.w, h:height
  }, settings));
}

function updateElement(el, attrs, text) {
  // A reused text node may previously have been an outline or echo.
  for (const attr of [...el.attributes]) {
    if (!(attr.name in attrs)) el.removeAttribute(attr.name);
  }
  for (const [key,value] of Object.entries(attrs)) {
    const str = String(value);
    if (el.getAttribute(key) !== str) el.setAttribute(key,str);
  }
  if (text !== undefined && el.textContent !== text) el.textContent = text;
}

export function createLivingType(svg, grid) {
  svg.replaceChildren();
  const group = document.createElementNS(NS,'g');
  group.setAttribute('stroke-linecap','round');
  group.setAttribute('stroke-linejoin','round');
  svg.append(group);
  const elements = [];
  let previous = '';
  return {
    seek(t, composition) {
      if (!composition) {
        if (group.childElementCount) { group.replaceChildren(); elements.length = 0; }
        previous = '';
        group.setAttribute('visibility','hidden');
        return;
      }
      const { rect, words, opacity = 1, scale = 1, widthLead = 1, axisWidthShift = 0,
        weightShift = 0, footer, footerOpacity = 1 } = composition;
      const a = grid.map(rect.x,rect.y), b = grid.map(rect.x+rect.w,rect.y+rect.h);
      const pad = 27;
      const outer = { x:a.x+pad, y:a.y+pad, w:b.x-a.x-2*pad, h:b.y-a.y-2*pad };
      const box = {
        x:outer.x + outer.w*(1-scale)/2, y:outer.y + outer.h*(1-scale)/2,
        w:outer.w*scale, h:outer.h*scale
      };
      if (box.w <= 0 || box.h <= 0) { group.setAttribute('visibility','hidden'); return; }
      box.x -= box.w * (widthLead-1) / 2;
      box.w *= widthLead;
      const items = [];
      for (const word of words) {
        const [x,y,w,h] = word.box;
        items.push(...fitTextLines(word.text, {
          x:box.x+x*box.w, y:box.y+y*box.h, w:w*box.w, h:h*box.h
        }, { ...word, widthBias:(word.widthBias ?? 0)+axisWidthShift,
          weight:clamp((word.weight ?? 850)+weightShift,100,900) }));
      }
      if (footer) {
        const yy = box.y + box.h*.79;
        items.push(
          {tag:'text',text:'just because.',attrs:{x:box.x,y:yy+box.h*.12,
            'font-family':'Caveat','font-weight':500,'font-size':box.h*.09,fill:ink,opacity:footerOpacity}},
          {tag:'text',text:'LD / 01 · STUDY',attrs:{x:box.x+box.w,y:yy+box.h*.10,
            'text-anchor':'end','font-family':'IBM Plex Mono','font-size':box.h*.028,fill:ink,opacity:footerOpacity}},
          {tag:'path',attrs:{d:`M${box.x} ${box.y+box.h*.97}h${box.w*.28}`,
            stroke:clay,'stroke-width':3,opacity:footerOpacity}}
        );
      }
      const key = JSON.stringify([opacity,items]);
      if (key === previous) return;
      previous = key;
      group.setAttribute('visibility','visible');
      group.setAttribute('opacity',String(opacity));
      for (let i=0;i<items.length;i++) {
        const item = items[i];
        if (!elements[i] || elements[i].localName !== item.tag) {
          const el = document.createElementNS(NS,item.tag);
          if (elements[i]) elements[i].replaceWith(el); else group.append(el);
          elements[i] = el;
        }
        updateElement(elements[i],item.attrs,item.text);
      }
      while (elements.length > items.length) elements.pop().remove();
    },
    invalidate() { previous = ''; }
  };
}
