const PREFIX='puppet-box-director-v01:';
export function listProjects(){return Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)&&k!==PREFIX+'active').map(k=>{try{const p=JSON.parse(localStorage.getItem(k));return {id:p.id,name:p.name,updatedAt:p.updatedAt};}catch{return null;}}).filter(Boolean).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
export function saveProject(p){p.updatedAt=new Date().toISOString();localStorage.setItem(PREFIX+p.id,JSON.stringify(p));localStorage.setItem(PREFIX+'active',p.id);}
export const loadProject=id=>JSON.parse(localStorage.getItem(PREFIX+id));
export const activeProject=()=>localStorage.getItem(PREFIX+'active');
