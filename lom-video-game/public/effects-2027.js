// Programs use card IDs from data-2027.js. Each entry lists its action boxes in order.
const gain = (token, amount = 1, scope) => ['gain', token, amount, scope];
const apply = (token, amount = 1, scope) => ['apply', token, amount, scope];
const hit = (amount, options = {}) => ['hit', amount, options];
const heal = (amount, scope) => ['heal', amount, scope];
const draw = (amount, scope) => ['draw', amount, scope];
const lose = amount => ['hand', 'loss', amount];
const discard = amount => ['hand', 'discard', amount];
const push = amount => ['push', amount];
const refresh = amount => ['refresh', amount];
const track = ['choice', 'Gain a tracker', [['Focus', gain('focus')], ['Mana', gain('mana')]]];
const choose = (label, ...choices) => ['choice', label, choices];
const when = (condition, ...steps) => ['when', condition, steps];
const spend = (resource, ...steps) => ['spend', resource, steps];
const optionalSpend = (resource, ...steps) => ['optional-spend', resource, steps];
const repeat = (amount, ...steps) => ['repeat', amount, steps];
const selectAlly = (scope, ...steps) => ['ally', scope, steps];
const selectTarget = (...steps) => ['choose-target', null, steps];
const selectApplicableTarget = (...steps) => ['choose-target', null, steps, null, true];
const recover = (zone, filter = 'any', all = false) => ['recover', zone, filter, all];
const mod = (value, stat, divisor = 1, extra = 0) => ['sum', extra, ['per', stat, divisor, value]];
const tokenAmount = token => ['stat', token];
const atLeast = (stat, count) => ['gte', tokenAmount(stat), count];
const affliction = ['enemy-negatives'];
const hpLost = ['last-count'];
const hasSustain = ['in-play', 'Sustain', 1];
const hasHealed = ['flag', 'healed'];
const tactics = ['count-played', 'Tactical'];
const adjacent = 'adjacent';
const all = 'all';
const reach = 'range';
const aggro = 'Aggressive';

