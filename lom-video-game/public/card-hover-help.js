import data from './data-2027.js?v=1.103';
import { cards, enemies, heroes, heroColors, locations, ranges, ranks, relics, virtueFace, virtues } from './content.js?v=1.133';
import { enemyAttackToken } from './enemy-rules.js?v=1.161';
import { curseDescription } from './player-reference.js?v=1.163';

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
  ward:'Spend 1 to prevent a negative token or Curse.',
  move:'Spend 1 to move to an adjacent slot during the Hero Turn.',
  mark:'Remove 1 from the target when the effect calls for Mark.',
  power:'Gain or spend Power as directed by the card.',
  focus:'Use Focus for card effects and costs. Maximum 10.',
  mana:'Use Mana for card effects and costs. Maximum 10.'
};
const notes={
  attack:['Attack','Deal the attack value after hit checks and modifiers.',glyph('@','#ef645d')],
  damage:['Deal damage','Lose the stated HP without an attack or hit check.'],
  heal:['Heal','Restore HP up to the character’s maximum.',glyph('$','#72cc70')],
  draw:['Draw','Take the stated number of Ability cards from your deck.',glyph('&','#23c6eb')],
  discard:['Discard','Move the specified cards to your discard pile.',glyph('^','#d3d8df')],
  lose:['Lose','Move the specified cards to the Loss pile for this fight.',glyph('*','#ff735b')],
  push:['Push','Move the target as indicated. Enemies swap with adjacent enemies.',glyph('%','#e49040')],
  refresh:['Refresh','Turn a spent card upright. Apply any effect that triggers on refresh.',glyph('}','#e0b83f')],
  activate:['Activate','Turn the ready card sideways and resolve its activation effect.',glyph('{','#fff47b')],
  upgrade:['Upgrade','Flip this Heroic Energy to its upgraded side.',image('Tag_Upgradeable')],
  'negative-tokens':['Negative Tokens','Blind, Weak, Vulnerable, Poison, and Bleed count as negative tokens.'],
  'add-energy':['Add Energy','Add 1 floating Energy. It stays available until spent or cleared at cleanup.',image('Energy_Gem')],
  'optional-hp':['Optional HP cost','Choose whether to pay the HP cost before resolving the effect.'],
  consume_mark:['Consume Mark','Remove 1 Mark from the target.',image('Mark_Consume')],
  spend_power:['Spend Power','Pay the stated amount of Power.',image('Power_Spend')],
  enhancement:['Enhancement','Stays in play for the fight and can refresh.',image('Type_Enhancement')],
  sustain:['Sustain','Stays in play until its last effect resolves. Discard it at cleanup.',image('Type_Sustain')],
  loss:['Loss','This card goes to your Loss pile at cleanup.',image('Type_Loss')],
  curse:['Curse',curseDescription,'/assets/curse'],
  summon:['Summon','Add the enemy to the battlefield. It gets Intentions next round and can act this Tactical phase if summoned before it starts.'],
  'grey-hp':['Grey HP','You can win without defeating this piece. It is immune to Bleed and Poison.', ['/assets/token/bleed','/assets/token/poison']],
  'no-hp':['No HP','This piece can remain on the battlefield when you win.']
};
const glyphKeys={'@':'attack','$':'heal','&':'draw','^':'discard','*':'lose','%':'push','}':'refresh','{':'activate'};
const wordKeys={lost:'lose'};
const subtypes={
  Enhancement:notes.enhancement,
  Sustain:notes.sustain,
  Loss:notes.loss,
  Sustain_Loss:['Sustain and Loss','Stays in play until its last effect resolves. Send it to Loss at cleanup.',image('Type_Sustain_Loss')]
};
const titleCase=text=>text[0].toUpperCase()+text.slice(1);
const faces=new Map();
const face=(number,help)=>faces.set('/assets/face/'+number,help);
const entry=(title,rule,art)=>({title,rule,art:Array.isArray(art)?art:art?[art]:[]});

