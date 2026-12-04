import data from './data-2027.js?v=v23.45';
import { cards, enemies, heroes, heroColors, locations, ranks, relics, virtueFace, virtues, faceURL } from './content.js?v=v23.47';
import { enemyAttackToken } from './enemy-rules.js?v=v18';
import { abilityTypeHelp, curseDescription, lossHelp, rangeHelp } from './player-reference.js?v=v23.40';

const image = name => '/art/reference/'+name+'.png';
const glyph=(symbol,color)=>({symbol,color});
const tokenNotes={
  strength:'Double the attacks on your next card or all hits of your next enemy attack.',
  weak:'Reduce the value of the target’s next attack by half (rounded down).',
  vulnerable:'Double the attack value of the next hit on this target.',
  block:'Halve the attack value of the next hit (rounded down).',
  blind:'Spend on the next attack. Hit or Crit connects. Against Stealth, only Crit connects.',
  stealth:'Spend when targeted by an attack. Hit or Crit connects. With Blind, only Crit connects.',
  keen:'Add 1 to each attack per Keen.',
  tough:'Reduce each hit by 1 per Tough. Clear it at the start of your turn.',
  poison:'Take 1 damage per Poison at the start of your turn.',
  bleed:'Take 2 damage per Bleed at the start of your turn, then remove half (rounded up).',
  ward:'Spend 1 to prevent one Mark, other negative token, or Curse.',
  move:'Spend 1 to move to an adjacent slot during the Hero Turn.',
  mark:'Remove 1 from the target when the effect calls for Mark.',
  power:'Gain or spend Power as directed by the card.',
  focus:'Use Focus for card effects and costs. Maximum 10.',
  mana:'Use Mana for card effects and costs. Maximum 10.'
};
const notes={
  attack:['Attack X','Perform an attack X action against a target in range. Attacks are commonly affected by tokens.',glyph('@','#ef645d')],
  damage:['Deal damage','Lose the stated HP without an attack or hit check.'],
  heal:['Heal X','Restore X HP. You cannot heal above your Max HP.',glyph('$','#72cc70')],
  draw:['Draw X','Draw X cards from your deck.',glyph('&','#23c6eb')],
  discard:['Discard X','Discard X cards in your hand.',glyph('^','#d3d8df')],
  lose:['Lose X','Lose X cards in your hand. They get sent to the lost pile. Lost cards do not get shuffled back into your deck until after combat.',glyph('*','#ff735b')],
  push:['Push X','Move the target up to X times. Enemies swap with adjacent enemies.',glyph('%','#e49040')],
  refresh:['Refresh','Ready a card, turning it upright.',glyph('}','#e0b83f')],
  activate:['Activate','Turn the ready card sideways and resolve its activation effect.',glyph('{','#fff47b')],
  upgrade:['Upgrade','Flip this Heroic Energy to its upgraded side.',image('Tag_Upgradeable')],
  'negative-tokens':['Negative Tokens','Blind, Weak, Vulnerable, Poison, and Bleed count as negative tokens.'],
  'add-energy':['Add Energy','Add 1 floating Energy. It stays available until spent or cleared at cleanup.',image('Energy_Gem')],
  'optional-hp':['Optional HP cost','Choose whether to pay the HP cost before resolving the effect.'],
  consume_mark:['Consume Mark','Remove 1 Mark from the target.',image('Mark_Consume')],
  spend_power:['Spend Power','Pay the stated amount of Power.',image('Power_Spend')],
  ...Object.fromEntries(Object.entries(abilityTypeHelp).map(([type,note])=>[type.toLowerCase(),note])),
  loss:lossHelp,
  curse:['Curse',curseDescription,'/assets/curse'],
  summon:['Summon','Add the enemy to the battlefield. It gets Intentions next round and can act this Tactical phase if summoned before it starts.'],
  'grey-hp':['Grey HP','You can win without defeating this piece. It is immune to Bleed and Poison.', ['/assets/token/bleed','/assets/token/poison']],
  'no-hp':['No HP','This enemy can be targeted, hit, and gain tokens. It takes no damage and can remain on the battlefield when you win.']
};
const glyphKeys={'@':'attack','$':'heal','&':'draw','^':'discard','*':'lose','%':'push','}':'refresh','{':'activate'};
const wordKeys={lost:'lose'};
const titleCase=text=>text[0].toUpperCase()+text.slice(1);
const faces=new Map();
const face=(number,help)=>faces.set('/assets/face/'+number,help);
const entry=(title,rule,art)=>({title,rule,art:Array.isArray(art)?art:art?[art]:[]});

