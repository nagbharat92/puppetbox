import {createButton,createIconButton,createSection,createField} from '../shared/ui/components.js';
import {createMenu} from '../shared/ui/menu.js';
import {createIcon} from '../shared/ui/icons.js';
import {createTimelineView} from '../shared/timeline/view.js';
import {createTimeScale,formatTime} from '../shared/timeline/geometry.js';
import {resolvedShots,uid,timeAt,splitShot} from './film.js';
import {script,alignWords,tokens} from './model.js';
import {waveformPeaks} from '../character/narration-timing.js';
import './film-workspace.css';
import {drawFittedStoryboardImage} from './storyboard-renderer.js';

export function createFilmWorkspace({getProject,save,openProject,listProjects,openProduction,backup,restore,api,notice,publicPreview=false,resolveImage=path=>path}) {
 const el=(tag,attrs={},text)=>{const n=document.createElement(tag);Object.assign(n,attrs);if(text!==undefined)n.textContent=text;return n;};
 const root=el('section',{className:'film-workspace pb-ui',hidden:true,ariaLabel:'Film Director'});document.body.append(root);
 const bar=el('header',{className:'fw-bar'});
 const filmField=createField({label:'Film selector',type:'select'}),sequenceField=createField({label:'Sequence selector',type:'select'});
 filmField.element.classList.add('fw-select');sequenceField.element.classList.add('fw-select');
 const films=filmField.input,sequences=sequenceField.input,chapters=el('select',{ariaLabel:'Chapter selector',hidden:true});
 const status=el('span',{className:'fw-status',role:'status',hidden:true});
 const message=s=>{status.textContent=s;status.hidden=false;notice(s);clearTimeout(message.timer);message.timer=setTimeout(()=>{status.hidden=true;},6000);};
 const button=(label,fn)=>createButton({label,onClick:()=>Promise.resolve().then(fn).catch(e=>message(e.message))});
 const iconButton=(icon,label,fn)=>createIconButton({icon,label,onClick:()=>Promise.resolve().then(fn).catch(e=>message(e.message))});
 const quiet=b=>{b.classList.add('pb-quiet');return b;};
 const file=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:true}),audioFile=el('input',{type:'file',accept:'audio/*,.wav,.mp3,.m4a',hidden:true});
 const main=el('div',{className:'fw-main'}),stage=el('div',{className:'fw-stage'}),preview=el('div',{className:'fw-preview'}),canvas=el('canvas',{width:960,height:540,ariaLabel:'Storyboard preview'}),inspector=el('aside',{className:'fw-inspector pb-inset'}),timeline=el('div',{className:'fw-timeline'}),strip=el('div',{className:'fw-strip'}),ruler=createTimelineView({label:'Film timeline',onSeek:t=>seek(t)});
 const clock=el('output'),play=quiet(iconButton('play','Play',toggle));
 const collapse=quiet(iconButton('panel-close','Hide inspector',()=>{inspector.hidden=!inspector.hidden;collapse.setAttribute('aria-label',inspector.hidden?'Show inspector':'Hide inspector');collapse.title=collapse.getAttribute('aria-label');collapse.replaceChildren(createIcon(inspector.hidden?'panel-open':'panel-close'));main.classList.toggle('fw-wide',inspector.hidden);}));
 const notes=el('div',{className:'fw-notes'}),back=button('Back to film',show);back.classList.add('fw-return');back.hidden=true;document.body.append(back);
 const projectMenu=createMenu({label:'Project actions',trigger:quiet(iconButton('more','Project actions',()=>{})),items:[
  {label:'Organize film…',onSelect:organize},{label:'Backup project',onSelect:backup},{label:'Restore backup…',onSelect:restore}
 ]});
 const productionMenu=()=>createMenu({label:'Shot actions',trigger:quiet(iconButton('more','Shot actions',()=>{})),items:[{label:'Adjust timing…',onSelect:timingDialog},...(!publicPreview?[{label:'Open shot in Production',onSelect:()=>{const id=current().id;hide();openProduction(id);}}]:[])]});
 const audioMenu=createMenu({label:'Narration actions',trigger:quiet(iconButton('more','Narration actions',()=>{})),items:[
  {label:'Import scratch audio…',onSelect:()=>audioFile.click()},{label:'Generate scratch narration',onSelect:()=>generate().catch(e=>message(e.message))},{label:'Align narration',onSelect:()=>align().catch(e=>message(e.message))}
 ]});
 const replace=quiet(iconButton('image','Replace storyboard image',()=>file.click()));replace.classList.add('fw-replace');
 preview.append(canvas,replace);if(publicPreview)replace.hidden=true;stage.append(preview);inspector.append(notes);main.append(stage,inspector);
 bar.append(filmField.element,sequenceField.element,chapters,el('span',{className:'fw-spacer'}),projectMenu.element,collapse);
 const toolbar=el('div',{className:'fw-timeline-tools'}),audioTrack=el('div',{className:'fw-audio-track'});
 toolbar.append(play,clock,el('span',{className:'fw-spacer'}));
 audioTrack.append(createIcon('audio'),el('span',{},'Narration'),audioMenu.element);if(publicPreview)audioTrack.hidden=true;
 timeline.append(toolbar,strip,audioTrack,ruler.element);
 root.append(bar,main,timeline,status,file,audioFile);
 preview.addEventListener('dragover',e=>{if(!publicPreview&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();preview.classList.add('fw-drop');}});
 preview.addEventListener('dragleave',e=>{if(!preview.contains(e.relatedTarget))preview.classList.remove('fw-drop');});
 preview.addEventListener('drop',e=>{e.preventDefault();if(publicPreview)return;preview.classList.remove('fw-drop');const f=e.dataTransfer.files[0];if(f)importImage(f);});
 const post=(route,data)=>api(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 let palette;
 const audio=new Audio();let time=0,playing=false,last=0,shotId=null,chapterId=null,sequenceId=null,scale=createTimeScale({pixelsPerSecond:40}),images=new Map(),stamp='',active=false;
 const project=()=>getProject(), board=()=>project().storyboard, org=()=>project().filmDirector;
 const shots=()=>resolvedShots(board(),project().words,project().duration);
 const shotAt=t=>shots().find(s=>t>=s.start&&t<s.end)||shots().at(-1);
 const sequence=()=>org().chapters.find(c=>c.id===chapterId)?.sequences.find(s=>s.id===sequenceId);
 const current=()=>shots().find(s=>s.id===shotId)||shots()[0];
 function options(node,items,value){node.replaceChildren(...items.map(([id,label])=>new Option(label,id)));node.value=value;}
 function show(){if(!project()?.filmDirector)return;active=true;root.hidden=false;const style=getComputedStyle(root);palette={panel:style.getPropertyValue('--pb-panel').trim(),text:style.getPropertyValue('--pb-warm-text').trim(),muted:style.getPropertyValue('--pb-muted').trim(),font:style.getPropertyValue('--pb-font').trim()};back.hidden=true;document.body.classList.add('film-view-open');time=Math.min(project().editing.time||0,project().duration);shotId=shotAt(time).id;chapterId=org().chapters[0].id;sequenceId=org().chapters[0].sequences[0].id;locate(shotId);loadAudio();refresh();}
 function hide(){pause();active=false;root.hidden=true;document.body.classList.remove('film-view-open');back.hidden=!project()?.filmDirector;}
 function loadAudio(){audio.pause();const url=project().narration?.audioUrl;if(url){if(audio.getAttribute('src')!==url)audio.src=url;}else audio.removeAttribute('src');}
 function setPlay(on){const label=on?'Pause':'Play';play.replaceChildren(createIcon(on?'pause':'play'));play.title=label;play.setAttribute('aria-label',label);}
 function pause(){playing=false;audio.pause();setPlay(false);}
 function seek(t){time=Math.max(0,Math.min(project().duration,t));if(audio.readyState>=1)audio.currentTime=Math.min(time,audio.duration);shotId=shotAt(time).id;locate(shotId);project().editing.time=time;save();ruler.updateTime(time);updateSelection();draw();}
 async function toggle(){if(playing){pause();return;}if(time>=project().duration)seek(0);if(project().narration){try{audio.currentTime=time;await audio.play();}catch{message('Narration unavailable. Playing silently.');audio.removeAttribute('src');}}playing=true;last=performance.now();setPlay(true);}
 function locate(id){for(const c of org().chapters)for(const q of c.sequences)if(q.shotIds.includes(id)){chapterId=c.id;sequenceId=q.id;chapters.value=c.id;sequences.value=q.id;return;}}
 function updateSelection(){for(const b of strip.querySelectorAll('.fw-shot'))b.setAttribute('aria-pressed',String(b.dataset.id===shotId));if(stamp!==shotId){stamp=shotId;inspectorFields();}}
 function imagePath(path){return resolveImage(path);}
 function imageFor(path){if(!path)return null;if(!images.has(path)){const im=new Image();im.src=imagePath(path);im.onload=()=>{if(active)draw();};images.set(path,im);}return images.get(path);}
 function frameFor(id){return board().frames.find(f=>f.shotId===id);}
 function draw(){if(!active)return;const s=shotAt(time),f=frameFor(s.id),im=imageFor(f?.image),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;g.fillStyle=palette.panel;g.fillRect(0,0,w,h);
 if(!drawFittedStoryboardImage(g,im,w,h)){
  g.textAlign='left';g.fillStyle=palette.text;g.font='600 32px '+palette.font;g.fillText(s.name||'Shot',48,76);
  g.fillStyle=palette.muted;g.font='20px '+palette.font;let line='',y=122;
  for(const word of (org().notes[s.id]?.visual||'').split(' ')){const next=line?line+' '+word:word;if(g.measureText(next).width>w-96&&line){g.fillText(line,48,y);y+=29;line=word;}else line=next;}g.fillText(line,48,y);
  g.font='15px '+palette.font;if(!publicPreview)g.fillText('Drop a storyboard image here',48,h-35);
 }
 clock.textContent=formatTime(time)+' / '+formatTime(project().duration);
 }
 let shotMenu;
 function inspectorFields(){
  shotMenu?.destroy();
  const s=current(),n=org().notes[s.id]??={narration:'',visual:'',sound:''};
  const heading=el('div',{className:'fw-inspector-heading'}),name=el('h2',{className:'fw-editable',contentEditable:'true',role:'textbox',ariaLabel:'Shot name',title:'Edit shot name'},s.name||'Shot');
  name.addEventListener('blur',()=>{const value=name.textContent.trim();if(value){board().shots.find(x=>x.id===s.id).name=value;renderStrip();save();}else name.textContent=s.name;});
  name.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();name.blur();}});
  shotMenu=productionMenu();heading.append(name,shotMenu.element);notes.replaceChildren(heading);
  function editable(parent,label,key){
   const section=el('div',{className:'fw-passage'}),caption=el('h3',{},label),text=el('div',{className:'fw-editable',contentEditable:'true',role:'textbox',ariaLabel:label,ariaMultiLine:'true',title:'Click to edit'},n[key]||'');
   text.addEventListener('blur',()=>{const value=text.innerText.trim();if(value===n[key])return;n[key]=value;if(key==='narration'){syncScript();if(project().narration)message('Narration text changed. Replace or align the scratch take to match.');}save();});
   section.append(caption,text);parent.append(section);
  }
  editable(notes,'Narration','narration');editable(notes,'Visual direction','visual');
  const sound=createSection({label:'Sound direction'});editable(sound.body,'Sound direction','sound');notes.append(sound.element);
 }
 function timingDialog(){
  const s=current(),d=el('dialog',{className:'fw-dialog pb-ui'}),start=el('input',{type:'number',step:'.01',value:s.start,ariaLabel:'Start in seconds'}),end=el('input',{type:'number',step:'.01',value:s.end,ariaLabel:'End in seconds'});
  const field=(label,input)=>{const wrap=el('label',{},label);wrap.append(input);return wrap;};
  d.append(el('h2',{},'Shot timing'),field('Start',start),field('End',end),button('Apply',()=>{
   const ss=shots(),i=ss.findIndex(x=>x.id===s.id),a=start.valueAsNumber,b=end.valueAsNumber;
   if(!Number.isFinite(a)||!Number.isFinite(b)||a>=(b-.05)||(i===0?a!==0:a<=ss[i-1].start+.05)||(i===ss.length-1?b!==project().duration:b>=ss[i+1].end-.05)){message('Choose valid boundaries within adjacent shots.');return;}
   if(i>0)boundary(s.id,a);
   if(ss[i+1])boundary(ss[i+1].id,b);
   d.close();
  }),button('Cancel',()=>d.close()));
  if(s.start===0)start.disabled=true;if(s.end===project().duration)end.disabled=true;
  root.append(d);d.addEventListener('close',()=>d.remove());d.showModal();
 }
 function boundary(id,t){const ss=shots(),i=ss.findIndex(s=>s.id===id);if(i<=0||!Number.isFinite(t)||t<=ss[i-1].start+.05||t>=(ss[i+1]?.start??project().duration)-.05){message('Choose a boundary between adjacent shots.');return;}
 board().shots.find(s=>s.id===id).at={time:t};for(const f of board().frames){const s=shots().find(s=>s.id===f.shotId);if(s){f.at={time:s.start};f.end=s.end;}}save();refresh();}
 function renderStrip(){const ss=shots();strip.replaceChildren(...ss.map((s,i)=>{const b=button('',()=>{pause();seek(s.start);});b.classList.add('fw-shot');b.style.flex=String(s.end-s.start)+' 1 0';b.dataset.id=s.id;b.setAttribute('aria-pressed',String(s.id===shotId));const f=frameFor(s.id);if(f){b.append(el('img',{src:imagePath(f.image),alt:''}));}else {const placeholder=el('span',{className:'fw-placeholder'});placeholder.append(createIcon('film'));b.append(placeholder);}b.append(el('span',{className:'fw-shot-caption'},s.name));b.title=s.name+' · '+(s.end-s.start).toFixed(2)+'s';b.setAttribute('aria-label',b.title);
 if(i>0){const handle=el('span',{className:'fw-cut-handle',title:'Drag shot boundary',tabIndex:0,role:'slider',ariaLabel:'Shot boundary',ariaValueMin:'0',ariaValueMax:String(project().duration),ariaValueNow:String(s.start)});
 handle.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();boundary(s.id,s.start+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.5:.05));}});b.append(handle);
 handle.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();pause();handle.setPointerCapture(e.pointerId);const rect=strip.getBoundingClientRect();let target=s.start;
 const move=ev=>{target=Math.max(0,Math.min(project().duration,(ev.clientX-rect.left)/rect.width*project().duration));handle.style.transform='translateX('+((target-s.start)/project().duration*rect.width)+'px)';};
 const end=ev=>{ev.stopPropagation();handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',cancel);handle.style.transform='';boundary(s.id,target);};
 const cancel=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',cancel);handle.style.transform='';};
 handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',cancel);
 });handle.addEventListener('click',e=>e.stopPropagation());}return b;}));}
 function refresh(){if(!active)return;const p=project();
 const [aw,ah]=p.package.composition.aspect.split(':').map(Number),ratio=aw/ah;
 root.style.setProperty('--fw-aspect',String(ratio));
 const ch=Math.round(960/ratio);if(canvas.height!==ch){canvas.height=ch;canvas.style.aspectRatio=String(ratio);}
 options(films,listProjects().map(x=>[x.id,x.name]),p.id);options(chapters,org().chapters.map(c=>[c.id,c.name]),chapterId);const c=org().chapters.find(c=>c.id===chapterId);
 sequences.replaceChildren();for(const ch of org().chapters){const group=el('optgroup',{label:ch.name});for(const seq of ch.sequences)group.append(new Option(seq.name,seq.id));sequences.append(group);}sequences.value=sequenceId;renderStrip();stamp='';updateSelection();const width=Math.max(240,timeline.clientWidth||800);scale=createTimeScale({pixelsPerSecond:width/p.duration});ruler.update({time,duration:p.duration,scale,peaks:p.narration?.waveform||[],ready:true});draw();}
 films.onchange=()=>{hide();openProject(films.value);if(project()?.filmDirector)show();};chapters.onchange=()=>{chapterId=chapters.value;sequenceId=org().chapters.find(c=>c.id===chapterId).sequences[0].id;pause();seek(shots().find(s=>s.id===sequence().shotIds[0])?.start||0);refresh();};sequences.onchange=()=>{sequenceId=sequences.value;chapterId=org().chapters.find(c=>c.sequences.some(q=>q.id===sequenceId)).id;pause();seek(shots().find(s=>s.id===sequence().shotIds[0])?.start||0);refresh();};
 async function importImage(f){try{if(!f)return;const s=current(),r=await fetch('/api/assets/import',{method:'POST',headers:{'Content-Type':f.type,'X-Filename':encodeURIComponent(f.name)},body:f}),a=await r.json();if(!r.ok)throw Error(a.error);if(!board().assets.some(x=>x.id===a.id))board().assets.push(a);board().frames=board().frames.filter(x=>x.shotId!==s.id);board().frames.push({id:uid('frame'),shotId:s.id,name:f.name,image:a.image,at:{time:s.start},end:s.end,locked:false});save();refresh();message('Storyboard image replaced.');}catch(e){message(e.message);}finally{file.value='';}}
 file.onchange=()=>importImage(file.files[0]);
 function syncScript(){const p=project(),text=board().shots.map(x=>org().notes[x.id]?.narration||'').join('\n\n');
  if(text===p.package.script.text)return;
  for(const s of board().shots)if(s.at.word!==undefined)s.at={time:timeAt(s.at,p.words)};
  for(const f of board().frames)if(f.at.word!==undefined)f.at={time:timeAt(f.at,p.words)};
  p.words=[];p.package.script=script(text);
 }
 function organize(){
  const d=el('dialog',{className:'fw-dialog'}),kind=el('select'),name=el('input',{placeholder:'Name',ariaLabel:'Name'});
  options(kind,[['chapter','New chapter'],['sequence','New sequence'],['shot','New shot']],'shot');
  const parent=el('p',{},'The selected shot will be split to create the new shot.');
  d.append(el('h2',{},'Organize film'),kind,name,parent,button('Add',()=>{
   const label=name.value.trim();if(!label)throw Error('Enter a name.');
   const s=kind.value==='chapter'?shots().at(-1):kind.value==='sequence'?shots().find(x=>x.id===sequence().shotIds.at(-1)):current(),at=(s.start+s.end)/2,p=project(),next=splitShot(board(),p.words,p.duration,s.id,at);
   const added=next.shots[next.shots.findIndex(x=>x.id===s.id)+1];added.name=label;
   const oldFrame=next.frames.filter(f=>f.shotId===added.id);next.frames=next.frames.filter(f=>!oldFrame.includes(f));
   p.storyboard=next;org().notes[added.id]={narration:'',visual:'',sound:''};
   let c=org().chapters.find(c=>c.id===chapterId),q=c.sequences.find(q=>q.id===sequenceId);
   if(kind.value==='chapter'){c={id:uid('chapter'),name:label,sequences:[]};org().chapters.push(c);}
   if(kind.value!=='shot'){q={id:uid('sequence'),name:kind.value==='chapter'?'Sequence 01':label,shotIds:[]};c.sequences.push(q);}
   if(kind.value==='shot')q.shotIds.splice(q.shotIds.indexOf(s.id)+1,0,added.id);else q.shotIds.push(added.id);
   chapterId=c.id;sequenceId=q.id;shotId=added.id;time=at;p.editing.time=at;syncScript();save();d.close();refresh();
  }),button('Cancel',()=>d.close()));root.append(d);d.addEventListener('close',()=>d.remove());d.showModal();name.focus();
 }
 function retime(duration,words=[]){
  const p=project(),b=board(),old=p.duration,ratio=duration/old;
  const oldWords=p.words||[],starts=b.shots.map(s=>timeAt(s.at,oldWords));
  const anchors=b.shots.map((s,i)=>s.at.word!==undefined&&words[s.at.word]?.token===s.at.token?{...s.at}:null);
  b.shots.forEach((s,i)=>s.at=anchors[i]||{time:starts[i]*ratio});
  for(const f of b.frames){f.at={time:timeAt(f.at,oldWords)*ratio};f.end*=ratio;}
  for(const c of Object.values(b.compositions))for(const l of c.layers){l.start*=ratio;l.end*=ratio;for(const keys of Object.values(l.keyframes))for(const k of keys)k.time*=ratio;}
  p.duration=duration;p.words=words;
 }
 async function attach(r){const p=project();let context=new AudioContext();try{
  const res=await fetch(r.audioUrl);if(!res.ok)throw Error('Audio unavailable');
  const buf=await context.decodeAudioData(await res.arrayBuffer()),peaks=waveformPeaks(buf);
  await post('/records/'+r.id+'/waveform',{peaks,duration:buf.duration});pause();
  retime(buf.duration);p.narration={id:r.id,audioHash:r.audioHash,audioUrl:r.audioUrl,waveform:peaks};
  time=0;p.editing.time=0;loadAudio();save();refresh();message('Scratch attached. Boundaries scaled to the new duration. Align scratch to use word anchors.');
 }finally{await context.close();}}
 async function align(){
  const p=project();if(!p.narration)throw Error('Import or generate scratch audio first.');
  message('Requesting local alignment…');
  const r=await post('/records/'+p.narration.id+'/analyze',{transcript:p.package.script.text});
  const a=r.analyses?.[r.analysis]?.alignment;
  if(a?.alignment_source!=='model')throw Error('Model alignment unavailable. Existing timing was preserved.');
  const words=alignWords(p.package.script,a.alignments,p.duration);
  let index=0;const candidates=board().shots.map(s=>{const i=index;index+=tokens(org().notes[s.id]?.narration||'').length;return i;});
  if(index!==words.length||candidates.some(i=>!words[i]))throw Error('Shot text does not match the aligned script.');
  const starts=candidates.map(i=>words[i].start);starts[0]=0;
  if(starts.some((t,i)=>i&&t<=starts[i-1])||starts.at(-1)>=p.duration)throw Error('Alignment produces overlapping cuts.');
  pause();const old=shots();board().shots.forEach((s,i)=>s.at=i?{word:candidates[i],token:words[candidates[i]].token,offset:0}:{time:0});
  for(const f of board().frames){const i=old.findIndex(s=>s.id===f.shotId);if(i>=0){const end=starts[i+1]??p.duration,span=old[i].end-old[i].start;const fraction=(timeAt(f.at,p.words)-old[i].start)/span;f.at={time:starts[i]+Math.max(0,fraction)*(end-starts[i])};f.end=end;}}
  p.words=words;p.narration.alignment=a.alignments;p.narration.analysis=r.analysis;save();refresh();message('Word anchors aligned. Review the cuts against the waveform.');
 }
 async function generate(){message('Requesting local scratch narration…');const p=project();const r=await post('/generate',{model:'Kokoro-82M',voice:'af_heart',speed:1,text:p.package.script.text});await attach(r);}
 audioFile.onchange=async()=>{try{const f=audioFile.files[0];if(!f)return;const res=await fetch('/api/narration/import',{method:'POST',headers:{'Content-Type':f.type||'application/octet-stream','X-Filename':encodeURIComponent(f.name)},body:f}),r=await res.json();if(!res.ok)throw Error(r.error);await attach(r);}catch(e){message(e.message);}finally{audioFile.value='';}};
 function tick(now){if(active&&playing){const dt=(now-last)/1000;last=now;time=audio.ended?project().duration:audio.getAttribute('src')&&audio.readyState>=2?audio.currentTime:time+dt;if(time>=project().duration){time=project().duration;pause();}const id=shotAt(time).id;if(id!==shotId){shotId=id;locate(id);updateSelection();}project().editing.time=time;ruler.updateTime(time);draw();}requestAnimationFrame(tick);}requestAnimationFrame(tick);
 document.addEventListener('keydown',e=>{if(active&&e.code==='Space'&&!e.target.closest('input,textarea,select,button')){e.preventDefault();toggle();}});
 addEventListener('resize',()=>{if(active)refresh();});addEventListener('pagehide',()=>{if(active){pause();save();}});
 return {show,hide,refresh,get active(){return active;}};
}
