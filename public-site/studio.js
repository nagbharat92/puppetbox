import {createFilmWorkspace} from '../src/director/film-workspace.js';
import {script} from './shims/model.js';
import shape1 from './media/shape-01.svg?url';
import shape2 from './media/shape-02.svg?url';
import shape3 from './media/shape-03.svg?url';
import './public.css';

const key='puppet-box-public-studio-v1:';
const samplePaths=['/assets/samples/shape-01.svg','/assets/samples/shape-02.svg','/assets/samples/shape-03.svg'];
const urls=Object.fromEntries(samplePaths.map((path,i)=>[path,[shape1,shape2,shape3][i]]));
const names=['A circle','A square joins','A third shape'];
const narration=['A circle enters the frame.','A square joins it.','A triangle completes the arrangement.'];
const shots=names.map((name,i)=>({id:'shot:0'+(i+1),name,at:{time:i*3}}));
function seed(){
 return {id:'shape-study',name:'Shape Study',duration:9,words:[],package:{script:script(narration.join('\n\n')),composition:{aspect:'16:9'}},editing:{time:0},
  storyboard:{version:2,filmId:'shape-study',shots,frames:shots.map((s,i)=>({id:'frame:0'+(i+1),shotId:s.id,name:s.name,image:samplePaths[i],at:{time:i*3},end:(i+1)*3})),assets:[],compositions:{}},
  filmDirector:{version:1,chapters:[{id:'chapter:01',name:'Shapes',sequences:[{id:'sequence:01',name:'An arrangement',shotIds:shots.map(s=>s.id)}]}],notes:Object.fromEntries(shots.map((s,i)=>[s.id,{narration:narration[i],visual:['A circle sits above the baseline.','A square appears beside the circle.','A triangle completes the row.'][i],sound:''}]))}};
}
let project;
try{project=JSON.parse(localStorage.getItem(key+'shape-study'))||seed();}catch{project=seed();}
const save=()=>localStorage.setItem(key+project.id,JSON.stringify(project));
const listProjects=()=>Object.keys(localStorage).filter(k=>k.startsWith(key)).map(k=>{try{const p=JSON.parse(localStorage.getItem(k));return {id:p.id,name:p.name};}catch{return null;}}).filter(Boolean);
const openProject=id=>{project=JSON.parse(localStorage.getItem(key+id))||seed();};
function backup(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='shape-study.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function restore(){
 const input=document.createElement('input');input.type='file';input.accept='.json';
 input.onchange=async()=>{try{
  const p=JSON.parse(await input.files[0].text());
  if(p.filmDirector?.version!==1||p.storyboard?.version!==2||!p.storyboard.frames.every(f=>Object.hasOwn(urls,f.image))||p.narration)throw Error('Choose a public sample backup.');
  p.id='sample-'+crypto.randomUUID();project=p;save();location.reload();
 }catch(e){alert(e.message);}};input.click();
}
const workspace=createFilmWorkspace({getProject:()=>project,save,openProject,listProjects,backup,restore,publicPreview:true,resolveImage:path=>urls[path]||'',openProduction:()=>{},api:async()=>{throw Error('Local services are unavailable in the public sample.');},notice:()=>{}});
save();workspace.show();