const main = {
  AD01:[gain('keen',2)], AD02:[gain('tough',2)], AD03:[gain('move')],
  AD04:[gain('mana'),draw(2),lose(1)], AD05:[gain('focus'),draw(2),discard(1)],
  AD06:[gain('mana')], AD07:[gain('focus')],
  AD08:[heal(3),['any-token',3]], AD09:[gain('focus'),refresh('X')],
  AD10:[heal(1),gain('mana'),when(hasSustain,refresh(1))], AD11:[gain('move'),when(hasSustain,draw(1))],
  AD12:[gain('strength'),gain('block'),track],
  AD13:[hit(['if',hasSustain,2,1]),hit(['if',hasSustain,2,1])],
  AD14:[hit(2,{apply:['weak']})], AD15:[hit(3),draw(1)], AD16:[hit(3,{push:3})],
  AD17:[repeat('X',hit(1)),when(atLeast('focus',1),hit(1)),when(atLeast('mana',1),hit(1))],
  AD18:[hit(2,{scope:['consecutive',3],apply:['bleed']})],
  AD19:[track,hit(['sum',3,['per','focus',5,2],['per','mana',5,2]])],
  AD20:[gain('focus'),gain('mana'),hit(['sum',tokenAmount('focus'),tokenAmount('mana')])],

  CW01:[], CW02:[gain('power'),draw(2)], CW03:[gain('mana')],
  CW04:[draw(['count-enemies','negative'])], CW05:[gain('strength'),gain('mana'),gain('power')],
  CW06:[apply('blind'),apply('vulnerable'),apply('poison')], CW07:[gain('block'),gain('mana')],
  CW08:[heal(1),gain('stealth'),gain('power')], CW09:[['fly']],
  CW10:[gain('move'),['copy-negative','out']], CW11:[apply('poison'),apply('blind',1,'poisoned')],
  CW12:[['execute',['sum',3,['times',['enemy-negative-count'],3]]]], CW13:[apply('poison',['sum','X',1])],
  CW14:[['intended-attack']], CW15:[hit(['sum',2,['if',atLeast('mana',3),2,0],['enemy-has','blind'],['enemy-has','poison']],{spend:['power',2]})],
  CW16:[hit(affliction)], CW17:[hit(2),gain('power',1,'self-and-adjacent')],
  CW18:[hit(2),spend('power',refresh(1))], CW19:[hit(1,{push:2,apply:['poison']})],
  CW20:[hit(2,{apply:['blind',['per','mana',5,1]]}),gain('move')],

  LB01:[discard('all'),gain('power')], LB02:[gain('power'),apply('mark')], LB03:[gain('move')],
  LB04:[apply('blind',1,reach)], LB05:[gain('move'),selectAlly('self-or-adjacent',heal(2),gain('power'))],
  LB06:[heal(2),gain('strength'),draw(2),discard(2)], LB07:[gain('move'),['purity']],
  LB08:[heal(1,'party'),draw(1)], LB09:[gain('move'),['buff-distinct','X',[]]],
  LB10:[gain('stealth')], LB11:[hit(1,{spend:['mark',2]})],
  LB12:[hit(1,{push:5,apply:['mark']})], LB13:[hit(3,{apply:['mark']}),gain('block'),spend('power',selectAlly(adjacent,gain('block')))],
  LB14:[hit(3),when(hasHealed,draw(1,'self-and-adjacent'),['group-discard',1])],
  LB15:[hit(3),selectAlly('self-or-adjacent',heal(1),gain('strength'))],
  LB16:[hit(2),spend('power',gain('strength'))], LB17:[hit(1,{push:3,markApply:'blind'})],
  LB18:[hit(3,{markDamage:3}),['choose-neighbor','Choose an adjacent enemy to apply Blind to',[apply('blind')],'power']],
  LB19:[hit(3,{scope:all,guaranteed:true,blindBonus:3})],
  LB20:[hit(3,{apply:['weak','vulnerable','blind']})],

  PF01:[gain('focus')], PF02:[gain('stealth')], PF03:[],
  PF04:[['trap']], PF05:[['trap']], PF06:[['trap']],
  PF07:[draw(3),['discard-drawn',aggro]], PF08:[gain('focus'),when(atLeast('focus',2),heal(1))],
  PF09:[heal(1),when(atLeast('focus',2),gain('move'))],
  PF10:[push(2),apply('vulnerable'),apply('mark')],
  PF11:[gain('stealth'),gain('move'),when(['gte',tactics,3],refresh(1))],
  PF12:[gain('stealth'),gain('move'),gain('stealth',1,'adjacent-without-stealth')],
  PF13:[apply('vulnerable',1,['consecutive',3])], PF14:[gain('focus'),['replay','tactical']],
  PF15:[hit(2,{markReplay:true})], PF16:[hit(['sum',tactics,1])], PF17:[hit(2)],
  PF18:[hit(mod(2,'focus',5,2),{scope:reach,markEach:2})],
  PF19:[spend('mark',apply('vulnerable')),hit(4,{focusPerDamage:2})],
  PF20:[gain('focus'),repeat(['sum',1,['per','focus',5,1]],hit(3,{scope:'highest-hp',apply:['vulnerable']}))],

  RV01:[], RV02:[], RV03:[], RV04:[gain('move'),draw(3),lose(1),when(atLeast('focus',5),['bonus-replay'])],
  RV05:[heal(1),gain('strength'),recover('loss')], RV06:[gain('block'),gain('move'),gain('focus')],
  RV07:[gain('block'),draw(2)], RV08:[lose(1),draw(['last-cost']),refresh(['last-cost'])],
  RV09:[gain('block')], RV10:[gain('block'),gain('move'),gain('focus'),gain('tough',['per','focus',3,1])],
  RV11:[hit(3),lose(1)], RV12:[hit(3),gain('move')], RV13:[hit(2,{apply:['bleed',['per','focus',3,1]]})],
  RV14:[hit(1,{scope:reach,focusPerDamage:1,focusOnce:true})], RV15:[hit(4)],
  RV16:[gain('focus'),repeat(['sum',1,['per','focus',5,1]],hit(2,{apply:['bleed']}))],
  RV17:[hit(1,{bleedDamage:true}),hit(1,{bleedDamage:true})], RV18:[hit(2,{apply:['bleed']}),lose(1)],
  RV19:[hit(3),gain('focus'),heal(tokenAmount('focus'))], RV20:[lose('all'),hit(['sum',3,hpLost])],

  SH01:[], SH02:[gain('stealth')], SH03:[selectApplicableTarget(apply('poison'))], SH04:[gain('stealth'),gain('move')],
  SH05:[gain('stealth'),choose('Choose Dark Whispers', ['Keen',gain('keen')],['Heal 1',heal(1)])],
  SH06:[gain('stealth'),gain('move'),draw(2),['hand','top',1]],
  SH07:[gain('stealth'),gain('move'),draw(1),selectAlly(adjacent,draw(1))],
  SH08:[choose('Lethal Dose',
    ['Consume Mark to apply Poison',selectApplicableTarget(spend('mark',apply('poison')))],['Skip'])], SH09:[push(3),apply('blind'),apply('poison'),apply('mark')],
  SH10:[push(5),apply('mark'),when(atLeast('stealth',1),refresh(1))],
  SH11:[hit(1,{apply:['mark']})], SH12:[hit(1,{markSteps:[draw(3),discard(2)]})],
  SH13:[hit(1,{markApply:'poison'})], SH14:[hit(['if',atLeast('stealth',1),4,1])],
  SH15:[repeat(['count-played',aggro,'other'],hit(1))], SH16:[hit(1,{apply:['mark']}),hit(1,{apply:['poison']})],
  SH17:[hit(2),gain('stealth')], SH18:[hit(2,{spend:['mark',2]}),draw(2)],
  SH19:[hit(1),hit(1),hit(1),draw(1),discard(1)],
  SH20:[hit(2,{apply:['mark']}),gain('keen'),recover('discard',aggro,true),recover('played',aggro,true)],

  SS01:[discard('all')], SS02:[apply('vulnerable'),['gain-main']], SS03:[], SS04:[], SS05:[], SS06:[],
  SS07:[['portal']], SS08:[gain('move'),draw(1),['hand','top',1]], SS09:[apply('weak'),heal(1),gain('mana')],
  SS10:[gain('mana'),choose('Mana Crystal',['Play an Energy',['play-energy']],['Draw 3',draw(3)])],
  SS11:[['crystal-curse']],
  SS12:[draw(mod(1,'mana',2,3))],
  SS13:[choose('Apply two tokens',['Weak',apply('weak',2)],['Vulnerable',apply('vulnerable',2)])],
  SS14:[hit('X'),['evocation']], SS15:[gain('mana'),hit(mod(2,'mana',5,2))],
  SS16:[hit(mod(1,'mana',3,1),{apply:['weak']})], SS17:[hit(2,{scope:all}),gain('mana')],
  SS18:[hit(['count-played','Enhancement'])], SS19:[hit(mod(3,'mana',3,3),{scope:['consecutive',3]})],
  SS20:[gain('mana'),hit(tokenAmount('mana'),{scope:all})],

  TC01:[], TC02:[apply('weak')], TC03:[], TC04:[gain('move'),draw(2),discard(2)],
  TC05:[selectAlly('self-or-adjacent',heal(1),draw(2),gain('power'))],
  TC06:[heal(1),draw(1),gain('power')], TC07:[gain('power'),discard(2),refresh(1)],
  TC08:[push(3),apply('weak'),apply('vulnerable')], TC09:[gain('strength'),gain('move'),gain('power')],
  TC10:[gain('tough'),gain('move')], TC11:[draw(3),discard(1),spend('power',draw(3),discard(1))],
  TC12:[gain('block'),gain('power'),selectAlly(adjacent,gain('block'),gain('power'))],
  TC13:[hit(4,{apply:['bleed']})],
  TC14:[hit(['sum',1,['enemy-has','weak'],['enemy-has','bleed']],{spend:['power',2]})],
  TC15:[hit(2,{spend:['power',2]}),recover('discard')],
  TC16:[hit(1,{apply:['bleed','X']})],
  TC17:[discard('all'),hit(3,{spend:['power',3],scope:['consecutive',hpLost]})],
  TC18:[['erode'],hit(2)], TC19:[hit(1,{push:3,powerApply:'weak'})],
  TC20:[hit(3,{push:3,spend:['power',3],bonusPush:3}),apply('weak',1,'neighbors')]
};

