import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({
  executablePath:process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:true
});
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.DESK_URL ?? 'http://127.0.0.1:5189/living-desk.html');
  await page.evaluate(() => window.livingDesk.seek(0));
  const names = ['Independent Type','Grid-led','Type-led','Synchronized','Composition','Play Showcase'];
  for (const name of names) {
    await page.locator('[data-study="'+name+'"]').click();
    const result = await page.evaluate(async () => {
      const snapshot = () => JSON.stringify([
        document.querySelector('#stage').style.transform,
        ...['#markings','#grid-graphics','#living-type'].map(s => document.querySelector(s).innerHTML)
      ]);
      const t = Math.min(1.37,window.livingDesk.duration);
      await window.livingDesk.seek(t); const a = snapshot();
      await window.livingDesk.seek(4.7);
      await window.livingDesk.seek(t); const b = snapshot();
      return {same:a===b, time:window.livingDesk.time,
        native:document.querySelector('#living-type text')?.getAttribute('style')?.includes('"wdth"')};
    });
    assert.equal(result.same,true,name+' deterministic seek');
    assert.equal(result.time,1.37);
    assert.equal(result.native,true,name+' native axes');
    await page.locator('#restart').click();
    await page.evaluate(() => window.livingDesk.seek(0));
    assert.equal(await page.evaluate(() => window.livingDesk.time),0);
    await page.locator('#play').click();
    await page.waitForTimeout(180);
    assert.ok(await page.evaluate(() => window.livingDesk.time > 0),name+' replay');
    await page.locator('#play').click();
  }
  const centered = await page.evaluate(async () => {
    const {fitTextLines} = await import('/src/living-desk/type-renderer.js');
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.style.cssText='position:fixed;left:-10000px;top:0;visibility:hidden';
    document.body.append(svg);
    const items=fitTextLines(['CENTER','ALIGNED'],{x:100,y:100,w:500,h:240},{align:'center'});
    const boxes=items.map(({tag,text,attrs}) => {
      const el=document.createElementNS(svg.namespaceURI,tag);
      for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
      el.textContent=text;svg.append(el);
      const b=el.getBBox();return {center:b.x+b.width/2,size:Number(attrs['font-size'])};
    });
    svg.remove();return boxes;
  });
  assert.equal(centered[0].size,centered[1].size);
  for(const b of centered) assert.ok(Math.abs(b.center-350)<3,'centered multiline anchor');
  assert.deepEqual(errors,[]);
  console.log('All six studies: deterministic seeking, native axes, restart and replay pass. Centered multiline:',centered);
} finally { await browser.close(); }
