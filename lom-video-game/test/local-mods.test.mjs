import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readModLibrary } from '../public/local-mods.js';

const file = (name,value) => [name,new File([value],name.split('/').at(-1))];

test('local mods use subfolder identities and match game image routes and displayed text',async()=>{
  const {mods,errors}=await readModLibrary([
    file('second/mod.json','{"name":"Second Mod","icon":"preview.jpg"}'),
    file('second/preview.jpg','icon'),
    file('first/mod.json','{"name":"Asset & Text Replacer","icon":"icon.png"}'),
    file('first/icon.png','icon'),
    file('first/text.json','{"Start Adventure":"Begin Journey"}'),
    file('first/assets/face/123.webp','new face'),
    file('first/art/logo.png','new logo'),
    file('first/art/game.js','ignored'),
    file('unrelated.jpg','ignored')
  ]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(mods.map(({id,name})=>[id,name]),[['first','Asset & Text Replacer'],['second','Second Mod']]);
  assert.equal(mods[0].text.get('Start Adventure'),'Begin Journey');
  assert.deepEqual([...mods[0].art.keys()],['assets/face/123.webp','assets/face/123','art/logo.png']);
  assert.equal(await mods[0].art.get('assets/face/123').text(),'new face');
});

test('malformed local mods are skipped independently',async()=>{
  const {mods,errors}=await readModLibrary([
    file('missing-icon/mod.json','{"name":"Missing icon","icon":"missing.jpg"}'),
    file('bad-text/mod.json','{"name":"Bad Text","icon":"preview.png"}'),
    file('bad-text/preview.png','icon'),
    file('bad-text/text.json','{"Example":42}'),
    file('valid/mod.json','{"name":"Valid","icon":"preview.png"}'),
    file('valid/preview.png','icon')
  ]);
  assert.deepEqual(mods.map(({id})=>id),['valid']);
  assert.equal(errors.length,2);
});
