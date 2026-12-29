import {createButton} from './components.js';

/** Controlled single choice, radio semantics and roving tab stop. */
export function createSegmentedControl({label,options,value,onChange}) {
  const root=document.createElement('div');
  root.className='pb-segmented';
  root.setAttribute('role','radiogroup');
  root.setAttribute('aria-label',label);
  const buttons=options.map(option=>{
    const spec=typeof option==='string'?{value:option,label:option}:option;
    const button=createButton({label:spec.label,disabled:spec.disabled,onClick:()=>onChange?.(spec.value)});
    button.setAttribute('role','radio');
    button.dataset.value=spec.value;
    return button;
  });
  const update=next=>buttons.forEach(button=>{
    const selected=button.dataset.value===next;
    button.setAttribute('aria-checked',String(selected));
    button.tabIndex=selected&&!button.disabled?0:-1;
  });
  root.append(...buttons);
  root.addEventListener('keydown',event=>{
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    const enabled=buttons.filter(button=>!button.disabled);
    if (!enabled.length) return;
    event.preventDefault();
    const current=Math.max(0,enabled.indexOf(document.activeElement));
    const index=event.key==='Home'?0:event.key==='End'?enabled.length-1:
      (current+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+enabled.length)%enabled.length;
    enabled[index].focus();
    onChange?.(enabled[index].dataset.value);
  });
  update(value);
  if(!buttons.some(button=>button.tabIndex===0)) buttons.find(button=>!button.disabled)?.setAttribute('tabindex','0');
  return {element:root,update};
}
