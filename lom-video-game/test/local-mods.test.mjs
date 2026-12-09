import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignEnemyArt, chosenEnemyArt, readModLibrary } from '../public/local-mods.js';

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

test('numbered enemy packs and sibling files keep the base and pair the card with its tray',async()=>{
  const card='assets/face/296', tray='assets/enemy-tray/296';
  const replacements={[card]:'Cards/Grunt.png',[tray]:'Trays/Grunt.png'};
  const manifest=name=>JSON.stringify({name,icon:'icon.png',replacements});
  const {mods,errors}=await readModLibrary([
    file('Base/mod.json',manifest('Base')),file('Base/icon.png','icon'),
    file('Base/Cards/Grunt.png','card'),file('Base/Trays/Grunt.png','tray'),
    file('Base/Cards/Grunt1.webp','card sibling'),file('Base/Trays/Grunt1.png','tray sibling'),
    file('EnemyArtVariant127/mod.json',manifest('Enemy Art Variant 127')),file('EnemyArtVariant127/icon.png','icon'),
    file('EnemyArtVariant127/Cards/Grunt.png','card pack'),file('EnemyArtVariant127/Trays/Grunt.png','tray pack')
  ]);
  assert.deepEqual(errors,[]);
  const [base,pack]=mods;
  assert.equal(await base.art.get(card).text(),'card');
  assert.equal(pack.art.has(card),false);
  for (const [mod,id,label] of [[base,'Base:1','sibling'],[pack,'pack:127','pack']]) {
    assert.equal(await mod.enemyVariants.get(id).get(card).text(),'card '+label);
    assert.equal(await mod.enemyVariants.get(id).get(tray).text(),'tray '+label);
  }
});

test('enemy art stays with a spawn and prefers unused art across fights and unoccupied art after exhaustion',()=>{
  const make=(id,kind='Grunt')=>({id:'enemy-'+id,kind});
  const [first,second,third,fourth,fifth,sixth]=Array.from({length:6},(_,i)=>make(i+1));
  const choices={},options=()=>['1','2'],random=()=>0;
  assert.equal(assignEnemyArt([first,second],choices,options,random),true);
  assert.deepEqual([first,second].map(actor=>chosenEnemyArt(choices,actor)),['','1']);
  assert.equal(assignEnemyArt([second,first],choices,options,random),false);
  const restored=JSON.parse(JSON.stringify(choices));
  assignEnemyArt([third],restored,options,random);
  assert.equal(chosenEnemyArt(restored,third),'2');
  assignEnemyArt([third,fourth,fifth,sixth],restored,options,random);
  assert.deepEqual([third,fourth,fifth,sixth].map(actor=>chosenEnemyArt(restored,actor)),['2','','1','']);
  assert.equal(chosenEnemyArt(restored,{...second,kind:'Grunt+'}),'1');
  const noVariants={};
  assert.equal(assignEnemyArt([first,second],noVariants,()=>[],random),false);
  assert.equal(chosenEnemyArt(noVariants,first),'');
});

test('nested enemy packs belong to the parent mod from either directory entry point',async()=>{
  const card='assets/face/296';
  const manifest=(name,source)=>JSON.stringify({name,icon:'icon.png',replacements:{[card]:source}});
  const entries=[
    file('mod.json',manifest('Base','Grunt.png')),file('icon.png','base icon'),file('Grunt.png','base art'),
    file('EnemyArtVariant134/mod.json',manifest('Nested art','Grunt.png')),
    file('EnemyArtVariant134/icon.png','pack icon'),file('EnemyArtVariant134/Grunt.png','variant art')
  ];
  for (const paths of [entries,entries.map(([path,content])=>['Base/'+path,content])]) {
    const {mods,errors}=await readModLibrary(paths);
    assert.deepEqual(errors,[]);
    assert.deepEqual(mods.map(mod=>mod.name),['Base']);
    assert.equal(await mods[0].art.get(card).text(),'base art');
    assert.equal(await mods[0].enemyVariants.get('pack:134').get(card).text(),'variant art');
  }
});
