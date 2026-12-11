import data from './data-2027.js?v=v645';
import { programs, relicPrograms } from './effects-2027.js?v=v645';

export const ranks = ['Front', 'Middle', 'Back'];
const heroSlotsByCount = [[],[0,1,2],[0,1,2],[0,1,2],[0,1,1,2],[0,0,1,2,2],[0,0,1,1,2,2]];
export const heroSlots = count => heroSlotsByCount[count];
export const heroSlot = (party,hero) => party.length<=3?hero.rank:hero.slot;
export function heroSlotLabel(slots,slot) {
  const rank=slots[slot];
  return ranks[rank]+(slots[slot+1]===rank?' · Forward':slots[slot-1]===rank?' · Rear':'');
}
export const ranges = ['Short', 'Medium', 'Long'];
const heartFaces = {288:'front',289:'back'};
const revisedCardFaces = new Set([77,78,161,162,241,319,320]);
const revisedTrapFaces = new Set([170,171,172]);
const revisedEnemyFaces = new Set([259,260,274,275,278,279,298]);
const revisedLocationFaces = new Set([322,326,328,331]);
export const faceURL = face => heartFaces[face]?`/art/zenith-heart/${heartFaces[face]}.webp`:'/assets/face/' + face +
  (revisedCardFaces.has(face)?'.webp':face===326?'.webp?v=v449':revisedEnemyFaces.has(face)||revisedLocationFaces.has(face)?'.webp':revisedTrapFaces.has(face)?'?v=v23.47':face<=243||face>=247&&face<=258||face>=305&&face<=320?'?v=v18':
    [321,322,323,324,328,330].includes(face)?'?v=1.79':[276,277].includes(face)?'?v=1.69':[265,266,285,286,329].includes(face)?'?v=2':'');
export const enemyTrayURL = face => heartFaces[face]?`/art/zenith-heart/${heartFaces[face]}-tray.webp`:
  `/assets/enemy-tray/${face}${revisedEnemyFaces.has(face)?'.webp':[276,277].includes(face)?'?v=1.69':[265,266,285,286].includes(face)?'?v=2':''}`;
