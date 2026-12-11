const art = file => '/art/reference/'+file+'.png';
const icon = (file,name,rule) => [name,rule,art(file)];
const glyph = (character,color,name,rule) => [name,rule,{character,color}];
export const curseDescription = 'A bad card that takes up hand space. Removed after Combat. Can be played to lose it.';
export const abilityTypeHelp = {
  Aggressive:icon('Type_Aggressive','Aggressive','Effects occur when played, discarded during cleanup.'),
  Tactical:['Tactical','Effects occur when played, discarded during cleanup.',{image:'/assets/face/229?v=v18'}],
  Enhancement:icon('Type_Enhancement_V18','Enhancement','Remains in-play for the rest of combat.'),
  Sustain:icon('Type_Sustain_V18','Sustain','Remains in-play until it has no effects left to perform.')
};
export const lossHelp=icon('Trait_Loss','Loss','This trait sends the played card to your Loss pile at its cleanup. A Sustain stays in play until its last effect resolves.');
export const rangeHelp = [
  icon('Energy_Range_Short','Short Range','This card can only target enemies in Short.'),
  icon('Energy_Range_Medium','Medium Range','This card can target enemies in Short and Medium.'),
  icon('Energy_Range_Long','Long Range','This card can target enemies in Short, Medium and Long range.')
];

const actions = [
  glyph('@','#ef645d','Attack','Use the number as the base value. Add modifiers and Keen, apply Strength or Weak, check for a hit, apply Block or Vulnerable, then subtract Tough.'),
  glyph('&','#23c6eb','Draw','Draw that many ability cards. Shuffle your ability discard into a new deck when needed.'),
  glyph('$','#72cc70','Heal','Restore that many HP up to your maximum. Exhausted heroes cannot heal during combat.'),
  glyph('^','#d3d8df','Discard','Choose that many cards from your hand and move them to your discard. Cleanup is a separate step.'),
  glyph('*','#ff735b','Lose','Move the cards to the Loss pile. They stay there for the rest of the fight.'),
  glyph('%','#ec9850','Push','Move an enemy or Location up to the printed number of times. A lone enemy cannot be pushed. Locations move between adjacent Location slots.'),
  glyph('{','#fff47b','Activate','Turn a ready card sideways and resolve its activation. On an either/or card, choose one effect.'),
  glyph('}','#e0b83f','Refresh','Turn a spent card upright. A Relic’s refresh effect resolves each time it turns upright, including during RED.'),
  glyph('~','#ffffff','Target','Actions on a card share an enemy target unless the card gives different instructions.'),
  glyph('`','#ffffff','Range','Use the card’s range for this effect. A large enemy is in range if any part of it is in reach.')
];
export const actionSymbols = Object.fromEntries(actions.map(([name,,symbol])=>[name,symbol]));

const cardSymbols = [
  icon('Energy_Gem','Energy','The number is the Energy cost. X spends all floating Energy. When none is floating, choose how much to spend, including 0. Unspent floating Energy stays available until cleanup.'),
  icon('Rank_Front','Front','A red F indicates the card can be played from the Front hero rank.'),
  icon('Rank_Middle','Middle','A green M indicates the card can be played from the Middle hero rank.'),
  icon('Rank_Back','Back','A blue B indicates the card can be played from the Back hero rank.'),
  ...rangeHelp,
  icon('Tag_Upgradeable','Upgradeable','Improve advances a Core card one tier or flips a Heroic Energy card to its upgraded side.'),
  icon('Tag_Unremovable','Protected Core card','Core cards stay in your deck when resolving Refine or Alter.'),
  ['Relic','Shuffle it into your Energy deck when gained. Resolve the printed play, refresh, or activation effect when its condition occurs.','/assets/back/energy'],
  ['Curse',curseDescription,'/assets/curse']
];

const classification = [...Object.values(abilityTypeHelp),
  ['Energy','Basic Energy, Relics, and Heroic Energy all use the Energy type. They stay in play and refresh during RED.','/assets/back/energy'],
  lossHelp
];

const hitChecks = [
  icon('Tag_Hit','Hit','Succeeds when either Blind or Stealth applies.'),
  icon('Tag_Crit','Crit','Succeeds even when both Blind and Stealth apply.'),
  icon('Tag_Miss','Miss','Misses targets that require a check. Targets that would be hit automatically still take the attack.'),
  ['Shared check','Reveal one Main Deck card for an attack that needs a check. Use its result for every target, then discard it. Hit odds are 50% with either Blind or Stealth and 16% with both.'],
  ['Empty rank','An enemy attack against an empty rank automatically misses and spends its attacker tokens, including Blind. Skip the Main Deck hit check.'],
  ['Spend on the attack','Spend Strength, Weak, and Blind whether the attack hits or misses. The target spends Stealth on the check and keeps Block and Vulnerable on a miss.']
];

