// Relative boxes are authored inside a single reflowed grid cell.
const word = (text, box, style = {}) => ({ text, box, ...style });
const ivory = '#f2e3bd', ink = '#28372b';
export const typeCompositions = Object.freeze({
  fitted: [
    word('GOOD',[0,0,.81,.47],{ color:ivory, weight:790, maxWidth:88 }),
    word('THINGS',[0,.48,1,.51],{ color:ink, weight:810, maxWidth:82 })
  ],
  exaggerated: [
    word('TAKE',[0,0,.66,.29],{ color:ink, weight:760, maxWidth:95 }),
    word('TIME.',[0,.28,1,.70],{ color:ivory, weight:815, maxWidth:90 })
  ],
  echo: [
    word('MAKE',[0,0,.75,.42],{ color:ivory, weight:785, maxWidth:85 }),
    word('ROOM.',[0,.43,.97,.53],{ color:ink, weight:815, maxWidth:86, echo:true })
  ],
  editorial: [
    word('FOR',[0,0,.72,.33],{ color:ivory, weight:785, maxWidth:88 }),
    word('PLAY.',[0,.32,1,.45],{ color:ink, weight:815, maxWidth:95, echo:"subtle" })
  ]
});
