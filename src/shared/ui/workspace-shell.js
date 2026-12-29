import './workspace-shell.css';
import {createMenu} from './menu.js';
import {createSegmentedControl} from './segmented.js';
/** Compact production navigation. Adoption is per workspace, not a global route rewrite. */
export function createWorkspaceShell({workspace,projectMenu,onWorkspace}) {
  const root=document.createElement('nav');root.className='pb-workspace-shell pb-ui';root.setAttribute('aria-label','Puppet Box workspaces');
  const context=document.createElement('div');context.className='pb-workspace-context';if(projectMenu)context.append(projectMenu.element);
  const spaces=createSegmentedControl({label:'Workspace',value:workspace,options:['Audio','Storyboard','Production'],onChange:value=>{if(onWorkspace)return onWorkspace(value);location.href=value==='Audio'?'/audio.html':('/director.html?workspace='+value.toLowerCase());}});
  const labs=createMenu({label:'Labs',items:[{label:'Design System Lab V02',onSelect:()=>location.href='/design-system.html'},{separator:true},...[['Character Lab','/character.html'],['Director legacy performance','/director.html?workspace=production'],['Speech','/'],['Head','/head.html'],['Talking Head','/talking.html'],['Facial Performance','/facial.html'],['Character legacy previews','/character.html']].map(([label,url])=>({label,onSelect:()=>location.href=url}))]});
  root.append(context,spaces.element,labs.element);
  return {element:root,destroy(){labs.destroy();projectMenu?.destroy();}};
}