const phases = [
  ['Rewards','Draft a top pair and a bottom pair. In solo opening Rewards, draft two of each. Add the paired cards, then complete your Virtues and any region bonus.'],
  ['Map','Reveal reachable hexes, then select a revealed hex to travel. The party can use the Campfire once outside combat. If you save it, the game uses it before the Zenith.','/assets/campfire'],
  ['Round start','The video game uses nine Intentions, three per rank, at every party size. Deal an Intention to each attacking enemy and two to each attacking Large Enemy. Intentions target every hero in the marked rank when the enemy attacks.','/assets/intention/Front'],
  ['Hero Turn · RED','Refresh spent cards, play Energy, then draw five ability cards. Every hero starts with 3 Basic Energy. Play 2 Energy on the first turn of each combat, or 1 with Legendary, then 1 each turn after that. An exhausted Legendary hero refreshes as usual and loses an in-play Energy card in place of playing one.'],
  ['Hero Turn · Play and cleanup','Resolve other start effects after RED. Play cards and activate effects, then resolve end-of-turn effects, discard ordinary cards in play and unused cards in hand, and clear floating Energy.'],
  ['Enemy Turn','Resolve start-of-turn tokens and abilities, then Aggressive actions, Tactical actions, and end-of-turn effects. Resolve enemies front to back before the Location in each action phase.'],
  ['Round end','Return and shuffle Intentions and resolve end-of-round effects.'],
  ['Combat ends','Win when all enemies with regular HP are defeated. Lose if all heroes are exhausted at once or any hero loses their last in-play Energy.']
];

const guide = [
  ['Start an adventure','Choose Offline or Online, select your hero and difficulty, then begin. At one or two heroes, choose a second Heroic Energy for each hero.'],
  ['Draft rewards','Drag a pair to the center to select or deselect it. On desktop, you can also click between the cards. Choose one pair from each row. In solo opening Rewards, choose two from each row. Claim the pairs, then use the selected Virtues in your deck.'],
  ['Choose a route','Set your starting rank after opening Rewards. On the map, click a reachable hex once to reveal it. Click again to inspect the Location and enemies, then confirm Travel.'],
  ['Get your cards','At the start of each Hero Turn, RED refreshes spent cards, puts Energy into play, and draws five ability cards into your hand. When the ability deck runs out, the discard is shuffled into a new deck. Card effects can draw more.'],
  ['Play and inspect cards','Hover to enlarge a card. Click or tap its face to spotlight it, then click or tap anywhere to close it. Drag an ability from your hand to the battlefield or to a highlighted target to play it. Drag a ready Energy card or click its Activate area to use it.'],
  ['Prepare for enemy attacks','Intentions show which ranks the enemies will attack. Hover a rank’s damage number for the breakdown. Drag your hero to an adjacent slot to spend Move.'],
  ['Finish and repeat','End your turn to let enemies act. In co-op, use Ready where shown. After a win, take your rewards, return to the map, and continue toward the Zenith.']
];

const costs = [
  icon('Focus_Spend','Spend Focus','Pay one Focus unless the card shows a different amount.'),
  icon('Mana_Spend','Spend Mana','Pay one Mana unless the card shows a different amount.'),
  icon('Power_Spend','Spend Power','Pay one Power unless the card shows a different amount.'),
  icon('Mark_Consume','Consume Mark','Remove one Mark from the target when the effect calls for it.')
];

const keywords = [
  ['Adjacent','Occupying neighboring battlefield slots. A Location is adjacent to enemies in its current rank only.'],
  ['Consecutive','Choose an unbroken group of targets within the card’s range. When you target a Location, include enemies in its rank first. If its rank is empty, only the Location is affected.'],
  ['Core','A hero’s tiered ability. Improve advances its tier. Refine and Alter cannot remove it.'],
  ['Deal damage','Damage outside an Attack action bypasses hit checks, Block, Vulnerable, and Tough.'],
  ['Elite +','Use the harder side of every Elite when setting up the adventure’s second combat.'],
  ['Exhausted','At 0 HP, a hero loses their Energy deck. They can use Energy still in play and cannot heal during combat. A hit that damages an already exhausted hero costs each hero one in-play Energy.'],
  ['Grey HP','A piece with grey HP can remain when combat ends. A Location with HP can be targeted as an enemy in its current slot.'],
  ['Innate','Tokens printed on an enemy’s active side. Give them to the enemy when that side enters play.'],
  ['Nonliving','Immune to Poison and Bleed. Locations follow these same rules.'],
  ['On Death','Resolve this effect when the enemy dies, before checking for victory.'],
  ['Passive','An ongoing or conditional effect. Yellow enemy action boxes mark passive effects. A Heroic Passive works whether its Energy card is upright or sideways.'],
  ['Ready and spent','An upright card is ready. A card turned sideways is spent.'],
  ['Summon','Add the enemy to the battlefield. It gets Intentions next round. It can perform a Tactical action this round if summoned before that phase.'],
  ['Swap','When a move enters an occupied slot, the two pieces trade places.']
];

