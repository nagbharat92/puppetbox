import fs from 'node:fs/promises';
import {capabilities,productionSchema,examplePackage,validatePackage} from '../src/director/model.js';
const manifest=JSON.parse(await fs.readFile('public/assets/characters/floral/character/manifest.json','utf8'));
const example=examplePackage(manifest);
example.narrationId='74dd88b214a15779fba6acd06cb4654def9e396c552a149eba688ea145c2b754';
await fs.mkdir('public/production',{recursive:true});
for(const [name,value] of [['video-games-v01',validatePackage(example,manifest)],['production-schema-v01',productionSchema()],['capabilities-v01',capabilities(manifest,example.script)]])await fs.writeFile(`public/production/${name}.json`,JSON.stringify(value,null,2)+'\n');
console.log('Generated production schema, real capability catalogue and controlled example.');