function addNote(list,key,amount) {
  const token=tokenNotes[key];
  const [title,rule,art]=token?[titleCase(key),token,'/assets/token/'+key]:notes[key]??[];
  if (!title||list.has(key)) return;
  list.set(key, key==='push'&&amount
    ?entry('Push '+amount,`Move the target up to ${amount} times. Enemies swap with adjacent enemies.`,art)
    :entry(title,rule,art));
}

function printedNotes(text,list) {
  for (const match of text.matchAll(/\[([a-z_]+)\]|([@$&^*%{}])(?:\s*(\d+)\b)?/gi)) {
    const word=match[1]?.toLowerCase();
    addNote(list,word?wordKeys[word]??word:glyphKeys[match[2]],match[3]);
  }
}

function programNotes(steps,list) {
  if (!Array.isArray(steps)) return;
  const [op,value]=steps;
  if (op==='gain'||op==='apply'||op==='optional-spend') addNote(list,value);
  addNote(list,op==='hit'?'attack':op,op==='push'&&typeof value==='number'?value:null);
  for (const step of steps) programNotes(step,list);
}

function rankNote(positions) {
  const names=positions.map(rank=>ranks[rank]);
  const label=names.join(' and ');
  const all=names.length===ranks.length;
  return entry(all?'All Ranks':label+(names.length===1?' Rank':' Ranks'),
    all?'Playable from any rank.':`Playable from ${label}.`,names.map(rank=>image('Rank_'+rank)));
}

function rangeNote(range) {
  const name=ranges[range];
  const reaches=['Short','Short and Medium','Short, Medium, and Long'];
  return entry(name+' Range',`Reaches ${reaches[range]}.`,image('Energy_Range_'+name));
}

for (const [id,card] of Object.entries(cards)) {
  const text=data.abilities[id]?.text;
  const list=new Map();
  if (text) printedNotes(text,list);
  else if (id==='curse') addNote(list,'curse');
  else addNote(list,'lose');
  const left=card.positions.length?[rankNote(card.positions)]:[];
  if (card.range!==null) left.push(rangeNote(card.range));
  const subtype=subtypes[card.subtype];
  if (subtype) {
    left.push(entry(...subtype));
    for (const key of card.subtype.toLowerCase().split('_')) list.delete(key);
  }
  const help={color:heroColors[card.family.toLowerCase()],left,right:[...list.values()]};
  if (card.image) faces.set(card.image,help);
  else face(card.face,help);
}

// Spell out the symbols printed in each passive, including differences on the upgraded face.
const heroicPassiveNotes={
  reaver:['lose'],
  shifter:['draw'],
  tidecaller:[['push',2],'damage'],
  spellslinger:['upgrade'],
  adept:['sustain','focus','mana'],
  crow:['draw','negative-tokens'],
  pathfinder:['upgrade'],
  lightbringer:['heal']
};
const upgradedPassiveNotes={spellslinger:['draw'],pathfinder:['draw']};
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
  MA07:['curse','power','summon'], 'MA07+':['summon'], MA09:['summon','heal'], MA10:['summon'],
  UW01:['summon'], 'UW01+':['summon'], UW03:['curse'], 'UW03+':['curse','heal'],
  'UW04+':['heal','curse'], UW06:['curse'], UW07:['tough'], 'UW07+':['tough'],
  CR02:['summon'], 'CR02+':['strength'], CR03:['curse'], CR04:['ward'],
  CR05:['strength'], 'CR05+':['strength','keen'], CR07:['summon'], 'CR07+':['summon'],
  Z01:['keen','tough'], Z18:['keen','power','summon'], 'Z18+':['ward','summon']
};
for (const [id,enemy] of Object.entries(enemies)) {
  const list=new Map();
  if (enemy.power!==null) addNote(list,'attack');
  for (const keyword of [...enemy.innate,enemyAttackToken(id),...(enemyEffectNotes[id]??[])]) addNote(list,keyword);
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
  if (location.hp!==null) addNote(list,'grey-hp');
  else list.set('no-hp',entry('No HP','This Location can remain when you win. It is immune to Bleed and Poison.'));
  face(location.face,{right:[...list.values()],below:[entry('Location',
    'Locations are enemies, can be targeted, can be pushed, can gain tokens and are considered in this rank so they can hit by AOE effects.')]});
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
