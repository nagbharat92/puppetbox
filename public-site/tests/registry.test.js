import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {demos} from '../registry.js';

test('public demo registry has unique routes and screenshots',async()=>{
 assert.equal(new Set(demos.map(d=>d.id)).size,demos.length);
 assert.equal(new Set(demos.map(d=>d.route)).size,demos.length);
 assert.equal(demos.filter(d=>d.featured).length,1);
 for(const d of demos){
  assert.match(d.route,/^[a-z-]+\.html$/);
  await access(new URL('../../'+d.route,import.meta.url));
  await access(new URL('../screenshots/'+d.image,import.meta.url));
 }
});
