import {defineConfig} from 'vite';
import {resolve} from 'node:path';

export default defineConfig({
 base:process.env.PAGES_BASE||'/puppetbox/',
 publicDir:false,
 plugins:[{
  name:'public-studio-boundaries',
  resolveId(source,importer){
   if(importer?.includes('/src/director/film-workspace.js')&&source==='./model.js')return resolve('public-site/shims/model.js');
   if(importer?.includes('/src/director/film.js')&&source==='./storyboard.js')return resolve('public-site/shims/legacy.js');
  }
 }],
 build:{rollupOptions:{input:{home:resolve('index.html'),studio:resolve('studio.html'),design:resolve('design-system.html')}}}
});
