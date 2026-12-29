import {createTimelineView} from './view.js';
import {createIcon} from '../ui/icons.js';
import {clampTime} from './geometry.js';
import './lanes.css';

/** Presentation only: caller supplies resolved intervals, selection, drag candidates and commits. */
export function createTimelineLanes({onSeek,onScrub,onScrubEnd,onSelect,onDrag,label='Timeline ruler'}) {
  const root=document.createElement('div');root.className='pb-multitrack';
  const view=createTimelineView({onSeek,onScrub,onScrubEnd,label});
  const waveform=view.element.querySelector('.pb-waveform');
  const playhead=view.element.querySelector('.pb-playhead');
  const rows=document.createElement('div');rows.className='pb-lanes';
  const guide=document.createElement('div');guide.className='pb-snap-guide';guide.hidden=true;guide.setAttribute('aria-hidden','true');
  root.append(view.element,rows,playhead,guide);
  playhead.addEventListener('pointerdown',event=>{if(event.button!==0||!state?.ready)return;event.preventDefault();const pointer=event.pointerId;playhead.setPointerCapture(pointer);const seek=ev=>{const time=clampTime(state.scale.xToTime(ev.clientX-root.getBoundingClientRect().left),state.duration);onSeek?.(time);onScrub?.(time);};const key=ev=>{if(ev.key==='Escape'){ev.preventDefault();finish();}};const finish=()=>{document.removeEventListener('keydown',key);playhead.removeEventListener('pointermove',seek);playhead.removeEventListener('pointerup',finish);playhead.removeEventListener('pointercancel',finish);playhead.removeEventListener('lostpointercapture',finish);onScrubEnd?.();};document.addEventListener('keydown',key);playhead.addEventListener('pointermove',seek);playhead.addEventListener('pointerup',finish);playhead.addEventListener('pointercancel',finish);playhead.addEventListener('lostpointercapture',finish);seek(event);});

  // The waveform is physically in the narration row, outside the ruler view.
  waveform.addEventListener('pointerdown',event=>{if(event.button!==0||!state?.ready)return;const pointer=event.pointerId;waveform.setPointerCapture(pointer);const seek=ev=>{const time=clampTime((ev.clientX-waveform.getBoundingClientRect().left)/state.scale.pixelsPerSecond,state.duration);onSeek?.(time);onScrub?.(time);};const key=ev=>{if(ev.key==='Escape'){ev.preventDefault();finish();}};const finish=()=>{document.removeEventListener('keydown',key);waveform.removeEventListener('pointermove',seek);waveform.removeEventListener('pointerup',finish);waveform.removeEventListener('pointercancel',finish);waveform.removeEventListener('lostpointercapture',finish);onScrubEnd?.();};document.addEventListener('keydown',key);waveform.addEventListener('pointermove',seek);waveform.addEventListener('pointerup',finish);waveform.addEventListener('pointercancel',finish);waveform.addEventListener('lostpointercapture',finish);seek(event);});
  let state;
  const updateSelection=id=>{
    root.querySelectorAll('[data-event]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.event===id)));
  };
  const previewEvent=(id,time)=>{
    const button=[...root.querySelectorAll('[data-event]')].find(button=>button.dataset.event===id);
    if(button)button.style.left=state.scale.timeToX(time)+'px';
  };
  const updateSnapGuide=time=>{
    guide.hidden=!Number.isFinite(time);
    if(!guide.hidden)guide.style.left=state.scale.timeToX(clampTime(time,state.duration))+'px';
  };
  const update=({lanes,scale,duration,time=0,peaks=[],selectedId=null,ready=true})=>{
    state={lanes,scale,duration,ready};
    updateSnapGuide(null);
    rows.replaceChildren();
    for(const lane of lanes){
      const row=document.createElement('div');row.className='pb-lane';row.dataset.track=lane.id;
      row.style.setProperty('--lane-color',`var(--pb-track-${lane.id})`);
      row.style.setProperty('--lane-fill',`var(--pb-fill-${lane.id})`);
      row.setAttribute('role','group');row.setAttribute('aria-label',lane.label+' track');
      const header=document.createElement('div');header.className='pb-lane-header';header.textContent=lane.label;
      row.append(header);
      if(lane.id==='narration')row.append(waveform);
      for(const item of lane.items||[]){
        const button=document.createElement('button');button.type='button';button.className='pb-event';button.dataset.event=item.id;
        button.textContent=item.label;if(item.protected)button.prepend(createIcon('lock'));
        button.setAttribute('aria-label',`${lane.label}: ${item.label}, ${item.start.toFixed(2)}–${item.end.toFixed(2)} seconds${item.protected?', protected':''}`);
        button.title=button.getAttribute('aria-label');button.disabled=!ready;
        button.dataset.protected=String(!!item.protected);
        Object.assign(button.style,{left:scale.timeToX(item.start)+'px',width:Math.max(22,(item.end-item.start)*scale.pixelsPerSecond)+'px'});
        button.addEventListener('click',()=>onSelect?.(item.id));
        button.addEventListener('pointerdown',event=>{
          if(event.button!==0||!ready||item.protected||!onDrag)return;
          const startX=event.clientX;let moved=false,candidate=item.start;
          button.setPointerCapture(event.pointerId);
          const move=ev=>{
            if(ev.pointerId!==event.pointerId)return;
            if(Math.abs(ev.clientX-startX)>3)moved=true;
            if(!moved)return;
            candidate=clampTime(item.start+(ev.clientX-startX)/scale.pixelsPerSecond,Math.max(0,duration-(item.end-item.start)));
            onDrag({phase:'move',id:item.id,time:candidate});
          };
          const finish=ev=>{
            if(ev.pointerId!==event.pointerId)return;
            cleanup();
            if(moved)onDrag({phase:'commit',id:item.id,time:candidate});
            updateSnapGuide(null);
          };
          const cancel=()=>{cleanup();previewEvent(item.id,item.start);updateSnapGuide(null);if(moved)onDrag({phase:'cancel',id:item.id,time:item.start});};
          const key=ev=>{if(ev.key==='Escape'){ev.preventDefault();cancel();}};
          const cleanup=()=>{button.removeEventListener('pointermove',move);button.removeEventListener('pointerup',finish);button.removeEventListener('pointercancel',cancel);button.removeEventListener('lostpointercapture',cancel);button.removeEventListener('keydown',key);};
          button.focus();
          button.addEventListener('pointermove',move);button.addEventListener('pointerup',finish);button.addEventListener('pointercancel',cancel);button.addEventListener('lostpointercapture',cancel);button.addEventListener('keydown',key);
        });
        row.append(button);
      }
      rows.append(row);
    }
    view.update({scale,duration,time,peaks,ready});
    updateSelection(selectedId);
  };
  return {element:root,update,updateTime:view.updateTime,updateSelection,previewEvent,updateSnapGuide};
}
