// Curated, replaceable studies. Grid indices identify physical cells.
import { cameraMotion, sampleCamera } from './camera.js';
import { matToStage, stageRegionFromMat } from './living-grid.js';
import { typeStudy, typeBehaviors } from './type-studies.js';
import { posterNames } from './type-posters.js';

const pose = (u, v, angle, zoom) => {
  const p = matToStage(u, v);
  return { x: p.x - 1700, y: p.y - 1700, angle, zoom };
};
const home = pose(560, 460, 0, .86);
const first = pose(560, 460, 0, .90);
const second = pose(810, 850, 1.5, .90);
const third = pose(560, 1220, 0, .90);
const region = [
  stageRegionFromMat(350, 430, 360, 170),
  stageRegionFromMat(840, 820, 180, 360),
  stageRegionFromMat(420, 1300, 280, 280)
];
const box = (x,y,w=1,h=1) => ({ x,y,w,h });
const cue = (type,start,end,box) => ({ type,start,end,box });
const track = (segments, initial = home) => t => sampleCamera(initial, segments, t);
const still = () => home;

const showcase = {
  duration: 14.5,
  cameraAt: track([
    ...cameraMotion.pushIn(.65, home, first),
    ...cameraMotion.snapPan(5.55, first, second),
    ...cameraMotion.snapPan(9.25, second, third),
    ...cameraMotion.pullBack(12.6, third, home)
  ]),
  gridEvents: [
    { start: .95, rect: region[0] }, { start: 5.90, rect: region[1] },
    { start: 9.60, rect: region[2] }, { start: 13.02 }
  ],
  cues: [
    cue('Trace',2.05,3.05,box(2,3)),
    cue('Highlight',2.85,4.35,box(2,3)),
    cue('Outline',3.85,4.75,box(2,3)),
    cue('Measure',4.5,5.45,box(2,3)),
    cue('Focus',6.75,8.05,box(8,8)),
    cue('Spread',7.8,9.15,box(8,8)),
    cue('Highlight',10.65,12.15,box(3,14)),
    cue('Spread',11.45,12.55,box(3,14))
  ]
};

export const behaviors = ['Make Room','Trace','Highlight','Outline','Measure','Focus','Spread'];
export const nodes = [
  { name: 'Workbench', behaviors: ['Surface'] },
  { name: 'Living Light', behaviors: ['Afternoon'] },
  { name: 'Camera', behaviors: ['Tactile Snap'] },
  { name: 'Living Grid', behaviors },
  { name: 'Living Type', behaviors: typeBehaviors }
];

export function deskStudy(name) {
  const poster = posterNames.indexOf(name);
  if (poster !== -1) {
    const centers = [[606,884],[608,875],[606,884],[596,870],
      [610,875],[606,870],[606,884],[606,884]];
    const p = matToStage(...centers[poster]);
    const accents = {
      2: [{type:'Measure',start:0,end:4,box:box(2,16,8,1)}],
      4: [{type:'Trace',start:0,end:4,box:box(2,3,1,1)}]
    };
    return {
      duration: 8, poster,
      cameraAt: () => ({ x:p.x-1700, y:p.y-1700,
        angle:[5,4,5,3,5,4,5,5][poster], zoom:[1.04,1.03,1.04,1.02,1.04,1.03,1.08,1.01][poster] }),
      gridEvents: [], cues: accents[poster] ?? []
    };
  }
  const typography = typeStudy(name);
  if (typography) return typography;
  if (name === 'Showcase') return showcase;
  if (name === 'Make Room') return {
    duration: 10,
    cameraAt: track([
      ...cameraMotion.pushIn(.9,home,first),
      ...cameraMotion.snapPan(3,first,second),
      ...cameraMotion.snapPan(5.3,second,third),
      ...cameraMotion.pullBack(7.55,third,home)
    ]),
    gridEvents: [
      { start:1.2,rect:region[0] }, { start:3.35,rect:region[1] },
      { start:5.65,rect:region[2] }, { start:8.02 }
    ], cues: []
  };
  if (name === 'Tactile Snap') return {
    duration: 7,
    cameraAt: track([
      ...cameraMotion.pushIn(.7,home,first),
      ...cameraMotion.snapPan(2.2,first,second),
      ...cameraMotion.pivot(3.7,second,{...second,angle:3}),
      ...cameraMotion.pullBack(5.2,{...second,angle:3},home)
    ]), gridEvents: [], cues: []
  };
  if (name === 'Surface') return {
    duration: 5, cameraAt: track([
      ...cameraMotion.pushIn(.7,home,first),
      ...cameraMotion.pullBack(3.2,first,home)
    ]), gridEvents: [], cues: []
  };
  if (name === 'Afternoon') return {
    duration: 6, cameraAt: track([
      ...cameraMotion.snapPan(1,home,second),
      ...cameraMotion.snapPan(4.5,second,home)
    ]), gridEvents: [], cues: []
  };
  if (behaviors.includes(name)) return {
    duration: 5, cameraAt: still, gridEvents: [],
    cues: [cue(name,.65,4.35,box(4,4, name === 'Spread' ? 1 : 2, name === 'Spread' ? 1 : 2))]
  };
  return { duration: 5, cameraAt: still, gridEvents: [], cues: [] };
}
