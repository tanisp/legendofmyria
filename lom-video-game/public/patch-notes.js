export function formatGameVersion(version) {
  const legacy=version.replace(/^1\.(\d+)$/, 'v$1');
  return historicalVersions.get(legacy)??legacy;
}

export function nextGameVersion(version) {
  const match=/^Beta v([1-9]\d*)$/.exec(version);
  if (!match) throw Error('Expected a numbered Beta version.');
  return `Beta v${BigInt(match[1])+1n}`;
}

export const patchTags = {
  feature:'New feature', bugfix:'Bugfix', visual:'Visual', balance:'Balance', rules:'Rules',
  ux:'Usability', multiplayer:'Multiplayer', stats:'Stats & History', accessibility:'Accessibility', tools:'Tools'
};

export const patchNotes = [
  {version:'Beta v706',tags:['visual'],notes:[
    'Victory lights the sword in gold as embers drift past. Defeat drains the warmth from the scene, leaving violet eyes in the ash.'
  ]},
  {version:'Beta v705',tags:['visual'],notes:[
    'Might of the Sea stays on the stack while it heals, draws and grants Power. Multiple copies resolve in sequence.'
  ]},
  {version:'Beta v704',tags:['bugfix'],notes:[
    'Might of the Sea now plays instead of being discarded when an effect discards your entire hand. Cards drawn this way stay in hand.'
  ]},
  {version:'Beta v703',tags:['bugfix'],notes:[
    'Refreshing Bracelet grants Energy without asking you to spend Mana on healing at full HP.'
  ]},
  {version:'Beta v702',tags:['visual','ux'],notes:[
    'Adventure setup loads hero portraits and starter cards ahead of selection.',
    'Combat, Rewards and Map titles now play while the next scene loads.',
    'Combat warms attack effects for cards in the party’s decks and prepares possible summons.',
    'Rewards prepares 24 Main Deck cards including the 12 dealt, 12 Relics and all six Virtues.'
  ]},
  {version:'Beta v701',tags:['bugfix','visual'],notes:[
    'Combat prepares one reusable surface for card attack effects before the first attack.',
    'Attack effects stay in front of defenders, including during finishing blows.',
    'Unused Energy without an activation effect turns sideways when the Hero Turn closes, so refresh abilities such as Warding Web can trigger next round.'
  ]},
  {version:'Beta v700',tags:['visual'],notes:[
    'Attacks use the effect of the card being played, even when another hero plays or copies it. Basic Strike and enemy attacks keep the red sword.',
    'Attacking heroes use a quick motion for attack values of 1–9 and step in at 10 or more.',
    'The Campfire glows green and shows a reminder below its map control when the party is at half health or lower and can still rest.',
    'Alter, Hone, Discover, and Add prepare their new artwork before it animates. New combats prepare the visible battlefield and opening cards before revealing them.'
  ]},
  {version:'Beta v699',tags:['ux','bugfix'],notes:[
    'Victory and Defeat music is louder with gentle peak compression, and continues uninterrupted while viewing the result’s Run Recap.',
    'Victory and Defeat screens include Sound options at the top right.'
  ]},
  {version:'Beta v698',tags:['ux','bugfix'],notes:[
    'Checkpoint-only saves no longer show a success banner. Finished recaps badge incomplete replays and keep existing recordings when resaved.'
  ]},
  {version:'Beta v697',tags:['bugfix','visual'],notes:[
    'Multi-hit attacks show cumulative negative HP on defeated targets and use normal spacing between strikes.'
  ]},
  {version:'Beta v696',tags:['ux','bugfix'],notes:[
    'Offline adventures keep the five most recent Undo actions and phase snapshots, including when resuming an older save.',
    'When browser storage is tight, Continue can save just the current adventure progress. The game says whether progress was saved.'
  ]},
  {version:'Beta v695',tags:['bugfix','visual'],notes:[
    'Mobile hand-card glows outline all four edges of the card.',
    'Lethal cards finish every strike and follow-up effect before combat ends. A defeated Moving Glacier cannot summon.'
  ]},
  {version:'Beta v694',tags:['visual'],notes:[
    'The total damage badge appears on attacks with three or more hits.'
  ]},
  {version:'Beta v693',tags:['visual'],notes:[
    'Multi-hit attacks show their total damage above the final target. Each hit after the second shortens the gap by 7%.'
  ]},
  {version:'Beta v692',tags:['ux'],notes:[
    'Energy cards with two activation options label their effect button Activate.'
  ]},
  {version:'Beta v691',tags:['visual'],notes:[
    'Two-hit attacks use normal spacing. Each hit beyond the second reduces the gap by 10%.'
  ]},
  {version:'Beta v690',tags:['visual','ux'],notes:[
    'Multi-hit attacks reduce the gap by 10% per additional hit and show one total damage badge after the final impact.'
  ]},
  {version:'Beta v689',tags:['visual','ux'],notes:[
    'Multi-hit attacks start each successive hit closer together and show a running damage total above the battlefield.'
  ]},
  {version:'Beta v688',tags:['feature','visual'],notes:[
    'Energy cards with activation effects have a separate action that spends the card to add one Energy.',
    'Normal sword size grows by 2.5% per point of attack value after the first. Enhance Immersion grows it by 15%.'
  ]},
  {version:'Beta v687',tags:['ux'],notes:[
    'Deck shuffles play the Soft Fan paper sound.'
  ]},
  {version:'Beta v686',tags:['ux'],notes:[
    'The game warms nearby combat and reward art ahead of transitions and loads the rest of the run’s card, Relic, enemy, and battlefield art in the background.'
  ]},
  {version:'Beta v685',tags:['ux'],notes:[
    'The hover sound is 3 dB louder.'
  ]},
  {version:'Beta v684',tags:['ux'],notes:[
    'Enemies have different death sounds for each attack tier, Ability damage, Bleed, and Poison.',
    'Combat separators stay in place through cleanup and the Enemy Turn, then adjust at the start of the next Hero Turn.'
  ]},
  {version:'Beta v683',tags:['ux'],notes:[
    'Restoring HP plays the Warm Chime sound in combat and at the campfire.'
  ]},
  {version:'Beta v682',tags:['ux'],notes:[
    'The hover sound is 3 dB louder.'
  ]},
  {version:'Beta v681',tags:['ux'],notes:[
    'The hover sound plays 50% louder.'
  ]},
  {version:'Beta v680',tags:['ux'],notes:[
    'The soft hover tap has a little more brightness.',
    'Attacks that connect for zero damage give the target a small shake and play a softer impact sound.',
    'Victory and defeat have new music.'
  ]},
  {version:'Beta v679',tags:['ux','multiplayer'],notes:[
    'The soft hover sound plays on cards, enemies, and buttons across the game.',
    'The map card plays the card movement sound as it slides into place during setup.',
    'The multiplayer Unready button turns gray once your hero is ready and remains available to cancel readiness.'
  ]},
  {version:'Beta v678',tags:['stats','ux'],notes:[
    'Combat recaps group damage dealt and mitigated for enemies first, followed by locations.'
  ]},
  {version:'Beta v677',tags:['ux'],notes:[
    'Difficulty modifiers are listed in the order Heroic, Corrupted, Legendary, and Devoted.'
  ]},
  {version:'Beta v676',tags:['rules','balance'],notes:[
    'Starting ability decks use four Strikes and both Tier II Core cards at every player count.',
    'Devoted (DEV) is a difficulty modifier that starts the hero with Tier I Core cards.'
  ]},
  {version:'Beta v675',tags:['visual','bugfix'],notes:[
    'Mobile hand-card glows follow the card artwork, including while the hand scrolls.'
  ]},
  {version:'Beta v674',tags:['stats'],notes:[
    'Combat recaps show Enemy Damage Mitigated and Location Damage Mitigated alongside damage dealt to each target type.'
  ]},
  {version:'Beta v673',tags:['stats'],notes:[
    'Run recaps show damage to enemies and damage to locations beneath each combat title.'
  ]},
  {version:'Beta v672',tags:['bugfix','stats'],notes:[
    'Card and Heroic Energy effects triggered during RED now count toward combat and recap stats, including Tidecaller’s Ease damage and kills.',
    'Routine RED draws and Energy refreshes still stay out of the action totals. Restored replay-verified Tidecaller’s Ease credit in all four fights of the affected recap.'
  ]},
  {version:'Beta v671',tags:['stats','ux'],notes:[
    'Card and Energy highlights in multi-hero run recaps show which heroes had the highlighted card. Hit records identify the hero who landed the hit when recorded.',
    'Highlights skip metrics with no recorded value or a value of zero.'
  ]},
  {version:'Beta v670',tags:['balance','rules','visual'],notes:[
    'Moving Glacier starts at 60 HP with 1 Ward. Moving Glacier+ starts at 80 HP with 2 Ward.',
    'Glacier Pieces once again have 5 grey HP and immunity to Bleed and Poison. They can remain when you win.',
    'Updated all three cards and their board trays from the new Glacier Pack.'
  ]},
  {version:'Beta v669',tags:['balance','visual'],notes:[
    'Moving Glacier+ starts at 70 HP and uses the revised 70 HP card and tray.'
  ]},
  {version:'Beta v668',tags:['balance','rules','visual'],notes:[
    'Moving Glacier starts at 50 HP and Moving Glacier+ at 60 HP. Both lose 5 HP before counting how many Glacier Pieces to summon.',
    'Glacier Pieces have regular HP and can take Bleed and Poison damage. Defeat them to clear the combat.',
    'Updated the board trays and standalone art for both Glacier faces and Glacier Piece.'
  ]},
  {version:'Beta v667',tags:['rules','ux'],notes:[
    'Target an enemy as you play Lethal Venom.',
    'Lethal Dose, Conceal I and Inner Power I also select their target as you play them when their Mark effect can resolve.'
  ]},
  {version:'Beta v666',tags:['rules','bugfix'],notes:[
    'Lethal Dose requires a target with Mark in range and spends that Mark to apply Poison. If there is no Mark to spend, it plays without targeting.',
    'Lethal Venom requires a Poison target whenever one is available. Deferred targeting asks for confirmation even with one eligible target.'
  ]},
  {version:'Beta v665',tags:['ux','rules'],notes:[
    'Creeping Darkness chooses its target before choosing Blind or copying adjacent tokens.',
    'Conceal I and Inner Power I ask for a target only when their Mark effect is ready. Lethal Venom and Lethal Dose can be played without an eligible Poison target.',
    'The hero DMG meter keeps counting visible intentions until the corresponding attacks land.'
  ]},
  {version:'Beta v664',tags:['visual','bugfix'],notes:[
    'Enemy HP turns red when the displayed HP and tokens show that Bleed or Poison will defeat the enemy at the start of its turn.'
  ]},
  {version:'Beta v663',tags:['ux'],notes:[
    'Bosses land with a deep thud on entering combat and after transforming.'
  ]},
  {version:'Beta v662',tags:['ux'],notes:[
    'Auto Ready can end a turn when all remaining hand cards are unplayable and no other actions remain.'
  ]},
  {version:'Beta v661',tags:['multiplayer','ux'],notes:[
    'Any player can use the party’s campfire in multiplayer.',
    'Auto Ready ends your turn with an empty hand if only plain Energy activations remain.'
  ]},
  {version:'Beta v660',tags:['ux'],notes:[
    'Meditate and other card effects that refresh Energy now activate ready Energy without activation effects before the refresh.',
    'Multiplayer map votes count only revealed, reachable hexes. Clicks follow the shape of each hex.',
    'The exclamation ping plays at twice the normal ping volume and flashes the battlefield green.',
    'Death’s Breath previews a damage range when Nerves of Steel can be played instead of lost.',
    'Battlefield Hover Growth is now off by default. Enable it in Settings under Previews.'
  ]},
  {version:'Beta v659',tags:['ux'],notes:[
    'Limit Test automatically activates ready Energy with no activation effects before refreshing Energy.'
  ]},
  {version:'Beta v658',tags:['visual','bugfix'],notes:[
    'The red lethal-damage warning stays visible when the same hero has a choice to make.'
  ]},
  {version:'Beta v657',tags:['multiplayer','ux','bugfix'],notes:[
    'Choice popups and the choosing hero glow blue. The multiplayer stack glows when it is waiting for your choice.',
    'Multiplayer stack cards are 25% smaller, with the hero’s name underneath. The stack widens as cards are added.',
    'Nerves of Steel can be played instead when lost from hand, including with Death’s Breath.',
    'Auto Ready ends your turn when you have no Energy or legal actions left. It is on by default in multiplayer.',
    'Hero trays glow red when incoming attacks could be lethal.',
    'Virtues always show their help boxes on hover.'
  ]},
  {version:'Beta v656',tags:['multiplayer','ux'],notes:[
    'Hero tabs follow the heroes’ left-to-right positions on the battlefield.',
    'Map vote badges stay visible on enlarged route hexes.'
  ]},
  {version:'Beta v655',tags:['multiplayer','ux'],notes:[
    'When an exhausted hero takes damage online, everyone chooses their Energy loss at once. The cards are lost together before the next attack.'
  ]},
  {version:'Beta v654',tags:['multiplayer','ux'],notes:[
    'Start loading opening combat artwork in the background while the party sets up.',
    'Play the ping sound for everyone when a teammate pings, including while actions are being submitted.',
    'Play the hover sound on multiplayer hero tabs.',
    'Show player names in transparent labels above multiplayer hero trays.'
  ]},
  {version:'Beta v653',tags:['multiplayer','ux'],notes:[
    'Hero names sit above their trays in online combat and fade out while another tray overlay is visible.'
  ]},
  {version:'Beta v652',tags:['multiplayer','ux'],notes:[
    'Hero tabs show player names during online adventures. Hover over a hero tray to see who is playing it.'
  ]},
  {version:'Beta v651',tags:['multiplayer','feature','bugfix'],notes:[
    'Vote for different routes in online games. Once everyone votes, a weighted roll chooses the destination and shows the odds.',
    'Keep live updates connected for the host and clear pending room polls when starting over after abandoning.'
  ]},
  {version:'Beta v650',tags:['ux','multiplayer'],notes:[
    'Hover over cards and menus to hear a soft tap. Pings and Ready reminders have a short chime.'
  ]},
  {version:'Beta v649',tags:['multiplayer','bugfix'],notes:[
    'The soundtrack also plays in games hosted by LOM Server.'
  ]},
  {version:'Beta v648',tags:['multiplayer','bugfix'],notes:[
    'Copy Invite Link now uses the public HTTPS address when hosting from the PC.'
  ]},
  {version:'Beta v647',tags:['multiplayer','ux'],notes:[
    'Join an invite with a name. On the host computer, start a multiplayer adventure with a name and local Creator access.'
  ]},
  {version:'Beta v646',tags:['feature','multiplayer','stats'],notes:[
    'Link your local LOM Server to your website account. Finished adventures now sync to Stats & History, including saved recaps from earlier runs.'
  ]},
  {version:'Beta v645',tags:['balance','rules'],notes:[
    'Lightbringer’s Zeal and Zeal+ heal every hero tied for lowest HP at the start of the Hero Turn. Exhausted heroes are excluded.',
    'Half-Marked Staff now applies Mark when activated and adds 1 Energy. Refreshing it no longer applies Mark.',
    'Shark Bite and Ray of Light now grant +3 attack at tier III and +4 at tier IV when you pay their bonus cost.'
  ]},
  {version:'Beta v644',tags:['visual'],notes:[
    'Standard difficulty is now called Normal. Its rules are unchanged.',
    'Energy cards stay below the divider as the first In-Play card arrives.',
    'Cards wait for activation to finish before sliding into place. Only the active row rearranges, leaving your hand and the other row still.'
  ]},
  {version:'Beta v643',tags:['visual'],notes:[
    'Ready cards stay on top of spent cards in both rows.',
    'Energy and In-Play cards slide aside during activation. The row and hand dividers stay visible.'
  ]},
  {version:'Beta v642',tags:['visual'],notes:[
    'The Curse sound plays when the card lands.',
    'Desktop hands overlap before cards shrink. Remaining cards slide into place after a play.',
    'Empty space in Energy and In-Play keeps the normal cursor. Click it to resize locked rows.'
  ]},
  {version:'Beta v641',tags:['ux'],notes:[
    'Menus, tabs and settings use a softer click. Ready, End Turn and confirmed choices keep the full Confirm sound.'
  ]},
  {version:'Beta v640',tags:['visual'],notes:[
    'Click empty space in a locked row to expand it to 60%. Click again to reset or click the other row to switch.',
    'Restored combat and map sounds, including the buff cue when Defend grants Tough or any positive token is gained.',
    'Crowded hands can use up to 80% of the tray. Spent cards stack down to their names first, leaving room for the outer cards to tilt and move.',
    'Pings use the sender’s hero color and show their player name underneath online. Pings grow with hovered cards and stay visible above them.'
  ]},
  {version:'Beta v639',tags:['visual'],notes:[
    'In-Play and Energy stay locked by default. Turn on Resize In-Play and Energy on Hover in Settings to expand a row on hover.',
    'Removed the In-Play and Energy headings to give the cards more height.',
    'Your hand keeps its usual space until In-Play or Energy needs more room. The divider moves just enough to fit the cards.'
  ]},
  {version:'Beta v638',tags:['visual'],notes:[
    'Lock In-Play and Energy in Settings to keep row heights steady on hover. When one row is fully spent, the other still gets more room.'
  ]},
  {version:'Beta v637',tags:['visual'],notes:[
    'Energy and In-Play use the same hover movement as your hand. Ready and spent cards move separately and stay straight.',
    'Cards spread out when there is room, including small hands and sideways stacks.'
  ]},
  {version:'Beta v636',tags:['visual'],notes:[
    'Music plays only on desktop. Mobile keeps sound effects.',
    'The desktop divider moves left as your hand shrinks, stopping at the pile buttons.',
    'Crowded Energy and In-Play rows keep overlapping beside spent stacks. Hovering an overlapping card moves its two nearest neighbors aside, including sideways cards.'
  ]},
  {version:'Beta v635',tags:['visual'],notes:[
    'Hovered Energy and In-Play cards grow with their row, even when you hold the pointer still.'
  ]},
  {version:'Beta v634',tags:['visual','ux'],notes:[
    'Desktop combat stacks In-Play above Energy. Hover a row for 60% of the space. A fully spent row makes room for the other one.',
    'End Turn moves to the left of the pile buttons. Spent cards enlarge immediately.',
    'Retired Focus Play, Max Card View, Hide Spent, pile placement, Energy order and hover effect preview settings.'
  ]},
  {version:'Beta v633',tags:['ux'],notes:[
    'Heroic Energy upgrades play Buff. Downgrades play Debuff as the card flips, then Mana Surge as the Energy appears.'
  ]},
  {version:'Beta v632',tags:['visual'],notes:[
    'On desktop, the nearest hand card on each side moves aside by 10% and the next by 5%.'
  ]},
  {version:'Beta v631',tags:['visual'],notes:[
    'Only the two cards directly beside a hovered hand card move aside, each by 15% of its width.'
  ]},
  {version:'Beta v630', tags:['visual','ux'], notes:[
    'Hovered cards keep their glow. Nearby cards fan out gently and return to their usual stacking order as soon as you move on.',
    'The map landing sound starts on the Start hex.',
    'Debug opens with Hand selected whenever the hero has a hand.',
    'Account, Mods and sound controls stay available in Stats & History, Glossary and adventure menus.'
  ]},
  {version:'Beta v629', tags:['visual'], notes:[
    'Crowded desktop hands overlap like a fan. Cards glide back into their moving slots as you browse the hand.'
  ]},
  {version:'Beta v628', tags:['visual'], notes:[
    'Desktop hands fan out in a gentle curve. Hover a card to lift it upright as its neighbors ease aside.'
  ]},
  {version:'Beta v627', tags:['visual'], notes:[
    'Makeshift Barricade braces the top corners of protected enemies, even when a large enemy spans two ranks. The timber flashes on a blocked hit and breaks away with the location.',
    'Playable, discounted, warning and ready cards have subtle animated glows. Reduce Animations keeps the glows still.'
  ]},
  {version:'Beta v626', tags:['feature','ux'], notes:[
    'Fortress sounds on a full block and Crosswind on a dodge. Stone Seal marks each map hex landing and reveal.',
    'Victory loops Momento and defeat loops No. The Zenith still rotates through all three combat tracks.'
  ]},
  {version:'Beta v625', tags:['ux'], notes:[
    'Play a card from your hand to hear its sound once. Copies, triggered effects and cards moving onto the stack stay quiet.'
  ]},
  {version:'Beta v624', tags:['ux'], notes:[
    'Choosing a reward pair plays Confirm and deselecting it plays Cancel, including when dragging.',
    'Refine plays Debuff. Other Virtues play Buff. Performing a Virtue no longer adds a confirmation click.',
    'Choosing a starting rank plays the movement sound.'
  ]},
  {version:'Beta v623', tags:['feature','ux'], notes:[
    'Acts I–III rotate through So So, God Damn and Drive-Thru. The Zenith cycles through No, Momento and Frank Gallagher.',
    'Music plays at one-third of its previous level. Switching away silences the game until you return.',
    'Performing a Virtue plays the buff sound. Intentions use the pile sound when dealt and when they miss an empty rank in one- or two-hero runs.'
  ]},
  {version:'Beta v622', tags:['ux','tools'], notes:[
    'Open sound options from the speaker in the top right of the main menu. Volume and mute are shared with Settings.',
    'All players can undo actions offline. Debug tools are available only in offline Sandbox runs.',
    'Spent cards enlarge immediately by default. Enable Delay Spent Card Hover for a short pause. Close Settings with the × button.'
  ]},
  {version:'Beta v621', tags:['feature','accessibility'], notes:[
    'The website now plays looping music for the menu, map and rewards, combat, and the Zenith. Music fades when the track changes.',
    'Cards, Energy, movement, status effects and attacks now have sound effects. Hits grow deeper at 10 and 30 damage.',
    'Adjust Master Volume, SFX and Music at the top of Settings. Mute All preserves your levels.'
  ]},
  {version:'Beta v620', tags:['multiplayer','tools'], notes:[
    'Online adventures now use LOM Server. Start a server on Windows or Mac, then share the invite or join a listed table.',
    'The website keeps game accounts and run history separate from local multiplayer saves.'
  ]},
  {version:'Beta v619', tags:['multiplayer','feature'], notes:[
    'Join Adventure now shows listed tables from the configured LOM Server. Joining opens a direct connection to the host.',
    'On Mac, run Enable Website Hosting.command once to launch LOM Server from Start Online Adventure.'
  ]},
  {version:'Beta v618', tags:['multiplayer','tools'], notes:[
    'LOM Server batches simultaneous moves and sends each player only the changes to their view.',
    'The host saves each room separately. Reconnecting restores your seat and the latest saved state.',
    'Hosted adventures keep replays and recaps. Adventure Log, Undo and Debug remain available in offline play only.',
    'Compatible LOM Server updates can install during an adventure. Keep the host running as players reconnect.'
  ]},
  {version:'Beta v617', tags:['ux','bugfix'], notes:[
    'Enemies facing lethal Bleed or Poison show red HP and drop out of incoming damage forecasts.',
    'Once ready, press Proceed again or tap ! to flash waiting heroes and their Ready buttons green.',
    'Multiplayer summons stay hidden until their entrance animation.'
  ]},
  {version:'Beta v616', tags:['ux','bugfix'], notes:[
    'Ready heroes show a green outline and a READY badge above their battlefield tray.',
    'Multiplayer shows Combat before Hero Turn 1 and lets queued animations finish when updates arrive.'
  ]},
  {version:'Beta v615', tags:['ux'], notes:[
    'Removed the Hero Aspects button from the combat toolbar.'
  ]},
  {version:'Beta v614', tags:['visual'], notes:[
    'Destroyed locations use the same damage-based effects as enemies, including the red explosion on attacks dealing 50 or more.'
  ]},
  {version:'Beta v613', tags:['visual','bugfix'], notes:[
    'Enemies now stay fully visible until their death effect begins. Removed the old fade and shrink before the effect.'
  ]},
  {version:'Beta v612', tags:['visual'], notes:[
    'Enemies shatter under attacks, collapse inward from ability or true damage, drain away from Bleed, and dissolve from Poison.',
    'Death effects grow stronger at 10 and 30 damage. Attacks dealing 50 or more explode the card into red-hot fragments.'
  ]},
  {version:'Beta v611', tags:['bugfix','rules'], notes:[
    'Pathfinder’s Venom, Snare, and Spike traps hit a large enemy once when either half occupies the trapped rank.'
  ]},
  {version:'Beta v610', tags:['stats'], notes:[
    'Ability and Energy cards show their recorded enemy defeats in run recaps and Stats.'
  ]},
  {version:'Beta v609', tags:['stats','bugfix'], notes:[
    'Death Touch credits the HP it removes on a kill as Ability damage.'
  ]},
  {version:'Beta v608', tags:['stats','visual'], notes:[
    'Ability and Energy card owner tags use each hero’s color in run recaps.'
  ]},
  {version:'Beta v607', tags:['stats','bugfix'], notes:[
    'Run recaps count cards discarded from hand at cleanup as Unplayed.',
    'Playing a Curse or a Loss card does not add a loss action for the played card itself. Curse cards have no Control stats.',
    'Card Types uses Offense, Defense, and Control labels for totals and rates.'
  ]},
  {version:'Beta v606', tags:['visual','ux'], notes:[
    'Bosses descend into the spotlight, pause, and slam straight onto the battlefield in one motion.',
    'Left and Right arrow keys browse spotlight items whenever navigation is available.'
  ]},
  {version:'Beta v605', tags:['visual','ux'], notes:[
    'Healing badges show the full heal when HP reaches its cap.',
    'Battlefield spotlight arrows skip Intentions. Glossary spotlight arrows browse all results on the current page.'
  ]},
  {version:'Beta v604', tags:['visual'], notes:[
    'Bosses get a spotlight before they slam onto the battlefield.'
  ]},
  {version:'Beta v603', tags:['ux'], notes:[
    'Play opens directly at lom.tanisperez.com. Existing game and invite links still work.'
  ]},
  {version:'Beta v602', tags:['multiplayer'], notes:[
    'Play now opens the game at lom.tanisperez.com. Multiplayer actions and updates use the same address as the game.',
    'Sign in from the game or Studio. The Legend of Myria landing page links to each separately.'
  ]},
  {version:'Beta v601', tags:['multiplayer'], notes:[
    'Live multiplayer pushes confirmed room state straight to teammates, without waiting for a second request.'
  ]},
  {version:'Beta v600', tags:['multiplayer','ux'], notes:[
    'Online choices, hands, and available Energy update as soon as a move is confirmed, while combat animations continue.',
    'The server pushes teammate updates as soon as a room changes. Polling still works during reconnects.'
  ]},
  {version:'Beta v599', tags:['multiplayer'], notes:[
    'Online cards resolve as soon as the stack is clear. Cards still queue in order when another effect is waiting for a choice.'
  ]},
  {version:'Beta v598', tags:['multiplayer'], notes:[
    'Online moves save small, durable updates between full room snapshots to shorten the wait after each move.'
  ]},
  {version:'Beta v597', tags:['multiplayer','ux','bugfix'], notes:[
    'Consecutive attacks preview every eligible target and let you choose between legal groups, including groups with Locations.',
    'Adjacent follow-up attacks keep the neighbors of the enemy you hit when defeating it shifts the board.',
    'Online actions save the room, replay, and action receipt together and keep older undo checkpoints in the database.'
  ]},
  {version:'Beta v596', tags:['multiplayer','ux'], notes:[
    'Separated shared cursor updates from gameplay so they no longer hold the room lock.',
    'Reduced multiplayer database requests and halved the combat stack delay to 300 ms.'
  ]},
  {version:'Beta v595', tags:['bugfix'], notes:[
    'Skull Scavenger now offers to spend 1 Power to draw 2 cards when an enemy dies during the Hero Turn.'
  ]},
  {version:'Beta v594', tags:['multiplayer','bugfix'], notes:[
    'Outdated multiplayer card choices close automatically. Unplayed cards return to hand with their Energy available.'
  ]},
  {version:'Beta v593', tags:['bugfix'], notes:[
    'Skull Scavenger has no range and can be played without targeting an enemy.',
    'Ancient Sigil spends one Power total to apply Weak on every successful hit.'
  ]},
  {version:'Beta v592', tags:['multiplayer','bugfix'], notes:[
    'Fixed the Rulebook link in the main menu.',
    'Lobby hosts can kick players before the adventure begins.'
  ]},
  {version:'Beta v591', tags:['multiplayer','bugfix'], notes:[
    'Invite links let players sign in before joining, and guests can sign in to rejoin during Hero Select.'
  ]},
  {version:'Beta v590', tags:['multiplayer','ux'], notes:[
    'Start Adventure → Online asks hosts to close the lobby when they already have an active run.'
  ]},
  {version:'Beta v589', tags:['multiplayer','ux'], notes:[
    'Hosts can close an open lobby from Start Adventure → Online without entering Hero Select.'
  ]},
  {version:'Beta v588', tags:['visual'], notes:[
    'Hero Select aligns the portrait and difficulty rules at the top of the profile panel.'
  ]},
  {version:'Beta v587', tags:['tools','visual'], notes:[
    'Numbered enemy art packs inside a mod load when that mod is enabled.'
  ]},
  {version:'Beta v586', tags:['visual','tools'], notes:[
    'Enemies can spawn with numbered alternate art from enabled mod packs or numbered files alongside the main image.'
  ]},
  {version:'Beta v585', tags:['multiplayer','ux'], notes:[
    'Continue Online capitalizes the host’s table name.'
  ]},
  {version:'Beta v584', tags:['multiplayer','ux'], notes:[
    'Continue Online shows the host’s table, hero count, your difficulty, and the current phase.',
    'Press P over a hero, card, or board piece to ping it immediately with a larger pulse and a lingering crosshair.',
    'Settings lists keybind names and shortcuts in more compact rows.'
  ]},
  {version:'Beta v583', tags:['multiplayer','ux'], notes:[
    'Combat choices stay open during other actions and animations while the choice is still valid.',
    'Teammate cursors follow the board and hand across screen shapes. A black outline and subtler names keep them readable.',
    'Ping defaults to P and Player Reference defaults to R.',
    'Players can ping board pieces while viewing a teammate. Pings pulse blue and highlight the piece for three seconds.',
    'Disconnected players show DC on their hero tabs.',
    'Creators can toggle Hero Aspects above the combat trays from the toolbar or with O.',
    'Local mods keep working when an individual replacement is missing or invalid.'
  ]},
  {version:'Beta v582', tags:['multiplayer'], notes:[
    'Online play signs in with a separate Legend of Myria game account.'
  ]},
  {version:'Beta v581', tags:['multiplayer'], notes:[
    'Open lobbies are visible in Join Adventure and guests can join without an account.'
  ]},
  {version:'Beta v580', tags:['multiplayer','tools'], notes:[
    'LOM Server hosts a browser-based multiplayer game on your device and creates an HTTPS invite address for Internet play.',
    'Join a LOM Server accepts an address or invite link from the host.'
  ]},
  {version:'Beta v579', tags:['multiplayer','bugfix','tools'], notes:[
    'Online actions acknowledge each command and safely ignore duplicate retries.',
    'Shared hover and auto-activation preferences use the supported multiplayer routes.',
    'Multiplayer Diagnostics shows connection status and room updates.'
  ]},
  {version:'Beta v578', tags:['multiplayer'], notes:[
    'The lobby shows its room code beside Copy Invite Link.'
  ]},
  {version:'Beta v577', tags:['stats'], notes:[
    'Damage dealt and mitigated per circular token now use the number of tokens used.'
  ]},
  {version:'Beta v576', tags:['multiplayer'], notes:[
    'Join Adventure lists open lobbies from hosts who choose Listed. Invite Only remains the default.'
  ]},
  {version:'Beta v575', tags:['ux'], notes:[
    'Game account password changes and resets accept 4–128 characters, matching account creation.'
  ]},
  {version:'Beta v574', tags:['stats'], notes:[
    'Defense shows negative tokens and Curses negated by Ward, Stealth and Blind.'
  ]},
  {version:'Beta v573', tags:['visual'], notes:[
    'The solo hero tab no longer has a yellow selection outline.'
  ]},
  {version:'Beta v572', tags:['ux'], notes:[
    'Activate All Energy defaults to B, and Proceed defaults to Enter or E.',
    'The Cycle Heroes shortcut also selects the next available hero in Hero Select.',
    'Press Enter to pick a random hero when none is selected.'
  ]},
  {version:'Beta v571', tags:['ux'], notes:[
    'Cycle Heroes defaults to X and Zoom defaults to C.',
    'Activate All Energy defaults to E. Proceed uses Enter by default.',
    'Removed the Play Focused Card shortcut.'
  ]},
  {version:'Beta v570', tags:['bugfix','stats'], notes:[
    'Card Types totals, per-round stats, and per-Energy stats display in separate rows without overlap.'
  ]},
  {version:'Beta v569', tags:['stats'], notes:[
    'Solo run recaps hide the Most Damage Taken highlight.'
  ]},
  {version:'Beta v568', tags:['bugfix','visual'], notes:[
    'Bosses visibly shake from damage taken before flipping, including Bleed and Poison on their turn.'
  ]},
  {version:'Beta v567', tags:['ux','stats'], notes:[
    'Hero Stats is a Creator setting, off by default. Press O during a run to toggle it.',
    'Toggle All Mods now defaults to U.'
  ]},
  {version:'Beta v566', tags:['feature','stats'], notes:[
    'Hover or spotlight a hero to see their live Offense, Defense, and Control totals and per-energy rates.'
  ]},
  {version:'Beta v565', tags:['ux','multiplayer'], notes:[
    'The Undo notice shows the player’s account display name followed by the Undo icon.'
  ]},
  {version:'Beta v564', tags:['ux','multiplayer','visual'], notes:[
    'Undo shows a fading notice at the top right for everyone in the run.',
    'Stealth and Blind roll results start 100 ms earlier and fade in over 50 ms.'
  ]},
  {version:'Beta v563', tags:['visual'], notes:[
    'Stealth and Blind roll results appear another 100 ms later and fade out at the end of their display time.'
  ]},
  {version:'Beta v562', tags:['visual'], notes:[
    'Stealth and Blind hit, miss, and crit results appear 200 ms later and stay visible for the same amount of time.'
  ]},
  {version:'Beta v561', tags:['visual'], notes:[
    'Enhance Immersion adds 2% shake duration for each point of damage after the first, on top of its 1.5× timing.',
    'Boss entrances and flips shake at 5× strength with Enhance Immersion.',
    'In normal mode, damage of 20 or more shakes the screen.'
  ]},
  {version:'Beta v560', tags:['visual'], notes:[
    'Enhance Immersion increases shake growth from 10% to 50% of the base per damage after the first.'
  ]},
  {version:'Beta v559', tags:['feature','ux'], notes:[
    'Creator accounts keep full Debug and Undo access and can press O to enable or disable all local mods.',
    'Developer accounts use Debug and Undo in Sandbox runs. Mods are available to Creator accounts.',
    'Desktop maps can zoom to 1.25× and 1.5×.'
  ]},
  {version:'Beta v558', tags:['visual','stats'], notes:[
    'With Enhance Immersion, damage numbers from every source and combat shakes last 1.5 times as long.',
    'Solo Run Recaps keep their other Highlights and hide the Damage Leader, The Tank, and CC King party trophies.'
  ]},
  {version:'Beta v557', tags:['visual'], notes:[
    'Enhance Immersion boosts damage numbers for every damage source. Damage of 5 or more shakes the board and damage of 10 or more also shakes the screen.'
  ]},
  {version:'Beta v556', tags:['stats','ux'], notes:[
    'Stats hides zero and unrecorded values, and stacks wide tables and region locations on mobile.',
    'Region comparisons show average damage taken by act. Region Selection lists picked regions across the top.',
    'Virtues show pick rates by act and win rates for runs that picked them zero, two or more, and three or more times.',
    'Blind and Stealth track Curses and negative tokens avoided. Token stats show damage and mitigation per token.',
    'Card Types groups damage, mitigation, and control into totals, per-round rates, and per-Energy rates.',
    'Mobile Glossary displays four standard cards per row.',
    'Stats and History can filter by All Results, Wins, or Losses.',
    'Continue Offline uses wide hero art for solo runs when it is available.',
    'With Enhance Immersion, combat shakes are five times as strong and last twice as long.'
  ]},
  {version:'Beta v555', tags:['ux'], notes:[
    'The Back button sits at the top left of Stats, History, the Glossary, and Run Recaps and scrolls away with the page.'
  ]},
  {version:'Beta v554', tags:['ux'], notes:[
    'Hide Spent and Focus Play keep activated Heroic Energy in the scrollable spent stack.',
    'Adrenaline Rush spells out Gain Move, Draw 3, and Lose 1 on its Replay option.',
    'Boss cards and their trays land together, even when the combat board redraws during the entrance.',
    'Enemy cards keep their token and damage reactions when the combat board redraws or the hover preview changes.'
  ]},
  {version:'Beta v553', tags:['ux'], notes:[
    'Nerves of Steel glows gold when you can choose to lose it from your hand.'
  ]},
  {version:'Beta v552', tags:['bugfix','ux'], notes:[
    'Auto-activating Energy no longer flies to the hero when its card slot is hidden.',
    'Focus Play and Hide Spent give glowing spent Energy room for actions such as Downgrade.',
    'Enhance Immersion doubles damage-number growth and leaves combat endings at standard size.',
    'Bosses land after the rest of the lineup, shaking the board just like a boss flip.'
  ]},
  {version:'Beta v551', tags:['ux'], notes:[
    'Patch Notes now summarizes Beta v501–v550 as The Myria Compendium.'
  ]},
  {version:'Beta v550', tags:['ux'], notes:[
    'Shortened Settings, Preview, and Keybind descriptions.',
    'Enhance Immersion triples how much swords grow with attack value and keeps their base size.'
  ]},
  {version:'Beta v549', tags:['feature','visual'], notes:[
    'Enable Enhance Immersion for larger swords and combat finales, board shake on 5-damage attacks, and screen shake on 10-damage attacks and enemy flips.'
  ]},
  {version:'Beta v548', tags:['visual'], notes:[
    'Most desktop spotlights can grow to 650 px tall, with hero mats capped at 750 px and compact components capped at 500 px.'
  ]},
  {version:'Beta v547', tags:['ux'], notes:[
    'Removed the Upgrades button from Hero Select.'
  ]},
  {version:'Beta v546', tags:['ux'], notes:[
    'Stats and Glossary navigation sticks to the top edge beside the floating Back button.'
  ]},
  {version:'Beta v545', tags:['visual'], notes:[
    'Glossary asset rows and section headings are centered.'
  ]},
  {version:'Beta v544', tags:['ux'], notes:[
    'Stats, History, Run Recaps, and the Glossary share floating Back and scroll-to-top controls.',
    'Desktop Hero Select crops the large portrait as needed to fit the setup controls in view.',
    'Hero Select prepares preview art on hover and skips redraws when clicking the selected hero.',
    'Standard and Legendary descriptions start with the Energy cards played on the first turn.',
    'Hero Select uses the Stats & History background before selection and as a fallback.',
    'Glossary assets are left-aligned again.'
  ]},
  {version:'Beta v543', tags:['visual','ux'], notes:[
    'Glossary artwork is centered, with larger half-hexes and the revealed Zenith combat art.',
    'Token spotlights show their rules in a help box.'
  ]},
  {version:'Beta v542', tags:['visual'], notes:[
    'Small and large enemy cards display at the same height in the Glossary.'
  ]},
  {version:'Beta v541', tags:['ux'], notes:[
    'Glossary category tabs stay at the top of the screen while you scroll.'
  ]},
  {version:'Beta v540', tags:['visual','bugfix'], notes:[
    'Glossary images reserve their space while loading so artwork near the viewport loads first.'
  ]},
  {version:'Beta v539', tags:['feature','visual'], notes:[
    'Open Glossary from the main menu to browse and search heroes, cards, enemies, encounters, and core components.'
  ]},
  {version:'Beta v538', tags:['stats','ux'], notes:[
    'Run History shows the full party side by side and lists participating accounts for online runs.'
  ]},
  {version:'Beta v537', tags:['stats','ux'], notes:[
    'Removed the Structured Events Tracking Only toggle from Stats and History.'
  ]},
  {version:'Beta v536', tags:['visual'], notes:[
    'The hero select tiles use wide art, and the large hero preview uses the base hero image.'
  ]},
  {version:'Beta v535', tags:['visual'], notes:[
    'The Mods shortcut in in-run Settings uses the same icon as the main menu.'
  ]},
  {version:'Beta v534', tags:['visual','stats'], notes:[
    'Hero thumbnails in Run History are square for solo and party runs.',
    'In-run Settings includes a Mods shortcut for Dev accounts and a red Abandon Run button.'
  ]},
  {version:'Beta v533', tags:['visual'], notes:[
    'The base game supports wide hero profiles and desktop backgrounds, and portrait mobile backgrounds. The existing hero images fill in until those variants ship.',
    'The hero selection tiles use the base hero images.'
  ]},
  {version:'Beta v532', tags:['visual','tools','bugfix'], notes:[
    'Hero art mods can use wide art in hero selection and desktop backgrounds, portrait art in mobile backgrounds, and the base hero image elsewhere.',
    'Missing hero art variants fall back to the base hero image.'
  ]},
  {version:'Beta v531', tags:['ux','tools'], notes:[
    'Enabled mods load before the initial game screen to prevent a flash of default art.',
    'The Mods button matches the account button. Browse the linked folder or reload it with the new icon.'
  ]},
  {version:'Beta v530', tags:['visual','bugfix'], notes:[
    'The main-menu subtitle now sits below the title image with both default and modded art.'
  ]},
  {version:'Beta v529', tags:['tools'], notes:[
    'Choose an individual mod folder directly and map replacement images from their original filenames.',
    'Mods can supply a rotating set of main-menu backgrounds.'
  ]},
  {version:'Beta v528', tags:['feature','tools'], notes:[
    'Dev accounts can choose a local Mods folder and toggle individual asset and text replacements.',
    'Mods carry their own name and thumbnail, and reload on page refresh when folder access is available.'
  ]},
  {version:'Beta v527', tags:['feature','stats'], notes:[
    'Import one or more run exports into History, with duplicate runs skipped.',
    'Export a single Run Recap or all filtered runs, including their replays when available.'
  ]},
  {version:'Beta v526', tags:['ux'], notes:[
    'The browser tab title is now Legend of Myria.'
  ]},
  {version:'Beta v525', tags:['ux'], notes:[
    'Recent Patches opens automatically when viewing Patch Notes.'
  ]},
  {version:'Beta v524', tags:['stats'], notes:[
    'Structured Events Tracking Only filters Stats and History to Beta v519 and newer. The version filter groups those builds separately.',
    'Mobile Stats and History preview only the filters that differ from their defaults.'
  ]},
  {version:'Beta v523', tags:['stats'], notes:[
    'Combat Aspects in Stats opens on Average, with Total as the second tab.',
    'Per Act is now a subsection of Combat Aspects.',
    'Region combats are grouped by act, with a compact table for recorded round averages.',
    'Combat curse totals use enemy curses. Location curses appear with their location.'
  ]},
  {version:'Beta v522', tags:['stats'], notes:[
    'Region Selection labels picked and passed-over regions and shows picks, joint offers, and pick rates.',
    'Region summaries, combats, and pairings use compact stat rows. Locations share one row with stats below each card.'
  ]},
  {version:'Beta v521', tags:['stats'], notes:[
    'The Regions Overview compares pick rates, win rates, damage, exhaustions, and head-to-head region picks.',
    'Region Pairings are grouped by act. Virtues by Phase moved under Virtues, and Campfire is ordered by act.',
    'Support, combat checks, and recorded action totals are now under More Detailed Actions.'
  ]},
  {version:'Beta v520', tags:['stats'], notes:[
    'Regions in Stats compare map picks, stays, win rates, and combat threat, with tabs for each region’s combats, locations, pairings, and enemies.'
  ]},
  {version:'Beta v519', tags:['stats'], notes:[
    'Future replays store structured gameplay events for stats backfills, including exact healing attempts, Energy left ready, and attack-check draws.'
  ]},
  {version:'Beta v518', tags:['stats'], notes:[
    'Per Act in Stats averages Offense, Defense, Control, rounds, HP, and other combat stats separately for all four acts.',
    'Abandoned runs appear in Stats & History only after at least one combat win.',
    'Heroes in Stats show runs, wins, and win rate for each Second Heroic Energy.',
    'Stats Highlights are grouped into Offense, Defense, and Control. Top Healing Card also shows unused healing.',
    'Stats cards show appearances, win rates, acquisitions, upgrades, and removals.',
    'Energy groups Heroics, Relics, and Basics and shows their card stats, including a single win rate.',
    'Blind and Stealth checks show the percentages of Hit, Miss, and Crit results drawn from the main deck.'
  ]},
  {version:'Beta v517', tags:['stats'], notes:[
    'Combats in Stats show win and defeat timing, enemy damage in both directions, token and curse pressure, exhaustions, and mitigation.',
    'Each combat shows average incoming damage and curses given for rounds 1 through 5 and the number of fights sampled.',
    'Locations show their own destruction rate, damage, and token and curse averages where applicable.',
    'Energy efficiency and partial averages use the fights that recorded the matching stats.'
  ]},
  {version:'Beta v516', tags:['stats'], notes:[
    'Older recaps include RED draws wherever saved replays establish which cards were drawn.',
    'Stats Overview shows Average Act Reached. A win counts as 5.'
  ]},
  {version:'Beta v515', tags:['stats','ux'], notes:[
    'Ability Cards and Energy entries in multiplayer Run Recap show which heroes had each card.'
  ]},
  {version:'Beta v514', tags:['stats','ux'], notes:[
    'Sort the Ability Cards and Tokens galleries by name or tracked stats in Run Recap and Stats & History.'
  ]},
  {version:'Beta v513', tags:['stats'], notes:[
    'Card Types shows draws, offensive and defensive tokens generated, and how much damage, mitigation, and Control each type produces per Energy spent.',
    'Each combat in Run Recap has a Control chart for the party or selected hero.'
  ]},
  {version:'Beta v512', tags:['stats','bugfix'], notes:[
    'Ability Cards counts draws during RED. The Actions section continues to count only actions outside RED and Cleanup.'
  ]},
  {version:'Beta v511', tags:['stats'], notes:[
    'Arcane Brilliance, Resourceful, and other replay effects get credit for the extra plays they create and what those plays do.'
  ]},
  {version:'Beta v510', tags:['bugfix','ux'], notes:[
    'Card choice markers stay visible when you switch Max Card View on or off.'
  ]},
  {version:'Beta v509', tags:['bugfix','visual'], notes:[
    'The Party Region Bonus appears once the act transition has finished and Rewards is visible.'
  ]},
  {version:'Beta v508', tags:['bugfix','visual'], notes:[
    'The card that activates to win combat clears before the next screen appears.'
  ]},
  {version:'Beta v507', tags:['visual','ux','bugfix'], notes:[
    'When an activation ends combat, the card turns sideways before the finishing effect plays.',
    'Settings supports two keybinds per action. X zooms, Z remains Undo, and Enter or E can Proceed.',
    'Spotlighted enemies keep the background behind their Intention cards.'
  ]},
  {version:'Beta v506', tags:['ux'], notes:[
    'Inner Strength starts at no more than the number of eligible heroes and shows how many will gain Strength as you adjust the Energy.'
  ]},
  {version:'Beta v505', tags:['visual','bugfix'], notes:[
    'A Color’s Intention stays visible until its attack begins, even if Fallen Star will defeat that Color later in the turn.',
    'Swords that miss a target without Stealth fly 30–60 degrees off target in a random direction.',
    'Trinity shows its eight token choices in two rows of four with single-line names.',
    'Might of the Sea glows when it can be chosen for a discard.'
  ]},
  {version:'Beta v504', tags:['visual'], notes:[
    'Hovering a milestone highlights its name.'
  ]},
  {version:'Beta v503', tags:['rules','bugfix'], notes:[
    'Wild Evocation lets you lose anywhere from zero to X cards when its Lose effect resolves.'
  ]},
  {version:'Beta v502', tags:['visual','bugfix','ux'], notes:[
    'Auto-Activate Energy shows refreshed and newly played Energy upright in its slots until RED finishes, then activates each card from that position.',
    'Milestone updates have larger text, visual markers, and more highlights for each 50-patch span.'
  ]},
  {version:'Beta v501', tags:['ux'], notes:[
    'Patch Notes groups the beta archive into named 50-patch updates, each with a summary and an expandable list of individual patches.'
  ]},
  {version:'Beta v500', tags:['rules','ux','visual'], notes:[
    'Wild Evocation shows its effect icons and values and requires exactly X distinct effects, with all five resolving in card order at 5 or more Energy.',
    'Card and Energy choices resolve automatically when every eligible option is required.',
    'The combat finale highlights every enemy defeated by the winning attack.'
  ]},
  {version:'Beta v499', tags:['visual','ux'], notes:[
    'Auto-Activate Energy waits until the RED draw animation finishes and all cards are in hand.'
  ]},
  {version:'Beta v498', tags:['rules','visual'], notes:[
    'Enemy Bleed and Poison show their full damage, carry overkill into negative HP, and both resolve before defeat.'
  ]},
  {version:'Beta v497', tags:['stats','visual'], notes:[
    'Combats shows the top half of each map hex.'
  ]},
  {version:'Beta v496', tags:['stats'], notes:[
    'Individual Relics in Stats hide zero-valued stats.'
  ]},
  {version:'Beta v495', tags:['stats','ux'], notes:[
    'Combat Aspects shows totals and per-run averages in separate tabs.',
    'Combats separates normal and + encounters by region and shows enemy stats for each fight.',
    'Path Choices combines pick rates and combat results by encounter and Location. Both views show full hexes.',
    'Campfire Timing includes runs that skipped the campfire.',
    'Sticky section navigation centers the current section, and mobile Run Recap uses a single header row.',
    'Stats, History, and Run Recap have a floating back-to-top arrow.'
  ]},
  {version:'Beta v494', tags:['stats'], notes:[
    'Individual Energy cards show their activations and effects. Energy totals and rates are shown in the section summary.',
    'Virtues are sorted by times picked in Run Recap and overall Stats.'
  ]},
  {version:'Beta v493', tags:['stats'], notes:[
    'Run Recap puts Highlights above Run Aspects, and overall Stats adds Top Healing Card.',
    'Relic effects such as Nature’s Blessing receive credit for their healing and tokens when they trigger during RED.'
  ]},
  {version:'Beta v492', tags:['ux','visual'], notes:[
    'Heroes’ battlefield tokens are larger and spaced closer together on mobile.'
  ]},
  {version:'Beta v491', tags:['rules','tools'], notes:[
    'Solo and duo use the full nine-card Intention deck. Debug can switch the current run to six.',
    'Debug places Previous Phase and Next Phase side by side and adds Lose Run and Win Run.',
    'On mobile, choice popups can move partly off-screen while their titles stay visible.'
  ]},
  {version:'Beta v490', tags:['visual'], notes:[
    'The title screen uses the new portrait animation on mobile.'
  ]},
  {version:'Beta v489', tags:['ux'], notes:[
    'The mobile hero submenu shows Hand, Energy, and In-Play cards at the same size.'
  ]},
  {version:'Beta v488', tags:['ux'], notes:[
    'Clicking the selected hero tab toggles that hero’s card submenu.'
  ]},
  {version:'Beta v487', tags:['visual','accessibility'], notes:[
    'The title screen plays a new animated background when motion is enabled. Reduce Animations uses the existing still artwork.'
  ]},
  {version:'Beta v486', tags:['ux'], notes:[
    'Mobile maps open at 1× using the previous 2× view, with two closer zoom levels. Reopening the map resets zoom.'
  ]},
  {version:'Beta v485', tags:['ux','visual'], notes:[
    'On mobile, the map opens at 2× with a zoom button in the bottom-left corner.',
    'Campfire artwork fills the screen on phones in portrait orientation.'
  ]},
  {version:'Beta v484', tags:['ux','visual','bugfix'], notes:[
    'On mobile, a lone Energy or In-Play strip fills the resource row without a divider.',
    'The flying sword renders above the enemy and the final-hit effects.'
  ]},
  {version:'Beta v483', tags:['ux','bugfix'], notes:[
    'The mobile combat divider gives Energy and In-Play the space their cards need, including sideways cards.',
    'Mobile battlefield zoom resets when you leave combat or reload the game.',
    'The Decks button is back beside Adventure Log.'
  ]},
  {version:'Beta v482', tags:['ux','bugfix'], notes:[
    'Mobile combat puts Aggressive and Tactical cards in the In-Play pile and keeps the divider between Energy and ongoing In-Play cards.'
  ]},
  {version:'Beta v481', tags:['stats','bugfix'], notes:[
    'Older recaps restore more attack token damage credit when saved card sources and attack totals identify who contributed.'
  ]},
  {version:'Beta v480', tags:['stats','bugfix'], notes:[
    'Older recaps can restore Warfiend’s Keen credit alongside Focus or Mana bonuses that belong to a specific attack.'
  ]},
  {version:'Beta v479', tags:['stats'], notes:[
    'Run Recap restores older attack token damage credit where the recorded sources and totals agree.',
    'Offense, Defense, and Control show efficiency per Total Energy.'
  ]},
  {version:'Beta v478', tags:['stats','bugfix'], notes:[
    'Run Recap credits attack token damage to the card that created the token when its source is known.'
  ]},
  {version:'Beta v477', tags:['ux','bugfix'], notes:[
    'Flurry of Blows previews the full damage range faster against Dark Phantasm+ while its Stealth is protected.'
  ]},
  {version:'Beta v476', tags:['ux'], notes:[
    'Combat previews resolve faster, especially for repeated attacks against enemies with Stealth in longer runs.'
  ]},
  {version:'Beta v475', tags:['ux','bugfix'], notes:[
    'The X-cost payment preview updates as you change the Energy amount, including damage, tokens, and how many effects you can choose.',
    'Hovering over a Location leaves its current HP on the board and removes the duplicate badge from the enlarged card.',
    'Neverending Hallway labels its Move button with Spend.',
    'Curse animations use more tendrils with varied shapes and angles.'
  ]},
  {version:'Beta v474', tags:['ux','accessibility'], notes:[
    'Settings checkboxes start unchecked, with updated labels and descriptions for animation speed, card order, and spent card hover.'
  ]},
  {version:'Beta v473', tags:['visual','bugfix'], notes:[
    'Nerves of Steel appears on the played-card stack when you choose to play it instead of losing it.'
  ]},
  {version:'Beta v472', tags:['stats'], notes:[
    'Automatic RED and cleanup effects no longer contribute to combat action or card stats.',
    'Older recaps exclude RED and cleanup from action totals wherever the original records distinguish them.'
  ]},
  {version:'Beta v471', tags:['stats'], notes:[
    'Run Recap hides zero-value action stats and omits unused action tiles.',
    'Control includes recorded ability and cleanup losses from older runs.'
  ]},
  {version:'Beta v470', tags:['stats'], notes:[
    'Control counts card losses from actions and effects outside RED in Cards Lost and its per-round average.'
  ]},
  {version:'Beta v469', tags:['stats'], notes:[
    'Control shows per-round draws, Move gained, and card losses, with a separate slice for cards lost during RED.',
    'Combat Highlights show damage breakdowns and card plays. Locations report the tokens they grant.'
  ]},
  {version:'Beta v468', tags:['stats'], notes:[
    'Card entries show combined damage or mitigation only when the card has multiple recorded types.'
  ]},
  {version:'Beta v467', tags:['stats'], notes:[
    'Total Energy adds Energy spent to floating Energy and ready Energy cards remaining at round cleanup.'
  ]},
  {version:'Beta v466', tags:['stats','visual'], notes:[
    'Run Recap Highlights use the same card and token sizes as the Ability Cards and Tokens sections.'
  ]},
  {version:'Beta v465', tags:['stats'], notes:[
    'Control counts Move gained and uses shorter labels for card draws and Energy.'
  ]},
  {version:'Beta v464', tags:['bugfix','visual','rules'], notes:[
    'Combat cards fly to and from the current positions of pile buttons as counts change.',
    'Arcane Brilliance copies keep the original target while it survives.',
    'Slow Mode makes animations take 50% longer.',
    'Relic payoff text places the token symbol between the action and token name.'
  ]},
  {version:'Beta v463', tags:['bugfix','visual'], notes:[
    'Combat pile highlights follow their buttons as card counts change and the buttons resize or shift.'
  ]},
  {version:'Beta v462', tags:['bugfix','ux'], notes:[
    'Relic prompts show what you gain for a payment. Refining Glass states that spending 1 Power grants 1 Keen.'
  ]},
  {version:'Beta v461', tags:['ux'], notes:[
    'Eligible combat cards enlarge without a hover delay while you choose them. Energy cards show the Refresh symbol when hovered for a refresh.'
  ]},
  {version:'Beta v460', tags:['ux'], notes:[
    'Combat card choices use the Hand, Energy, and In-Play zones when the cards are laid out. Prompts give the number to choose. Card options in menus wrap into rows of 150-pixel-wide cards.'
  ]},
  {version:'Beta v459', tags:['bugfix','ux'], notes:[
    'The Energy Deck count updates as each card starts moving into play.',
    'Virtue card instructions appear while dragging an eligible card.'
  ]},
  {version:'Beta v458', tags:['bugfix','visual'], notes:[
    'RED draw and reshuffle animations play at the start of the hero turn, with deck and discard counts updating as cards move.'
  ]},
  {version:'Beta v457', tags:['ux'], notes:[
    'Party Decks shows the counts by card type beside the Ability Deck total.',
    'Desktop Rewards panning starts on the board and stops when the pointer leaves it.'
  ]},
  {version:'Beta v456', tags:['ux','visual'], notes:[
    'Main Deck and Relic Deck cards are 150 pixels wide, including cards in relic stacks. Party Decks wraps full-size cards on narrower desktop windows.'
  ]},
  {version:'Beta v455', tags:['ux'], notes:[
    'Party Decks opens with standard-sized cards on desktop. Press D to open or close it.'
  ]},
  {version:'Beta v454', tags:['stats'], notes:[
    'Solo and duo runs record each hero’s second Heroic Energy. Filter Stats & History by the hero it came from.'
  ]},
  {version:'Beta v453', tags:['ux','visual'], notes:[
    'Rewards starts at 1× on mobile and desktop when you reload or return to the board. The center hint fades out twice as quickly.'
  ]},
  {version:'Beta v452', tags:['ux','visual'], notes:[
    'The zoomed desktop Rewards board fills the available width and height at 1.25× and 1.5×. Press Z while choosing pairs to cycle zoom.'
  ]},
  {version:'Beta v451', tags:['ux'], notes:[
    'Mobile and desktop use the same Rewards board, with separate saved zoom settings. Drag pairs directly at any zoom and scroll by dragging near an edge.'
  ]},
  {version:'Beta v450', tags:['visual','ux'], notes:[
    'Ghostly Tendrils animates damage and Curse transfers together when it hits multiple heroes.',
    'The mobile Rewards board can zoom to 1.5× or 2× and pan by touch.'
  ]},
  {version:'Beta v449', tags:['bugfix','rules'], notes:[
    'Ghostly Tendrils attacks every hero tied for the highest HP. The updated card and damage preview show the same rule.'
  ]},
  {version:'Beta v448', tags:['balance','rules','visual'], notes:[
    'Updated Androminus, both Baleful Spirit and Disrupter faces, and Red Mask, with new combat tray and card artwork. Enraged Androminus gains Block when a Grunt dies.',
    'Cessario starts one slot farther forward, and the Disrupter starts with two Red Masks. Both combat half-hexes reflect the new lineups.',
    'Updated four Locations. Ghostly Tendrils attacks the hero with the most HP, and The Chapel grants Ward to enemies with 9 HP or less.'
  ]},
  {version:'Beta v447', tags:['stats','multiplayer'], notes:[
    'Online shows stats for the selected account’s hero. Online Only — All Accounts shows full party stats for the same runs.',
    'Full Tracking Only filters Stats and History to runs using the current tracking.',
    'Stats highlights the cards and tokens responsible for the most damage and mitigation, plus the token gained or applied most often.'
  ]},
  {version:'Beta v446', tags:['stats','ux'], notes:[
    'Stats & History has full-width tabs, clickable filter previews, and a one-row layout for Highlights and for each Virtue phase.',
    'Abandoned runs are excluded by default. Version filters include the selected build and newer runs, with a divider at Beta v446.',
    'The main menu opens Stats from the left half of its Stats & History control and History from the right half.'
  ]},
  {version:'Beta v445', tags:['ux','balance','rules'], notes:[
    'Settings displays Standard or Sandbox during a run. Random Hero and Random Heroes sit next to Begin Adventure.',
    'Legendary heroes start with three Basic Energy and still play one Energy card on the first turn of each combat.'
  ]},
  {version:'Beta v444', tags:['stats','ux'], notes:[
    'Stats & History opens to a cross-run overview, with all breakdowns reachable from a sticky section navigator.',
    'History keeps the individual run list and opens each Run Recap.'
  ]},
  {version:'Beta v443', tags:['stats','ux'], notes:[
    'Ability Cards groups all upgrade tiers of each Core Card into one entry with combined stats.'
  ]},
  {version:'Beta v442', tags:['stats','ux'], notes:[
    'Campfire shows each hero’s HP restored. Leader awards show Damage Dealt, Damage Mitigated, or Total Control.'
  ]},
  {version:'Beta v441', tags:['stats','visual'], notes:[
    'Damage Leader, The Tank, and CC King use framed full portraits above the category awards. Run Recap section titles use title case.',
    'The Rewards recap omits the count of pairs passed by the party.'
  ]},
  {version:'Beta v440', tags:['stats','ux'], notes:[
    'Run Recap shows Highlights only when they have a recorded source.'
  ]},
  {version:'Beta v439', tags:['stats','ux'], notes:[
    'Run Recap uses the section titles Exhausts and Game Time.'
  ]},
  {version:'Beta v438', tags:['stats','visual'], notes:[
    'The Control chart shows Move spent in gray and Energy refreshed or played in yellow.',
    'The Tactical Card Types tile uses the left end of the Tactical banner.',
    'Final decks show cards in deck order with type counts. Rewards shows Region Bonuses by act.'
  ]},
  {version:'Beta v437', tags:['stats','ux'], notes:[
    'Run Recap has a sticky section navigator and a redesigned run header.',
    'Run history uses gold for victories and purple for defeats. Control has its own chart in Run Aspects.'
  ]},
  {version:'Beta v436', tags:['stats','ux'], notes:[
    'Card Types hides zero stats, and Gain Curse has been removed from the Actions display.'
  ]},
  {version:'Beta v435', tags:['stats','ux'], notes:[
    'Run Aspects shows per-round averages beside total card plays, hero-created tokens, and Energy generated.'
  ]},
  {version:'Beta v434', tags:['stats','ux'], notes:[
    'Run Recap combines Offensive, Defensive, and Control Highlights, with awards for heroes, cards, and tokens.',
    'Action totals exclude RED draws, discards, and refreshes. Stats & History breaks out Virtues seen and picked by map or reward phase.',
    'Ability Cards groups cards by deck category, and Card Types compares usage and outcomes. Final decks has hero tabs.',
    'Rewards shows drafted pairs and resolved Virtues by phase and hero. Map Path shows the first three Acts, including paths passed over.',
    'Hero recaps share the party layout, with Game Time at the bottom and card, token, and Energy totals in Run Aspects.',
    'Campfire shows total and average healing. Card availability is recorded by combat and round.'
  ]},
  {version:'Beta v433', tags:['stats','ux'], notes:[
    'The Actions recap uses the Tokens layout, shows the greatest single Attack, and separates Energy and Ability refreshes.',
    'Total actions performed replaces the old Actions summary and excludes Gain Curse.'
  ]},
  {version:'Beta v432', tags:['stats','ux'], notes:[
    'The Energy recap shows totals and averages for Energy spent and unused Energy at cleanup.'
  ]},
  {version:'Beta v431', tags:['stats','ux'], notes:[
    'Energy in Run Recap shows generation totals, per-round and per-combat averages, and individual card stats for Basic Energy, Heroic Energy, and Relics.'
  ]},
  {version:'Beta v430', tags:['stats'], notes:[
    'Ability Cards combines breakpoints met, tokens spent, and tokens consumed in one Token interactions total. Spent and consumed tokens are still recorded by type.'
  ]},
  {version:'Beta v429', tags:['stats','ux'], notes:[
    'Ability Cards shows a Tokens created total and records which tokens each card created.'
  ]},
  {version:'Beta v428', tags:['stats','ux'], notes:[
    'Ability Cards shows card art, run totals, and nonzero usage and effect stats beside each card.',
    'Run Aspects adds Control for draws outside RED, pushes, Move spent, and Energy refreshed or played outside RED.'
  ]},
  {version:'Beta v427', tags:['stats','ux'], notes:[
    'Healing given, received, and unused appear beside the Heal action.',
    'Removed the extra notes from Defensive Highlights, Offensive Highlights, Game time, and Tokens.',
    'Enemies, Locations, and exhaustions appear below Virtues.'
  ]},
  {version:'Beta v426', tags:['stats','ux'], notes:[
    'Ability card usage appears above Enemies and Locations, and Actions follows Tokens.',
    'The exhaustion section appears below Enemies when a hero was exhausted.'
  ]},
  {version:'Beta v425', tags:['stats','ux'], notes:[
    'Removed the Hero charts section from the party Run Recap.'
  ]},
  {version:'Beta v424', tags:['stats','ux'], notes:[
    'Recap charts use grey for True damage, white for Ability damage, and blue for Damage blocked.'
  ]},
  {version:'Beta v423', tags:['stats','ux'], notes:[
    'Token stats credit indirect damage and mitigation without counting the same HP twice in the run totals.',
    'Token, enemy, and location stats hide zero values.',
    'Run Recap groups support stats with Defensive Highlights, updates chart colors, and renames Fight route to Combats.',
    'Overall Stats & History shows which encounters and locations were seen, picked, or passed over in favor of another path.'
  ]},
  {version:'Beta v422', tags:['stats','ux'], notes:[
    'Offense and Defense charts sort by value. Damage blocked is blue and damage avoided is purple.'
  ]},
  {version:'Beta v421', tags:['stats','ux'], notes:[
    'Each combat recap shows Offense and Defense charts and the heroes’ starting and ending HP.'
  ]},
  {version:'Beta v420', tags:['stats','ux'], notes:[
    'Removed the overkill tracking note from Run Recap.'
  ]},
  {version:'Beta v419', tags:['stats','ux'], notes:[
    'Offense always lists Ability damage and puts Overkill damage below Enemies defeated.'
  ]},
  {version:'Beta v418', tags:['stats','ux'], notes:[
    'Virtue recaps count confirmed picks and revealed map bonuses, including paths passed over.',
    'Game time appears above the Run summary, and the biggest hits and top damage sources share Offensive Highlights.',
    'Defensive Highlights show the leading card and token for damage mitigation and the card that restored the most HP.'
  ]},
  {version:'Beta v417', tags:['stats','ux'], notes:[
    'Token recaps show hero-generated tokens and list usage by the token’s rules.',
    'Virtue recaps show how many times each Virtue appeared in Rewards.'
  ]},
  {version:'Beta v416', tags:['stats','ux'], notes:[
    'Token stats align labels with their values and simplify the summary and damage mitigation labels.'
  ]},
  {version:'Beta v415', tags:['stats','ux'], notes:[
    'Damage-over-time excess is included in the single Overkill damage total.'
  ]},
  {version:'Beta v414', tags:['stats','ux'], notes:[
    'Token stats show hero gains and applications, separate used, spent and consumed totals, and track Focus and Mana breakpoints.',
    'Offense shows Ability damage from token-boosting abilities separately from base damage over time, and reports DoT overkill.'
  ]},
  {version:'Beta v413', tags:['stats','ux'], notes:[
    'Enemies show damage mitigated and damage mitigated per round from healing and defensive tokens.'
  ]},
  {version:'Beta v412', tags:['stats','ux'], notes:[
    'Token stats group Positive, Negative, and Special tokens by shape. Each token has 100px art and shows the stats that apply to it.'
  ]},
  {version:'Beta v411', tags:['stats','ux'], notes:[
    'Cards in Stats & History and Run Recap stay in place on hover and open in spotlight when clicked.',
    'Vilkatrax shows separate damage totals and per-round rates for heroes and enemies.'
  ]},
  {version:'Beta v410', tags:['stats','ux'], notes:[
    'Location art uses a 200-pixel height, and location entries show damage stats only for locations that can deal damage.'
  ]},
  {version:'Beta v409', tags:['stats','ux'], notes:[
    'Locations stack repeated copies and show Destroyed, Damage, and per-round stats beside the art on desktop and below it on mobile.',
    'Recaps track Curses given by Locations and show dashes where the count is unavailable.'
  ]},
  {version:'Beta v408', tags:['stats','ux'], notes:[
    'Enemy recaps show applicable token and Curse stats with a dash when the run did not track them.'
  ]},
  {version:'Beta v407', tags:['stats','rules'], notes:[
    'Enemy token stats count Weak, Blind, and Vulnerable applied to heroes. Curses keep their own count.'
  ]},
  {version:'Beta v406', tags:['stats','ux'], notes:[
    'Enemy stack counts stand in for the Encountered stat row, and the galleries use a fixed order.',
    'On mobile, enemy stats sit below the card.'
  ]},
  {version:'Beta v405', tags:['stats','ux'], notes:[
    'Enemy entries stack repeated cards and show Defeated first, followed by encounter, damage, and exhaustion stats.',
    'Enemy damage, tokens applied to heroes, and Curses given are reported by enemy type with per-round rates.'
  ]},
  {version:'Beta v404', tags:['stats','ux'], notes:[
    'Enemy galleries group large enemies first and put stats beside individually fitted card frames on wider screens.'
  ]},
  {version:'Beta v403', tags:['stats','ux'], notes:[
    'Phase time shows a total for each act and all acts combined.',
    'Enemy galleries use 300-pixel art and show the front face of bosses that flip.'
  ]},
  {version:'Beta v402', tags:['stats','ux'], notes:[
    'Removed the combat shortcut row from Fight Route.'
  ]},
  {version:'Beta v401', tags:['stats','ux'], notes:[
    'Fight Route shows one combat per row with its full map hex and removes the individual enemy HP loss galleries.',
    'The Defense chart total is labeled Damage mitigated.'
  ]},
  {version:'Beta v400', tags:['stats','ux'], notes:[
    'Run Recap shows personal offense and defense charts when you select a hero or expand their charts below the party summary.'
  ]},
  {version:'Beta v399', tags:['ux'], notes:[
    'Run Summary shows the total rounds played beneath the offense and defense charts.'
  ]},
  {version:'Beta v398', tags:['ux'], notes:[
    'Run Summary combines damage avoided, damage blocked, and healing into Damage mitigated per round.'
  ]},
  {version:'Beta v397', tags:['ux','visual'], notes:[
    'Run Summary shows offense and defense charts alongside total and per-round combat stats.'
  ]},
  {version:'Beta v396', tags:['visual'], notes:[
    'The Stats & History background fades in when opened from the main menu.'
  ]},
  {version:'Beta v395', tags:['ux'], notes:[
    'Stats & History opens without the top bar. Back remains at the upper left.'
  ]},
  {version:'Beta v394', tags:['ux'], notes:[
    'Victory, Defeat, and Run Recap open without the top bar. Back sits at the upper left of Run Recap.'
  ]},
  {version:'Beta v393', tags:['ux'], notes:[
    'Run Recap section links sit in the top bar.'
  ]},
  {version:'Beta v392', tags:['ux','visual'], notes:[
    'Victory and Defeat start slightly larger at the center and shrink as they rise.'
  ]},
  {version:'Beta v391', tags:['ux','visual'], notes:[
    'The Victory or Defeat title stays centered through the background fade, then rises as the details appear.'
  ]},
  {version:'Beta v390', tags:['ux','visual'], notes:[
    'Victory and Defeat open with a centered title, followed by the background and run details.'
  ]},
  {version:'Beta v389', tags:['ux'], notes:[
    'Mobile remembers your battlefield zoom when you reload or continue a run.'
  ]},
  {version:'Beta v388', tags:['ux','visual','bugfix'], notes:[
    'Mobile Add shows three cards per row. Add and Improve preview the card before confirmation.',
    'The mobile map opens slightly closer, and combat visuals follow the zoomed battlefield while panning.',
    'On mobile, Tactical and Enhancement cards lead In Play, which gains space as more cards are played and Energy is spent.',
    'Ghostly Tendrils receives an Intention even when enemies have used the whole deck.'
  ]},
  {version:'Beta v387', tags:['ux','rules'], notes:[
    'X-cost cards use arrows to adjust Energy, starting at floating Energy.',
    'Replayed cards keep the original X and ask for fresh targets and choices.'
  ]},
  {version:'Beta v386', tags:['ux'], notes:[
    'A push popup names the enemy and offers Done while a push choice is pending.'
  ]},
  {version:'Beta v385', tags:['bugfix','visual'], notes:[
    'The Performing Virtues panels keep their proper size and placement during the reward transition.',
    'Push uses the direction and Done controls on the enemy. The controls grow with enlarged enemy cards.'
  ]},
  {version:'Beta v384', tags:['ux','visual'], notes:[
    'Victory and Defeat show Legend of Myria above the title and omit the encounter count.',
    'Returning from Defeat plays the title and menu reveal at normal speed.',
    'Choose Energy to lose directly in the Energy zone, with the red loss X on hover and removal.',
    'Party-wide Curse effects animate together.',
    'A recap opened from Victory or Defeat keeps the matching artwork and returns to the result screen.'
  ]},
  {version:'Beta v383', tags:['visual','ux'], notes:[
    'Victory and Defeat use new artwork with centered results and hero names.',
    'Returning to the main menu after a win replays a slower opening with a thank-you message.'
  ]},
  {version:'Beta v382', tags:['ux'], notes:[
    'Hero Select shows difficulty abbreviations beside hero names and leaves Normal unlabeled.',
    'Random Heroes fills every seat in offline party setup.'
  ]},
  {version:'Beta v381', tags:['ux','bugfix'], notes:[
    'Offline parties switch to the next unfinished hero after choosing reward pairs or resolving Virtues.',
    'The hero you are viewing has a gold border around their tab.',
    'Rewards and Map hero tabs use the same hero colors as combat.'
  ]},
  {version:'Beta v380', tags:['ux'], notes:[
    'Desktop Rewards uses the same left-aligned hero tabs as the Map, above the reward cards.'
  ]},
  {version:'Beta v379', tags:['ux'], notes:[
    'Hero tabs float across the top of the desktop Rewards board.'
  ]},
  {version:'Beta v378', tags:['ux'], notes:[
    'The Rewards drop hint fades after opening and returns while dragging, with regular-weight text.',
    'Desktop side drops work without visible boxes.',
    'The hero tabs, pair count, and Perform Virtues button float beside the desktop Rewards board, giving it more room.'
  ]},
  {version:'Beta v377', tags:['ux'], notes:[
    'The desktop Rewards drop box is taller, lines up with the card rows, and centers its text.'
  ]},
  {version:'Beta v376', tags:['visual'], notes:[
    'The desktop Rewards board uses the new artwork, with cards and Virtues aligned to its slots.'
  ]},
  {version:'Beta v375', tags:['ux'], notes:[
    'Selected reward pairs stay on the board. Drag a pair off either desktop edge to select or deselect it.'
  ]},
  {version:'Beta v374', tags:['ux'], notes:[
    'Drag a reward pair off either side of the desktop board to select it.'
  ]},
  {version:'Beta v373', tags:['bugfix','ux'], notes:[
    'The full desktop Rewards board fits between the header and footer.'
  ]},
  {version:'Beta v372', tags:['ux','visual'], notes:[
    'The desktop Rewards board and the selected cards beside it are larger.'
  ]},
  {version:'Beta v371', tags:['ux','visual'], notes:[
    'Rewards use dedicated desktop and mobile boards.',
    'Selected desktop reward cards line up with the matching rows on the board.'
  ]},
  {version:'Beta v370', tags:['ux'], notes:[
    'Continue Offline shows each hero’s difficulty beside their name.'
  ]},
  {version:'Beta v369', tags:['ux'], notes:[
    'Campfire hero tabs use the standard hero-tab deck submenu.'
  ]},
  {version:'Beta v368', tags:['ux','visual'], notes:[
    'Campfire hero tabs show larger portraits and open both hero decks on hover or tap.'
  ]},
  {version:'Beta v367', tags:['visual','ux'], notes:[
    'The Campfire is saved for when at least one hero needs healing.',
    'The framed Campfire label grows with the icon.'
  ]},
  {version:'Beta v366', tags:['visual','ux'], notes:[
    'The Campfire moves to the center as the map fades to black, then returns after Rest or Not Yet.',
    'Campfire stays labeled while the icon moves.'
  ]},
  {version:'Beta v365', tags:['ux','bugfix'], notes:[
    'Card spotlight navigation crosses deck sections and adjacent combat card zones.',
    'Desktop card spotlights show rules and keywords with hover help turned off.',
    'Offline sandbox runs resume when the tab is reloaded.'
  ]},
  {version:'Beta v364', tags:['visual'], notes:[
    'The heroes rest against a new campfire backdrop.'
  ]},
  {version:'Beta v363', tags:['bugfix','ux'], notes:[
    'Recap shortcuts stay with the header while the artwork loads.'
  ]},
  {version:'Beta v362', tags:['stats','ux'], notes:[
    'Run recaps include shortcuts to sections and individual combats in party and hero views.',
    'Run History uses larger text and game artwork to display card, enemy, token, action, and Virtue stats.',
    'The second combat uses its + label on the map, in combat, and in run recaps and replays.'
  ]},
  {version:'Beta v361', tags:['ux','visual'], notes:[
    'Setup hero tabs show difficulty, and the whole difficulty option can be selected.',
    'Starter Deck cards grow to use available space.'
  ]},
  {version:'Beta v360', tags:['ux'], notes:[
    'Offline parties sync difficulty modifiers by default. Turn off Sync hero difficulty during setup to choose modifiers per hero.'
  ]},
  {version:'Beta v359', tags:['ux'], notes:[
    'Hero tabs abbreviate Heroic, Legendary, and Corrupted as HC, LG, and CR and spell out Normal.'
  ]},
  {version:'Beta v358', tags:['ux'], notes:[
    'Hero tabs use HRC, LEG, and COR when multiple difficulty modifiers are active.'
  ]},
  {version:'Beta v357', tags:['stats'], notes:[
    'Run recaps track HP lost by each enemy in every combat, including summons and boss flips.'
  ]},
  {version:'Beta v356', tags:['ux'], notes:[
    'Hero tabs show difficulty, using initials when multiple modifiers are active.'
  ]},
  {version:'Beta v355', tags:['stats'], notes:[
    'Card stats credit Poison and Bleed damage and show how much incoming attack damage each card prevented.'
  ]},
  {version:'Beta v354', tags:['bugfix','visual'], notes:[
    'A queued enemy flip leaves intention cards visible until their attacks.',
    'Bosses accelerate into their landing and shake the battlefield and other characters.'
  ]},
  {version:'Beta v353', tags:['ux'], notes:[
    'Grayed-out cards stay in place when hovered during Virtues.',
    'Scrolling dismisses enlarged card hover previews.'
  ]},
  {version:'Beta v352', tags:['ux','visual'], notes:[
    'Selecting an ability type during Virtues grays out cards of other types.'
  ]},
  {version:'Beta v351', tags:['ux'], notes:[
    'Click an ability type count during Virtues to highlight the matching cards.'
  ]},
  {version:'Beta v350', tags:['ux'], notes:[
    'Hero tab deck previews show the count of each ability card type.'
  ]},
  {version:'Beta v349', tags:['ux'], notes:[
    'Flight selects a hero slot directly on the battlefield, including either slot in a split rank.'
  ]},
  {version:'Beta v348', tags:['bugfix','visual'], notes:[
    'Relics used to pay for a card appear under Energy activations without the Trigger Preview glow.'
  ]},
  {version:'Beta v347', tags:['bugfix','ux'], notes:[
    'Erode converts a lone defense to Weak automatically and previews its damage, including the range when either defense can be converted.'
  ]},
  {version:'Beta v346', tags:['ux'], notes:[
    'Hover Piles and Preview help boxes are off by default. Preview help boxes can be enabled for desktop card spotlights.'
  ]},
  {version:'Beta v345', tags:['ux'], notes:[
    'Turn off Hover Piles in Settings to open combat piles on click or keyboard activation.'
  ]},
  {version:'Beta v344', tags:['bugfix','visual','rules'], notes:[
    'Battlefield movement keeps trays, Intention cards, and highlights together through deaths, pushes, swaps, and summons.',
    'Rummage shows all drawn cards in hand before discarding the Aggressive cards.',
    'Baleful Spirit and other enemies with repeatable tactical summons can keep summoning whenever their rules and open battlefield slots allow it.'
  ]},
  {version:'Beta v343', tags:['ux','visual'], notes:[
    'Combat targeting and trap rank prompts use compact choice popups. Select targets and ranks directly on the battlefield.'
  ]},
  {version:'Beta v342', tags:['ux'], notes:[
    'Patch numbers now count up from Beta v1. Run history shows the corresponding version for earlier runs.'
  ]},
  {version:'Beta v341', previousVersion:'Beta v23.114', tags:['ux'], notes:[
    'Hero tabs show Exhausted without an HP count.'
  ]},
  {version:'Beta v340', previousVersion:'Beta v23.113', tags:['visual'], notes:[
    'Exhausted heroes flip to a grayscale version of their front-side tray.'
  ]},
  {version:'Beta v339', previousVersion:'Beta v23.112', tags:['visual','ux'], notes:[
    'Battlefield heroes highlight on hover, and the hero you are viewing has a persistent double outline.'
  ]},
  {version:'Beta v338', previousVersion:'Beta v23.111', tags:['ux'], notes:[
    'The top bar stays visible while scrolling Stats & History, run recaps, and replays.'
  ]},
  {version:'Beta v337', previousVersion:'Beta v23.110', tags:['visual'], notes:[
    'Stats & History, run recaps, and replays share one fixed background.'
  ]},
  {version:'Beta v336', previousVersion:'Beta v23.109', tags:['visual'], notes:[
    'Statistics, the run list, and run recaps and replays have new textured backgrounds.'
  ]},
  {version:'Beta v335', previousVersion:'Beta v23.108', tags:['bugfix','multiplayer'], notes:[
    'Hero tabs switch views on the first click, including when a hero’s deck submenu is open.',
    'In party runs, heroes are marked Ready after selecting all of their reward pairs.',
    'Heroes in a party play Energy, draw, and clean up together.'
  ]},
  {version:'Beta v334', previousVersion:'Beta v23.107', tags:['bugfix','ux'], notes:[
    'Clicking the artwork in a Stats & History row now opens the run recap.'
  ]},
  {version:'Beta v333', previousVersion:'Beta v23.106', tags:['rules','visual'], notes:[
    'Damage can take heroes below zero HP. They become exhausted at zero or below.',
    'A loss uses the battlefield sweep to go straight to the defeat screen.',
    'The offline mode picker shows Normal first and Sandbox second.',
    'Closing an online lobby returns players to the main menu.'
  ]},
  {version:'Beta v332', previousVersion:'Beta v23.105', tags:['bugfix','visual'], notes:[
    'Losses use the combat end transition with a Defeat banner and the reason for the loss.',
    'Combat stops as soon as all heroes are exhausted or a hero loses their last in-play Energy.'
  ]},
  {version:'Beta v331', previousVersion:'Beta v23.104', tags:['bugfix','visual'], notes:[
    'Hero trays flip to the exhausted side after the damage resolves.',
    'End Hero Turn greys out at the turn change, including when the enemy turn ends the fight.',
    'The combat interface stays visible through the final damage before the result transition starts.'
  ]},
  {version:'Beta v330', previousVersion:'Beta v23.103', tags:['ux','visual'], notes:[
    'All gameplay settings and keybinds have short descriptions, and spent cards add 0.3 seconds to hover growth.',
    'Hero exhaustion uses the combat finisher slowdown, including the final exhaustion before a run defeat.'
  ]},
  {version:'Beta v329', previousVersion:'Beta v23.102', tags:['ux'], notes:[
    'Desktop Focus Play prioritizes gold-glowing In-Play cards, including Arcane Brilliance before its effect triggers.'
  ]},
  {version:'Beta v328', previousVersion:'Beta v23.101', tags:['ux'], notes:[
    'Tap a trap icon on mobile to show its Trigger Preview. Tap elsewhere to dismiss it.'
  ]},
  {version:'Beta v327', previousVersion:'Beta v23.100', tags:['visual','ux'], notes:[
    'Hover or focus a rank’s trap icon to show a Trigger Preview of its armed traps.'
  ]},
  {version:'Beta v326', previousVersion:'Beta v23.99', tags:['ux'], notes:[
    'Choose a trap’s rank directly on the battlefield, including empty ranks.'
  ]},
  {version:'Beta v325', previousVersion:'Beta v23.98', tags:['visual','ux'], notes:[
    'Effect previews name the cards and Energy that trigger, and those cards grow and glow while targeting.'
  ]},
  {version:'Beta v324', previousVersion:'Beta v23.97', tags:['bugfix','visual'], notes:[
    'Enemies advance between doubled card plays, even when the copy defeats an enemy that just moved.'
  ]},
  {version:'Beta v323', previousVersion:'Beta v23.96', tags:['bugfix','visual'], notes:[
    'Intention cards move with their enemies when the lineup advances after a death.'
  ]},
  {version:'Beta v322', previousVersion:'Beta v23.95', tags:['bugfix','visual'], notes:[
    'Summons and flips play in sequence, keeping moving enemy trays aligned with their spotlights.',
    'The battlefield shakes briefly when a flipped boss lands.',
    'Cards that already glow gold keep their glow while growing for a trigger.'
  ]},
  {version:'Beta v321', previousVersion:'Beta v23.94', tags:['bugfix','visual'], notes:[
    'Manaflow settles into its real In-Play slot and glows at its normal size before drawing.'
  ]},
  {version:'Beta v320', previousVersion:'Beta v23.93', tags:['bugfix','visual'], notes:[
    'Manaflow lands in In-Play before its own trigger and card draw.'
  ]},
  {version:'Beta v319', previousVersion:'Beta v23.92', tags:['bugfix','visual'], notes:[
    'Enemy tokens stay in place on the tray through the death fade.',
    'Both reward cards stretch when selected and compress when deselected.',
    'Card spotlight arrows sit outside the help columns.',
    'Playable cards with reduced Energy costs glow green.',
    'Hide Spent packs the play zones around their cards and uses normal spacing before the sideways stack.'
  ]},
  {version:'Beta v318', previousVersion:'Beta v23.91', tags:['bugfix','visual'], notes:[
    'Lethal Bleed and Poison ticks and multi-hit attacks share one cinematic slowdown while each hit shows its own HP change.',
    'Turn banners stay above spotlights, and token changes follow their combat cues.',
    'Enemy-turn combat endings complete cleanup before the accelerating victory sweep.',
    'The max Focus and Mana tracker glows are tighter around their icons.'
  ]},
  {version:'Beta v317', previousVersion:'Beta v23.90', tags:['visual','ux'], notes:[
    'Damage trackers remain visible while cards resolve during the Hero Turn.'
  ]},
  {version:'Beta v316', previousVersion:'Beta v23.89', tags:['bugfix','visual'], notes:[
    'The Mana and Focus counts stay visible above the tracker icon and glow at 10.'
  ]},
  {version:'Beta v315', previousVersion:'Beta v23.88', tags:['bugfix','visual'], notes:[
    'Bleed and Poison resolve one at a time, with separate HP changes and Bleed first.',
    'The resolving stack sits below damage trackers and targeting previews, and damage trackers use a pointer cursor.',
    'Triggered in-play cards grow and fade their glow in and out over 600 milliseconds.',
    'At 10 tokens, the Mana tracker glows blue and the Focus tracker glows red.'
  ]},
  {version:'Beta v314', previousVersion:'Beta v23.87', tags:['bugfix','visual'], notes:[
    'Hand cards stay visible as the hand and separators move during card play.',
    'Cards resize and separators move when entering or leaving Max Card View.',
    'Resolving cards use a smaller stack with more room below the hero. Sideways cards retain their full size, and action and token badges overlap the card name.',
    'Damage trackers sit below the hero, fade out during the Enemy Turn, and return at the Hero Turn.',
    'Return-card choices fit the pile and use the same card size as pile submenus.'
  ]},
  {version:'Beta v313', previousVersion:'Beta v23.86', tags:['visual','ux'], notes:[
    'The damage tracker sits above each hero and fades while a badge is showing. Resolving cards stack directly below the hero.'
  ]},
  {version:'Beta v312', previousVersion:'Beta v23.85', tags:['bugfix','visual'], notes:[
    'Dragged combat choices keep their position while other actions resolve.',
    'Card previews show guaranteed token gains separately from extra gains that depend on the outcome or a follow-up choice.',
    'Final-hit effects appear above the enemy, and the victory curtain follows the battlefield beneath a Combat Won! banner.',
    'Mark stamps a black-and-white X onto the target.',
    'Reward pairs pulse in the selecting hero’s color and fade their outline when deselected.',
    'Crystal Curse offers only the five tokens printed on the card.',
    'Cards resize and move into their usual layout when leaving Max Card View.'
  ]},
  {version:'Beta v311', previousVersion:'Beta v23.84', tags:['rules','ux'], notes:[
    'If the first play defeats its target, choose another enemy in range for the Arcane Brilliance copy.'
  ]},
  {version:'Beta v310', previousVersion:'Beta v23.83', tags:['bugfix','rules'], notes:[
    'Arcane Brilliance resolves the original play and its copy in order, with separate Main Deck checks when required.',
    'Hit-check spotlights show one result for the card drawn, with individual target results when an attack is mixed.'
  ]},
  {version:'Beta v309', previousVersion:'Beta v23.82', tags:['ux','bugfix'], notes:[
    'The stack shows one card-colored name badge, for the card currently resolving. Played cards enter the stack while Energy pays for them.',
    'Copies of activated cards and Relics appear sideways and fade in and out of the stack.',
    'Arcane Brilliance places a second copy of its eligible card on the stack.',
    'Energy turns sideways before its activation effect in Max Card View.',
    'Crow’s Acuity and other effects that count negative tokens include Mark.'
  ]},
  {version:'Beta v308', previousVersion:'Beta v23.81', tags:['bugfix','ux'], notes:[
    'Spent Energy stays sideways through the enemy turn and keeps its proportions when the hero turn refreshes it.',
    'Click the hand heading to toggle Max Card View.'
  ]},
  {version:'Beta v307', previousVersion:'Beta v23.80', tags:['stats','feature'], notes:[
    'Run history tracks ability cards drawn, played, and left in hand at cleanup.',
    'Compare each hero’s fight performance, healing, defense, critical checks, and biggest multi-target attack.',
    'Review rewards and path choices by act, see tracking coverage, and count abandoned adventures separately from win rate.'
  ]},
  {version:'Beta v306', previousVersion:'Beta v23.79', tags:['feature','bugfix','stats'], notes:[
    'Run history keeps the recorded device when an older browser copy syncs.',
    'Developer accounts can start an offline Sandbox Run without adding it to Stats & History.',
    'Abandon an offline or hosted online run from Settings.'
  ]},
  {version:'Beta v305', previousVersion:'Beta v23.78', tags:['stats','ux'], notes:[
    'Stats & History shows a device icon and can filter or sort runs by device.',
    'New player accounts can use passwords of 4–128 characters.'
  ]},
  {version:'Beta v304', previousVersion:'Beta v23.77', tags:['visual'], notes:[
    'The resolving card stack sits below the DMG button, with the card name above the hero.'
  ]},
  {version:'Beta v303', previousVersion:'Beta v23.76', tags:['ux'], notes:[
    'Swipe a spotlighted card on mobile, or use the arrows beside it on desktop, to browse the same row.',
    'On mobile, tap a DMG button to open its damage forecast and highlight the enemies behind it.'
  ]},
  {version:'Beta v302', previousVersion:'Beta v23.75', tags:['visual','ux'], notes:[
    'Mobile card spotlights use two-thirds of the viewport width when the full card fits, with no help boxes.',
    'The card spotlight backdrop fades in and out, and the card returns to its spot within 100 ms.'
  ]},
  {version:'Beta v301', previousVersion:'Beta v23.74', tags:['visual'], notes:[
    'Mobile card corners use a 4 px radius.'
  ]},
  {version:'Beta v300', previousVersion:'Beta v23.73', tags:['ux'], notes:[
    'Mobile Settings leaves out hover-only controls.'
  ]},
  {version:'Beta v299', previousVersion:'Beta v23.72', tags:['ux'], notes:[
    'The opening intro plays twice as fast the first time the game opens in a tab.'
  ]},
  {version:'Beta v298', previousVersion:'Beta v23.71', tags:['visual'], notes:[
    'Changed Ability costs use the Energy gem behind the updated number.'
  ]},
  {version:'Beta v297', previousVersion:'Beta v23.70', tags:['ux','visual'], notes:[
    'Submenus, card spotlights, and choice prompts clear before the finishing blow plays.',
    'The Improve preview backdrop fades in and out with the card.'
  ]},
  {version:'Beta v296', previousVersion:'Beta v23.69', tags:['ux','bugfix'], notes:[
    'Hover Card Effect Previews controls forecasts before targeting. Targeting always shows the forecast.'
  ]},
  {version:'Beta v295', previousVersion:'Beta v23.68', tags:['rules','bugfix'], notes:[
    'When Mazarak flips, he summons three new Bat Swarms directly in front of himself, or as many as the battlefield has room for.'
  ]},
  {version:'Beta v294', previousVersion:'Beta v23.67', tags:['rules','bugfix'], notes:[
    'Bat Swarms summoned by the Vampire Noble’s death trigger appear in the defeated Vampire’s slot.'
  ]},
  {version:'Beta v293', previousVersion:'Beta v23.66', tags:['ux','bugfix'], notes:[
    'Discard, Loss, and top-deck choices show their marks as soon as you hover or focus an eligible hand card.'
  ]},
  {version:'Beta v292', previousVersion:'Beta v23.65', tags:['rules','visual'], notes:[
    'The Curse animation uses the card’s glowing purple sigil.',
    'Enemies summon directly in front of themselves unless the effect specifies another placement.',
    'Mazarak counts himself among the living Vampires when cursing each hero.',
    'Card Effect Previews cover playable Ability cards and ready Energy and In-Play effects. Toggle them under Settings → Previews.'
  ]},
  {version:'Beta v291', previousVersion:'Beta v23.64', tags:['visual','bugfix'], notes:[
    'Gaining Power builds a golden aura with rising sparks and a spreading shockwave.',
    'Frontflip and similar effects show the green up arrow when hovering a card in hand.'
  ]},
  {version:'Beta v290', previousVersion:'Beta v23.63', tags:['rules','bugfix'], notes:[
    'Only Dark Phantasm+ keeps Stealth while adjacent to a living Shadow That Moves.'
  ]},
  {version:'Beta v289', previousVersion:'Beta v23.62', tags:['ux','bugfix'], notes:[
    'Combat forecasts show token gains under the hero and damage ranges under the possible targets.',
    'Drag a combat choice popup by its heading or empty space. It blocks hover previews behind it.',
    'Canceling an unfinished card no longer replays the combat intro.',
    'Resolving cards and their badges sit closer to the hero portrait.',
    'Dark Phantasm keeps Stealth while next to a living Shadow That Moves.'
  ]},
  {version:'Beta v288', previousVersion:'Beta v23.61', tags:['visual'], notes:[
    'Resolving card names appear below the hero and above the play stack.'
  ]},
  {version:'Beta v287', previousVersion:'Beta v23.60', tags:['ux','bugfix'], notes:[
    'Combat choice menus keep their own scrolling in Max Hand Size.',
    'Choose cards directly from your hand. A green up arrow marks cards going on top of the Ability Deck.',
    'In-Play before Energy in Settings swaps the two combat zones.',
    'Targeting arrowheads point from the card toward the cursor.',
    'Curse cards glow red and show the end-of-turn HP warning while Dark Phantasm is active.',
    'Spreading or copying negative tokens skips the prompt when there is only one eligible token.'
  ]},
  {version:'Beta v286', previousVersion:'Beta v23.59', tags:['visual','ux'], notes:[
    'The decks stay in full color while choosing a card for Add.'
  ]},
  {version:'Beta v285', previousVersion:'Beta v23.58', tags:['ux','bugfix'], notes:[
    'Focus and Mana are grouped as Special Tokens. Combat choice buttons leave room for their labels.',
    'In Max Hand Size, scroll horizontally anywhere in combat to move the card row.',
    'Menus with keyboard shortcuts close when you press the same shortcut again.',
    'Played cards move into the stack during automatic Energy payment. Remaining cards slide forward when a card leaves the stack.',
    'The Neverending Hallway has a Move token button beside its card.'
  ]},
  {version:'Beta v284', previousVersion:'Beta v23.57', tags:['ux'], notes:[
    'Turned cards stack sideways in Max Hand Size while retaining their full size.'
  ]},
  {version:'Beta v283', previousVersion:'Beta v23.56', tags:['ux','bugfix'], notes:[
    'Focus Play and Hide Spent show all cards when there is room and keep the focused cards at their normal size.',
    'Hit-check cards flip as they leave the Main Deck icon.',
    'Press G for Max Hand Size to show Hand, Energy, and In-Play at maximum size in one scrolling row. Press G again to restore your previous view.',
    'The default shortcut for playing a focused card is now C.'
  ]},
  {version:'Beta v282', previousVersion:'Beta v23.55', tags:['ux','visual'], notes:[
    'Focus Play fades cards in and out, gives the hand and playable In-Play cards first use of the tray, and shows Energy in the space left over.',
    'The hand label shows separate indicators for Focus Play and Hide Spent. All-spent zones show their cards, and mixed zones show a sliver of the first spent card.',
    'Cards resolving beneath a hero use submenu sizing capped at the width of the hero tray.',
    'The hand stays playable during combat animations, and offline plays queue behind unresolved choices.',
    'Cards blocked by Energy or rank stay fully opaque, and hit checks flip as they travel to the spotlight.'
  ]},
  {version:'Beta v281', previousVersion:'Beta v23.54', tags:['ux','bugfix'], notes:[
    'Click or tap the Virtue on the Rewards board to select or deselect its pair.',
    'Restored the battlefield zoom control.'
  ]},
  {version:'Beta v280', previousVersion:'Beta v23.53', tags:['visual','ux','multiplayer'], notes:[
    'Played cards move below their hero at slot width and stay there until their effects resolve. A 200 ms name badge precedes the effects, and overlapping plays stack to the right.',
    'Combat choices open in a centered popup. Triggered choices show a copy of the ability, relic, or Heroic Energy beneath the hero while the effect resolves.',
    'Push effects use battlefield arrows and a Done button attached to the target.'
  ]},
  {version:'Beta v279', previousVersion:'Beta v23.52', tags:['ux'], notes:[
    'Focus Play replaces Focus Hand and keeps In-Play cards you can still activate visible alongside your hand.'
  ]},
  {version:'Beta v278', previousVersion:'Beta v23.51', tags:['rules','ux'], notes:[
    'The Unleashed Heart can summon defeated Corrupted Heroes again, with at most one of each of the four forms alive at a time.',
    'Press Enter to skip the Reaver’s Fervor choice. Combat hero tabs no longer show “Choosing”.'
  ]},
  {version:'Beta v277', previousVersion:'Beta v23.50', tags:['ux'], notes:[
    'Press F for Focus Hand, which hides the Energy and In-Play areas while keeping required choices visible. The default Play Focused Card key is now G.'
  ]},
  {version:'Beta v276', previousVersion:'Beta v23.49', tags:['ux','visual'], notes:[
    'The game remembers your Hide Spent preference when you reload.',
    'Energy cost reductions keep their updated cost display and no longer trigger a gold glow.',
    'A pink magic shield appears when a character gains Ward or Ward blocks a negative effect.'
  ]},
  {version:'Beta v275', previousVersion:'Beta v23.48', tags:['ux'], notes:[
    'Press E to activate all ready Energy without activation effects. Change the shortcut in Settings under Keybinds.'
  ]},
  {version:'Beta v274', previousVersion:'Beta v23.47', tags:['bugfix','visual'], notes:[
    'Pathfinder’s updated trap artwork now bypasses cached card faces, including when you resume a saved adventure.'
  ]},
  {version:'Beta v273', previousVersion:'Beta v23.46', tags:['bugfix','visual'], notes:[
    'Soul Fist and similar cards no longer glow gold for effects calculated from current totals. Actual breakpoints, conditional bonuses, and spend effects still glow when ready.'
  ]},
  {version:'Beta v272', previousVersion:'Beta v23.45', tags:['balance','rules','visual'], notes:[
    'Pathfinder’s updated traps affect every enemy in the chosen rank at the start of the next hero turn. A trap icon marks each armed rank.',
    'In Perform Virtues, Improve darkens the background during the upgrade comparison and ineligible cards appear in grayscale. The decks panel fits its contents, has an 80% opaque background, and spaces cards 50% farther apart.',
    'Clicking another upgrade tier in a card spotlight swaps the card and its help boxes immediately.',
    'The Energy Deck displays Basic Energy first, Heroic Energy second, and relics in acquisition order.'
  ]},
  {version:'Beta v271', previousVersion:'Beta v23.44', tags:['bugfix','visual','ux'], notes:[
    'Hovered cards stay grown through scrolling while the pointer remains on them. Selecting a Virtue holds its position as its choices scroll into view.',
    'The Virtues tray and deck grids have twice the space between cards.',
    'Card spotlights dim the backdrop further and show a selectable upgrade row for Core cards and Heroic Energy.',
    'Duplicate relics stack with a copy count in the top-bar Relic Deck. Main Deck discards appear newest first.'
  ]},
  {version:'Beta v270', previousVersion:'Beta v23.43', tags:['ux','visual'], notes:[
    'Continuing an adventure fades to black over one second as the menu accelerates offscreen. The Act and full party appear before the phase.',
    'The Virtues tray stays on the left, centers vertically, and fits its cards on a translucent panel. Completed Virtues remain in grayscale.',
    'Perform Virtues uses smaller card previews and supports dragging eligible cards to the selected Virtue. Scrolling anywhere on the screen scrolls the deck.',
    'Virtue instructions appear above the card. Improve animates the flip and shows adjacent tiers at 80% size. Dimmed cards stay at normal size.',
    'Reaver’s accent shades use a consistent red palette.'
  ]},
  {version:'Beta v269', previousVersion:'Beta v23.42', tags:['ux','visual'], notes:[
    'Chosen pairs take 600 ms to reach the center as Perform Virtues slides in. The deck starts at the top and scrolls to their landing slots during the spotlight.',
    'Virtue effects smoothly scroll to their destination when it is offscreen. The Ability Deck heading shows counts by type and keeps its focus outline for keyboard navigation.',
    'Reaver’s accents and reward highlights use a saturated red.'
  ]},
  {version:'Beta v268', previousVersion:'Beta v23.41', tags:['visual','ux'], notes:[
    'The screen dims before Perform Virtues slides in, and the chosen pairs fly to the center during the transition.',
    'Reaver’s accent is a stronger red.'
  ]},
  {version:'Beta v267', previousVersion:'Beta v23.40', tags:['ux','visual'], notes:[
    'Card help shows action quantities and updated wording for actions, ranges, and Enhancement.',
    'Your selected Rewards use a stronger highlight and glow in your hero’s class color. Ability cards on the Rewards board grow 10 percentage points more on hover.',
    'Reaver’s accent is a warmer red.'
  ]},
  {version:'Beta v266', previousVersion:'Beta v23.39', tags:['visual','ux'], notes:[
    'Dropped reward pairs immediately fly back to their slots and the drop box stays softly highlighted until they land.',
    'Your selected reward pairs glow gold. Selected pairs on the sides fade in and out.',
    'The Rewards instruction says “Drag one pair from each row here” or “Drag two pairs from each row here.” Virtues grow 10 percentage points less on hover.',
    'Spotlighted cards reach the center within 100 ms at normal speed.'
  ]},
  {version:'Beta v265', previousVersion:'Beta v23.38', tags:['visual','bugfix'], notes:[
    'The finishing blow highlights the hero and final enemy, then slows to quarter speed before Combat Won.',
    'Triggered cards grow and glow for a 300 ms animation that follows their movement.',
    'Battle Trance and other In-Play cards turn in place when activating, including during hand reflow. Damage shake grows 10% per point above 1.',
    'The Rewards board tells you how many pairs to drag from each row to the middle.'
  ]},
  {version:'Beta v264', previousVersion:'Beta v23.37', tags:['bugfix','visual','ux'], notes:[
    'Battlefield Hover Growth starts when the cursor moves onto a piece, including after targeting.',
    'HP counts in single points in 300 ms or less, including on enlarged characters. Damage and healing badges keep their size during Hover Growth.',
    'Damage shake intensity rises 50% faster with damage.'
  ]},
  {version:'Beta v263', previousVersion:'Beta v23.36', tags:['visual'], notes:['Damage numbers grow by 2.5% per point above 1 damage.']},
  {version:'Beta v262', previousVersion:'Beta v23.35', tags:['bugfix','ux'], notes:['Dismissing a card spotlight keeps its submenu open.']},
  {version:'Beta v261', previousVersion:'Beta v23.34', tags:['visual','ux'], notes:[
    'Cards travel from their slot into the spotlight and back. Inspection shows help at 500 px tall for cards and 750 px for enemies when the screen has room.',
    'Hover Growth is a 120%–200% slider with a 160% default. Enemies grow 10 points less and submenu cards grow 10 points more.',
    'Tactical help uses the blue stripe from card art. Card type help explains when cards take effect and leave play.',
    'Combat effects remain above hovered battlefield cards and follow their size. Unplayable hand cards have no glow.',
    'In-Play activation turns the card sideways in place, resolves its effects, then slides it to the stack.',
    'Reaver’s Fervor lets you directly choose a card to lose or skip. Hovering a card during a loss or discard choice shows its removal symbol.',
    'Hover Growth waits for you to move onto a card after making a choice. Ready effects have a larger golden glow.',
    'Click away from the cards to dismiss card submenus, including the hero tab.'
  ]},
  {version:'Beta v260', previousVersion:'Beta v23.33', tags:['visual','ux','multiplayer'], notes:[
    'Hover Growth uses the card’s current size. It defaults to 140% and can be adjusted from 110% to 180%.',
    'Click or tap a card to spotlight it at 200 pixels wide in the center. Click or tap again to dismiss it.',
    'Activated In-Play cards stay in place until their effects resolve, then move to the spent stack.'
  ]},
  {version:'Beta v259', previousVersion:'Beta v23.32', tags:['visual','ux'], notes:[
    'Activated In-Play cards slide all the way into their stack slot.',
    'Dragged cards trail the pointer a little more.'
  ]},
  {version:'Beta v258', previousVersion:'Beta v23.31', tags:['bugfix','rules','ux'], notes:[
    'Push works on Thick Mist and other locations without HP.',
    'Hover Growth begins immediately, with the optional delay for spent cards still available.',
    'Dragged cards ease toward the pointer with a little inertia.'
  ]},
  {version:'Beta v257', previousVersion:'Beta v23.30', tags:['ux','visual'], notes:[
    'Discard and Loss animations begin at the card’s current size.',
    'Hover Growth expands quickly and eases to a stop. Cards shrink more slowly and can shrink while another card grows.',
    'Cards already in hand and the separators slide and resize as drawn cards arrive. Hide Spent keeps cards visible as their sections move.',
    'Vulnerable breaks apart an orange shield. Spotlights, including Hit, Miss, and Crit, appear above the interface.',
    'Playable hand cards and ready In-Play activations glow soft blue. Yellow condition glows take precedence.',
    'Focus and Mana trackers pulse when their tokens are gained.'
  ]},
  {version:'Beta v256', previousVersion:'Beta v23.29', tags:['ux'], notes:[
    'On desktop, play cards from your hand by dragging them or using the Play Card shortcut. Clicking a card no longer selects it.'
  ]},
  {version:'Beta v255', previousVersion:'Beta v23.28', tags:['ux','visual'], notes:[
    'The source card stays highlighted while targeting and keeps any Hover Growth until targeting ends.'
  ]},
  {version:'Beta v254', previousVersion:'Beta v23.27', tags:['visual'], notes:[
    'Targeting arrows have a translucent glow, wispy trails, and a luminous tip.'
  ]},
  {version:'Beta v253', previousVersion:'Beta v23.26', tags:['ux','visual'], notes:[
    'Hover Growth preserves a dragged card’s enlarged size and highlight. Scrolling works even over a grown card.',
    'Targeted cards stay in place. A textured arrow curves from the card’s center to the cursor, and hovering a valid target shows the attack forecast.',
    'Virtue choices scroll smoothly to their section. The Add panel slides open and closed, and unchosen cards fade out when you make a pick.'
  ]},
  {version:'Beta v252', previousVersion:'Beta v23.25', tags:['ux','visual'], notes:[
    'Desktop drags pick up the card itself, including both cards in a reward pair. Target arrows and forecasts still guide combat drops.'
  ]},
  {version:'Beta v251', previousVersion:'Beta v23.24', tags:['stats'], notes:[
    'Biggest Hit and area attack totals include full damage and show the amount that was overkill.'
  ]},
  {version:'Beta v250', previousVersion:'Beta v23.23', tags:['visual'], notes:[
    'Thrown swords grow 5% for each point of attack above 1.',
    'Lethal attacks show the full hit and can roll HP below zero. The recap tracks overkill separately.',
    'Enemy outlines, attack origins, and effects follow enemies that move during their turn.'
  ]},
  {version:'Beta v249', previousVersion:'Beta v23.22', tags:['visual'], notes:[
    'Activated In-Play cards turn sideways before sliding into the stack.',
    'Loss and Discard badges appear with the X or arrow when a card effect removes cards from hand.'
  ]},
  {version:'Beta v248', previousVersion:'Beta v23.21', tags:['visual','bugfix'], notes:[
    'Lethal hits show 0 HP at impact, then the enemy and its Intentions fade together.',
    'Surviving enemies advance after the death animation and before the next effect.',
    'Cleanup cards fly straight to Discard and update its count on arrival. Cleanup and the standard five-card draw skip their badges.',
    'HP counts up or down as the healing or damage badge appears.',
    'Blind centers the slashed purple eye and briefly tints the character purple.',
    'Simultaneous badges stay centered together above the character.',
    'Curses fly straight to their pile. The pile flashes purple as the Curse badge and hero reaction play.',
    'Intentions fade in place when their target rank is empty.'
  ]},
  {version:'Beta v247', previousVersion:'Beta v23.20', tags:['visual'], notes:[
    'Gaining Keen shows a glinting sword centered on the character and a gold glow.',
    'The Energy tracker flashes as the card creates Energy.'
  ]},
  {version:'Beta v246', previousVersion:'Beta v23.19', tags:['visual','ux'], notes:[
    'Energy turns sideways and glows in place. The player board resizes when the card slides into the stack.',
    'The player board holds its layout until lost or discarded cards reach their piles.',
    'Draw, Discard, and Loss use icon badges with card counts. The old combat text popups were removed.'
  ]},
  {version:'Beta v245', previousVersion:'Beta v23.18', tags:['visual','ux'], notes:[
    'Card effects animate in order. Quick Slash finishes its attack before drawing cards.',
    'Energy rises from the card, the tracker flashes and updates, then the card moves into its stack.',
    'Blind shows a glowing purple eye slash on gain and when it causes an attack to miss.',
    'Loss and Discard marks cover the full hand card before departure. Enlarged hover cards keep their hit area and size when selected.',
    'Token animations last 0.6 seconds. A badge shows each gain as the token appears on its recipient.'
  ]},
  {version:'Beta v244', previousVersion:'Beta v23.17', tags:['visual'], notes:[
    'Map hexes shrink back into place when the pointer leaves, with a quick fade for their preview cards.',
    'Rewards cards deal at their previous speed again.',
    'Combat card previews animate smoothly before laying out their help boxes.',
    'Bleed uses blood-red effects and enemies flash red when an attack damages them.',
    'Sideways cards keep their stack order while moving.',
    'In-Play cards turn when activated and turn back if their activation is canceled.',
    'Hand cards show a red X for Loss or a gray down arrow for Discard before moving to their piles.',
    'Intention cards turn into swords as they fly toward the heroes they target.',
    'Combat previews show exact hit-check odds for conditional effects.'
  ]},
  {version:'Beta v243', previousVersion:'Beta v23.16', tags:['visual'], notes:[
    'Rewards cards keep their artwork brightness on hover and in the enlarged preview.'
  ]},
  {version:'Beta v242', previousVersion:'Beta v23.15', tags:['visual'], notes:[
    'Healing surrounds the character with green light and shows the actual HP restored above their card.'
  ]},
  {version:'Beta v241', previousVersion:'Beta v23.14', tags:['visual','ux','bugfix'], notes:[
    'Energy travels from the producing card to the tracker. Auto-Activate waits for RED and start-of-turn effects.',
    'Sword strikes animate per attack or together for an area attack. Vilkatrax breathes across all ranks.',
    'X-cost previews show damage and token ranges for spending zero through maximum Energy.',
    'Rewards deal at half speed and use consistent hover highlighting. Combat wins sweep the battlefield down into the transition.',
    'Poison sickens character art with green vapor and rising bubbles.'
  ]},
  {version:'Beta v240', previousVersion:'Beta v23.13', tags:['visual'], notes:[
    'Poison and Bleed play their battlefield effects when they deal damage.',
    'Focus draws red sparks inward and Mana sends blue wisps spiraling upward.'
  ]},
  {version:'Beta v239', previousVersion:'Beta v23.12', tags:['visual','ux'], notes:[
    'Characters animate when they gain or receive a token. Token counts update after the effect finishes.',
    'Purple tendrils appear around a hero receiving a Curse before the card enters its pile.'
  ]},
  {version:'Beta v238', previousVersion:'Beta v23.11', tags:['visual','ux','bugfix'], notes:[
    'Stealth dodges shroud the character in black mist and show a Dodged! badge.',
    'Combat transitions wait for the final enemy to finish dying and leave the battlefield visible for one more second.',
    'Rank damage forecasts update as Intention cards arrive. Solo forecasts use the hero’s defenses in every rank, and the badges use the standard battlefield control frame.',
    'Enemy flips spotlight the tray and its overlays at the moment the enemy flips.',
    'Attack tokens stay visible until impact, and start-of-turn token changes follow their effects.',
    'Cessario flips on the same turn he frees the final Caged Spirit.',
    'Hovering an Intention shows its highlight alongside the red targeting glow.',
    'Reward cards deal in a quick stagger, independently of the combat animation queue.'
  ]},
  {version:'Beta v237', previousVersion:'Beta v23.10', tags:['ux','bugfix'], notes:[
    'Previews have their own settings section, with toggles for battlefield hover previews and a longer hover delay for spent cards.',
    'Enemy targeting prompts explain the effect. Hover or focus a valid target to see the forecast.',
    'Greyed-out, unreachable map hexes no longer open previews.'
  ]},
  {version:'Beta v236', previousVersion:'Beta v23.9', tags:['rules','bugfix','visual'], notes:[
    'The Heart of Corruption summons the four Corrupted Heroes in random order as soon as it flips.',
    'Enemies move aside before summons arrive, and unplayed hand cards visibly move to Discard during hero-turn cleanup.',
    'All damage shakes the target. True damage uses a black badge, Poison uses green, and Bleed uses dark red.'
  ]},
  {version:'Beta v235', previousVersion:'Beta v23.8', tags:['visual','ux'], notes:[
    'Attack damage shakes the target and scales the damage number and animation length. Hits of 10 or more also shake the battlefield.',
    'Stealth dodges fade out and back in. Fully blocked hits give the target a steel sheen and glint.'
  ]},
  {version:'Beta v234', previousVersion:'Beta v23.7', tags:['feature','ux'], notes:[
    'Recaps show multi-target hit totals, damage and token rates per round, peak token stacks, and counts by Virtue.',
    'Enemy and Location stats show total and average damage. Boss faces and Corrupted Heroes are grouped, and enemy cards use tray-free artwork when available.',
    'Attack damage added by tokens is tracked separately from Bleed and Poison damage over time.'
  ]},
  {version:'Beta v233', previousVersion:'Beta v23.6', tags:['ux','visual'], notes:['Optional cost prompts name the payoff and show the cost and effect with their game icons.','Lightbringer’s Zeal performs a self-heal when no eligible hero needs healing.']},
  {version:'Beta v232', previousVersion:'Beta v23.5', tags:['ux','bugfix','visual'], notes:['Targeted cards require you to choose a target, even when only one enemy remains.','Arcane Brilliance is the only card that glows while waiting for its in-play effect.','Hit-check spotlights show Crit! when the revealed card is a critical hit.']},
  {version:'Beta v231', previousVersion:'Beta v23.4', tags:['bugfix','visual'], notes:['Light of War glows when you have Power or an enemy is marked. Mark-based cards glow when a marked target is in their range.']},
  {version:'Beta v230', previousVersion:'Beta v23.3', tags:['bugfix','visual','ux'], notes:[
    'Wavecaller and other cards glow yellow when their conditional effects are met, including Power costs, marked targets, and tracker thresholds.',
    'Cards and separators slide when Hide Spent changes the combat layout.',
    'The Energy display sits beside Focus and Mana regardless of where the pile buttons are placed.'
  ]},
  {version:'Beta v229', previousVersion:'Beta v23.2', tags:['ux'], notes:['The combat hand button shows the current hero’s name and still toggles Hide Spent.']},
  {version:'Beta v228', previousVersion:'Beta v23.1', tags:['bugfix','ux','visual'], notes:[
    'Destroyed Locations use the enemy death animation.',
    'Hero Tough and Keen stay visible through the Enemy Turn and clear during the next Hero Turn.',
    'H toggles Hide Spent. Sideways Energy and In-Play cards stay accessible by scrolling their rows.'
  ]},
  {version:'Beta v227', previousVersion:'Beta v23', tags:['feature','ux','visual','bugfix'], notes:[
    'RED plays at the start of the Hero Turn. Ready Energy and new cards arrive during RED, and cards animate into their spent stacks.',
    'Auto-Activate Energy works on all ready Energy cards without an activation effect.',
    'X-cost cards offer zero, a custom amount, or the maximum in the Energy area. With no Energy, they play for zero.',
    'Campfire healing has a five-second scene with a flipping token and HP gains on the hero tabs.',
    'Cards glow as their triggered effects resolve. Heroic Energy glows when it can downgrade, and pending card effects glow while they wait.',
    'Empty combat piles are grey and disabled. Mobile shows counts beside nonempty pile icons. Location HP sits outside the artwork.'
  ]},
  {version:'Beta v226', previousVersion:'Beta v22.11', tags:['bugfix','visual','ux'], notes:['Zenith flips from its two region fronts to the Heart of Corruption and Cursed Pillar. Completed hexes no longer open previews.','The clock shows the total time for each act alongside its phase times.']},
  {version:'Beta v225', previousVersion:'Beta v22.10', tags:['feature','ux'], notes:['Settings can auto-activate ready relics without a “When Activated” effect at the start of each Hero Turn.']},
  {version:'Beta v224', previousVersion:'Beta v22.9', tags:['rules','balance','bugfix','ux'], notes:['Lightbringer’s Zeal now heals at the start of the Hero Turn. Both sides show the new timing.','Unleashed Spirits can be targeted, hit, and gain tokens without taking damage.','Adjacent and consecutive effects prioritize enemies with HP, Locations with HP, enemies without HP, then Locations without HP.','Required hand choices resolve automatically when only one card remains.']},
  {version:'Beta v223', previousVersion:'Beta v22.8', tags:['bugfix','visual'], notes:['The damage breakdown opens above the battlefield and Move controls.']},
  {version:'Beta v222', previousVersion:'Beta v22.7', tags:['rules','bugfix'], notes:['When a Location is the starting target, consecutive effects include enemies in its rank first. An empty rank leaves the Location as the only target.']},
  {version:'Beta v221', previousVersion:'Beta v22.6', tags:['ux','accessibility'], notes:['Hover preview growth can be adjusted from 25% to 200% of the standard increase.']},
  {version:'Beta v220', previousVersion:'Beta v22.5', tags:['bugfix','rules','visual'], notes:['Light Ripple asks separately where to deal 3 damage and where to apply Blind. Locations count for targeting and area effects in their current rank, and are adjacent to enemies only in that rank.','Enemy summons and flips play during the action that caused them, before the next enemy starts.','Combat cards expand to fill the available tray space, spent cards stay visible, and empty piles have no hover preview. Settings can move the pile buttons beside End Turn.','Either-or effects automatically resolve the sole usable option. Ward blocks one Mark, other negative token, or Curse per Ward spent.','Single-hero runs use a Proceed button for both Rewards handoffs. Parties with multiple heroes still advance automatically.']},
  {version:'Beta v219', previousVersion:'Beta v22.4', tags:['ux','visual','bugfix'], notes:['Rewards pause for one second before Performing Virtues and after the final Virtue. Starting Ranks slides in as part of Act I Rewards. Undo returns to Performing Virtues and waits for you to proceed.']},
  {version:'Beta v218', previousVersion:'Beta v22.3', tags:['ux'], notes:['Settings use the standard card preview size and hover timing.']},
  {version:'Beta v217', previousVersion:'Beta v22.2', tags:['ux'], notes:['The map submenu is now titled Minimap.']},
  {version:'Beta v216', previousVersion:'Beta v22.1', tags:['visual'], notes:['Enemy cards with trays now use tray-free artwork in map previews.']},
  {version:'Beta v215', previousVersion:'Beta v22', tags:['feature','visual','ux','multiplayer'], notes:['Rewards slide into Performing Virtues as soon as everyone has chosen their pairs. Heroes ready automatically after completing their Virtues, and the party proceeds once everyone is ready.','The Virtue earned from a fight is spotlighted after the reward board is dealt. Improve spotlights the card and flips it to its upgraded face.','Reward deals and map travel transition smoothly. Attacks end at impact, and Curses and hit checks use spotlights. Hit checks flip and show the result below the card for one second.','Combat piles highlight as cards leave or arrive. Both the Discard and Deck highlight together during a reshuffle.']},
  {version:'Beta v214', previousVersion:'Beta v21.18', tags:['visual','feature'], notes:['Claimed reward pairs are spotlighted together before moving to the deck and Virtue rack. Refine cuts away the removed card, Alter and Hone flip to the replacement, and Discover and Add spotlight the new card before it joins the deck.']},
  {version:'Beta v213', previousVersion:'Beta v21.17', tags:['visual','ux'], notes:['Exhausted hero tabs are grayscale. Ready heroes show READY in the hand and Energy space without widening the tab.']},
  {version:'Beta v212', previousVersion:'Beta v21.16', tags:['bugfix','visual'], notes:['When an exhausted hero takes damage, the hit animation finishes before the party is prompted to lose Energy.']},
  {version:'Beta v211', previousVersion:'Beta v21.15', tags:['bugfix','visual','ux','multiplayer'], notes:['The first Map transition now fades directly into map creation without flashing the finished map.','On mobile, the Beta label sits beside the title, battlefield zoom cycles through 1×, 1.5×, and 2×, and the map stops at its horizontal edges.','Reaver’s Fervor prompts you to select a card from your hand when readying. The loss resolves when the party ends the turn.']},
  {version:'Beta v210', previousVersion:'Beta v21.14', tags:['feature','bugfix','ux'], notes:['On mobile, the battlefield zoom button enlarges the board by 50% and lets you swipe across it. The menu buttons sit above the nav and clock, and the combat dashboard shares a row with Ready.','Mobile token badges shrink into rows to fit their cards, and Location HP sits beside the artwork.','The Intention Deck is a static pile on desktop and mobile. Hit checks show the result for half a second while the drawn card stays face down, then move it to discard.']},
  {version:'Beta v209', previousVersion:'Beta v21.13', tags:['bugfix','visual','ux'], notes:['Phase and act transitions fade to black before showing the next screen. Battlefield range names now use symbols alone.','On mobile, tap a map hex to preview it, then tap Travel to choose it. The toolbar, battlefield frame, combat dashboard, starter decks, and tapped card previews fit more comfortably on phones.','Offline Continue shows the hero count, each hero’s name and portrait, and the phase. Combat also shows the encounter name.']},
  {version:'Beta v208', previousVersion:'Beta v21.12', tags:['visual'], notes:['The opening begins with a three-second creator credit on black, followed by 1.5-second fades and half-second gaps. The subtitle sits closer to the logo, with larger text on desktop and a single line on phones.']},
  {version:'Beta v207', previousVersion:'Beta v21.11', tags:['visual'], notes:['The opening background, title, and subtitle each fade in over two seconds, with one second between fades. The menu fades in after the final pause.']},
  {version:'Beta v206', previousVersion:'Beta v21.10', tags:['visual'], notes:['The other menu buttons fade out during the dropdown slide and fade back in after the selected button returns. The Video Game subtitle is 3 pixels larger.']},
  {version:'Beta v205', previousVersion:'Beta v21.9', tags:['visual','ux'], notes:['Start and Join slide into the first spot below the main menu subtitle before the dropdown appears. The logo stays visible.']},
  {version:'Beta v204', previousVersion:'Beta v21.8', tags:['visual'], notes:['The Video Game subtitle fades in above the main menu buttons after the logo settles.']},
  {version:'Beta v203', previousVersion:'Beta v21.7', tags:['visual','ux'], notes:['The opening sequence fades in the region art, introduces the logo at center, then moves it into place before the menu buttons appear.','Continue uses full-width hero artwork with a slate-gray fade. An open Start or Join dropdown moves to the top and temporarily hides the other menu options.']},
  {version:'Beta v202', previousVersion:'Beta v21.6', tags:['ux'], notes:['The saved-adventure replacement question appears below the hero count with Yes and No buttons.']},
  {version:'Beta v201', previousVersion:'Beta v21.5', tags:['ux'], notes:['Continue shows the hero you’ll return to in offline and online adventures.']},
  {version:'Beta v200', previousVersion:'Beta v21.4', tags:['visual'], notes:['Continue uses an almost-white highlight with a soft gold tint.']},
  {version:'Beta v199', previousVersion:'Beta v21.3', tags:['visual'], notes:['Continue uses gold again, menu buttons have light gray outlines, and the logo’s black glow is half as strong.']},
  {version:'Beta v198', previousVersion:'Beta v21.2', tags:['visual','ux'], notes:['The main menu slides away before the adventure or stats screen arrives. Returning to the menu fades through black.','Continuing a save shows the current phase and, in combat, the current turn and round. The Continue subtitle lists Combat before the encounter.','The desktop logo is larger with a black outer glow, and gray borders frame the menu buttons.']},
  {version:'Beta v197', previousVersion:'Beta v21.1', tags:['visual','ux'], notes:['Continue takes the top spot and the main highlight when a run is saved. The main menu uses the same button and submenu styles as the rest of the game.']},
  {version:'Beta v196', previousVersion:'Beta v21', tags:['visual','ux'], notes:['The main menu centers the title and menu buttons over brighter region art that crossfades once a minute.','Start Adventure and Join Adventure expand in place. Continue shows the act, the account button opens Account Settings, and Settings and Rulebook use icons below the main options.']},
  {version:'Beta v195', previousVersion:'Beta v20.5', tags:['rules'], notes:['An enemy attack on an empty rank is an automatic miss. It spends Blind and any other applicable attacker tokens and skips the Main Deck hit check.']},
  {version:'Beta v194', previousVersion:'Beta v20.4', tags:['visual'], notes:['Transition cards share the nav bar palette. Rewards is teal, Map is purple, and Combat is red. Act titles stay gold.']},
  {version:'Beta v193', previousVersion:'Beta v20.3', tags:['visual'], notes:['Act transitions display Rewards beneath the act title. Map stands alone, and Combat displays the encounter name beneath it. Each title card holds for one second at normal speed.']},
  {version:'Beta v192', previousVersion:'Beta v20.2', tags:['visual'], notes:['Act titles appear after the screen fades fully to black, followed by Rewards. Phase banners introduce Map and Combat, then show the encounter name before the fight begins.']},
  {version:'Beta v191', previousVersion:'Beta v20.1', tags:['stats'], notes:['Phase timing groups choosing pairs, performing Virtues, and setting ranks under Rewards.']},
  {version:'Beta v190', previousVersion:'Beta v20', tags:['feature','stats'], notes:['Run recaps, Stats & History, and the clock submenu show time by act and phase.','Hero recaps break down Attack, True, and Token damage and credit Poison and Bleed to the hero who applied them.','Action counts show how many times each effect occurred and its total value. Token stats show individual gains, applications, and damage effects.']},
  {version:'Beta v189', previousVersion:'Beta v19.2', tags:['visual'], notes:['Nav bar chevrons are framed in the colors of their phases.']},
  {version:'Beta v188', previousVersion:'Beta v19.1', tags:['visual','ux'], notes:['The nav bar highlights Rewards in blue-green, Map in purple, and Combat in red, with chevrons indicating where the current phase sits.','Reward selection instructions appear above the arrow on the reward board. The combat round and turn sit beside the encounter name.']},
  {version:'Beta v187', previousVersion:'Beta v19', tags:['feature','visual','ux'], notes:['The run nav bar marks four acts and shows the current Rewards, Map, or Combat step. It distinguishes choosing rewards from performing Virtues and shows the encounter and round during combat.','Each act opens with a title card. Between fights, combat animations finish before Combat Won, the act title, and the next reward deal.']},
  {version:'Beta v186', previousVersion:'Beta v18.11', tags:['visual','ux'], notes:['Second Heroic Energy sits below the starter deck on desktop. The uncropped portrait fills the width of the left column above the difficulty options.']},
  {version:'Beta v185', previousVersion:'Beta v18.10', tags:['visual','ux'], notes:['Desktop hero setup shows the full hero portrait. Identical Strikes, Defends, and Basic Energy stack in the starter deck with a visible copy count.']},
  {version:'Beta v184', previousVersion:'Beta v18.9', tags:['visual','ux'], notes:['Desktop hero setup displays Normal and all three difficulty modifiers together without an inner scrollbar.']},
  {version:'Beta v183', previousVersion:'Beta v18.8', tags:['visual','ux'], notes:['Hero selection shows the full-width portrait, each player’s difficulty modifiers, and separate Ability and Energy rows for the starter deck.','Second Heroic Energy has a single row of choices. The Upgrades submenu shows each card’s progression and dims tiers below the starting tier.','The setup toolbar shows the version and Choose Your Hero, with the shared decks on the right.']},
  {version:'Beta v182', previousVersion:'Beta v18.7', tags:['tools','visual','ux'], notes:['Hex previews appear on the route-selection map only.','Combat hero tabs put the portrait, hero details, hand count, and Energy count in one hero-colored frame.','Debug has a Previous Phase button that restores the run to the point just before the phase changed.']},
  {version:'Beta v181', previousVersion:'Beta v18.6', tags:['visual','ux'], notes:['Combat hero tabs show hand and Energy counts in separate grey and green badges, with the card back and Energy gem to the left of the numbers.','Player Reference uses the same spacing as the other top-bar icons. The map uses a hexagon, and a grey badge shows the run time next to a clock. The Ping and Decks shortcuts still work with their top-bar buttons removed.']},
  {version:'Beta v180', previousVersion:'Beta v18.5', tags:['visual'], notes:['Top-bar menus now share the dark submenu surface, outline, and header divider. The combat dashboard button is labeled In-Play.','End Hero Turn displays just its label. The Proceed shortcut still works.']},
  {version:'Beta v179', previousVersion:'Beta v18.4', tags:['visual'], notes:['Combat dashboard buttons have individual borders and sit directly over the battlefield background.']},
  {version:'Beta v178', previousVersion:'Beta v18.3', tags:['visual','ux'], notes:['The framed combat dashboard groups Focus, Mana, the Energy tracker, and the card piles. Deck, Energy Deck, Discard, and Loss use the same hover preview as In-Play, with icons beside each pile label.']},
  {version:'Beta v177', previousVersion:'Beta v18.2', tags:['visual'], notes:['The dedicated combat preview is titled In-Play, with the card counts directly below.']},
  {version:'Beta v176', previousVersion:'Beta v18.1', tags:['ux'], notes:['The In Play preview shows counts for the card types present. Dismiss the preview by clicking away or pressing Escape.']},
  {version:'Beta v175', previousVersion:'Beta v18', tags:['visual','balance','rules','bugfix'], notes:['Updated 271 ability, Energy, and Relic faces to the December 2 exports.','Aggressive, Tactical, Enhancement, and Sustain are distinct ability types. Loss is the only trait. The rulebook and player reference explain the new card labels.','Updated type-based effects for Pathfinder, Spellslinger, and Adept. Warding Web grants Ward when refreshed, including during RED.']},
  {version:'Beta v174', previousVersion:'Beta v17.3', tags:['visual','ux'], notes:['Map previews grow from the hovered hex and dim the board behind it. The starting enemies and Virtue adapt to the space around that hex.']},
  {version:'Beta v173', previousVersion:'Beta v17.2', tags:['bugfix','tools','visual','ux'], notes:['Developer Undo history for offline adventures now survives a page refresh.','Map previews center the hex and place the starting enemies and Virtue on opposite sides.']},
  {version:'Beta v172', previousVersion:'Beta v17.1', tags:['visual','ux'], notes:['Hovering a map hex lifts it above its original center. Enemy and Virtue cards use the surrounding space that keeps them fully visible and as large as possible.','The map intro keeps the current hero’s background and glides into the starting view after the campfire lands.']},
  {version:'Beta v171', previousVersion:'Beta v17', tags:['feature','visual','ux','multiplayer'], notes:['The map assembles on first entry. Reachable routes flip open automatically. Hover a whole hex to see its enemies and Region Bonus, then click to travel. Online parties travel after everyone chooses the same path.','The campfire moves with the party, glows yellow while available and red after use, and explains Party Heal on hover. The map distinguishes skipped paths and completed fights.']},
  {version:'Beta v170', previousVersion:'Beta v16.9', tags:['ux','tools'], notes:['Patch Notes now classifies and tags every release. Historical builds follow the Major and Minor numbering rules, and old run versions link to their new labels.']},
  {version:'Beta v169', previousVersion:'Beta v16.8', tags:['visual','ux'], notes:['Move and Swap controls are smaller and more transparent. Desktop players can click or drag reward pairs to select them. Click either card in a selected side pair to deselect it.']},
  {version:'Beta v168', previousVersion:'Beta v16.7', legacy:'v167', tags:['visual','ux','feature'], notes:['Enemy trays preview as one piece with their Intention help and scaled damage badges. The highlight wraps over the entire tray.','Hero trays enlarge to 120% with aligned HP, tokens, and token help.','Settings can hide preview help boxes.']},
  {version:'Beta v167', previousVersion:'Beta v16.6', legacy:'v166', tags:['rules','ux'], notes:['The Location help box explains targeting, Push, tokens, and area effects.']},
  {version:'Beta v166', previousVersion:'Beta v16.5', legacy:'v165', tags:['visual','ux'], notes:['Intentions targeting your rank glow red.']},
  {version:'Beta v165', previousVersion:'Beta v16.4', legacy:'v164', tags:['ux','visual','tools'], notes:['Version labels now use v followed by the release number. Locations highlight when hovered and carry that highlight into the preview.']},
  {version:'Beta v164', previousVersion:'Beta v16.3', legacy:'v163', tags:['visual','rules','ux'], notes:['Battlefield previews keep live HP, tokens, and Intention damage visible. Enemy hover outlines cover the whole tray, and Intention help only describes the Intention.','Move and Swap span the bottom third of eligible slots. Removed the soft rank border. Updated the Curse description.']},
  {version:'Beta v163', previousVersion:'Beta v16.2', legacy:'v162', tags:['ux','visual'], notes:['Cards with lower Energy costs glow yellow, and cards with higher costs glow red. The current cost stays visible in previews.']},
  {version:'Beta v162', previousVersion:'Beta v16.1', legacy:'v161', tags:['feature','rules','ux','visual'], notes:['Battlefield previews scale with their pieces. Enemies highlight on hover and explain their effects, and Location HP uses a grey frame.','Cards glow yellow when a bonus breakpoint is met. Card glows are half as wide.']},
  {version:'Beta v161', previousVersion:'Beta v16', legacy:'v160', tags:['feature','bugfix','tools','visual'], notes:['Red playability and yellow conditional glows are visible on cards in the hand before hovering.','Debug can toggle Infinite Health for individual heroes.']},
  {version:'Beta v160', previousVersion:'Beta v15.18', legacy:'v159', tags:['ux','visual'], notes:['Playability warnings appear above the card. Blocked cards glow red and ready conditional effects glow yellow. Glows move with the card.']},
  {version:'Beta v159', previousVersion:'Beta v15.17', legacy:'v158', tags:['bugfix','visual'], notes:['Hover-only card messages, Virtue previews, and help boxes appear after the card finishes enlarging.']},
  {version:'Beta v158', previousVersion:'Beta v15.16', legacy:'v157', tags:['visual','ux'], notes:['Heroic Energy flips to its basic face when downgraded. Combat card previews drop the Resolved and Spent labels.']},
  {version:'Beta v157', previousVersion:'Beta v15.15', legacy:'v156', tags:['ux','visual'], notes:['Desktop card actions appear when the card has finished enlarging and the pointer is over its bottom half.']},
  {version:'Beta v156', previousVersion:'Beta v15.14', legacy:'v155', tags:['feature','ux','visual'], notes:['Hover now enlarges the card itself and returns it to its original slot when you move away.']},
  {version:'Beta v155', previousVersion:'Beta v15.13', legacy:'v154', tags:['visual'], notes:['Card faces and previews now have an 8 px corner radius.']},
  {version:'Beta v154', previousVersion:'Beta v15.12', legacy:'v153', tags:['ux','visual'], notes:['Desktop Rewards pairs are selected by clicking. On mobile, tap a card to preview it or drag the pair to select it.']},
  {version:'Beta v153', previousVersion:'Beta v15.11', legacy:'v152', tags:['feature','ux','visual'], notes:['On touch screens, tap a card face to preview it. Rewards pairs are selected by dragging them to the center. Intention cards appear beside their enemies on mobile.']},
  {version:'Beta v152', previousVersion:'Beta v15.10', legacy:'v151', tags:['visual','ux'], notes:['Confirm Ranks now uses the same bottom-right footer as the Rewards proceed buttons.','The title sits directly above the Starting Ranks board, which sits higher when the screen has room.']},
  {version:'Beta v151', previousVersion:'Beta v15.9', legacy:'v150', tags:['ux','visual'], notes:['Starting Ranks has a hero-specific title and a frame fitted to the board. Choose positions on the board and confirm from the heading.']},
  {version:'Beta v150', previousVersion:'Beta v15.8', legacy:'v149', tags:['ux','visual'], notes:['On mobile, Virtues appear in a row above the decks during Rewards resolution.']},
  {version:'Beta v149', previousVersion:'Beta v15.7', legacy:'v148', tags:['ux','visual'], notes:['During Rewards resolution, Virtues stay in a column on the left and gray out when completed. Deck and Add cards wrap at the 200 px desktop size.']},
  {version:'Beta v148', previousVersion:'Beta v15.6', legacy:'v147', tags:['visual','ux'], notes:['Selected Rewards pairs show Virtues and Ability cards at the same width, up to the 200 px desktop standard.','Desktop submenu cards are 100 px wide. Decks, piles, and hero previews size themselves to their visible cards.']},
  {version:'Beta v147', previousVersion:'Beta v15.5', legacy:'v146', tags:['feature','ux','visual'], notes:['The Rewards board scales to fit all twelve reward pairs. Click a pair to select or deselect it. The six Add choices also fit in one row.']},
  {version:'Beta v146', previousVersion:'Beta v15.4', legacy:'v145', tags:['bugfix','ux'], notes:['Clicking a hovered card keeps its preview open. Selecting a second Heroic Energy updates the highlight without replaying the preview animation.']},
  {version:'Beta v145', previousVersion:'Beta v15.3', legacy:'v144', tags:['feature','ux'], notes:['Hero selection shows each Core card’s full upgrade path from its starting tier through tier IV.']},
  {version:'Beta v144', previousVersion:'Beta v15.2', legacy:'v143', tags:['bugfix','ux','visual'], notes:['Card faces no longer open previews when clicked.','Hover previews keep the card highlight and reposition help boxes near screen edges.','Hero portraits fill the selection tiles.']},
  {version:'Beta v143', previousVersion:'Beta v15.1', legacy:'v142', tags:['feature','ux','accessibility'], notes:['Use the arrow keys to cycle through available heroes. Hero portraits keep the same size before and after selection, and chosen difficulty modifiers highlight their rules. Core upgrades and Heroic Energy cards now resize to fit the desktop setup screen.']},
  {version:'Beta v142', previousVersion:'Beta v15', legacy:'v141', tags:['visual','ux'], notes:['Desktop cards use 200 px faces, with combat scaling down to 100 px. Standard Preview grows to 250 px and Small Preview takes 75 px submenu cards to 200 px. Previews ease out and shrink twice as fast.']},
  {version:'Beta v141', previousVersion:'Beta v14.31', legacy:'v140', tags:['rules','ux'], notes:['Alter only replaces eligible Ability cards. Click a selected Virtue again to deselect it. The resolution area uses card highlights without the instruction panel.']},
  {version:'Beta v140', previousVersion:'Beta v14.30', legacy:'v139', tags:['bugfix','visual','ux'], notes:['The top bar keeps the Enemy Turn and round visible until the next Hero Turn banner appears.']},
  {version:'Beta v139', previousVersion:'Beta v14.29', legacy:'v138', tags:['bugfix','visual'], notes:['Ghostly Tendrils keeps its Intention outside its artwork. Intention cards stay in place until they launch, and combat choices wait for queued animations.']},
  {version:'Beta v138', previousVersion:'Beta v14.28', legacy:'v137', tags:['visual'], notes:['Ghostly Tendrils has a smaller Intention card in the bottom-right corner of its battlefield slot.']},
  {version:'Beta v137', previousVersion:'Beta v14.27', legacy:'v136', tags:['visual'], notes:['Enemy actions animate one at a time. Intentions fly to the center of the targeted rank, and damage flashes that rank. Tactical highlights appear only for enemies taking a Tactical action.']},
  {version:'Beta v136', previousVersion:'Beta v14.26', legacy:'v135', tags:['visual'], notes:['Hero Turn and Enemy Turn banners stay on screen twice as long.']},
  {version:'Beta v135', previousVersion:'Beta v14.25', legacy:'v134', tags:['visual'], notes:['Card preview help boxes use a darkened hero color. Neutral cards use the current hero’s color.','The secondary hero’s name uses a brighter shade on the hero tab.']},
  {version:'Beta v134', previousVersion:'Beta v14.24', legacy:'v133', tags:['rules','ux'], notes:['Updated all six Virtue descriptions. Refine removes eligible Ability cards only.']},
  {version:'Beta v133', previousVersion:'Beta v14.23', legacy:'v132', tags:['ux','visual'], notes:['Solo and two-player hero tabs show the second Heroic Energy hero’s name in that hero’s color.']},
  {version:'Beta v132', previousVersion:'Beta v14.22', legacy:'v131', tags:['feature','rules','ux'], notes:['If you have no Basic Energy, Hone adds the top card of the Relic Deck to your Energy deck. The Virtue help and rulebook explain this fallback.']},
  {version:'Beta v131', previousVersion:'Beta v14.21', legacy:'v130', tags:['bugfix','ux','visual'], notes:['Fast hover previews center on the source card in Rewards and submenus, with room reserved at the screen edges.']},
  {version:'Beta v130', previousVersion:'Beta v14.20', legacy:'v129', tags:['feature','ux'], notes:['Heroic Energy hover help explains the passive and its printed actions and tokens. Submenu hover previews show the enlarged artwork without help boxes.']},
  {version:'Beta v129', previousVersion:'Beta v14.19', legacy:'v128', tags:['feature','ux','visual'], notes:['Card subtypes sit below ranks and range. Hover previews use the name printed on the artwork.','Fast preview opens after 0.1 seconds in Rewards and submenus. Rewards cards grow to double size, and submenu previews grow by at least half as much when space allows.']},
  {version:'Beta v128', previousVersion:'Beta v14.18', legacy:'v127', tags:['feature','ux','visual'], notes:['Hover help fades in after the card grows. Ranks and range appear on the left, actions and tokens on the right, and Virtue rules below their card.']},
  {version:'Beta v127', previousVersion:'Beta v14.17', legacy:'v126', tags:['visual','ux'], notes:['Card hover previews no longer show a separate name tooltip.']},
  {version:'Beta v126', previousVersion:'Beta v14.16', legacy:'v125', tags:['feature','visual'], notes:['Numbered Hero Turn and Enemy Turn banners play before the turn animations. Enemies glow red for Aggressive actions and blue for Tactical actions.']},
  {version:'Beta v125', previousVersion:'Beta v14.15', legacy:'v124', tags:['bugfix','visual'], notes:['The stack waits until the new Hero Turn is ready. Effects triggered during turn setup, including Tidecaller’s Ease, wait until setup finishes.','Multi-hit attacks such as Flurry of Blows show a separate damage box for each hit in rapid succession.']},
  {version:'Beta v124', previousVersion:'Beta v14.14', legacy:'v123', tags:['feature','ux','visual'], notes:['Travel previews show all starting enemy cards at the same height. The encounter’s Region Bonus Virtue appears to the left of the map hex.']},
  {version:'Beta v123', previousVersion:'Beta v14.13', legacy:'v122', tags:['feature','accessibility'], notes:['Open Map with M, Player Reference with P, Settings with Escape, Adventure Log with L, and Decks with D. Escape closes open menus. F now plays a focused card. Change the shortcuts in Settings.']},
  {version:'Beta v122', previousVersion:'Beta v14.12', legacy:'v121', tags:['ux','visual'], notes:['Hero-tab Ability and Energy cards enlarge after the same short hover as Rewards. Small deck thumbnails open at a larger reading size.']},
  {version:'Beta v121', previousVersion:'Beta v14.11', legacy:'v120', tags:['bugfix','multiplayer'], notes:['Tidecaller’s Ease can be the first private choice in a co-op room. If another hero triggers it for a readied teammate, that teammate can choose the target before readying again.']},
  {version:'Beta v120', previousVersion:'Beta v14.10', legacy:'v119', tags:['feature','stats','rules','multiplayer'], notes:['Select a hero in the run recap for personal damage, DPS, fights, and card usage. Poison and Bleed credit the hero who applied them.','Co-op prepares end-of-turn choices when a hero clicks Ready and applies them when the party ends the turn. Online targeted activations and Tidecaller’s Ease wait for a private target before entering the stack.']},
  {version:'Beta v119', previousVersion:'Beta v14.9', legacy:'v118', tags:['bugfix','ux'], notes:['Attack previews show full damage after modifiers, even when it exceeds the target’s remaining HP.']},
  {version:'Beta v118', previousVersion:'Beta v14.8', legacy:'v117', tags:['rules','ux'], notes:['Push directions are chosen when the effect resolves. Queued Push previews show possible destinations and swaps.']},
  {version:'Beta v117', previousVersion:'Beta v14.7', legacy:'v116', tags:['feature','visual'], notes:['Hover or focus a queued Push to see where targets and swapped enemies will land, alongside other effects.','Arcane Brilliance stays highlighted until its double-play effect triggers each turn.']},
  {version:'Beta v116', previousVersion:'Beta v14.6', legacy:'v115', tags:['bugfix','rules','ux'], notes:['Lightbringer’s Zeal skips the prompt when nobody in range needs healing, heals the only eligible hero automatically, and offers a choice when several eligible heroes are injured.']},
  {version:'Beta v115', previousVersion:'Beta v14.5', legacy:'v114', tags:['feature','rules','ux','visual'], notes:['The unused campfire is highlighted on the map. If you save it for the Zenith, it automatically heals the party before combat and shows each hero’s healing.','X-cost abilities spend all floating Energy. With none floating, choose an amount starting at 0.']},
  {version:'Beta v114', previousVersion:'Beta v14.4', legacy:'v113', tags:['ux','visual','feature'], notes:['Eligible discard and loss cards highlight on hover. The final selection confirms the choice automatically.','Hover previews enlarge small cards in deck previews and the Adventure Log to at least normal card width when space allows.','Enemy attacks send the Intention card flying toward the targeted hero.','Post-combat Rewards shows the Party Region Bonus and its Virtue artwork.']},
  {version:'Beta v113', previousVersion:'Beta v14.3', legacy:'v112', tags:['feature','multiplayer','rules','ux'], notes:['The stack floats beside the hero tabs beneath the toolbar.','Make available card choices before committing a play. Energy is paid as the card enters the queue and refunded if it becomes illegal. Choices that depend on a draw still happen after the draw.','Discard and loss choices outline only the cards you select.']},
  {version:'Beta v112', previousVersion:'Beta v14.2', legacy:'v111', tags:['feature','multiplayer','rules','ux'], notes:['Hover a stack card to highlight its targets and preview damage and token changes.','Before Rewards lock, selecting an occupied pair transfers it to your hero. A new pick replaces your existing pick when that row is full.']},
  {version:'Beta v111', previousVersion:'Beta v14.1', legacy:'v110', tags:['feature','multiplayer','bugfix','ux','visual'], notes:['Shared resolving-effect previews appear above the hero performing the effect. The action stack hides when nothing is resolving or queued.','Committed board cards appear on your stack while the server validates them. Rejected plays return to hand.','Error messages float beneath the top bar and auto-dismiss after one second. Click to keep a message open.']},
  {version:'Beta v110', previousVersion:'Beta v14', legacy:'v109', tags:['feature','multiplayer','ux','visual'], notes:['The shared online action stack shows the current card or effect and queued actions in hero colors throughout adventures.','The Adventure Log shows newest entries first and includes artwork for cards and targets.','The hero-tab Ability Deck uses the adjustable hover preview delay during Rewards.','Choose multiple cards together for discard or loss.','Shared effects show the card and prompt in the center, and readied hero tabs use a green outline.']},
  {version:'Beta v109', previousVersion:'Beta v13.5', legacy:'v108', tags:['feature','multiplayer','accessibility'], notes:['Hero-colored teammate cursors now follow players throughout online adventures, including Combat, Map and starting ranks.','Online Combat queues actions while teammates resolve choices and applies them in submission order.','Slow Mode plays animations at half speed and keeps event popups visible twice as long.']},
  {version:'Beta v108', previousVersion:'Beta v13.4', legacy:'v107', tags:['feature','multiplayer','visual','ux'], notes:['Online teammates see live, hero-colored cursors and names on hovered heroes, second Heroic Energy in two-player lobbies, and shared Rewards cards and Virtues.','Rewards enlargement stays on the draft board and no longer appears while resolving Virtues.','Outside Rewards, cards enlarge to 200% on hover after 0.5 seconds. Settings lets you change the delay or turn it off.','Travel confirmations show larger enemy cards in a panel next to the hex, sized to the lineup.','The selected hero’s portrait stays as the backdrop during Map and Combat.']},
  {version:'Beta v107', previousVersion:'Beta v13.3', legacy:'v106', tags:['visual','ux'], notes:['Rewards cards enlarge to 180% on hover when there’s room on screen.']},
  {version:'Beta v106', previousVersion:'Beta v13.2', legacy:'v105', tags:['visual'], notes:['Summoned enemies materialize in their battlefield slots. The Graveyard uses the same entrance for returning enemies.']},
  {version:'Beta v105', previousVersion:'Beta v13.1', legacy:'v104', tags:['feature','visual','ux'], notes:['On desktop, pin the Adventure Log to the right. Hide or restore it with the toolbar, or pop it back out as a dialog.','Log entries group a card’s effects and show damage, healing, and before-and-after HP.','Hits show larger damage numbers, and heroes briefly flash red when hit.']},
  {version:'Beta v104', previousVersion:'Beta v13', legacy:'v103', tags:['feature','balance','rules','stats','ux','visual','accessibility'], notes:['Updated all 18 Relics. Refresh abilities resolve during RED and when another effect refreshes the Relic. Either/or Relics offer both effects on manual activation.','Seeds accept 1 to 12 characters. During Rewards, hover over a card to enlarge it or a Virtue to read its effect.','Player Reference includes a how-to-play guide, keybinds, keywords and card symbols. Travel confirmation previews each unique starting enemy. Click the Intention deck to view undealt Intentions.','Adventure Log groups events by phase and turn. Hover a section for a preview.']},
  {version:'Beta v103', previousVersion:'Beta v12.15', legacy:'v102', tags:['bugfix','visual'], notes:['Restored the top border of Activate on cards with a Lose or Downgrade action.']},
  {version:'Beta v102', previousVersion:'Beta v12.14', legacy:'v101', tags:['bugfix','rules','ux','visual'], notes:['Outgoing attack previews show damage ranges and hit odds for each target. Push previews also show follow-up token changes. Strength, Weak, and Blind are spent even when an attack misses.','Spent Heroic Energy shows its Downgrade action when available.']},
  {version:'Beta v101', previousVersion:'Beta v12.13', legacy:'v100', tags:['bugfix','balance'], notes:['Resuming a second combat started on an Elite’s regular side updates it to the + side and preserves damage already dealt.']},
  {version:'Beta v100', previousVersion:'Beta v12.12', legacy:'v99', tags:['rules','balance'], notes:['The adventure’s second combat always starts with every Elite on its harder + side.']},
  {version:'Beta v99', previousVersion:'Beta v12.11', legacy:'v98', tags:['feature','ux','accessibility'], notes:['Larger token art in combat choices. Hover or focus a choice to see the token’s name and rules.']},
  {version:'Beta v98', previousVersion:'Beta v12.10', legacy:'v97', tags:['visual','ux'], notes:['Token choices show the printed token art beside their labels.']},
  {version:'Beta v97', previousVersion:'Beta v12.9', legacy:'v96', tags:['balance','rules','visual'], notes:[
    'Updated both faces of Shifter’s Cunning. The first Aggressive card played each turn draws one card on either face.'
  ]},
  {version:'Beta v96', previousVersion:'Beta v12.8', legacy:'v95', tags:['feature','stats','tools','ux'], notes:[
    'Developers can erase a saved run from its recap after confirming.',
    'Run previews show the game version and the combat where the run ended.'
  ]},
  {version:'Beta v95', previousVersion:'Beta v12.7', legacy:'v94', tags:['bugfix','ux','stats'], notes:['Back from a run recap returns to the same account, filters, and position in the run list.']},
  {version:'Beta v94', previousVersion:'Beta v12.6', legacy:'v93', tags:['ux','stats','accessibility'], notes:['Stats & History, Run Recap, and Run Replay have a Back button at the top left.']},
  {version:'Beta v93', previousVersion:'Beta v12.5', legacy:'v92', tags:['bugfix','stats'], notes:['Run history sync preserves recaps that include Heroic Energy upgrades.']},
  {version:'Beta v92', previousVersion:'Beta v12.4', legacy:'v91', tags:['bugfix','stats'], notes:['Previously synced recaps no longer upload again when the game reloads.']},
  {version:'Beta v91', previousVersion:'Beta v12.3', legacy:'v90', tags:['feature','stats','multiplayer'], notes:[
    'Developers can select an account in Stats & History to review its recorded runs, recaps, and available replays.',
    'Signed-in website players can see completed offline recaps across devices after their original browser syncs them.'
  ]},
  {version:'Beta v90', previousVersion:'Beta v12.2', legacy:'v89', tags:['feature','rules','bugfix','balance'], notes:[
    'Flare of Colors now flips back to Fallen Star after its Tactical effect.',
    'Damage to an already exhausted hero makes every hero lose one Energy in play. Losing your last Energy in play ends the run.',
    'The Intention pile displays how many cards remain after the deal.'
  ]},
  {version:'Beta v89', previousVersion:'Beta v12.1', legacy:'v88', tags:['visual','ux'], notes:['Replay has its own heading and keeps the active adventure’s deck counts out of playback.']},
  {version:'Beta v88', previousVersion:'Beta v12', legacy:'v87', tags:['feature','stats'], notes:[
    'Run recaps open a read-only replay with Back, Forward, arrow keys, and a step slider.',
    'New offline and online runs record decisions. Stats & History can open a single-run JSON export. Older unrecorded runs show a recap timeline.'
  ]},
  {version:'Beta v87', previousVersion:'Beta v11.7', legacy:'v86', tags:['bugfix','rules','multiplayer','visual'], notes:[
    'Gained Curses go to the receiving hero’s ability discard pile unless the effect specifies a different destination.',
    'Three to six players use nine Intentions, with three of each rank.',
    'Exhausted heroes switch to their 2027 exhausted artwork and hide the HP tracker.'
  ]},
  {version:'Beta v86', previousVersion:'Beta v11.6', legacy:'v85', tags:['visual','ux'], notes:['The Zenith finale lets combat animations finish and fades to black before revealing Victory!. The loss screen is titled Defeat.']},
  {version:'Beta v85', previousVersion:'Beta v11.5', legacy:'v84', tags:['visual'], notes:['Defeat waits for the final combat animations, fades the battlefield to black, then reveals Party Exhausted.']},
  {version:'Beta v84', previousVersion:'Beta v11.4', legacy:'v83', tags:['bugfix','visual','ux'], notes:['Combat damage forecasts show the possible minimum and maximum while keeping hit odds in parentheses.']},
  {version:'Beta v83', previousVersion:'Beta v11.3', legacy:'v82', tags:['bugfix','visual','ux'], notes:['Rank and movement previews show full damage if attacks land, with Blind and Stealth hit odds in parentheses.']},
  {version:'Beta v82', previousVersion:'Beta v11.2', legacy:'v81', tags:['bugfix','ux'], notes:[
    'The rank tooltip shows your personal damage forecast only for other slots.',
    'Combat choices stay open after any part of an effect resolves, including after drawing cards.'
  ]},
  {version:'Beta v81', previousVersion:'Beta v11.1', legacy:'v80', tags:['feature','ux'], notes:['The incoming damage tooltip lists the slot total, each attacker’s damage, and what your selected hero would take after tokens.']},
  {version:'Beta v80', previousVersion:'Beta v11', legacy:'v79', tags:['feature','visual','rules','ux','balance'], notes:[
    'Mixed hit checks mark each target with Hit! or Miss!. Slot damage previews sit below the ranks and hover shows the selected hero’s expected damage if moved there.',
    'Damage previews use a 50% hit chance with Blind or Stealth and 16% with both.',
    'The last enemy is selected automatically when it is the sole legal target, and lone enemies cannot be pushed.',
    'Upright and spent Energy groups sort Heroic Energy, relics, then Basic Energy.',
    'Enemies fade when defeated, and moving heroes or enemies slide between slots. Combat animates its opening and transitions from Combat Won! to Rewards.',
    'Updated six Location hexes. Push can move a targetable Location into an adjacent Location slot, and rank-based effects follow its current slot.'
  ]},
  {version:'Beta v79', previousVersion:'Beta v10.9', legacy:'v78', tags:['visual','accessibility'], notes:['The revealed Main Deck card displays Hit! or Miss! during the attack check. Shared checks show both when results differ.']},
  {version:'Beta v78', previousVersion:'Beta v10.8', legacy:'v77', tags:['feature','ux','visual'], notes:[
    'Click the hand heading or press H to toggle Energy visibility. Focus Hand is rebindable in Settings.',
    'Click the Energy counter to activate ready Energy with no activation effect.',
    'Crowded hands give Energy and In Play only enough space for their ready cards. Scroll to see sideways cards or expand a fully spent strip.',
    'Combat uses the 2027 battlefield artwork for the current region.'
  ]},
  {version:'Beta v77', previousVersion:'Beta v10.7', legacy:'v76', tags:['visual'], notes:['Large enemy tokens stay inset over the left side of the artwork, clear of the rules text.']},
  {version:'Beta v76', previousVersion:'Beta v10.6', legacy:'v75', tags:['visual'], notes:[
    'Hero tokens sit at mid-height. Smaller enemy tokens wrap after three rows and stay above the printed attack badges.'
  ]},
  {version:'Beta v75', previousVersion:'Beta v10.5', legacy:'v74', tags:['visual','bugfix','ux'], notes:[
    'Conditional card highlights appear on hover or keyboard focus.',
    'Hand cards receive pointer input only over the artwork, including when a discounted Energy cost is displayed.',
    'Energy groups upright and sideways cards first. Each group sorts Heroic Energy, Basic Energy, then relics.',
    'Hero and enemy token stacks sit lower, with 25% larger icons and counts.'
  ]},
  {version:'Beta v74', previousVersion:'Beta v10.4', legacy:'v73', tags:['visual','ux'], notes:[
    'Hero and enemy HP sit higher in the hearts. Both trays show smaller tokens in two columns with names in tooltips.',
    'Deck, Energy Deck, Discard, Loss, and In Play fit the number of cards. In Play shows Aggressive and Tactical counts in its preview.',
    'Heroic Energy appears first, followed by Basic Energy and relics. The left card sits on top of each sideways stack, and spent relics with Loss effects are highlighted.',
    'Cards such as Take Cover highlight when their conditions are met.'
  ]},
  {version:'Beta v73', previousVersion:'Beta v10.3', legacy:'v72', tags:['feature','rules','ux','visual'], notes:[
    'Automatic Energy payment saves relics with activation effects for last. Ready relics activate before a loss action.',
    'Card forecasts show the card effects followed by any relic effects. Optional relic choices and targets resolve before the paid card.',
    'Spent cards overlap beside the hand, discard and loss choices support dragging, and text prompts have larger controls.',
    'Rewards, ability cards, Energy, and Intentions animate into their slots. The Enemy Turn highlights each enemy as it acts.'
  ]},
  {version:'Beta v72', previousVersion:'Beta v10.2', legacy:'v71', tags:['feature','ux'], notes:['Hover over combat tokens, Focus, or Mana to read what they do.']},
  {version:'Beta v71', previousVersion:'Beta v10.1', legacy:'v70', tags:['bugfix','ux','visual','rules'], notes:[
    'Ongoing cards are visible beside Energy. When no cards are ongoing, the strip closes and the In Play preview stays available for other cards.',
    'Deck and Energy Deck return to the full-width gallery with card ID labels hidden.',
    'Solo opening Rewards show both top pairs on the left and both bottom pairs on the right.',
    'Tome of Slicing Fire asks whether to pay before targeting. Effects automatically select a hero when there is only one eligible choice.'
  ]},
  {version:'Beta v70', previousVersion:'Beta v10', legacy:'v69', tags:['feature','visual','balance','rules'], notes:[
    'Solo heroes start with tier II Core cards and draft two top and two bottom pairs in opening Rewards.',
    'Updated Moving Glacier and Cessario from their new enemy cards.',
    'Combat shows animated cards, attacks, Intentions, tokens, and Hit Checks.',
    'In Play joins the pile controls. Pile menus are more compact, hero tokens are larger, and threats to the viewed rank are highlighted.'
  ]},
  {version:'Beta v69', previousVersion:'Beta v9.4', legacy:'v68', tags:['multiplayer','ux'], notes:['Local co-op enters a revealed encounter on selection without a Ready vote.']},
  {version:'Beta v68', previousVersion:'Beta v9.3', legacy:'v67', tags:['rules','visual','ux'], notes:['Locations are immune to Poison and Bleed and show their other tokens beside the card.']},
  {version:'Beta v67', previousVersion:'Beta v9.2', legacy:'v66', tags:['feature','stats','visual'], notes:[
    'Redesigned the run recap with visible fight cards, damage bars, enemy defeats, hero exhaustions, and illustrated deck changes.',
    'Stats & History has Tokens and Actions tabs. New fights track token changes, biggest hits, and Energy activations.'
  ]},
  {version:'Beta v66', previousVersion:'Beta v9.1', legacy:'v65', tags:['bugfix','ux','visual','balance'], notes:[
    'Local Ready switches to the next unready hero. The In Play heading shows the card count.',
    'Adjacent and consecutive effects prefer enemies unless you select a Location or no other target is available.',
    'Updated Hobgoblin artwork and limited its Grunt-death Tough trigger to the Hero Turn.'
  ]},
  {version:'Beta v65', previousVersion:'Beta v9', legacy:'v64', tags:['feature','multiplayer','ux'], notes:[
    'Hover or tap In Play to see every card played. Resolved cards are dimmed in the hero preview.',
    'Local and online co-op advance turns and shared adventure steps when every hero is Ready.',
    'Improve swaps in the full-size upgraded card on hover or keyboard focus.'
  ]},
  {version:'Beta v64', previousVersion:'Beta v8.12', legacy:'v63', tags:['ux','visual'], notes:['Narrower combat hero counters with a divider between C and E.']},
  {version:'Beta v63', previousVersion:'Beta v8.11', legacy:'v62', tags:['ux','visual'], notes:['Hero previews hide the In Play section when it is empty.']},
  {version:'Beta v62', previousVersion:'Beta v8.10', legacy:'v61', tags:['ux','visual'], notes:['Combat hero tabs abbreviate their card and Energy counts as C and E.']},
  {version:'Beta v61', previousVersion:'Beta v8.9', legacy:'v60', tags:['bugfix','ux','visual'], notes:[
    'Fix a blank screen when the browser has older game modules cached.',
    'Hero tabs show the deck preview without a separate Decks label outside combat.'
  ]},
  {version:'Beta v60', previousVersion:'Beta v8.8', legacy:'v59', tags:['feature','ux'], notes:[
    'Outside combat, hover a hero tab or tap Decks to preview their Ability Deck and Energy Deck.'
  ]},
  {version:'Beta v59', previousVersion:'Beta v8.7', legacy:'v58', tags:['feature','ux'], notes:[
    'Combat hero tabs show hand size and available Energy. Hover a hero or tap their counters to preview Hand, Energy, and In Play.'
  ]},
  {version:'Beta v58', previousVersion:'Beta v8.6', legacy:'v57', tags:['visual','accessibility'], notes:[
    'Hero selection and the online lobby scroll as one page on phones, with four heroes per row.'
  ]},
  {version:'Beta v57', previousVersion:'Beta v8.5', legacy:'v56', tags:['feature','balance','ux','visual'], notes:[
    'Combat previews highlight each affected enemy and show their damage and token changes. The arrow uses the active hero’s color.',
    'Choice prompts name their source card or effect.',
    'Neverending Hallway has 9 HP and can take damage. Spend 1 Move to make it lose 3 HP.',
    'The landing page, game, and rulebook use Studio’s Reaver site icon.'
  ]},
  {version:'Beta v56', previousVersion:'Beta v8.4', legacy:'v55', tags:['feature','ux','visual'], notes:[
    'Targeted card drags use an arrow from the hand and preview damage, token changes, and follow-up effects.',
    'Travel confirmation shows the selected map hex with its encounter and Location art.'
  ]},
  {version:'Beta v55', previousVersion:'Beta v8.3', legacy:'v54', tags:['visual','ux','accessibility'], notes:[
    'Portrait Rewards shows all six pairs in each row without sideways scrolling. Drag a pair into the wide center gap to select or deselect it.'
  ]},
  {version:'Beta v54', previousVersion:'Beta v8.2', legacy:'v53', tags:['visual','ux'], notes:[
    'The portrait toolbar keeps Legend of Myria at the top left with its controls on one row.',
    'The Rewards drop zone spans nearly the full width and height of the gap between the pairs.'
  ]},
  {version:'Beta v53', previousVersion:'Beta v8.1', legacy:'v52', tags:['feature','ux','multiplayer','stats','visual','accessibility'], notes:[
    'Abandoned runs are excluded from Stats & History by default. Include them with the Abandoned runs filter.',
    'Cycle through teammates with X in online co-op. Teammate views are read-only.',
    'Drag Reward pairs to the center to select or deselect them. Click either card to inspect it.',
    'Portrait combat uses a full-width hand above Energy and In Play. Reward side previews are desktop only.'
  ]},
  {version:'Beta v52', previousVersion:'Beta v8', legacy:'v51', tags:['feature','stats','tools'], notes:[
    'Stats & History replaces Run History with a dedicated screen and illustrated run recaps.',
    'New adventures record draft offers and passes, Virtue changes, fight damage, card and Relic use, campfire timing, and difficulty results.',
    'Filter and sort aggregate stats or export a run or filtered sample as JSON for playtesting.'
  ]},
  {version:'Beta v51', previousVersion:'Beta v7.1', legacy:'v50', tags:['feature','accessibility','tools'], notes:[
    'Press Tab to enter Ping mode. Change the shortcut in Settings under Keybinds.',
    'The GitHub release includes a downloadable offline game with its card art, maps, boards, and 2027 rulebook.'
  ]},
  {version:'Beta v50', previousVersion:'Beta v7', legacy:'v49', tags:['feature','ux','stats','rules','multiplayer'], notes:[
    'Hover or focus a rank’s damage badge to see the attackers and modifiers. Dragging a hero forecasts damage in the new rank.',
    'Routine events appear on the board. Transformations and new Relics still show card art in the center.',
    'Virtues show eligible deck sections and let you preview upgrades and permanent removals.',
    'Use Ping to mark an enemy, rank, or reward pair in solo and co-op.',
    'Enter an optional adventure seed. Run History keeps a recap with your route, rewards, final decks, and seed.'
  ]},
  {version:'Beta v49', previousVersion:'Beta v6.7', legacy:'v48', tags:['ux','visual'], notes:['Relics with a Lose action show Inspect, Activate, and Lose in thirds on the card. Combat card action overlays let the artwork show through.']},
  {version:'Beta v48', previousVersion:'Beta v6.6', legacy:'v47', tags:['visual'], notes:['Hero selection and reward highlights use colors matched to the 2027 card frames, including Pathfinder brown and Crow teal.']},
  {version:'Beta v47', previousVersion:'Beta v6.5', legacy:'v46', tags:['feature','ux'], notes:['Main Deck and Relic Deck previews are available from the top bar during adventure setup and in the online lobby.']},
  {version:'Beta v46', previousVersion:'Beta v6.4', legacy:'v45', tags:['feature','multiplayer','ux'], notes:['Hero tabs show the player’s account on hover and name the second Heroic Energy in one- and two-player games. Signed-in developers have Debug and Undo in offline and online runs.']},
  {version:'Beta v45', previousVersion:'Beta v6.3', legacy:'v44', tags:['bugfix','rules'], notes:['Exhausted Legendary heroes refresh during RED. During the Energy step they lose one in-play Energy card in place of playing one, then draw five. Hero selection and the 2027 rulebook show the corrected rule.']},
  {version:'Beta v44', previousVersion:'Beta v6.2', legacy:'v43', tags:['visual','ux'], notes:['The main menu version badge is at the top left. Click it to open patch notes.']},
  {version:'Beta v43', previousVersion:'Beta v6.1', legacy:'v42', tags:['feature','multiplayer','ux'], notes:['Invite links open the hero selection lobby directly. Hosts sign in, and guests can join without an account.']},
  {version:'Beta v42', previousVersion:'Beta v6', legacy:'v41', tags:['feature','multiplayer','rules','ux'], notes:['Offline saves and online adventures have separate Continue buttons. Confirm the play mode before opening setup.','Online lobbies grow as players join. Choose heroes and send invites on the same screen, then the host can Begin Adventure once everyone is Ready.','Hero selection shows the 2027 difficulty rules.']},
  {version:'Beta v41', previousVersion:'Beta v5.3', legacy:'v40', tags:['feature','multiplayer','ux'], notes:['Choose Online or Offline below the player count in Start Adventure. Join Adventure opens the invite screen.','Account Settings are available on the landing page and game menu. Developer accounts can manage the account directory.']},
  {version:'Beta v40', previousVersion:'Beta v5.2', legacy:'v39', tags:['feature','multiplayer'], notes:['Each account has one reusable lobby. Hosts can close it before starting a run and reopen it later with the same invite link.']},
  {version:'Beta v39', previousVersion:'Beta v5.1', legacy:'v38', tags:['feature','multiplayer','ux'], notes:['The game menu has a top-right account control and a permanent Online Co-op button. Local copies can open the hosted lobby from that button.']},
  {version:'Beta v38', previousVersion:'Beta v5', legacy:'v37', tags:['feature','multiplayer'], notes:['Sign in from the Legend of Myria landing page. Existing Studio accounts can use the same login for Studio and online play. Player accounts can create and join online rooms.']},
  {version:'Beta v37', previousVersion:'Beta v4', legacy:'v36', tags:['feature','multiplayer'], notes:['Online co-op supports accounts and private invite rooms for two to six players when connected to the room service. Each player controls their own hero and the party ends its turn once every active hero is ready.']},
  {version:'Beta v36', previousVersion:'Beta v3.7', legacy:'v35', tags:['feature','tools'], notes:['The website beta supports solo and shared-device play. Undo and Debug are available in the local development build.']},
  {version:'Beta v35', previousVersion:'Beta v3.6', legacy:'v34', tags:['feature','tools'], notes:['The web staging build adds a Legend of Myria landing page and serves the game and rulebook under /lom/game.']},
  {version:'Beta v34', previousVersion:'Beta v3.5', legacy:'v33', tags:['visual','ux'], notes:['The party switcher floats below the top bar. Toolbar controls show their names on hover and keyboard focus.']},
  {version:'Beta v33', previousVersion:'Beta v3.4', legacy:'v32', tags:['visual','multiplayer'], notes:['The party switcher stays in the top bar throughout the run. The toolbar uses icon buttons, card backs for deck counters, and the Curse icon.']},
  {version:'Beta v32', previousVersion:'Beta v3.3', legacy:'v31', tags:['visual','multiplayer'], notes:['Reward pairs show full hero names centered between the cards and use thicker selection borders. Adept’s accent is more orange.']},
  {version:'Beta v31', previousVersion:'Beta v3.2', legacy:'v30', tags:['visual','accessibility','feature','multiplayer'], notes:[
    'Reward picks retain their hero’s color. Card highlights, menus, and the top bar follow the active hero.',
    'Press X to cycle through the party. Change the shortcut in Settings under Keybinds.'
  ]},
  {version:'Beta v30', previousVersion:'Beta v3.1', legacy:'v29', tags:['visual','accessibility'], notes:['Player counts highlight on hover and keyboard focus.']},
  {version:'Beta v29', previousVersion:'Beta v3', legacy:'v28', tags:['feature','multiplayer'], notes:[
    'New adventures support one to six players sharing one device. Each player chooses a hero and can switch to their own hand, Energy, and Rewards.',
    'Starting decks, Heroic Energy, hero slots, and Intention cards follow the 2027 player-count table. The whole party shares the Hero Turn.'
  ]},
  {version:'Beta v28', previousVersion:'Beta v2.19', legacy:'v27', tags:['balance','visual'], notes:['Hobgoblin and Hobgoblin+ grant all living enemies 1 Tough after each Grunt dies. The battlefield and previews use the new faces.']},
  {version:'Beta v27', previousVersion:'Beta v2.18', legacy:'v26', tags:['bugfix','balance','visual'], notes:[
    'Baleful Spirit starts at 25 HP and Baleful Spirit+ at 30 HP. Either side loses 5 HP after successfully summoning at least one Mist Walker.',
    'Living Armor+ attacks for 3 and Mist Walker attacks for 4. The battlefield and previews show the updated enemy faces.'
  ]},
  {version:'Beta v26', previousVersion:'Beta v2.17', legacy:'v25', tags:['bugfix','balance','visual'], notes:['Heroic Energy can be downgraded again whenever it upgrades, including when Spellslinger’s Mastery re-upgrades during the same fight.']},
  {version:'Beta v25', previousVersion:'Beta v2.16', legacy:'v24', tags:['bugfix','rules'], notes:['Stance of Unrest and the other attack Stances ask for a target when another Sustain triggers their attack.']},
  {version:'Beta v24', previousVersion:'Beta v2.15', legacy:'v23', tags:['balance','rules','bugfix'], notes:[
    'Reinforcements starts at 3 HP and loses 1 HP each time it successfully summons a 4 HP Grunt in the back.',
    'The Even Angrier Twin starts in front of the Angry Twin.'
  ]},
  {version:'Beta v23', previousVersion:'Beta v2.14', legacy:'v22', tags:['visual','rules'], notes:[
    'Energy and in-play cards animate when they turn sideways or ready again.',
    'Upgraded Heroic Energy shows Inspect, Activate, and Downgrade directly on the card.',
    'Playing an ability spends only its Energy cost. Keep any remaining floating Energy until cleanup.'
  ]},
  {version:'Beta v22', previousVersion:'Beta v2.13', legacy:'v21', tags:['bugfix','visual'], notes:[
    'Replayed cards, including Spell Flux, enter play upright and ready.',
    'The in-game top bar shows the beta version beside the title. Click it to open the patch notes.'
  ]},
  {version:'Beta v21', previousVersion:'Beta v2.12', legacy:'v20', tags:['feature','rules','ux','visual'], notes:[
    'Creeping Darkness asks you to choose Blind or copy adjacent tokens before highlighting enemy targets.',
    'Battlefield-only choices use a short centered prompt and leave your Energy cards visible.',
    'Click empty combat space or press Escape to cancel an unfinished card action. Activated cards turn sideways when they finish resolving.'
  ]},
  {version:'Beta v20', previousVersion:'Beta v2.11', legacy:'v19', tags:['feature','bugfix','rules'], notes:[
    'Hand cards and their previews now show modified Energy costs, including Arsenal and discounts from Focus or Mana.',
    'Creeping Darkness and similar cards enter play without a target. Choose targets only when their effects need them.'
  ]},
  {version:'Beta v19', previousVersion:'Beta v2.10', legacy:'v18', tags:['visual','ux'], notes:['Activating Spell Flux highlights Enhancements in your hand and shows their discounted Energy costs until you play one or end the turn.']},
  {version:'Beta v18', previousVersion:'Beta v2.9', legacy:'v17', tags:['bugfix','rules'], notes:[
    'Spell Flux stays in play until activated. Activation turns it sideways and discounts the next Enhancement that turn.',
    'Unfinished Sustains stay in play. Spent Sustains are cleared at the next cleanup.'
  ]},
  {version:'Beta v17', previousVersion:'Beta v2.8', legacy:'v16', tags:['feature','accessibility'], notes:[
    'The run timer pauses when you switch tabs or minimize the window and resumes when you return.',
    'Click the beta version on the main menu or in Settings to read these patch notes.'
  ]},
  {version:'Beta v16', previousVersion:'Beta v2.7', legacy:'v15', tags:['bugfix'], notes:['The run timer pauses at the main menu and resumes when you continue.']},
  {version:'Beta v15', previousVersion:'Beta v2.6', legacy:'v14', tags:['feature','ux'], notes:['Refresh restores the current screen. The top bar shows elapsed run time.']},
  {version:'Beta v14', previousVersion:'Beta v2.5', legacy:'v13', tags:['bugfix','visual','ux'], notes:[
    'Reroll Rewards shuffles the offer back into the Main Deck and leaves its discard pile intact.',
    'The Main Deck tracker opens Draw or Discard directly. Shared deck viewers show card faces without ID labels.'
  ]},
  {version:'Beta v13', previousVersion:'Beta v2.4', legacy:'v12', tags:['feature','ux'], notes:['The top bar tracks the Main Deck, Relic Deck, and 30-card Curse supply. Main and Relic piles can be inspected.']},
  {version:'Beta v12', previousVersion:'Beta v2.3', legacy:'v11', tags:['feature','tools'], notes:['The main menu opens the current 2027 rulebook. Debug can reroll unclaimed Rewards.']},
  {version:'Beta v11', previousVersion:'Beta v2.2', legacy:'v10', tags:['visual'], notes:['Ability and Energy decks display up to eight cards per row.']},
  {version:'Beta v10', previousVersion:'Beta v2.1', legacy:'v9', tags:['visual'], notes:['The six Add choices fit in one row.']},
  {version:'Beta v9', previousVersion:'Beta v2', legacy:'v8', tags:['visual'], notes:['Grey menus, a translucent top bar, and darkened hero or regional artwork replace the brown interface.']},
  {version:'Beta v8', previousVersion:'Beta v1.3', legacy:'v7', tags:['rules','ux'], notes:['Core cards are protected from Alter and Refine. Virtues move into a compact strip above the decks.']},
  {version:'Beta v7', previousVersion:'Beta v1.2', legacy:'v6', tags:['feature','ux','visual'], notes:['Reward picks have enlarged side previews. Virtues highlight eligible cards in the deck. Desktop card layouts use a 100 px minimum.']},
  {version:'Beta v6', previousVersion:'Beta v1.1', legacy:'v5', tags:['visual'], notes:['The six Add choices fit in two rows of three.']},
  {version:'Beta v5', previousVersion:'Beta v1', legacy:'v4', tags:['feature','ux','rules'], notes:['Rewards get a larger draft board and a separate Virtue step. Opening Rewards lead to starting rank placement. Proceed is configurable and defaults to Enter.']},
  {version:'Beta v4', previousVersion:'Beta v0.3', legacy:'v3', tags:['visual'], notes:['The combat badge shows floating Energy over maximum spendable Energy.']},
  {version:'Beta v3', previousVersion:'Beta v0.2', legacy:'v2', tags:['feature','rules'], notes:['Map hexes reveal before prompting for travel. The Energy counter sits beside End Hero Turn.']},
  {version:'Beta v2', previousVersion:'Beta v0.1', legacy:'v1', tags:['accessibility'], notes:['Enter claims Rewards after both pairs are selected.']},
  {version:'Beta v1', previousVersion:'Beta v0', legacy:'v0', tags:['feature'], notes:['First numbered beta with solo setup, Rewards, Map, and Battlefield.']}
];