const core = {};
for (let tier = 1; tier <= 4; tier++) {
  core['RVa'+tier] = [hit(mod(2,'focus',6-tier,tier),{apply:['bleed']})];
  core['RVb'+tier] = [gain('block'),...(tier >= 3 ? [gain('tough')] : []),gain('focus'),
    ...(tier > 1 ? [draw(tier === 4 ? 2 : 1),lose(1)] : [])];
  core['SHa'+tier] = tier === 1 ? [hit(1,{apply:['poison'],spend:['mark',1]})] :
    [hit(tier===3?2:1,{apply:['poison']}),hit(tier-1,{spend:['mark',tier===4?3:2]})];
  core['SHb'+tier] = [apply('mark'),gain('stealth'),
    tier === 3 ? choose('Choose Shadowstep',['Move',gain('move')],['Keen',gain('keen')]) : gain('move'),
    ...(tier === 4 ? [gain('keen')] : []),...(tier > 1 ? [recover('discard',aggro)] : [])];
  core['TCa'+tier] = [hit(Math.max(1,tier-1),{...(tier===1?{powerApply:'bleed'}:{apply:['bleed'],spend:['power',tier]})})];
  core['TCb'+tier] = [apply('weak'),gain('power'),...(tier > 1 ? [draw((tier-1)*2),discard(tier-1)] : [])];
  core['SSa'+tier] = tier===1 ? [hit(1,{conditionalApply:['vulnerable',atLeast('mana',2)]})] :
    [hit(mod(tier-1,'mana',3,tier-1),{apply:['vulnerable']})];
  core['SSb'+tier] = [apply('weak'),...(tier>2?[draw(tier-2)]:[]),gain('mana')];
  core['ADa'+tier] = [gain('strength'),gain('mana')];
  core['ADb'+tier] = [gain('block'),gain('focus')];
  core['LBa'+tier] = tier===1 ? [hit(1),spend('power',apply('blind'))] :
    [hit(tier-1,{apply:['blind'],spend:[tier===3?'power':'mark',tier]})];
  core['LBb'+tier] = [...(tier>1?[apply('mark')]:[]),gain('strength'),gain('power'),
    ...(tier===1?[when(hasHealed,selectApplicableTarget(apply('mark')))]:tier===2?[selectAlly('self-or-adjacent',heal(1))]:
      tier===3?[heal(1),selectAlly(adjacent,heal(1))]:[heal(1,'self-and-adjacent')])];
  core['PFa'+tier] = [hit(tier===3?mod(2,'focus',3,2):Math.max(1,tier-1),{
    ...(tier===1?{conditionalApply:['vulnerable',atLeast('focus',2)]}:{apply:['vulnerable']}),
    ...(tier===2||tier===4?{spend:['mark',tier===4?4:2]}:{})})];
  core['PFb'+tier] = [...(tier>1?[apply('mark')]:[]),gain('stealth'),gain('focus'),
    ...(tier===1?[when(atLeast('focus',3),selectApplicableTarget(apply('mark')))]:tier===2?[when(atLeast('focus',3),selectAlly(adjacent,gain('stealth')))]:[selectAlly(adjacent,gain('stealth'))]),
    ...(tier===4?[draw(1)]:[])];
  core['CWa'+tier] = [hit(tier===3?mod(2,'mana',3,2):Math.max(1,tier-1),{
    ...(tier===1?{conditionalApply:['poison',atLeast('mana',2)]}:{apply:['poison']}),
    ...(tier===2||tier===4?{spend:['power',tier===4?4:2]}:{})})];
  core['CWb'+tier] = [gain('mana'),...(tier>1?[gain('power')]:[]),...(tier===4?[draw(1)]:[]),apply('blind'),
    ...(tier===1?[when(atLeast('mana',3),gain('power'))]:tier===2?[when(atLeast('mana',3),['copy-negative','out'])]:[['copy-negative','out']])];
}

