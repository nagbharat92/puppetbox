import {demos} from './registry.js';
import './public.css';
import './home.css';
const screenshots=import.meta.glob('./screenshots/*.png',{eager:true,query:'?url',import:'default'});
const home=document.getElementById('home');
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const header=el('header','home-header'),brand=el('a','brand','Puppet Box');brand.href='./index.html';header.append(brand,el('span','header-note','Creative technology'));
const intro=el('section','intro');intro.append(el('p','eyebrow','Creative experiments'),el('h1','','A workspace for making stories.'),el('p','intro-copy','Puppet Box explores photographic puppetry, cinematic staging and the tools that bring a storyboard to life.'));
function card(d,featured=false){
 const link=el('a',featured?'demo-card featured':'demo-card');link.href='./'+d.route;
 const image=el('img','demo-image');image.alt='Screenshot of '+d.name;image.src=screenshots['./screenshots/'+d.image]||'';
 const copy=el('div','card-copy');copy.append(el('p','eyebrow',d.category),el('h2','',d.name),el('p','description',d.description),el('span','launch','Open '+d.name+' →'));
 link.append(image,copy);return link;
}
const featured=demos.find(d=>d.featured);if(featured)intro.append(card(featured,true));
const section=el('section','experiments');section.append(el('h2','','Experiments'));
const grid=el('div','demo-grid');for(const d of demos.filter(d=>!d.featured))grid.append(card(d));section.append(grid);
const footer=el('footer','home-footer','Puppet Box · Public samples run in your browser.');
home.append(header,intro,section,footer);
