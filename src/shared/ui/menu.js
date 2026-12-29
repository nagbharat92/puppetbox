import {createButton} from './components.js';
import {createIcon} from './icons.js';
let sequence=0;

/** Anchored action menu. Owns transient DOM/listeners only, not application state. */
export function createMenu({label,items,trigger,contextTarget}) {
  const button=trigger||createButton({label});
  if(!trigger) button.append(createIcon('chevron'));
  button.setAttribute('aria-haspopup','menu');
  button.setAttribute('aria-expanded','false');
  const menu=document.createElement('div');
  menu.className='pb-ui pb-menu';
  menu.id='pb-menu-'+ ++sequence;
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label',label);
  button.setAttribute('aria-controls',menu.id);
  let restoreTarget=button,opened=false;
  const choices=items.map(item=>{
    if(item.separator){const separator=document.createElement('div');separator.className='pb-menu-separator';separator.setAttribute('role','separator');menu.append(separator);return null;}
    const choice=createButton({label:item.label,disabled:item.disabled});
    choice.className='pb-menu-item';
    choice.setAttribute('role','menuitem');
    choice.tabIndex=-1;
    if(item.danger) choice.dataset.danger='true';
    choice.addEventListener('click',()=>{close();item.onSelect?.();});
    menu.append(choice);
    return choice;
  }).filter(Boolean);
  const enabled=()=>choices.filter(choice=>!choice.disabled);
  const close=(restore=true)=>{
    if(!opened)return;
    opened=false;
    menu.remove();button.setAttribute('aria-expanded','false');
    document.removeEventListener('pointerdown',outside,true);
    document.removeEventListener('keydown',keyboard,true);
    window.removeEventListener('resize',dismiss);
    window.removeEventListener('scroll',scroll,true);
    if(restore&&restoreTarget?.isConnected)restoreTarget.focus();
  };
  const outside=event=>{if(!menu.contains(event.target)&&!button.contains(event.target))close(false);};
  const dismiss=()=>close(false);
  const scroll=event=>{if(!menu.contains(event.target))dismiss();};
  const keyboard=event=>{
    const options=enabled();
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
    if(event.key==='Tab'){close();return;}
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)&&options.length){
      event.preventDefault();
      const current=options.indexOf(document.activeElement);
      const index=event.key==='Home'?0:event.key==='End'?options.length-1:
        (current+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;
      options[index].focus();
    } else if(event.key.length===1&&!event.ctrlKey&&!event.metaKey){
      const option=options.find(choice=>choice.textContent.toLowerCase().startsWith(event.key.toLowerCase()));
      if(option){event.preventDefault();option.focus();}
    }
  };
  const open=(point)=>{
    close(false);
    opened=true;restoreTarget=point?document.activeElement:button;
    document.body.append(menu);button.setAttribute('aria-expanded','true');
    const rect=button.getBoundingClientRect(),width=menu.offsetWidth,height=menu.offsetHeight;
    const left=Math.max(8,Math.min(point?.x??rect.left,innerWidth-width-8));
    const preferred=point?.y??rect.bottom+5;
    const top=Math.max(8,Math.min(preferred+height>innerHeight-8&&!point?rect.top-height-5:preferred,innerHeight-height-8));
    Object.assign(menu.style,{left:left+'px',top:top+'px'});
    enabled()[0]?.focus();
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('keydown',keyboard,true);
    window.addEventListener('resize',dismiss);
    window.addEventListener('scroll',scroll,true);
  };
  const toggle=()=>opened?close():open();
  const buttonKey=event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();open();if(event.key==='ArrowUp')enabled().at(-1)?.focus();}};
  const context=event=>{event.preventDefault();open({x:event.clientX,y:event.clientY});};
  button.addEventListener('click',toggle);
  button.addEventListener('keydown',buttonKey);
  contextTarget?.addEventListener('contextmenu',context);
  return {element:button,open,close,destroy(){close(false);button.removeEventListener('click',toggle);button.removeEventListener('keydown',buttonKey);contextTarget?.removeEventListener('contextmenu',context);}};
}
