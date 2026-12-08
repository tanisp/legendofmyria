import { cards, enemies, encounters, faceURL, heroes, locations, mainDeck, regions, relics, virtues, virtueFace } from './content.js?v=v449';
import { abilityArt, enemyCardArt, energyArt, intentionArt, tokenArt } from './visual-events.js?v=v449';
import { pageControls } from './page-controls.js?v=v556';

export const glossaryTabs = {
  all:'All Assets', heroes:'Heroes', main:'Hero Cards', starter:'Starter Cards', relics:'Relics',
  enemies:'Enemies', encounters:'Combats and Locations', components:'Core Components'
};

const group=(name,assets)=>({name,assets});
const art=(name,image,terms='')=>({name,image,terms});
const titleCase=name=>name[0].toUpperCase()+name.slice(1);
const sortedCards=entries=>entries.sort(([,a],[,b])=>a.face-b.face);
const standard=art=>({...art,standard:true});
const ability=([id,card])=>({...standard(abilityArt(id)),terms:`${id} ${card.type} ${card.family}`});
const abilities=Object.entries(cards);
const mainIds=new Set(mainDeck.map(({id})=>id));

function groupsForRegion(id,region,showEnemies) {
  const combats=Object.entries(encounters).filter(([,encounter])=>encounter.region===id);
  if (showEnemies) {
    const used=new Set(combats.flatMap(([,encounter])=>[...encounter.foes,...encounter.summons]));
    const kinds=Object.keys(enemies).filter(kind=>used.has(kind)||used.has(kind.replace(/\+$/,'')));
    return group(region.name,kinds.map(kind=>({...enemyCardArt(kind),terms:kind,wide:enemies[kind].large})));
  }
  return [
    group('Combats',combats.map(([id,encounter])=>({
      ...art(encounter.name,encounter.final?'/art/hexes/zenith-top.png':encounter.hex,`${id} ${region.name}`),
      zenith:encounter.final
    }))),
    group('Locations',region.locations.map(id=>art(locations[id].name,faceURL(locations[id].face),`${id} ${region.name}`)))
  ].map(section=>({...section,name:`${region.name} · ${section.name}`}));
}

function catalog(tokenNames) {
  return {
    heroes:Object.entries(heroes).map(([id,hero])=>group(hero.name,[
      art(hero.name,'/assets/hero/'+id,hero.role),
      art(hero.name+' Hero Mat','/assets/hero-mat/'+id),
      {...standard(energyArt(id)),name:hero.energyName,terms:'Heroic Energy'},
      {...standard(energyArt(id,true)),name:hero.energyName+' (Upgraded)',terms:'Heroic Energy'},
      ...sortedCards(abilities.filter(([,card])=>card.core&&card.family===hero.name)).map(ability)
    ])),
    main:Object.values(heroes).map(hero=>group(hero.name,sortedCards(abilities.filter(([id,card])=>
      mainIds.has(id)&&card.family===hero.name)).map(ability))),
    starter:[group('Starter Cards',sortedCards(abilities.filter(([,card])=>card.family==='Colorless')).map(ability)),
      group('Basic Energy',[standard(energyArt('basic'))])],
    relics:[group('Relics',Object.keys(relics).map(id=>({...standard(energyArt(id)),terms:id})))],
    enemies:Object.entries(regions).map(([id,region])=>groupsForRegion(id,region,true)),
    encounters:Object.entries(regions).flatMap(([id,region])=>groupsForRegion(id,region,false)),
    components:[
      group('Virtues',Object.keys(virtues).map(name=>art(name,'/assets/virtue/'+virtueFace[name],'Virtue'))),
      group('Intentions',[0,1,2].map(intentionArt)),
      group('Curses and Corruption',['curse','corruption'].map(id=>standard(abilityArt(id)))),
      group('Map Cards',[...'ABCDEF'].map(letter=>art('Map '+letter,'/assets/map-card/'+letter))),
      group('Tokens',tokenNames.map(name=>({...tokenArt(name),name:titleCase(name)}))),
      group('Card Backs',[['Main Deck','main'],['Energy Deck','energy'],['Intention Deck','intention']]
        .map(([name,id])=>art(name+' Back','/assets/back/'+id))),
      group('Boards and Map Pieces',[
        art('Map Board','/art/boards/map.png'),art('Rewards Board','/art/boards/rewards-desktop.webp'),
        art('Starting Ranks','/art/boards/battlefield.jpg'),art('Start Hex','/assets/start'),art('Campfire','/assets/campfire'),
        ...Object.entries(regions).map(([id,region])=>art(region.name+' Battlefield','/art/boards/battlefield-'+id+'.webp'))
      ])
    ]
  };
}

let groups;
const normalize=value=>value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[’']/g,'');

export function glossaryResults(tab,query,{escape,artButton,tokenNames,zenithEncounterFace}) {
  groups??=catalog(tokenNames);
  const words=normalize(query).trim().split(/\s+/).filter(Boolean);
  const categories=tab==='all'?Object.keys(groups):[tab];
  const visible=categories.flatMap(category=>{
    const sections=groups[category].map(section=>({...section,assets:section.assets.filter(asset=>{
      const haystack=normalize(`${asset.name} ${asset.terms??''} ${section.name} ${glossaryTabs[category]}`);
      return words.every(word=>haystack.includes(word));
    })})).filter(section=>section.assets.length);
    return sections.length?[{category,sections}]:[];
  });
  const count=visible.reduce((total,{sections})=>total+sections.reduce((sum,section)=>sum+section.assets.length,0),0);
  return {
    count,
    markup:visible.map(({category,sections})=>`<section class="glossary-category">
      ${tab==='all'?`<h2>${glossaryTabs[category]}</h2>`:''}
      ${sections.map(({name,assets})=>`<section class="glossary-group">
        <h${tab==='all'?3:2}>${escape(name)}</h${tab==='all'?3:2}>
        <ul class="glossary-gallery${category==='enemies'?' glossary-enemy-gallery':category==='encounters'?' glossary-hex-gallery':''}">${assets.map(item=>
          `<li${item.wide?' class="glossary-enemy-wide"':item.standard?' class="glossary-standard-card"':''}>
          ${artButton(item,'card-face',{css:'glossary-art',lazy:true,
            overlay:item.zenith?zenithEncounterFace?.(item.name,'glossary-zenith-face'):undefined})}
          <span>${escape(item.name)}</span>
        </li>`).join('')}</ul>
      </section>`).join('')}
    </section>`).join('')||'<p class="sub">No assets match your search.</p>'
  };
}

export function glossaryView(tab,query,options) {
  const {button,escape}=options;
  const {count,markup}=glossaryResults(tab,query,options);
  return `${pageControls(button)}
    <main class="stats-screen glossary-screen">
    <div class="stats-heading"><h1 tabindex="-1">Glossary</h1></div>
    <div class="glossary-tabs" role="tablist" aria-label="Asset categories">${Object.entries(glossaryTabs).map(([id,label])=>
      `<button type="button" class="btn" role="tab" id="glossary-tab-${id}" aria-selected="${id===tab}"
        aria-controls="glossary-results" tabindex="${id===tab?0:-1}" data-act="glossary-tab" data-val="${id}">${label}</button>`).join('')}</div>
    <div class="glossary-search">
      <input type="search" data-glossary-search aria-label="Search assets" placeholder="Search assets" value="${escape(query)}">
      <span class="sub" data-glossary-count role="status">${count} ${count===1?'asset':'assets'}</span>
    </div>
    <div id="glossary-results" role="tabpanel" aria-labelledby="glossary-tab-${tab}">${markup}</div>
  </main>`;
}
