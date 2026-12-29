import { cameraMotion, sampleCamera } from './camera.js';
import { matToStage, stageRegionFromMat } from './living-grid.js';
import { typeCompositions } from './type-compositions.js';
import { posterRegion, typeExpansion } from './type-grid.js';

const clamp = x => Math.max(0,Math.min(1,x));
const ease = t => t*t*t*(t*(t*6-15)+10);
const pose = (u,v,angle,zoom) => {
  const p = matToStage(u,v);
  return { x:p.x-1700, y:p.y-1700, angle, zoom };
};
const home = pose(606,884,0,.94);
const open = pose(594,862,1.5,.98);
const wide = pose(620,890,0,.96);
const final = pose(606,878,3,.98);
const region = (w,h) => stageRegionFromMat(606,884,w,h);
const initial = region(660,650);
const portrait = region(440,850);
const landscape = region(665,600);
const end = region(640,760);
const startGrid = rect => ({ start:-2, rect });
const cam = segments => t => sampleCamera(home,segments,t);
const title = (name, opts = {}) => ({
  rect:posterRegion, words:typeCompositions[name], ...opts
});

// Each phrase is fitted to the live reflowed cell. The type-led entrance begins
// before the grid moves; grid-led fitting follows the opening directly.
export function typeStudy(name) {
  if (name === 'Play Showcase') return {
    duration:15,
    cameraAt:cam([
      ...cameraMotion.pushIn(2.75,home,open),
      ...cameraMotion.snapPan(5.80,open,wide),
      ...cameraMotion.pivot(9.65,wide,final),
      ...cameraMotion.pullBack(13.7,final,home)
    ]),
    gridEvents:[startGrid(initial), {start:3.05,rect:portrait},
      {start:6.18,rect:landscape}, {start:10.02,rect:end}],
    typeAt(t) {
      if (t < 3.04) {
        const enter = ease(clamp((t-.05)/.55));
        const exit = 1-ease(clamp((t-2.88)/.16));
        return title('fitted',{scale:.95+.05*enter,opacity:(.8+.2*enter)*exit,weightShift:-50*(1-enter)});
      }
      if (t < 6.03) {
        const enter = ease(clamp((t-3.04)/.62));
        return title('exaggerated',{scale:.94+.06*enter,
          opacity:ease(clamp((t-3.04)/.12))*(1-ease(clamp((t-5.88)/.15))),
          weightShift:-35*(1-enter)});
      }
      if (t < 10.02) {
        const enter = ease(clamp((t-6.03)/.65));
        return title('echo',{scale:1, widthLead:.82+.18*enter,
          opacity:ease(clamp((t-6.03)/.13))*(1-ease(clamp((t-9.86)/.16))),
          weightShift:-45*(1-enter)});
      }
      const enter = ease(clamp((t-10.02)/.7));
      return title('editorial',{scale:.95+.05*enter,
        opacity:ease(clamp((t-10.02)/.16)), footer: t>10.4,
        footerOpacity:ease(clamp((t-10.4)/.3)), weightShift:-35*(1-enter)});
    }
  };
  if (name === 'Independent Type') return {
    duration:6, cameraAt:cam([]), gridEvents:[startGrid(initial)],
    typeAt(t) {
      const pulse = ease(clamp((t-.75)/.6))*(1-ease(clamp((t-3.8)/.6)));
      return title('fitted',{scale:.84+.16*pulse,axisWidthShift:24*(1-pulse),weightShift:-100*(1-pulse)});
    }
  };
  if (name === 'Grid-led') return {
    duration:6, cameraAt:cam([...cameraMotion.pushIn(.8,home,open)]),
    gridEvents:[startGrid(initial),{start:1.1,rect:portrait},{start:4.3,rect:initial}],
    typeAt:() => title('exaggerated')
  };
  if (name === 'Type-led') return {
    duration:6, cameraAt:cam([...cameraMotion.snapPan(.75,home,wide)]),
    gridEvents:[startGrid(portrait),
      {start:1.15,rect:landscape,progress:t=>typeExpansion(t-.15,1,1.65)},
      {start:4.45,rect:portrait,progress:t=>typeExpansion(t-.15,4.3,5)}],
    typeAt(t) {
      const grow = ease(clamp((t-1.0)/.65))*(1-ease(clamp((t-4.3)/.7)));
      return title('echo',{scale:.86+.14*grow,weightShift:-60*(1-grow)});
    }
  };
  if (name === 'Synchronized') return {
    duration:6, cameraAt:cam([...cameraMotion.pushIn(.8,home,open)]),
    gridEvents:[startGrid(initial),{start:1.2,rect:end},{start:4.3,rect:initial}],
    typeAt(t) {
      const p = ease(clamp((t-1.2)/.75))*(1-ease(clamp((t-4.3)/.75)));
      return title('editorial',{scale:.92+.08*p,footer:true});
    }
  };
  if (name === 'Composition') return {
    duration:8, cameraAt:cam([]), gridEvents:[startGrid(end)],
    typeAt(t) {
      const i = Math.min(3,Math.floor(t/2));
      const p = t-i*2;
      return title(['fitted','exaggerated','echo','editorial'][i],{
        opacity: i === 0 ? 1 : ease(clamp(p/.18)), footer:i===3
      });
    }
  };
  return null;
}

export const typeBehaviors = ['Independent Type','Grid-led','Type-led','Synchronized','Composition','Play Showcase'];