// Key each milestone by the last patch it covers. New patches begin the next 50-patch block.
const milestones = {
  700: {
    name: 'A Card’s Signature',
    icon: 'decks',
    highlights: [
      ['See each card’s attack','Cleaves, daggers, waves, spells, and more follow the card into battle, even when another hero plays it.'],
      ['See the whole finishing blow','Lethal cards finish their strikes and follow-up effects before combat ends. Multi-hit totals appear for three or more hits.'],
      ['Start each party on even footing','Every player count starts with four Strikes and Tier II Core cards. Choose Devoted to start at Tier I.'],
      ['Spend Energy your way','Energy cards with effects also offer a plain activation for one Energy.'],
      ['Vote on the route','Online parties can vote for different hexes and see the odds before a weighted roll picks the route.'],
      ['Go back after a refresh','Offline runs keep the last five Undo actions and phase snapshots.'],
      ['Rest before the next fight','An available Campfire glows green and offers a reminder when party HP drops to half or lower.'],
      ['Show the cards from the first frame','Reward reveals and opening combat wait for visible card art, with readable fallbacks when an image fails.'],
      ['Hear the fight and its ending','Healing, enemy defeats, and boss landings have distinct sounds. Victory and Defeat music continues through the direct recap.'],
      ['See where damage went','Combat recaps split damage and mitigation between enemies and locations. RED effects get credit for their actual damage and kills.'],
      ['Fight the Moving Glacier','New faces and trays show the updated Glacier, with grey-HP Glacier Pieces that can remain after a win.']
    ]
  },
  650: {
    name: 'The Sound of Myria',
    icon: 'decks',
    highlights: [
      ['Hear cards hit the table','Drawing, playing, moving cards between piles, and activating Energy each have their own sound.'],
      ['Feel the hit','Sword throws and impacts grow heavier with damage. Blocks, dodges, buffs, and debuffs have distinct cues.'],
      ['A soundtrack for the adventure','Music follows the menu, map, combats, and endings. The Zenith has its own rotation.'],
      ['Set your volume','Adjust master volume, music, and sound effects independently. The game goes quiet when you switch away.'],
      ['Signal your party','Pings flash on the board and play a short chime. Ready reminders show who is still waiting.'],
      ['Give cards room','Combat card rows adapt to crowded hands, keep locked rows stable, and make nearby cards easier to see.'],
      ['Host on Windows','Use LOM Server to host on your PC, share an HTTPS invite, and sync finished adventures to your account.'],
      ['Join with a name','Guest players can follow an invite and choose a name to enter the lobby.']
    ]
  },
  50: {
    name: 'The Adventure Begins',
    icon: 'map',
    highlights: [
      ['First playable beta','Draft rewards, perform Virtues, place your hero, and fight through the map.'],
      ['Six heroes, one screen','Shared-device play added a party of up to six.'],
      ['Private co-op','Invite friends or guests and ready up for a shared Hero Turn.'],
      ['Read the battlefield','Forecast damage by rank, try a move, or ping a target.'],
      ['Decks at a glance','Open shared piles and the 2027 rulebook in-game.'],
      ['Save and return','Pick up after a refresh. Completed runs kept their seed, route, and decks.'],
      ['Early balance pass','Reworked Reinforcements, the Twins, Baleful Spirit, and Hobgoblin.']
    ]
  },
  100: {
    name: 'The Playtester’s Chronicle',
    icon: 'log',
    highlights: [
      ['Stats & History','Browse illustrated recaps, filter runs, or export them for playtesting.'],
      ['Step-by-step replays','Revisit recorded decisions from either an offline or online run.'],
      ['History across devices','Sign in to sync completed offline runs.'],
      ['Touchscreen play','Portrait Rewards, combat, and hero selection gained touch controls.'],
      ['Combat feedback','Animated attacks and hit checks joined damage ranges and token forecasts.'],
      ['Stronger solo starts','Solo opened with tier II Core cards and four Reward pairs.'],
      ['Harder second fights','Elites opened on their + sides in the second combat.']
    ]
  },
  150: {
    name: 'The Co-op Command Table',
    icon: 'computer',
    highlights: [
      ['See teammates live','Hero-colored cursors followed players through the adventure.'],
      ['Queue a play','The shared stack showed active effects and reserved or refunded Energy.'],
      ['18 updated Relics','Refresh effects worked during RED and other refreshes.'],
      ['Choices before payment','Optional Relic effects named their cost and payoff.'],
      ['Adventure Log dock','Keep illustrated fight history open beside the desktop board.'],
      ['Your hero’s recap','Compare damage, fights, and card use. Bleed and Poison credited their source.'],
      ['Save the Campfire','An unused Campfire healed the party before Zenith.']
    ]
  },
  200: {
    name: 'The Four Acts',
    icon: 'map',
    highlights: [
      ['A living map','The map assembled as reachable routes flipped open.'],
      ['Preview the whole hex','See starting enemies and the Region Bonus before choosing a route.'],
      ['271 updated card faces','New art covered Ability, Energy, and Relic cards.'],
      ['Four Ability types','Aggressive, Tactical, Enhancement, and Sustain became distinct. Loss remained a trait.'],
      ['Four-act navigation','Act titles and phase banners showed where you were in each run.'],
      ['Time by act and phase','Recaps and the clock broke down where you spent your time.'],
      ['Empty ranks miss','Attacks still used applicable tokens, but skipped the Main Deck check.']
    ]
  },
  250: {
    name: 'The Battle Comes Alive',
    icon: 'decks',
    highlights: [
      ['A proper opening','A creator credit and staged title reveal introduced the game.'],
      ['Mobile battlefield zoom','Pan across the fight and confirm map travel from a full hex preview.'],
      ['Watch the draft land','Reward pairs flew into decks and Virtue changes showed each affected card.'],
      ['RED at turn start','Refresh, play Energy, and draw as the Hero Turn begins.'],
      ['Spend X with a forecast','Preview the damage or tokens available at different Energy costs.'],
      ['Every impact reads','New effects distinguished Stealth, healing, status damage, and overkill.'],
      ['Zenith’s final phase','The Heart of Corruption summoned all four Corrupted Heroes on its flip.']
    ]
  },
  300: {
    name: 'Into the Fray',
    icon: 'zoom',
    highlights: [
      ['Drag to play','Desktop targeting showed live damage and follow-up previews beneath the cursor.'],
      ['Spotlight any card','Inspect larger art and rules, then return the card to its slot.'],
      ['Focus Play and Max Hand','Prioritize playable cards or show all three zones in one scrolling row.'],
      ['Follow the resolving stack','Played cards stayed visible while their effects resolved.'],
      ['Choose on the board','Select hand cards directly and push the target with its own controls.'],
      ['The first epic finale','The hero and final enemy stayed lit as the finishing blow slowed.'],
      ['Traps and summons','Pathfinder could arm entire ranks, and Mazarak’s Bat Swarms gained revised placement.']
    ]
  },
  350: {
    name: 'The Finishing Blow',
    icon: 'mobile',
    highlights: [
      ['A slower final impact','Multi-hit kills, lethal status damage, and exhaustion gained cinematic pacing.'],
      ['Arcane Brilliance copies','Resolve both plays in order with separate checks and a new target if needed.'],
      ['Enemies move as a unit','Intention cards and highlights followed trays through moves, summons, and flips.'],
      ['Swipeable spotlights','Browse neighboring cards by touch and tap damage badges for forecasts.'],
      ['Choose the exact slot','Trap ranks and Flight destinations became direct battlefield choices.'],
      ['Deeper playtest records','Track device, card use, critical checks, defenses, and routes.'],
      ['Sandbox runs','Developers could test offline without adding test runs to Stats & History.']
    ]
  },
  400: {
    name: 'Rewards and Reckoning',
    icon: 'decks',
    highlights: [
      ['A dedicated Rewards board','Larger board art and edge drops made drafting easier to read and use.'],
      ['Pass to the next hero','Offline parties switched to the next unfinished hero during Rewards.'],
      ['Confirm mobile Virtues','Preview the card before committing Add or Improve.'],
      ['Randomize the party','Random Heroes filled every offline seat. Difficulty synced by default.'],
      ['A new Campfire scene','The Campfire got fresh art and an animated entrance.'],
      ['Victory and Defeat reveals','Each result got its own artwork, transition, and path back from Run Recap.'],
      ['One Energy stepper','Choose X with arrows and carry the chosen value into replays.']
    ]
  },
  450: {
    name: 'Anatomy of a Run',
    icon: 'log',
    highlights: [
      ['Three Run Aspects','Offense, Defense, and Control got charts and per-round stats.'],
      ['Leaders and highlights','See the heroes, cards, and tokens that stood out.'],
      ['The whole run, illustrated','Review each fight, draft, Virtue, final deck, and chosen or skipped path.'],
      ['Better damage credit','Separate ability damage and credit indirect token effects without doubling the totals.'],
      ['Compare runs','Switch between aggregate Stats and History. Filter by version, tracking coverage, and account.'],
      ['Legendary gets 3 Basic Energy','Legendary still plays one Energy on the first turn of each combat.'],
      ['The encounter balance pass','Updated Androminus, Disrupter, Baleful Spirit, and Red Mask. Ghostly Tendrils hits every hero tied for highest HP.']
    ]
  },
  500: {
    name: 'Tactical Precision',
    icon: 'settings',
    highlights: [
      ['One Rewards board','Zoom and pan on both platforms. Desktop also gets the Z shortcut.'],
      ['A closer mobile map','Zoom in farther and make better use of Energy and In-Play space.'],
      ['Choose where cards live','Pick directly from Hand, Energy, or In Play with clear action icons.'],
      ['Combat cues stay in sync','Pile counts update with card flights, and Energy activation waits for the draw.'],
      ['Sharper stats','Filter by second Heroic Energy and compare efficiency against Total Energy.'],
      ['Nine Intentions in solo and duo','Small parties use the full deck, with a Debug toggle for six.'],
      ['Finish the whole attack','Bleed and Poison carry through overkill. Winning attacks spotlight every defeated enemy.']
    ]
  },
  600: {
    name: 'In Good Company',
    icon: 'decks',
    highlights: [
      ['Keep playing through animations','Online choices and controls follow the confirmed move immediately.'],
      ['See teammates move sooner','Live room updates replace the wait for the next poll when the connection supports them.'],
      ['Faster saves and card plays','Small, durable saves replace repeated full snapshots. A clear stack resolves right away.'],
      ['Find a table','Browse listed lobbies, join as a guest, and see the room code beside the invite link.'],
      ['Keep your place','Reconnect to the same run with safe action retries and clearer notices for undo and outdated choices.'],
      ['Host from your device','LOM Server creates an HTTPS invite so friends can join a game hosted on your device.'],
      ['More variety on the battlefield','Numbered enemy art variants can load from the game or enabled mod packs.'],
      ['Make big hits feel bigger','Enhance Immersion strengthens damage effects and boss shakes.'],
      ['Read your run at a glance','Creator Hero Stats shows live Offense, Defense, and Control. Recaps track negated effects and token efficiency.']
    ]
  },
  550: {
    name: 'The Myria Compendium',
    icon: 'decks',
    highlights: [
      ['Search the Glossary','Browse heroes, cards, locations, enemies, and core components. Spotlight tokens to read their rules.'],
      ['Compare the Regions','See which routes the party picks, how hard their fights hit, and how often heroes exhaust.'],
      ['Follow the run act by act','Compare Offense, Defense, and Control by act, with averages for rounds and combat pressure.'],
      ['See which cards pay off','Track how often cards and Relics appear, how they enter decks, and how often those runs win.'],
      ['Take your run history with you','Import and export runs in bulk, with saved replays where available and duplicates skipped.'],
      ['Credit the card that started it','Arcane Brilliance, Resourceful, and similar effects now get credit for the extra plays they create.'],
      ['Swap art and text with Mods','Dev accounts can link a local Mods folder and enable replacements for cards, hero art, trays, and backgrounds.'],
      ['Give big hits more weight','Enhance Immersion makes stronger attacks grow their swords and land with bigger shakes and finales.'],
      ['Tune more of your controls','Set two keys per action. X zooms, Z undoes, and either Enter or E proceeds by default.']
    ]
  }
};

export function groupPatchNotes(patches=patchNotes) {
  const groups=new Map();
  for (const patch of patches) {
    const number=Number(patch.version.slice('Beta v'.length));
    const end=Math.ceil(number/50)*50;
    if (!groups.has(end)) {
      const start=end-49;
      const range=start===number?`Beta v${start}`:`Beta v${start}–v${number}`;
      const milestone=number===end?milestones[end]:null;
      groups.set(end,{end,range,recent:!milestone,name:milestone?.name??'Recent Patches',icon:milestone?.icon??'clock',
        highlights:milestone?.highlights??[],patches:[]});
    }
    groups.get(end).patches.push(patch);
  }
  return [...groups.values()];
}

// Recorded runs can carry either of the two previous version formats.
const historicalVersions = new Map();
for (const {version, previousVersion, legacy} of patchNotes) {
  if (previousVersion) historicalVersions.set(previousVersion,version);
  if (legacy) historicalVersions.set(legacy,version);
}
