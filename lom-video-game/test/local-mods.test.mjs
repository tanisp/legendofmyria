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

test('broken entries leave valid images and text replacements enabled',async()=>{
  const {mods,errors}=await readModLibrary([
    file('missing-icon/mod.json','{"name":"Missing icon","icon":"missing.jpg"}'),
    file('bad-text/mod.json','{"name":"Bad Text","icon":"preview.png"}'),
    file('bad-text/preview.png','icon'),
    file('bad-text/text.json','{"Example":42,"Start":"Begin"}'),
    file('bad-text/art/valid.png','valid art'),
    file('missing-icon/art/logo.png','logo'),
    file('missing-icon/text.json','not JSON'),
    file('valid/mod.json','{"name":"Valid","icon":"preview.png"}'),
    file('valid/preview.png','icon')
  ]);
  assert.deepEqual(mods.map(({id})=>id),['bad-text','missing-icon','valid']);
  assert.equal(mods[0].text.get('Start'),'Begin');
  assert.equal(mods[0].text.has('Example'),false);
  assert.equal(await mods[0].art.get('art/valid.png').text(),'valid art');
  assert.equal(await mods[1].art.get('art/logo.png').text(),'logo');
  assert.equal(errors.length,3);
});

test('an individual mod folder can map named images to exact game paths',async()=>{
  const {mods,errors}=await readModLibrary([
    file('mod.json','{"name":"Alternate Art","icon":"Hero Art/Reaver.png","replacements":{"art/logo.png":"LOM_Title.png","assets/face/123":"Card Art/face-123.png"}}'),
    file('Hero Art/Reaver.png','icon'),
    file('LOM_Title.png','logo'),
    file('Card Art/face-123.png','card')
  ]);
  assert.deepEqual(errors,[]);
  assert.equal(mods[0].name,'Alternate Art');
  assert.equal(await mods[0].art.get('art/logo.png').text(),'logo');
  assert.equal(await mods[0].art.get('assets/face/123').text(),'card');
});

test('missing optional hero variants leave base hero art and slideshow fallbacks available',async()=>{
  const {mods,errors}=await readModLibrary([
    file('mod.json',JSON.stringify({
      name:'Hero variants',icon:'hero.png',
      replacements:{'assets/hero/reaver':'hero.png','assets/hero-wide/reaver':'missing.png'},
      menuBackgrounds:[{image:'hero.png'}],
      menuBackgroundsMobile:[{image:'missing-portrait.png',fallback:'hero.png'}]
    })),
    file('hero.png','base art')
  ]);
  assert.deepEqual(errors,[]);
  assert.equal(mods[0].art.has('assets/hero-wide/reaver'),false);
  assert.equal(mods[0].menuBackgroundsMobile[0],mods[0].art.get('assets/hero/reaver'));
  assert.equal(mods[0].menuBackgrounds[0],mods[0].art.get('assets/hero/reaver'));
});
