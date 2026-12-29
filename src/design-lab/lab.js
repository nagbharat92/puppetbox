import {createButton,createIconButton,createField,createSection,createStatus,createTransport} from '../shared/ui/components.js';
import {createSegmentedControl} from '../shared/ui/segmented.js';
import {createMenu} from '../shared/ui/menu.js';
import {createTimelineLanes} from '../shared/timeline/lanes.js';
import {createTimeScale,clampTime,formatTime} from '../shared/timeline/geometry.js';
import {duration,peaks,lanes as sourceLanes,completedContracts} from './fixtures.js';
import './style.css';

const $=id=>document.getElementById(id);
const node=(tag,className,text)=>{const element=document.createElement(tag);element.className=className;if(text!==undefined)element.textContent=text;return element;};
const feedback=createStatus({text:'Ready for review.'});
const report=text=>feedback.update({text});
const group=(parent,label)=>{const element=node('div','lab-group');element.append(node('h3','',label));parent.append(element);return element;};
const menus=[];
const actionMenu=createMenu({label:'Review actions',items:[{label:'Reset fixture',onSelect:()=>reset()},{label:'Show error state',onSelect:()=>feedback.update({text:'Example error · Check the supplied value.',error:true})},{separator:true},{label:'Production adoption',disabled:true}]});
menus.push(actionMenu);$('lab-actions').append(actionMenu.element);
const actions=group($('controls'),'Actions');
const row=node('div','lab-row');actions.append(row);
row.append(createButton({label:'Apply',onClick:()=>report('Applied to the lab preview.')}),createButton({label:'Unavailable',disabled:true}),createIconButton({icon:'plus',label:'Add item',onClick:()=>report('Add action selected.')}),createIconButton({icon:'more',label:'More options',onClick:()=>actionMenu.open()}));
let mode='Preview';
const segmented=createSegmentedControl({label:'Review view',options:['Preview','Inspect','Compare'],value:mode,onChange:value=>{mode=value;segmented.update(value);report('View selected · '+value);}});
const segmentedRow=node('div','lab-group');segmentedRow.append(segmented.element);actions.append(segmentedRow);
const fields=group($('controls'),'Fields');const fieldGrid=node('div','lab-fields');fields.append(fieldGrid);
for(const spec of [{label:'Name',value:'Sample take'},{label:'Duration (s)',type:'number',value:8,min:0,max:60,step:.1},{label:'Level',type:'range',value:65,min:0,max:100,step:1},{label:'Enabled',type:'checkbox',value:true},{label:'Review preference',type:'select',value:'Balanced',options:['Balanced','Detailed','Compact']}]) {
  fieldGrid.append(createField({...spec,onChange:value=>report(spec.label+' · '+value)}).element);
}
const states=group($('controls'),'Feedback');const stateRow=node('div','lab-row');
stateRow.append(createButton({label:'Success',onClick:()=>report('Changes applied successfully.')}),createButton({label:'Error',onClick:()=>feedback.update({text:'Example error · Check the supplied value.',error:true})}));
feedback.element.classList.add('lab-feedback');states.append(stateRow,feedback.element);
for(const [label,open,specs] of [['Properties',true,[{label:'Label',value:'Sample clip'},{label:'Visible',type:'checkbox',value:true}]],['Timing',false,[{label:'Start (s)',type:'number',value:0,min:0,max:8,step:.1},{label:'End (s)',type:'number',value:8,min:0,max:8,step:.1}]],['Advanced',false,[{label:'Interpolation',type:'select',value:'Smooth',options:['Smooth','Linear','Hold']}]]]){
  const section=createSection({label,open});for(const spec of specs)section.body.append(createField({...spec,onChange:value=>report(spec.label+' · '+value)}).element);$('inspector').append(section.element);
}