export const programs = {
  ...main, ...core, strike:[hit(1)], defend:[gain('tough')], mend:[selectAlly('self-or-adjacent',heal(1))],
  dash:[gain('move'),track], curse:[]
};
export const discounts = { AD01:'mana', AD02:'focus', RV15:'focus' };

export const abilitiesOnActivate = {
  CW01:[selectTarget(choose('Creeping Darkness',['Apply Blind',apply('blind')],
    ['Copy adjacent tokens',['copy-negative','in']]))],
  CW03:[selectTarget(apply('poison',['half-up','mana']))], LB01:[choose('Ascension',['Play an Energy',['play-energy']],['Draw 2',draw(2)])],
  LB03:[heal(1),selectAlly(adjacent,heal(1))], PF01:[gain('stealth'),draw(1)],
  PF02:[choose('Skillful',['Draw 1',draw(1)],['Recover Tactical',recover('discard','Tactical')])],
  PF03:[when(['gte',tactics,2],selectTarget(apply('mark'),draw(1)))], RV01:[draw(1),lose(1)],
  RV02:[choose('Flow of Battle',['Focus per Block',gain('focus',tokenAmount('block'))],['Gain Block',gain('block')])],
  RV03:[gain('focus'),gain('keen',['per','focus',2,1])], SH01:[selectTarget(hit(1,{markSteps:[draw(1),discard(1)]}))],
  SS03:[gain('mana'),draw(['per','mana',5,1])], SS04:[gain('mana'),['damage',['per','mana',3,1],all]],
  TC01:[draw(1),discard(1)], TC02:[choose('Under the Sea',['Gain Power',gain('power')],['Recover card',recover('discard')])],
  SSb2:[['discount','Enhancement',1]], SSb3:[['discount','Enhancement',2]], SSb4:[['discount','Enhancement',99]]
};
export const startOfTurnAbilities = {
  SH04:[when(['gte',0,tokenAmount('stealth')],gain('stealth'))], SH17:[draw(2)],
  PF04:[apply('weak',1,'trap'),apply('poison',1,'trap')],
  PF05:[apply('vulnerable',1,'trap'),apply('mark',1,'trap')],
  PF06:[apply('bleed',2,'trap')]
};
const addEnergyOr = (label,token) => ({
  played:[gain(token)], activationAlternative:true,
  activate:[choose('Choose an activation effect',['Add 1 Energy',['add-energy']],['Gain '+label,gain(token)])]
});
export const relicPrograms = {
  R001:{refreshed:[gain('focus')]},
  R002:{refreshed:[gain('mana')]},
  R003:{refreshed:[gain('power')]},
  R004:{refreshed:[gain('ward')]},
  R005:addEnergyOr('Tough','tough'),
  R006:{refreshed:[gain('move')]},
  R007:{activationPreview:'Apply Mark to a target.',range:2,activate:[apply('mark')]},
  R008:{refreshed:[heal(1)]},
  R009:addEnergyOr('Keen','keen'),
  R010:{activationPreview:'Spend 1 Focus to gain Strength.',activate:[optionalSpend('focus',gain('strength'))]},
  R011:{activationPreview:'Spend 1 Mana to heal 1 HP.',activate:[optionalSpend('mana',heal(1))]},
  R012:{refreshed:[draw(1)]},
  R013:{activationPreview:'Spend 1 Power to gain Keen.',activate:[optionalSpend('power',gain('keen'))]},
  R014:{activationPreview:'Spend 1 Focus to gain Tough.',activate:[optionalSpend('focus',gain('tough'))]},
  R015:{activationPreview:'Spend 1 Mana to gain Block.',activate:[optionalSpend('mana',gain('block'))]},
  R016:{activationPreview:'Lose 1 HP to apply Bleed to a chosen enemy.',activate:[['optional-hp',1,[['choose-target',2,[apply('bleed')]]]]]},
  R017:{activationPreview:'Spend 1 Power to gain Stealth.',activate:[optionalSpend('power',gain('stealth'))]},
  R018:{activationPreview:'Discard 2 cards to apply Poison to a chosen enemy.',
    activate:[['optional-discard',2,[['choose-target',2,[apply('poison')]]]]]}
};
export const stanceTriggers = {
  AD01:[gain('strength')],AD02:[gain('block')],AD03:[track],AD04:[gain('strength')],AD05:[gain('block')],
  AD06:[hit(['sum',1,['half-up','mana']])], AD07:[hit(['sum',1,['half-up','focus']])]
};
for(let i=1;i<=4;i++) {
  stanceTriggers['ADa'+i]=[hit(mod(i,'mana',4,i))];
  stanceTriggers['ADb'+i]=[...(i>1?[heal(i===2?1:mod(1,'focus',i===4?3:4,1))]:[]),draw(mod(1,'focus',i===4?3:4,1))];
}
