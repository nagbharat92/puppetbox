import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const page = await browser.newPage({viewport:{width:1100,height:800}});
const errors = [];
page.on('pageerror',error=>errors.push(error.message));
try {
  // Ephemeral fixture served on the dev origin. No production modules/storage/services.
  await page.route('**/__foundation-test',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main class="pb-ui" style="max-width:900px;padding:16px"></main></body></html>'}));
  await page.goto('http://127.0.0.1:5178/__foundation-test');
  await page.evaluate(async()=>{
    const ui = await import('/src/shared/ui/components.js');
    const {createTimelineView} = await import('/src/shared/timeline/view.js');
    const {createTimeScale,formatTime} = await import('/src/shared/timeline/geometry.js');
    const root=document.querySelector('main');
    window.fixture={time:0,clicks:0,values:[]};
    root.append(ui.createButton({label:'Action',onClick:()=>fixture.clicks++}),ui.createButton({label:'Disabled',disabled:true}));
    for (const [label,type,value,options] of [['Amount','number',1],['Enabled','checkbox',false],['Preset','select','a',[['a','A'],['b','B']]]]) {
      root.append(ui.createField({label,type,value,options,onChange:value=>fixture.values.push(value)}).element);
    }
    const section=ui.createSection({label:'Details'});section.body.textContent='Native contents';root.append(section.element);
    const status=ui.createStatus({text:'Ready'});root.append(status.element);fixture.status=status;
    const seek=time=>{fixture.time=time;sync();};
    const view=createTimelineView({onSeek:seek});root.append(view.element);
    const transport=ui.createTransport({onToggle:()=>fixture.clicks++,onRestart:()=>seek(0),onSeek:seek,formatTime});root.append(transport.element);
    const sync=()=>{view.updateTime(fixture.time);transport.update({time:fixture.time,duration:8,ready:true,paused:true});};
    fixture.render=()=>{view.update({time:fixture.time,duration:8,ready:true,scale:createTimeScale({pixelsPerSecond:view.element.clientWidth/8}),peaks:[.2,.8,.4,.6]});sync();};
    fixture.disable=()=>view.update({time:fixture.time,duration:8,ready:false,scale:createTimeScale({pixelsPerSecond:view.element.clientWidth/8})});
    fixture.render();
  });
  await page.getByRole('button',{name:'Action',exact:true}).click();
  assert.equal(await page.evaluate(()=>fixture.clicks),1);
  assert.equal(await page.getByRole('button',{name:'Disabled',exact:true}).isDisabled(),true);
  await page.getByRole('spinbutton',{name:'Amount'}).fill('2');
  await page.getByRole('checkbox',{name:'Enabled'}).check();
  await page.getByRole('combobox',{name:'Preset'}).selectOption('b');
  assert.deepEqual(await page.evaluate(()=>fixture.values),[2,true,'b']);
  await page.getByText('Details',{exact:true}).click();
  assert.equal(await page.locator('details').evaluate(node=>node.open),true);
  await page.evaluate(()=>fixture.status.update({text:'Unavailable',error:true}));
  assert.equal(await page.locator('.pb-status').getAttribute('data-error'),'true');
  const timeline=page.getByRole('slider',{name:'Narration timeline'});
  const box=await timeline.boundingBox();
  await page.mouse.click(box.x+box.width/2,box.y+40);
  assert.ok(Math.abs(await page.evaluate(()=>fixture.time)-4)<.03);
  await timeline.press('Home');assert.equal(await page.evaluate(()=>fixture.time),0);
  await timeline.press('ArrowRight');assert.equal(await page.evaluate(()=>fixture.time),.05);
  await timeline.press('Shift+ArrowRight');assert.equal(await page.evaluate(()=>fixture.time),.55);
  await timeline.press('End');assert.equal(await page.evaluate(()=>fixture.time),8);
  await page.getByRole('button',{name:'Restart',exact:true}).click();
  assert.equal(await timeline.getAttribute('aria-valuenow'),'0');
  await page.evaluate(()=>{const input=document.querySelector('.pb-transport input');input.value='2';input.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await timeline.getAttribute('aria-valuenow'),'2');
  assert.equal(await page.locator('output').textContent(),'0:02.00 / 0:08.00');
  await page.evaluate(()=>fixture.disable());
  await timeline.press('Home');assert.equal(await page.evaluate(()=>fixture.time),2);
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>fixture.render());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.locator('.pb-button').first().evaluate(node=>getComputedStyle(node).minHeight),'30px');
  assert.equal(await page.locator('.pb-waveform').evaluate(node=>node.width>0&&node.height>0),true);
  assert.deepEqual(errors,[]);
  console.log('PASS shared controls, native semantics, controlled timeline/transport, disabled state and narrow layout');
} finally { await browser.close(); }