export function playerReference({onlinePlay=false,escape,gamePath,button,tokenRules,virtues,virtueFace,settings}) {
  const keys = name => [settings[name],settings[name+'Alt']].filter(Boolean).map(escape).join(' / ');
  const token = id => [id[0].toUpperCase()+id.slice(1),tokenRules[id],'/assets/token/'+id];
  const sections = [
    ['guide','How to Play',guide],
    ['controls','Keybinds and controls',[
      ['Proceed',`Press ${keys('proceedKey')} to advance. In Hero Select, Enter picks a random hero if none is selected. In co-op, Ready when the game shows a Ready button.`],
      ['Card previews','Hover over cards to enlarge them. In the Rewards draft, focus a pair and press I to preview its ability card. Press Escape to close that preview.'],
      ['Play and activate',`Drag to play or activate. Press ${keys('activateCardKey')} on a ready resource to activate it.`],
      ['Activate All Energy',`Press ${keys('activateEnergyKey')} to activate all ready Energy without activation effects.`],
      ['Open menus',`${keys('mapKey')} opens the Map, ${keys('referenceKey')} opens Player Reference, ${onlinePlay?'':keys('logKey')+' opens the Adventure Log, '}and ${keys('decksKey')} opens Decks. ${keys('openSettingsKey')} opens Settings from the game screen. Escape closes an open menu.`],
      ['Cycle Heroes',`Press ${keys('cycleHeroKey')} to select the next available hero in Hero Select or view the next hero during a run. Online teammate views are read-only.`],
      ['Ping',`Press ${keys('pingKey')}, then select a rank, enemy, or reward pair to ping.`],
      ['Hide Spent',`Press ${keys('handFocusKey')} to tuck away sideways cards when the row fills. Scroll the Energy or In-Play row to see them.`],
      ['Focus Play',`Press ${keys('focusPlayKey')} to focus on your hand and In-Play cards you can activate. Card choices still appear when needed.`],
      ['Max Hand Size',`Press ${keys('maxHandKey')} to show all combat cards at maximum size in one scrolling row. Scroll horizontally anywhere in combat to move through that row. Press it again to return to your previous view.`],
      ['Proceed',`Press ${keys('proceedKey')} to confirm the current step or end your turn.`],
      ['Zoom',`Press ${keys('zoomKey')} to cycle the current board’s zoom.`],
      ['Change keybinds','Open Settings to assign up to two shortcuts for each action.']
    ]],
    ['phases','Phases',phases],
    ['actions','Actions',actions],
    ['tokens','Tokens',Object.keys(tokenRules).filter(id=>id!=='focus'&&id!=='mana').map(token)],
    ['special-tokens','Special Tokens',['focus','mana'].map(token)],
    ['checks','Hit checks',hitChecks],
    ['cards','Card symbols',cardSymbols],
    ['card-types','Card types and traits',classification],
    ['keywords','Keywords',keywords],
    ['costs','Cost symbols',costs],
    ['virtues','Virtues',Object.entries(virtues).map(([name,rule])=>[name,rule,'/assets/virtue/'+virtueFace[name]])]
  ];
  const showSymbol = symbol => typeof symbol==='string'
    ? `<img class="reference-symbol" src="${escape(gamePath(symbol))}" alt="" loading="lazy">`
    : symbol.image
      ? `<span class="reference-symbol tactical-type-crop" style="--type-art:url('${escape(gamePath(symbol.image))}')" aria-hidden="true"></span>`
      : `<span class="reference-symbol reference-glyph" style="--symbol-color:${symbol.color}" aria-hidden="true">${escape(symbol.character)}</span>`;
  return `<nav class="reference-jumps" aria-label="Reference sections">
    ${sections.map(([id,label])=>button(label,'reference-jump',{value:id,css:'quiet'})).join('')}
  </nav>${sections.map(([id,label,items])=>`<section class="reference-section">
    <h3 id="reference-${id}" tabindex="-1">${label}</h3>
    <dl class="reference-grid">${items.map(([name,rule,symbol])=>`<div class="reference-entry">
      ${symbol?showSymbol(symbol):''}<div><dt>${escape(name)}</dt><dd>${escape(rule)}</dd></div>
    </div>`).join('')}</dl>
  </section>`).join('')}`;
}