let lanes=structuredClone(sourceLanes),time=0,playing=false,ready=true,frame=0,last=null,selectedId='pose-2',snap=true,candidate=null;
const selected=()=>lanes.flatMap(lane=>lane.items).find(item=>item.id===selectedId);
function select(id){selectedId=id;timeline.updateSelection(id);$('selection-label').textContent=selected()?.label||'Select an event to inspect';report('Selected · '+(selected()?.label||id));}
const timeline=createTimelineLanes({label:'Fixture waveform timeline',onSeek:seek,onSelect:select,onDrag:({phase,id,time:requested})=>{
  if(phase==='cancel'){candidate=null;report('Move cancelled.');return;}
  const item=lanes.flatMap(lane=>lane.items).find(item=>item.id===id);
  if(phase==='move'){
    const anchors=lanes.find(lane=>lane.id==='transcript').items.map(word=>word.start);
    const nearest=anchors.reduce((a,b)=>Math.abs(b-requested)<Math.abs(a-requested)?b:a,anchors[0]);
    candidate=clampTime(snap?nearest:requested,duration-(item.end-item.start));
    timeline.previewEvent(id,candidate);timeline.updateSnapGuide(snap?candidate:null);
    report('Move preview · '+formatTime(candidate));
  }else if(phase==='commit'&&candidate!==null){
    const length=item.end-item.start;item.start=candidate;item.end=candidate+length;candidate=null;layout();select(id);report('Fixture moved · '+formatTime(item.start));
  }
}});
$('timeline').append(timeline.element);
timeline.element.addEventListener('contextmenu',event=>{const button=event.target.closest('[data-event]');if(button)select(button.dataset.event);});
const contextMenu=createMenu({label:'Event actions',trigger:createIconButton({icon:'more',label:'Event actions'}),contextTarget:timeline.element,items:[{label:'Inspect selection',onSelect:()=>report('Selection · '+(selected()?.label||'None'))},{label:'Seek to selection',onSelect:()=>seek(selected()?.start||0)},{separator:true},{label:'Reset fixture',onSelect:()=>reset()}]});
menus.push(contextMenu);$('timeline-state').append(contextMenu.element);
const snapField=createField({label:'Snap to words',type:'checkbox',value:true,onChange:value=>{snap=value;timeline.updateSnapGuide(null);}});$('timeline-state').append(snapField.element);
const transport=createTransport({onToggle:toggle,onRestart:()=>seek(0),onSeek:seek,formatTime});$('transport').append(transport.element);
function sync(){timeline.updateTime(time);transport.update({time,duration,paused:!playing,ready});}
function seek(value){time=clampTime(value,duration);last=null;sync();}
function stop(){playing=false;if(frame)cancelAnimationFrame(frame);frame=0;last=null;}
function tick(now){frame=0;if(!playing)return;if(last!==null)time=clampTime(time+(now-last)/1000,duration);last=now;if(time>=duration)stop();sync();if(playing)frame=requestAnimationFrame(tick);}
function toggle(){if(!ready)return;if(playing)stop();else{if(time>=duration)time=0;playing=true;last=null;frame=requestAnimationFrame(tick);}sync();}
function layout(){const width=Math.max(1,timeline.element.clientWidth-112);timeline.update({time,duration,scale:createTimeScale({origin:112,pixelsPerSecond:width/duration}),lanes,peaks:ready?peaks:[],selectedId,ready});}
function reset(){stop();time=0;lanes=structuredClone(sourceLanes);layout();sync();report('Fixture reset.');}
const availability=createButton({label:'Fixture enabled',pressed:true,onClick:()=>{ready=!ready;if(!ready)stop();availability.setAttribute('aria-pressed',String(ready));availability.textContent=ready?'Fixture enabled':'Fixture disabled';availability.setAttribute('aria-label',availability.textContent);layout();sync();}});$('timeline-state').prepend(availability);
const observer=new ResizeObserver(layout);observer.observe(timeline.element);layout();sync();select(selectedId);
addEventListener('pagehide',()=>{stop();observer.disconnect();menus.forEach(menu=>menu.destroy());},{once:true});
const list=node('ul','handoff-list');for(const label of completedContracts)list.append(node('li','',label));$('handoff').append(list);
