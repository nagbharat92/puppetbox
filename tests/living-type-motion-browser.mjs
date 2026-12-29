// Run against the local Vite preview with CHROME_PATH set if needed.
import { chromium } from 'playwright-core';
const browser = await chromium.launch({
  executablePath:process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:true
});
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(process.env.DESK_URL ?? 'http://127.0.0.1:5189/living-desk.html');
  await page.evaluate(()=>window.livingDesk.seek(1));
  const report = await page.evaluate(async()=>{
    const {deskStudy}=await import('/src/living-desk/studies.js');
    const {createLivingGrid}=await import('/src/living-desk/living-grid.js');
    const {createLivingType}=await import('/src/living-desk/type-renderer.js');
    const ns='http://www.w3.org/2000/svg', host=document.createElement('div');
    host.style.cssText='position:fixed;left:-10000px;top:0;visibility:hidden';
    const gs=document.createElementNS(ns,'svg'), ts=document.createElementNS(ns,'svg');
    const probeSvg=document.createElementNS(ns,'svg'), probe=document.createElementNS(ns,'text');
    probeSvg.append(probe);host.append(gs,ts,probeSvg);document.body.append(host);
    probe.style.cssText='font-family:Anybody;letter-spacing:1.2px';
    const cache=new Map();
    function measure(word,w,g) {
      const key=[word,Math.round(w/2)*2,Math.round(g/10)*10].join('|');
      if(!cache.has(key)) {
        probe.textContent=word;probe.setAttribute('font-size','100');
        probe.style.fontWeight=String(Math.round(g/10)*10);
        probe.style.fontVariationSettings='"wdth" '+Math.round(w/2)*2+', "wght" '+Math.round(g/10)*10;
        const b=probe.getBBox();
        cache.set(key,{x:b.x,y:b.y,width:b.width,height:b.height});
      }
      return cache.get(key);
    }
    function legacy(comp,grid) {
      const {rect,scale=1,widthLead=1,weightShift=0,axisWidthShift=0}=comp;
      const a=grid.map(rect.x,rect.y),b=grid.map(rect.x+rect.w,rect.y+rect.h);
      const ow=b.x-a.x-54,oh=b.y-a.y-54;
      const bx=a.x+27+ow*(1-scale)/2-ow*scale*(widthLead-1)/2,by=a.y+27+oh*(1-scale)/2;
      const bw=ow*scale*widthLead,bh=oh*scale;
      const word=comp.words[0],[x,y,w,h]=word.box;
      const box={x:bx+x*bw,y:by+y*bh,w:w*bw,h:h*bh};
      const weight=Math.max(100,Math.min(900,(word.weight??850)+weightShift));
      let lo=word.minWidth??62,hi=word.maxWidth??105;
      const min=lo,max=hi;
      for(let i=0;i<14;i++) {
        const mid=(lo+hi)/2,m=measure(word.text,mid,weight);
        if(m.width/m.height<box.w/box.h)lo=mid;else hi=mid;
      }
      const width=Math.max(min,Math.min(max,(lo+hi)/2+(word.widthBias??0)+axisWidthShift));
      const m=measure(word.text,width,weight),size=Math.min(box.w/m.width,box.h/m.height);
      return [box.x-m.x*size,box.y+(box.h-m.height*size)/2-m.y*size,100*size];
    }
    const windows={
      'Independent Type':[[.75,1.4],[3.8,4.5]],
      'Grid-led':[[1.1,2.1],[4.3,5.3]],
      'Type-led':[[1,2.15],[4.3,5.5]],
      'Synchronized':[[1.2,2.2],[4.3,5.3]],
      'Composition':[[0,.6],[2,2.6],[4,4.6],[6,6.6]],
      'Play Showcase':[[.05,.6],[3.05,4.03],[6.03,7.16],[10.02,11]]
    };
    const out={};
    for(const [name,ranges] of Object.entries(windows)) {
      const study=deskStudy(name),grid=createLivingGrid(gs,study.gridEvents),type=createLivingType(ts,grid);
      let oldMax=0,newMax=0,oldSpikes=0,newSpikes=0,count=0;
      for(const [start,end] of ranges) {
        let prev=null,od=null,nd=null;
        for(let i=0;i<=Math.ceil((end-start)*120);i++) {
          const t=Math.min(end,start+i/120),comp=study.typeAt(t);
          grid.seek(t);type.seek(t,comp);
          const el=ts.querySelector('text');if(!el)continue;
          const old=legacy(comp,grid),now=['x','y','font-size'].map(k=>Number(el.getAttribute(k)));
          const word=comp.words[0].text;
          if(prev && prev.word===word) {
            const a=old.map((v,j)=>v-prev.old[j]),b=now.map((v,j)=>v-prev.now[j]);
            if(od && nd) {
              const oa=Math.max(...a.map((v,j)=>Math.abs(v-od[j])));
              const na=Math.max(...b.map((v,j)=>Math.abs(v-nd[j])));
              oldMax=Math.max(oldMax,oa);newMax=Math.max(newMax,na);
              if(oa>.5)oldSpikes++;if(na>.5)newSpikes++;count++;
            }
            od=a;nd=b;
          } else {od=null;nd=null;}
          prev={word,old,now};
        }
      }
      out[name]={samples:count,legacyMax:+oldMax.toFixed(3),stableMax:+newMax.toFixed(3),legacySpikes:oldSpikes,stableSpikes:newSpikes};
    }
    host.remove();return out;
  });
  console.log('120 Hz geometry comparison (SVG user units; max second differences)',report);
  for(const name of ['Independent Type','Grid-led','Type-led','Synchronized','Composition','Play Showcase']) {
    await page.locator('[data-study="'+name+'"]').click();
    const timing=await page.evaluate(()=>new Promise(resolve=>{
      let last,frames=[];const start=performance.now();
      function frame(t) {
        if(last!==undefined)frames.push(t-last);last=t;
        if(t-start<2000)requestAnimationFrame(frame);
        else {
          frames.sort((a,b)=>a-b);
          resolve({frames:frames.length,medianMs:+frames[Math.floor(frames.length*.5)].toFixed(1),
            p95Ms:+frames[Math.floor(frames.length*.95)].toFixed(1),over34Ms:frames.filter(x=>x>34).length});
        }
      }requestAnimationFrame(frame);
    }));
    console.log(name,timing);
  }
} finally { await browser.close(); }
