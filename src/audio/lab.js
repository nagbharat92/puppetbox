import {createAudioProjectBridge} from './project.js';
import './style.css';
import {captionDefaults,displayWords,wordAt} from '../character/narration-timing.js';
import {NarrationPreview} from '../character/narration.js';

const $=id=>document.getElementById(id);
const STORAGE_KEY='puppet-box-audio-v01';
const clone=value=>structuredClone(value);

const defaults=()=>({
  version:1,
  mode:'narration',
  manual:{pose:'rest',stage:{x:.5,y:.83}},
  narration:{selectedId:null},
  captions:captionDefaults(),
});

const app={
  ready:false,
  playing:false,
  time:0,
  current:{stage:{x:.5,y:.83}},
  rendered:{id:'rest'},
  state:defaults(),
};
Object.defineProperty(window,'__puppetBoxAudioLab',{value:app,configurable:true});

let narration,restoreWarning='',lastTranscriptKey='';

const status=(text,error=false)=>{$('head-status').textContent=text;$('head-status').dataset.error=String(error);};

const projectBridge=createAudioProjectBridge({getNarration:()=>narration,status});

function save(){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(app.state));}
  catch(e){status(`Local save failed: ${e.message}. Use Copy Attributes to retain settings.`,true);}
}

function load(){
  try{
    const raw=localStorage.getItem(STORAGE_KEY);
    if(!raw)return;
    const parsed=JSON.parse(raw);
    if(parsed&&typeof parsed==='object'){
      app.state={
        ...defaults(),
        ...parsed,
        manual:{...defaults().manual,...parsed.manual},
        narration:{...defaults().narration,...parsed.narration},
        captions:{...captionDefaults(),...parsed.captions},
      };
    }
  }catch(e){restoreWarning=`Saved settings rejected: ${e.message}. Defaults loaded.`;}
}

function mode(value){app.state.mode=value;save();}

function section(label,open=false,parent=$('head-sections')){
  const d=document.createElement('details');
  d.open=open;
  d.innerHTML='<summary></summary>';
  d.firstChild.textContent=label;
  parent.append(d);
  return d;
}

function buildHero(){
  const record=narration?.record;
  const title=$('audio-title');
  const detail=$('audio-detail');
  const strip=$('audio-transcript-strip');
  if(!title||!detail||!strip)return;
  title.textContent=record?.title||'Audio Lab';
  if(record){
    const source=record.source==='generated'?'Generated narration':record.source==='import'?'Imported audio':'Saved narration';
    detail.textContent=`${source} · ${record.model||'Local audio'}${record.voice?' · '+record.voice:''}${record.speakerDescription?' · '+record.speakerDescription:''}`;
  }else{
    detail.textContent='Select a recording, audition a voice, import audio, or align a transcript. The waveform and transcript stay synchronized to the local audio clock.';
  }
  const words=narration?.words||[];
  const transcript=(record?.correctedTranscript||record?.originalScript||record?.originalTranscript||'').trim();
  const active=wordAt(words,narration?.audio?.currentTime||0);
  const key=[record?.id||'',words.length,transcript].join('|');
  if(key===lastTranscriptKey){for(const [i,b] of [...strip.querySelectorAll('button')].entries()){b.classList.toggle('spoken',i===active);b.setAttribute('aria-current',i===active?'true':'false');}return;}
  if(key===lastTranscriptKey)return;
  lastTranscriptKey=key;
  strip.replaceChildren();
  if(words.length){
    words.forEach((w,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=w.word;
      b.title=`${w.start.toFixed(2)}–${w.end.toFixed(2)} s`;
      b.className=i===active?'spoken':'';
      b.setAttribute('aria-current',i===active?'true':'false');
      b.addEventListener('click',()=>narration.seek(w.start));
      strip.append(b);
    });
  }else if(transcript){
    for(const word of transcript.split(/\s+/).filter(Boolean)){
      const s=document.createElement('span');
      s.textContent=word;
      strip.append(s);
    }
  }else{
    const empty=document.createElement('span');
    empty.textContent='No transcript yet.';
    strip.append(empty);
  }
}

function syncTransport(){
  const ready=!!narration?.record;
  $('play').disabled=!ready;
  $('restart').disabled=!ready;
  $('seek').disabled=!ready;
  if(!ready)return;
  $('play').textContent=narration.audio.paused?'Play':'Pause';
  $('play').setAttribute('aria-label',narration.audio.paused?'Play':'Pause');
  $('restart').setAttribute('aria-label','Restart');
  $('seek').max=String(narration.duration||0);
  $('seek').value=String(narration.audio.currentTime||0);
}

function update(){
  narration?.update();
  buildHero();
  syncTransport();
  projectBridge.update();
  if(narration?.record)app.ready=true;
  requestAnimationFrame(update);
}

function wireTransport(){
  $('play').onclick=()=>narration.toggle();
  $('restart').onclick=()=>narration.seek(0);
  $('seek').oninput=()=>narration.seek($('seek').value);
  addEventListener('keydown',e=>{
    if(e.code!=='Space'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,[contenteditable=true]'))return;
    e.preventDefault();
    narration.toggle();
  });
  $('inspector-toggle').onclick=()=>{
    const collapsed=$('head-workspace').classList.toggle('inspector-collapsed');
    $('inspector-toggle').textContent=collapsed?'‹':'›';
    $('inspector-toggle').setAttribute('aria-expanded',String(!collapsed));
    $('inspector-toggle').setAttribute('aria-label',collapsed?'Expand inspector':'Collapse inspector');
  };
  $('copy-attributes').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(JSON.stringify({lab:'Audio Lab V01',...app.state},null,2));
      status('Audio state copied, including captions and selected recording.');
    }catch(e){
      status(`Clipboard failed: ${e.message}. Export JSON instead.`,true);
    }
  };
}

async function init(){
  load();
  narration=new NarrationPreview({app,save,mode,section});
  app.narration=narration;
  wireTransport();
  narration.renderInspector($('head-sections'));
  try{
    await narration.init();
    if(!narration.record&&narration.records[0])await narration.select(narration.records[0].id,false);
    await projectBridge.initialize();
    if(restoreWarning)status(restoreWarning,true);
    else status('Audio Lab ready · local Izwi bridge, waveform alignment and import tools loaded.');
  }catch(e){
    status(`Audio Lab could not load: ${e.message}. Reload to retry.`,true);
  }
  await Promise.resolve();
  app.ready=true;
  requestAnimationFrame(update);
}

addEventListener('pagehide',save);
init();