function addNote(list,key,amount) {
  const token=tokenNotes[key];
  const [title,rule,art]=token?[titleCase(key),token,'/assets/token/'+key]:notes[key]??[];
  if (!title) return;
  if (!title.endsWith(' X')) {
    if (!list.has(key)) list.set(key,entry(title,rule,art));
    return;
  }
  const slot=amount===undefined?key:`${key}:${amount}`;
  if (list.has(slot)||amount===undefined&&[...list.keys()].some(note=>note.startsWith(key+':'))) return;
  if (amount!==undefined) list.delete(key);
  const describe=text=>text.replace(/\bX\b/g,()=>amount??'X').replace(/\b1 (cards|times)\b/g,(_,word)=>'1 '+word.slice(0,-1));
  list.set(slot,entry(describe(title),describe(rule),art));
}

function printedNotes(text,list) {
  for (const match of text.matchAll(/(?:\[([a-z_]+)\]|([@$&^*%{}]))(?:[ \t]*((?:up to )?(?:\d+\b|X\b(?:[ \t]*[+-][ \t]*\d+)?)|your hand))?|\b(Aggressive|Tactical|Enhancement|Sustain)\b/gi)) {
    const word=(match[1]??match[4])?.toLowerCase();
    const key=word?wordKeys[word]??word:glyphKeys[match[2]];
    const amount=match[3]==='your hand'?key==='discard'?'all':undefined:match[3];
    addNote(list,key,amount);
  }
}

function programNotes(steps,list) {
  if (!Array.isArray(steps)) return;
  const [op,value]=steps;
  if (op==='gain'||op==='apply'||op==='optional-spend') addNote(list,value);
  const key=op==='hit'?'attack':op==='optional-discard'?'discard':op==='hand'?value:op;
  const count=op==='hand'?steps[2]:value;
  addNote(list,key,typeof count==='number'?count:undefined);
  for (const step of steps) programNotes(step,list);
}

function rankNote(positions) {
  const names=positions.map(rank=>ranks[rank]);
  const label=names.join(' and ');
  const all=names.length===ranks.length;
  return entry(all?'All Ranks':label+(names.length===1?' Rank':' Ranks'),
    all?'Playable from any rank.':`Playable from ${label}.`,names.map(rank=>image('Rank_'+rank)));
}

for (const [id,card] of Object.entries(cards)) {
  const text=data.abilities[id]?.text;
  const list=new Map();
  if (text) printedNotes(text,list);
  else if (id==='curse') addNote(list,'curse');
  else addNote(list,'lose');
  const left=card.positions.length?[rankNote(card.positions)]:[];
  if (card.range!==null) left.push(entry(...rangeHelp[card.range]));
  if (abilityTypeHelp[card.type]) {
    const [title,rule,art]=abilityTypeHelp[card.type];
    left.push(entry(title,rule,card.type==='Tactical'?{...art,image:card.image??faceURL(card.face)}:art));
    list.delete(card.type.toLowerCase());
  }
  if (card.trait==='Loss') left.push(entry(...lossHelp));
  const help={color:heroColors[card.family.toLowerCase()],left,right:[...list.values()]};
  if (card.image) faces.set(card.image,help);
  else face(card.face,help);
}

// Spell out the symbols printed in each passive, including differences on the upgraded face.
const heroicPassiveNotes={
  reaver:[['lose',1]],
  shifter:['aggressive',['draw',1]],
  tidecaller:[['push',2],'damage'],
  spellslinger:['upgrade'],
  adept:['sustain','focus','mana'],
  crow:[['draw',1],'negative-tokens'],
  pathfinder:['aggressive','upgrade'],
  lightbringer:[['heal',1]]
};
const upgradedPassiveNotes={spellslinger:[['draw',1]],pathfinder:['aggressive',['draw',1]]};
for (const [id,hero] of Object.entries(heroes)) {
  for (const upgraded of [false,true]) {
    const passive=entry('Heroic Passive','An ability that is always active and ongoing.');
    const uses=new Map();
    const printed=upgraded&&upgradedPassiveNotes[id]?upgradedPassiveNotes[id]:heroicPassiveNotes[id];
    for (const note of printed) {
      if (Array.isArray(note)) addNote(uses,...note);
      else addNote(uses,note);
    }
    addNote(uses,'activate');
    addNote(uses,'add-energy');
    const right=[passive,...uses.values()];
    if (upgraded) right.push(entry('Downgrade','Flip to the basic side to add 1 floating Energy.'));
    face(hero.face+Number(upgraded),{color:heroColors[id],right});
  }
}

