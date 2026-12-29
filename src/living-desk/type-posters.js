import { measureDisplay, fitDisplayWidth } from './type-fonts.js';

const NS = 'http://www.w3.org/2000/svg';
const C = { paper:'#FFF1D2', yellow:'#F8CB45', orange:'#F47850', blue:'#ABC6F5', ink:'#252A25' };
const {paper:P,yellow:Y,orange:O,blue:B,ink:K} = C;
export const posterNames = [
  '01 — Monumental','02 — Extreme Hierarchy','03 — Fitted','04 — Editorial',
  '05 — Echo','06 — Playful','07 — Architectural','08 — Quiet'
];
export const posterWords = [
  'GOOD','THINGS','TAKE','TIME.','MAKE','ROOM','FOR','PLAY.','STAY','CURIOUS.',
  'TRUST','THE','PROCESS.','IDEAS','NEED','ROOM.','A LITTLE','BETTER','EVERY','DAY.',
  'NOT','EVERYTHING','A REASON.','JUST','BECAUSE.'
];

// Coordinates are local to the printed composition, in mat space.
// Each study has its own hierarchy and placement.
export function drawPoster(svg, index) {
  const group = document.createElementNS(NS,'g');
  group.setAttribute('transform','translate(606 864) scale(1.04) translate(-330 -500)');
  svg.replaceChildren(group);
  function add(tag,attrs,text) {
    const el=document.createElementNS(NS,tag);
    for(const [key,value] of Object.entries(attrs)) el.setAttribute(key,String(value));
    if(text !== undefined) el.textContent=text;
    group.append(el); return el;
  }
  function word(text,x,y,w,h,{wd=100,wt=850,color=P,align='left',fit=false,outline=false,opacity=1,stroke=2}={}) {
    if(fit) wd=fitDisplayWidth(text,wt,0,w/h,50,150);
    const b=measureDisplay(text,wd,wt);
    const size=Math.min(w/b.width,h/b.height);
    const xx=x-b.x*size+(w-b.width*size)*(align==='center'?.5:align==='right'?1:0);
    const yy=y-b.y*size+(h-b.height*size)/2;
    add('text',{x:xx,y:yy,'font-family':'Anybody','font-size':size,'font-weight':wt,
      style:`font-variation-settings:"wdth" ${wd},"wght" ${wt};font-kerning:normal;text-rendering:geometricPrecision`,
      fill:outline?'none':color,stroke:outline?color:'none','stroke-width':stroke,
      'stroke-linejoin':'round',opacity},text);
  }
  function mono(text,x,y,color=K,size=18,anchor='start') {
    add('text',{x,y,fill:color,'font-family':'IBM Plex Mono','font-size':size,'text-anchor':anchor},text);
  }
  function hand(text,x,y,color=P,size=45,angle=-5) {
    add('text',{x,y,fill:color,'font-family':'Caveat','font-weight':500,'font-size':size,
      transform:`rotate(${angle} ${x} ${y})`},text);
  }
  function line(d,color=K,width=3,extra={}) {
    add('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',...extra});
  }
  function star(x,y,r,color) {
    const pts=Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8-Math.PI/2,rad=i%2?r*.28:r;
      return `${x+Math.cos(a)*rad},${y+Math.sin(a)*rad}`;
    });
    add('polygon',{points:pts.join(' '),fill:color});
  }
  switch(index) {
    case 0: // Monumental
      mono('LIVING DESK     /     001',330,130,P,17,'middle');
      word('GOOD',0,170,660,185,{wd:135,wt:900,color:Y,align:'center'});
      word('THINGS',0,350,660,182,{wd:80,wt:900,color:Y,align:'center'});
      word('TAKE',0,528,660,170,{wd:140,wt:900,color:P,align:'center'});
      word('TIME.',0,698,660,195,{wd:125,wt:900,color:P,align:'center'});
      break;
    case 1: // Extreme Hierarchy
      mono('FIELD NOTES   /   02',12,145,B);
      word('MAKE',10,185,360,80,{wd:130,wt:700,color:P});
      word('ROOM',-10,280,680,380,{wd:65,wt:900,color:O});
      line('M14 689 H648',O,4);
      word('FOR',14,720,130,48,{wd:100,wt:650,color:P});
      word('PLAY.',160,702,460,150,{wd:130,wt:850,color:B});
      break;
    case 2: // Fitted
      mono('WIDTH STUDY  /  03',0,118,P);
      ['MAKE','THINGS','JUST','BECAUSE.'].forEach((s,i)=>
        word(s,0,150+i*182,660,178,{wt:850,fit:true,color:i===2?B:Y,align:'center'}));
      line('M0 895 H660',B,3);
      break;
    case 3: // Editorial
      mono('DESK JOURNAL   /   04',0,110,P,17);
      line('M0 135 H660',P,2);
      word('TRUST',0,165,650,165,{wd:135,wt:850,color:B});
      word('THE',335,338,320,85,{wd:85,wt:600,color:P,align:'right'});
      word('PROCESS.',35,435,625,175,{wd:70,wt:900,color:B,align:'right'});
      mono('FIG. 04',0,715,P,17);
      mono('IN PROGRESS',0,744,P,17);
      line('M350 710 H640 M610 690 L640 710 L610 730',O,4);
      break;
    case 4: // Echo
      mono('SPACE / STUDY 05',0,112,P);
      for(const [dy,color,opacity] of [[30,B,.42],[15,B,.75]])
        word('IDEAS',dy,150+dy,625,180,{wd:120,wt:850,color,outline:true,opacity});
      word('IDEAS',0,145,625,180,{wd:120,wt:850,color:Y});
      word('NEED',0,400,430,125,{wd:110,wt:800,color:P});
      for(const [dy,opacity] of [[32,.35],[16,.7]])
        word('ROOM.',dy,555+dy,620,210,{wd:105,wt:900,color:B,outline:true,opacity});
      word('ROOM.',0,550,620,210,{wd:105,wt:900,color:B});
      break;
    case 5: // Playful
      mono('EXPERIMENT  /  06',12,112,P);
      word('STAY',0,145,530,200,{wd:135,wt:900,color:O});
      star(585,240,64,Y);
      word('CURIOUS.',0,350,660,170,{wd:65,wt:850,color:P});
      hand('see what happens',90,655,Y,64,-8);
      line('M82 678 Q280 635 530 666',O,5);
      break;
    case 6: // Architectural
      mono('STRUCTURE   /   07',5,112,P);
      word('A LITTLE',0,150,650,100,{wd:125,wt:650,color:P});
      word('BETTER',-55,250,770,295,{wd:85,wt:900,color:O});
      word('EVERY',0,555,660,135,{wd:130,wt:850,color:Y});
      word('DAY.',-70,680,800,270,{wd:140,wt:900,color:O});
      break;
    case 7: // Quiet
      mono('PRIVATE NOTE   /   08',330,150,P,16,'middle');
      word('NOT',60,210,540,95,{wd:125,wt:450,color:P,align:'center'});
      word('EVERYTHING',0,315,660,100,{wd:65,wt:500,color:P,align:'center'});
      word('NEEDS',50,430,560,95,{wd:115,wt:500,color:P,align:'center'});
      word('A REASON.',0,545,660,180,{wd:80,wt:850,color:B,align:'center'});
      hand('sometimes, just because',105,830,P,44,-3);
      break;
  }
}
