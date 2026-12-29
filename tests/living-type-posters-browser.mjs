import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
const out='docs/visuals/living-type-v02';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1800,height:2022},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.DESK_URL ?? 'http://127.0.0.1:5189/living-desk.html');
  await page.evaluate(()=>window.livingDesk.seek(0));
  const names=['01 — Monumental','02 — Extreme Hierarchy','03 — Fitted','04 — Editorial','05 — Echo','06 — Playful','07 — Architectural','08 — Quiet'];
  for(let i=0;i<names.length;i++) {
    await page.locator('[data-study="'+names[i]+'"]').click();
    await page.evaluate(async()=>{await document.fonts.ready;await window.livingDesk.seek(0);});
    const count=await page.locator('#living-type text').count();
    if(!count) throw new Error('Empty poster '+names[i]);
    await page.locator('#preview').screenshot({path:out+'/'+String(i+1).padStart(2,'0')+'.png'});
    console.log(names[i],count);
  }
  if(errors.length) throw new Error(errors.join('\n'));
} finally { await browser.close(); }