face(235,{right:[entry(...notes.activate),entry(...notes['add-energy'])]});
for (const relic of Object.values(relics)) {
  const list=new Map();
  addNote(list,'activate');
  if (!relic.activationAlternative) addNote(list,'add-energy');
  if (relic.refreshed) addNote(list,'refresh');
  for (const phase of ['played','refreshed','activate']) programNotes(relic[phase],list);
  face(relic.face,{right:[...list.values()]});
}

for (const [name,number] of Object.entries(virtueFace)) {
  faces.set('/assets/virtue/'+number,{below:[entry(name,virtues[name])]});
}
// Additional symbols used by enemy effects, beyond starting tokens and attack riders.
const enemyEffectNotes={
  BG01:['keen','summon'], 'BG01+':['strength','tough'],
  BG02:['keen','tough'], 'BG02+':['keen','tough'], BG04:['keen','tough'], 'BG04+':['keen','tough'],
  BG06:['keen'], BG07:['tough'], 'BG07+':['tough'],
  MA01:['weak'], MA03:['curse'], 'MA03+':['curse'], MA05:['block'], 'MA05+':['block','keen'],
  MA07:['curse','power','summon'], 'MA07+':['summon'], MA09:['summon',['heal',2]], MA10:['summon'],
  UW01:['summon'], 'UW01+':['summon'], UW03:['curse'], 'UW03+':['curse',['heal',10]],
  'UW04+':[['heal',10],'curse'], UW06:['curse'], UW07:['tough'], 'UW07+':['tough'],
  CR02:['summon'], 'CR02+':['strength'], CR03:['curse'], CR04:['ward'],
  CR05:['strength'], 'CR05+':['strength','keen'], CR07:['summon'], 'CR07+':['summon'],
  Z01:['keen','tough'], Z18:['keen','power','summon'], 'Z18+':['ward','summon']
};
for (const [id,enemy] of Object.entries(enemies)) {
  const list=new Map();
  if (enemy.power!==null) addNote(list,'attack',enemy.power);
  for (const keyword of [...enemy.innate,enemyAttackToken(id),...(enemyEffectNotes[id]??[])]) {
    if (Array.isArray(keyword)) addNote(list,...keyword);
    else addNote(list,keyword);
  }
  if (enemy.grey) addNote(list,'grey-hp');
  else if (enemy.hp===null) addNote(list,'no-hp');
  face(enemy.face,{right:[...list.values()]});
}
for (const location of Object.values(locations)) {
  const list=new Map();
  for (const word of location.text.toLowerCase().match(/\b[a-z]+\b/g)) {
    const keyword=word==='curses'?'curse':word;
    if (Object.hasOwn(tokenNotes,keyword)||['attack','curse','summon'].includes(keyword)) addNote(list,keyword);
  }
  const attack=location.text.match(/\bAttack (\d+)/);
  if (attack) addNote(list,'attack',attack[1]);
  if (location.hp!==null) addNote(list,'grey-hp');
  else list.set('no-hp',entry('No HP','This Location can remain when you win. It is immune to Bleed and Poison.'));
  face(location.face,{right:[...list.values()],below:[entry('Location',
    'Locations count as enemies in their current rank. They can be targeted, pushed, and given tokens, and area effects can hit them. They are adjacent only to enemies in their rank.')]});
}
for (const rank of ranks) {
  faces.set('/assets/intention/'+rank,{below:[entry(rank+' Intention',`The enemy attacks every hero in the ${rank} rank.`,image('Rank_'+rank))]});
}

export function cardHoverHelp(path, tokens=[]) {
  const help=faces.get(path.match(/\/assets\/(?:(?:face|virtue)\/\d+|intention\/\w+|curse|corruption)\b/)?.[0]);
  if (!tokens.length) return help;
  const current=new Map();
  for (const token of tokens) addNote(current,token);
  const printed=help?.right??[];
  const extra=[...current.values()].filter(note=>!printed.some(existing=>existing.title===note.title));
  return {...help,right:[...printed,...extra]};
}