export const virtues = {
  Add: 'Gain a card from the Add pile (6 cards revealed to all players).',
  Alter: 'Remove a card. Gain the top card of the Main Deck.',
  Discover: 'Gain the top card of the Relic Deck.',
  Hone: 'Remove one Basic Energy. Gain the top card of the Relic Deck.',
  Improve: 'Upgrade a Core card by one tier or flip a Heroic Energy.',
  Refine: 'Remove a card from your deck.'
};
export const virtueFace = { Add:1, Improve:2, Refine:3, Discover:4, Alter:5, Hone:6 };
export const negativeTokens = ['blind','weak','vulnerable','bleed','poison','mark'];
const glyphs = { '@':'Attack', '$':'Heal', '&':'Draw', '^':'Discard', '*':'Lose', '%':'Push', '}':'Refresh', '{':'Activate', '~':'target', '`':'range' };
function plainText(source) {
  return source.replace(/\[\[\/?(?:action|box|attack|d)\]\]/gi, '')
    .replace(/\[(?:\[)*([a-z_]+)(?:\])?\]/gi, (_, word) => word.replaceAll('_', ' '))
    .replace(/\[|\]/g, '').replace(/([@$&^*%}{~`])(?=\s|:|\d|$)/g, symbol => glyphs[symbol])
    .replace(/^---$/gm, '').replace(/\n{2,}/g, '\n').trim();
}
export const cards = Object.fromEntries(Object.entries(data.abilities).map(([id, card]) => [id, {
  ...card, positions:card.positions.map(rank => ranks.indexOf(rank)), range:card.range === 'None' ? null : ranges.indexOf(card.range),
  effects:programs[id], text:plainText(card.text)
}]));
cards.curse = {name:'Curse', cost:1, positions:[0,1,2], range:null, type:'Curse', family:'Curse', trait:'None',
  text:'Lose this card. Remove it when combat ends.', effects:[['lose-self']], image:'/assets/curse'};
cards.corruption = {...cards.curse,name:'Corruption',text:'Lose this card.',image:'/assets/corruption'};
export const mainDeck = data.main.map(id => ({id,hit:cards[id].hit}));
export const relics = Object.fromEntries(Object.entries(data.relics).map(([id, card]) => [id, {...card,...relicPrograms[id]}]));
export const relicDeck = data.relicDeck;
export const enemies = {
  ...data.foes,
  CR07:{...data.foes.CR07,hp:60,tray:'001_Moving_Glacier_Front.png'},
  'CR07+':{...data.foes['CR07+'],hp:70,tray:'002_Moving_Glacier_Back.png'},
  UW04:{...data.foes.UW04,tray:'001_Cessario_Spirit_Warden_Front.png'},
  'UW04+':{...data.foes['UW04+'],tray:'002_Cessario_Eternal_Warden_Back.png'},
  // The unleashed spirit has no HP but can still attack.
  'UW03': {...data.foes.UW03, grey:true, immunity:['bleed','poison']},
  'UW03+': {...data.foes['UW03+'], hp:null},
  CR04: {...data.foes.CR04, grey:true, immunity:['bleed','poison']}

};
// Region bonuses on the combat half-hexes cached by the pinned TTS save.
const hexBonuses = {
  androminusthewarlord:'Alter', thetwins:'Refine', hobgoblin:'Hone',
  fallenstar:'Add', infusedursine:'Discover', movingglacier:'Improve',
  cessariospiritwarden:'Refine', balefulspirit:'Discover', thedisrupter:'Add',
  mazaraklordofthemanor:'Improve', darkphantasm:'Alter', livingarmor:'Hone'
};
export const encounters = Object.fromEntries(Object.entries(data.mashes).map(([id,mash]) => [id,{
  ...mash,bonus:hexBonuses[id]??null,hex:mash.final?'/assets/zenith':
    `./art/hexes/${id}.png${['cessariospiritwarden','thedisrupter'].includes(id)?'?v=v448':''}`
}]));
export const encounterLabel = (name,depth) => name&&depth===1&&!name.endsWith('+')?name+'+':name;
export const encounterName = node => encounterLabel(encounters[node?.encounter]?.name,node?.depth);

export const heroes = {
  reaver:{name:'Reaver', role:'Vanguard',rank:0,prefix:'RV',face:305,energyName:'Reaver’s Fervor',passive:'At end of turn, you may lose a card in your hand.'},
  shifter:{name:'Shifter',role:'Skirmisher',rank:0,prefix:'SH',face:307,energyName:'Shifter’s Cunning',passive:'Draw 1 after your first Aggressive card each turn.'},
  tidecaller:{name:'Tidecaller',role:'Warden',rank:2,prefix:'TC',face:309,energyName:'Tidecaller’s Ease',passive:'When you reshuffle your draw pile, Push 2 and deal 2 damage.'},
  spellslinger:{name:'Spellslinger',role:'Arcanist',rank:2,prefix:'SS',face:311,energyName:'Spellslinger’s Mastery',passive:'Upgrade at start of turn with 2 cards in play. Upgraded: draw 1 with 3 in play.'},
  adept:{name:'Adept',role:'Disciple',rank:0,prefix:'AD',face:313,energyName:'Adept’s Concentration',passive:'After playing your first Sustain each turn, gain 1 Focus or 1 Mana.'},
  crow:{name:'Crow',role:'Hexer',rank:1,prefix:'CW',face:315,energyName:'Crow’s Acuity',passive:'At start of turn, draw 1 for each enemy with 2 or more negative tokens.'},
  pathfinder:{name:'Pathfinder',role:'Scout',rank:1,prefix:'PF',face:317,energyName:'Pathfinder’s Perception',passive:'Upgrade after a turn with zero Aggressive plays. Upgraded: draw 1 at the start of your turn if your hand has no Aggressive cards.'},
  lightbringer:{name:'Lightbringer',role:'Protector',rank:2,prefix:'LB',face:319,energyName:'Lightbringer’s Zeal',passive:'At the start of the Hero Turn, heal 1 HP for each hero tied for lowest HP among non-exhausted heroes.'}
};
// Selection accents matched to the 2027 card frames.
export const heroColors = {
  reaver:'#f3332c', shifter:'#559447', spellslinger:'#8758b3', tidecaller:'#4e83b7',
  lightbringer:'#c2aa44', adept:'#ce7838', pathfinder:'#98734e', crow:'#448579'
};
export const regions = {
  battlegrounds: {name:'Battlegrounds', color:'#ba7557', locations:['BGL1','BGL2','BGL3']},
  manor:{name:'The Manor',color:'#b599d0',locations:['MAL1','MAL2','MAL3']},
  underworld:{name:'Underworld',color:'#99b7cd',locations:['UWL1','UWL2','UWL3']},
  crater:{name:'Crater',color:'#8bb894',locations:['CRL1','CRL2','CRL3']},
  zenith:{name:'The Zenith',color:'#edb969',locations:['ZL01']}
};
const location = (name, face, range, hp, text) => ({name,face,range,hp,text});
export const locations = {
  BGL1:location('Makeshift Barricade',321,0,6,'Enemies in this rank cannot take damage until this is destroyed.'),
  BGL2:location('Planning Tent',322,1,4,'Tactical · Enemies in this rank gain Keen and Tough.'),
  BGL3:location('Reinforcements',323,2,3,'Tactical · Summon a 3 HP Grunt in the back. If it was summoned, lose 1 HP.'),
  UWL1:location('Thick Mist',324,0,null,'Tactical · Enemies in this rank gain Stealth.'),
  UWL2:location('Essence Collector',325,1,6,'Passive · After an enemy dies or flips, add a Curse to each discard pile.'),
  UWL3:{...location('Ghostly Tendrils',326,2,3,'Aggressive · Attack 3 against all heroes with the most HP and apply a Curse on each hit.'),
    attack:3,status:'curse'},
  ZL01:location('Cursed Pillar',327,1,12,'Tactical · Shuffle a Curse into each hero’s deck.'),
  MAL1:location('The Chapel',328,0,9,'Tactical · Enemies with 9 HP or less gain Ward.'),
  MAL2:location('Neverending Hallway',329,1,9,'Passive · Enemies cannot move or be pushed until destroyed. Players may spend 1 Move to make the Hallway lose 3 HP.'),
  CRL1:location('Cosmic Stalactite',330,0,5,'Passive · When an enemy moves or is pushed into this rank, shuffle two Curses into each hero’s deck.'),
  CRL2:location('Frosthold',331,1,7,'Tactical · Grant Block to the frontmost enemy and Strength to the backmost enemy.'),
  CRL3:location('Vilkatrax, Chill of the Skies',332,2,22,'Aggressive · Attack 1 against all heroes and enemies.'),
  MAL3:location('The Graveyard',333,2,5,'Passive · When an enemy dies, summon it again with 5 HP and destroy this Location.')
};
export function generateRoute(random) {
  function shuffled(items) {
    const entries = [...items];
    for (let i=entries.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [entries[i],entries[j]]=[entries[j],entries[i]];
    }
    return entries;
  }
  const [letter, groups] = shuffled(Object.entries(data.maps))[0];
  const regionsForGroups = shuffled(Object.keys(regions).filter(key=>key!=='zenith'));
  const pools = Object.fromEntries(regionsForGroups.map(region=>[region,{
    encounters:shuffled(Object.keys(encounters).filter(id=>encounters[id].region===region&&!encounters[id].boss)),
    boss:Object.keys(encounters).find(id=>encounters[id].region===region&&encounters[id].boss),
    locations:shuffled(regions[region].locations)
  }]));
  const route = [
    ['HEX_3_1','HEX_3_2'],['HEX_2_1','HEX_2_2','HEX_2_3'],['HEX_1_1','HEX_1_2'],['Zenith']
  ].map((row,depth)=>row.map((id,lane)=>{
    if(depth===3) return {id,depth,lane,encounter:'theheartofcorruption',location:'ZL01'};
    const region = regionsForGroups[groups.findIndex(slots=>slots.includes(id))];
    const pool = pools[region];
    return {id,depth,lane,encounter:depth===2?pool.boss:pool.encounters.pop(),location:pool.locations.pop()};
  }));
  return {letter,route};
}
