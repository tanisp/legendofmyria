export function formatGameVersion(version) {
  const legacy=version.replace(/^1\.(\d+)$/, 'v$1');
  return legacy==='v167'?'Beta v16.7':legacy;
}

export function nextGameVersion(version, kind) {
  const match=/^Beta v(\d+)(?:\.(\d+))?$/.exec(version);
  if (!match||(kind!=='major'&&kind!=='minor')) throw Error('Expected a Beta version and a major or minor update.');
  const [,major,minor='0']=match;
  return kind==='major'?`Beta v${BigInt(major)+1n}`:`Beta v${major}.${BigInt(minor)+1n}`;
}

export const patchNotes = [
  {version:'Beta v16.8', kind:'minor', notes:['Move and Swap controls are smaller and more transparent. Desktop players can click or drag reward pairs to select them. Click either card in a selected side pair to deselect it.']},
  {version:'Beta v16.7', kind:'minor', notes:['Enemy trays preview as one piece with their Intention help and scaled damage badges. The highlight wraps over the entire tray.','Hero trays enlarge to 120% with aligned HP, tokens, and token help.','Settings can hide preview help boxes.']},
  {version:'v166', notes:['The Location help box explains targeting, Push, tokens, and area effects.']},
  {version:'v165', notes:['Intentions targeting your rank glow red.']},
  {version:'v164', notes:['Version labels now use v followed by the release number. Locations highlight when hovered and carry that highlight into the preview.']},
  {version:'v163', notes:['Battlefield previews keep live HP, tokens, and Intention damage visible. Enemy hover outlines cover the whole tray, and Intention help only describes the Intention.','Move and Swap span the bottom third of eligible slots. Removed the soft rank border. Updated the Curse description.']},
  {version:'v162', notes:['Cards with lower Energy costs glow yellow, and cards with higher costs glow red. The current cost stays visible in previews.']},
  {version:'v161', notes:['Battlefield previews scale with their pieces. Enemies highlight on hover and explain their effects, and Location HP uses a grey frame.','Cards glow yellow when a bonus breakpoint is met. Card glows are half as wide.']},
  {version:'v160', notes:['Red playability and yellow conditional glows are visible on cards in the hand before hovering.','Debug can toggle Infinite Health for individual heroes.']},
  {version:'v159', notes:['Playability warnings appear above the card. Blocked cards glow red and ready conditional effects glow yellow. Glows move with the card.']},
  {version:'v158', notes:['Hover-only card messages, Virtue previews, and help boxes appear after the card finishes enlarging.']},
  {version:'v157', notes:['Heroic Energy flips to its basic face when downgraded. Combat card previews drop the Resolved and Spent labels.']},
  {version:'v156', notes:['Desktop card actions appear when the card has finished enlarging and the pointer is over its bottom half.']},
  {version:'v155', notes:['Hover now enlarges the card itself and returns it to its original slot when you move away.']},
  {version:'v154', notes:['Card faces and previews now have an 8 px corner radius.']},
  {version:'v153', notes:['Desktop Rewards pairs are selected by clicking. On mobile, tap a card to preview it or drag the pair to select it.']},
  {version:'v152', notes:['On touch screens, tap a card face to preview it. Rewards pairs are selected by dragging them to the center. Intention cards appear beside their enemies on mobile.']},
  {version:'v151', notes:['Confirm Ranks now uses the same bottom-right footer as the Rewards proceed buttons.','The title sits directly above the Starting Ranks board, which sits higher when the screen has room.']},
  {version:'v150', notes:['Starting Ranks has a hero-specific title and a frame fitted to the board. Choose positions on the board and confirm from the heading.']},
  {version:'v149', notes:['On mobile, Virtues appear in a row above the decks during Rewards resolution.']},
  {version:'v148', notes:['During Rewards resolution, Virtues stay in a column on the left and gray out when completed. Deck and Add cards wrap at the 200 px desktop size.']},
  {version:'v147', notes:['Selected Rewards pairs show Virtues and Ability cards at the same width, up to the 200 px desktop standard.','Desktop submenu cards are 100 px wide. Decks, piles, and hero previews size themselves to their visible cards.']},
  {version:'v146', notes:['The Rewards board scales to fit all twelve reward pairs. Click a pair to select or deselect it. The six Add choices also fit in one row.']},
  {version:'v145', notes:['Clicking a hovered card keeps its preview open. Selecting a second Heroic Energy updates the highlight without replaying the preview animation.']},
  {version:'v144', notes:['Hero selection shows each Core card’s full upgrade path from its starting tier through tier IV.']},
  {version:'v143', notes:['Card faces no longer open previews when clicked.','Hover previews keep the card highlight and reposition help boxes near screen edges.','Hero portraits fill the selection tiles.']},
  {version:'v142', notes:['Use the arrow keys to cycle through available heroes. Hero portraits keep the same size before and after selection, and chosen difficulty modifiers highlight their rules. Core upgrades and Heroic Energy cards now resize to fit the desktop setup screen.']},
  {version:'v141', notes:['Desktop cards use 200 px faces, with combat scaling down to 100 px. Standard Preview grows to 250 px and Small Preview takes 75 px submenu cards to 200 px. Previews ease out and shrink twice as fast.']},
  {version:'v140', notes:['Alter only replaces eligible Ability cards. Click a selected Virtue again to deselect it. The resolution area uses card highlights without the instruction panel.']},
  {version:'v139', notes:['The top bar keeps the Enemy Turn and round visible until the next Hero Turn banner appears.']},
  {version:'v138', notes:['Ghostly Tendrils keeps its Intention outside its artwork. Intention cards stay in place until they launch, and combat choices wait for queued animations.']},
  {version:'v137', notes:['Ghostly Tendrils has a smaller Intention card in the bottom-right corner of its battlefield slot.']},
  {version:'v136', notes:['Enemy actions animate one at a time. Intentions fly to the center of the targeted rank, and damage flashes that rank. Tactical highlights appear only for enemies taking a Tactical action.']},
  {version:'v135', notes:['Hero Turn and Enemy Turn banners stay on screen twice as long.']},
  {version:'v134', notes:['Card preview help boxes use a darkened hero color. Neutral cards use the current hero’s color.','The secondary hero’s name uses a brighter shade on the hero tab.']},
  {version:'v133', notes:['Updated all six Virtue descriptions. Refine removes eligible Ability cards only.']},
  {version:'v132', notes:['Solo and two-player hero tabs show the second Heroic Energy hero’s name in that hero’s color.']},
  {version:'v131', notes:['If you have no Basic Energy, Hone adds the top card of the Relic Deck to your Energy deck. The Virtue help and rulebook explain this fallback.']},
  {version:'v130', notes:['Fast hover previews center on the source card in Rewards and submenus, with room reserved at the screen edges.']},
  {version:'v129', notes:['Heroic Energy hover help explains the passive and its printed actions and tokens. Submenu hover previews show the enlarged artwork without help boxes.']},
  {version:'v128', notes:['Card subtypes sit below ranks and range. Hover previews use the name printed on the artwork.','Fast preview opens after 0.1 seconds in Rewards and submenus. Rewards cards grow to double size, and submenu previews grow by at least half as much when space allows.']},
  {version:'v127', notes:['Hover help fades in after the card grows. Ranks and range appear on the left, actions and tokens on the right, and Virtue rules below their card.']},
  {version:'v126', notes:['Card hover previews no longer show a separate name tooltip.']},
  {version:'v125', notes:['Numbered Hero Turn and Enemy Turn banners play before the turn animations. Enemies glow red for Aggressive actions and blue for Tactical actions.']},
  {version:'v124', notes:['The stack waits until the new Hero Turn is ready. Effects triggered during turn setup, including Tidecaller’s Ease, wait until setup finishes.','Multi-hit attacks such as Flurry of Blows show a separate damage box for each hit in rapid succession.']},
  {version:'v123', notes:['Travel previews show all starting enemy cards at the same height. The encounter’s Region Bonus Virtue appears to the left of the map hex.']},
  {version:'v122', notes:['Open Map with M, Player Reference with P, Settings with Escape, Adventure Log with L, and Decks with D. Escape closes open menus. F now plays a focused card. Change the shortcuts in Settings.']},
  {version:'v121', notes:['Hero-tab Ability and Energy cards enlarge after the same short hover as Rewards. Small deck thumbnails open at a larger reading size.']},
  {version:'v120', notes:['Tidecaller’s Ease can be the first private choice in a co-op room. If another hero triggers it for a readied teammate, that teammate can choose the target before readying again.']},
  {version:'v119', notes:['Select a hero in the run recap for personal damage, DPS, fights, and card usage. Poison and Bleed credit the hero who applied them.','Co-op prepares end-of-turn choices when a hero clicks Ready and applies them when the party ends the turn. Online targeted activations and Tidecaller’s Ease wait for a private target before entering the stack.']},
  {version:'v118', notes:['Attack previews show full damage after modifiers, even when it exceeds the target’s remaining HP.']},
  {version:'v117', notes:['Push directions are chosen when the effect resolves. Queued Push previews show possible destinations and swaps.']},
  {version:'v116', notes:['Hover or focus a queued Push to see where targets and swapped enemies will land, alongside other effects.','Arcane Brilliance stays highlighted until its double-play effect triggers each turn.']},
  {version:'v115', notes:['Lightbringer’s Zeal skips the prompt when nobody in range needs healing, heals the only eligible hero automatically, and offers a choice when several eligible heroes are injured.']},
  {version:'v114', notes:['The unused campfire is highlighted on the map. If you save it for the Zenith, it automatically heals the party before combat and shows each hero’s healing.','X-cost abilities spend all floating Energy. With none floating, choose an amount starting at 0.']},
  {version:'v113', notes:['Eligible discard and loss cards highlight on hover. The final selection confirms the choice automatically.','Hover previews enlarge small cards in deck previews and the Adventure Log to at least normal card width when space allows.','Enemy attacks send the Intention card flying toward the targeted hero.','Post-combat Rewards shows the Party Region Bonus and its Virtue artwork.']},
  {version:'v112', notes:['The stack floats beside the hero tabs beneath the toolbar.','Make available card choices before committing a play. Energy is paid as the card enters the queue and refunded if it becomes illegal. Choices that depend on a draw still happen after the draw.','Discard and loss choices outline only the cards you select.']},
  {version:'v111', notes:['Hover a stack card to highlight its targets and preview damage and token changes.','Before Rewards lock, selecting an occupied pair transfers it to your hero. A new pick replaces your existing pick when that row is full.']},
  {version:'v110', notes:['Shared resolving-effect previews appear above the hero performing the effect. The action stack hides when nothing is resolving or queued.','Committed board cards appear on your stack while the server validates them. Rejected plays return to hand.','Error messages float beneath the top bar and auto-dismiss after one second. Click to keep a message open.']},
  {version:'v109', kind:'major', notes:['The shared online action stack shows the current card or effect and queued actions in hero colors throughout adventures.','The Adventure Log shows newest entries first and includes artwork for cards and targets.','The hero-tab Ability Deck uses the adjustable hover preview delay during Rewards.','Choose multiple cards together for discard or loss.','Shared effects show the card and prompt in the center, and readied hero tabs use a green outline.']},
  {version:'v108', notes:['Hero-colored teammate cursors now follow players throughout online adventures, including Combat, Map and starting ranks.','Online Combat queues actions while teammates resolve choices and applies them in submission order.','Slow Mode plays animations at half speed and keeps event popups visible twice as long.']},
  {version:'v107', notes:['Online teammates see live, hero-colored cursors and names on hovered heroes, second Heroic Energy in two-player lobbies, and shared Rewards cards and Virtues.','Rewards enlargement stays on the draft board and no longer appears while resolving Virtues.','Outside Rewards, cards enlarge to 200% on hover after 0.5 seconds. Settings lets you change the delay or turn it off.','Travel confirmations show larger enemy cards in a panel next to the hex, sized to the lineup.','The selected hero’s portrait stays as the backdrop during Map and Combat.']},
  {version:'v106', notes:['Rewards cards enlarge to 180% on hover when there’s room on screen.']},
  {version:'v105', notes:['Summoned enemies materialize in their battlefield slots. The Graveyard uses the same entrance for returning enemies.']},
  {version:'v104', notes:['On desktop, pin the Adventure Log to the right. Hide or restore it with the toolbar, or pop it back out as a dialog.','Log entries group a card’s effects and show damage, healing, and before-and-after HP.','Hits show larger damage numbers, and heroes briefly flash red when hit.']},
  {version:'v103', notes:['Updated all 18 Relics. Refresh abilities resolve during RED and when another effect refreshes the Relic. Either/or Relics offer both effects on manual activation.','Seeds accept 1 to 12 characters. During Rewards, hover over a card to enlarge it or a Virtue to read its effect.','Player Reference includes a how-to-play guide, keybinds, keywords and card symbols. Travel confirmation previews each unique starting enemy. Click the Intention deck to view undealt Intentions.','Adventure Log groups events by phase and turn. Hover a section for a preview.']},
  {version:'v102', notes:['Restored the top border of Activate on cards with a Lose or Downgrade action.']},
  {version:'v101', notes:['Outgoing attack previews show damage ranges and hit odds for each target. Push previews also show follow-up token changes. Strength, Weak, and Blind are spent even when an attack misses.','Spent Heroic Energy shows its Downgrade action when available.']},
  {version:'v100', notes:['Resuming a second combat started on an Elite’s regular side updates it to the + side and preserves damage already dealt.']},
  {version:'v99', notes:['The adventure’s second combat always starts with every Elite on its harder + side.']},
  {version:'v98', notes:['Larger token art in combat choices. Hover or focus a choice to see the token’s name and rules.']},
  {version:'v97', notes:['Token choices show the printed token art beside their labels.']},
  {version:'v96', notes:[
    'Updated both faces of Shifter’s Cunning. The first Aggressive card played each turn draws one card on either face.'
  ]},
  {version:'v95', notes:[
    'Developers can erase a saved run from its recap after confirming.',
    'Run previews show the game version and the combat where the run ended.'
  ]},
  {version:'v94', notes:['Back from a run recap returns to the same account, filters, and position in the run list.']},
  {version:'v93', notes:['Stats & History, Run Recap, and Run Replay have a Back button at the top left.']},
  {version:'v92', notes:['Run history sync preserves recaps that include Heroic Energy upgrades.']},
  {version:'v91', notes:['Previously synced recaps no longer upload again when the game reloads.']},
  {version:'v90', notes:[
    'Developers can select an account in Stats & History to review its recorded runs, recaps, and available replays.',
    'Signed-in website players can see completed offline recaps across devices after their original browser syncs them.'
  ]},
  {version:'v89', notes:[
    'Flare of Colors now flips back to Fallen Star after its Tactical effect.',
    'Damage to an already exhausted hero makes every hero lose one Energy in play. Losing your last Energy in play ends the run.',
    'The Intention pile displays how many cards remain after the deal.'
  ]},
  {version:'v88', notes:['Replay has its own heading and keeps the active adventure’s deck counts out of playback.']},
  {version:'v87', notes:[
    'Run recaps open a read-only replay with Back, Forward, arrow keys, and a step slider.',
    'New offline and online runs record decisions. Stats & History can open a single-run JSON export. Older unrecorded runs show a recap timeline.'
  ]},
  {version:'v86', notes:[
    'Gained Curses go to the receiving hero’s ability discard pile unless the effect specifies a different destination.',
    'Three to six players use nine Intentions, with three of each rank.',
    'Exhausted heroes switch to their 2027 exhausted artwork and hide the HP tracker.'
  ]},
  {version:'v85', notes:['The Zenith finale lets combat animations finish and fades to black before revealing Victory!. The loss screen is titled Defeat.']},
  {version:'v84', notes:['Defeat waits for the final combat animations, fades the battlefield to black, then reveals Party Exhausted.']},
  {version:'v83', notes:['Combat damage forecasts show the possible minimum and maximum while keeping hit odds in parentheses.']},
  {version:'v82', notes:['Rank and movement previews show full damage if attacks land, with Blind and Stealth hit odds in parentheses.']},
  {version:'v81', notes:[
    'The rank tooltip shows your personal damage forecast only for other slots.',
    'Combat choices stay open after any part of an effect resolves, including after drawing cards.'
  ]},
  {version:'v80', notes:['The incoming damage tooltip lists the slot total, each attacker’s damage, and what your selected hero would take after tokens.']},
  {version:'v79', notes:[
    'Mixed hit checks mark each target with Hit! or Miss!. Slot damage previews sit below the ranks and hover shows the selected hero’s expected damage if moved there.',
    'Damage previews use a 50% hit chance with Blind or Stealth and 16% with both.',
    'The last enemy is selected automatically when it is the sole legal target, and lone enemies cannot be pushed.',
    'Upright and spent Energy groups sort Heroic Energy, relics, then Basic Energy.',
    'Enemies fade when defeated, and moving heroes or enemies slide between slots. Combat animates its opening and transitions from Combat Won! to Rewards.',
    'Updated six Location hexes. Push can move a targetable Location into an adjacent Location slot, and rank-based effects follow its current slot.'
  ]},
  {version:'v78', notes:['The revealed Main Deck card displays Hit! or Miss! during the attack check. Shared checks show both when results differ.']},
  {version:'v77', notes:[
    'Click the hand heading or press H to toggle Energy visibility. Focus Hand is rebindable in Settings.',
    'Click the Energy counter to activate ready Energy with no activation effect.',
    'Crowded hands give Energy and In Play only enough space for their ready cards. Scroll to see sideways cards or expand a fully spent strip.',
    'Combat uses the 2027 battlefield artwork for the current region.'
  ]},
  {version:'v76', notes:['Large enemy tokens stay inset over the left side of the artwork, clear of the rules text.']},
  {version:'v75', notes:[
    'Hero tokens sit at mid-height. Smaller enemy tokens wrap after three rows and stay above the printed attack badges.'
  ]},
  {version:'v74', notes:[
    'Conditional card highlights appear on hover or keyboard focus.',
    'Hand cards receive pointer input only over the artwork, including when a discounted Energy cost is displayed.',
    'Energy groups upright and sideways cards first. Each group sorts Heroic Energy, Basic Energy, then relics.',
    'Hero and enemy token stacks sit lower, with 25% larger icons and counts.'
  ]},
  {version:'v73', notes:[
    'Hero and enemy HP sit higher in the hearts. Both trays show smaller tokens in two columns with names in tooltips.',
    'Deck, Energy Deck, Discard, Loss, and In Play fit the number of cards. In Play shows Aggressive and Tactical counts in its preview.',
    'Heroic Energy appears first, followed by Basic Energy and relics. The left card sits on top of each sideways stack, and spent relics with Loss effects are highlighted.',
    'Cards such as Take Cover highlight when their conditions are met.'
  ]},
  {version:'v72', notes:[
    'Automatic Energy payment saves relics with activation effects for last. Ready relics activate before a loss action.',
    'Card forecasts show the card effects followed by any relic effects. Optional relic choices and targets resolve before the paid card.',
    'Spent cards overlap beside the hand, discard and loss choices support dragging, and text prompts have larger controls.',
    'Rewards, ability cards, Energy, and Intentions animate into their slots. The Enemy Turn highlights each enemy as it acts.'
  ]},
  {version:'v71', notes:['Hover over combat tokens, Focus, or Mana to read what they do.']},
  {version:'v70', notes:[
    'Ongoing cards are visible beside Energy. When no cards are ongoing, the strip closes and the In Play preview stays available for other cards.',
    'Deck and Energy Deck return to the full-width gallery with card ID labels hidden.',
    'Solo opening Rewards show both top pairs on the left and both bottom pairs on the right.',
    'Tome of Slicing Fire asks whether to pay before targeting. Effects automatically select a hero when there is only one eligible choice.'
  ]},
  {version:'v69', notes:[
    'Solo heroes start with tier II Core cards and draft two top and two bottom pairs in opening Rewards.',
    'Updated Moving Glacier and Cessario from their new enemy cards.',
    'Combat shows animated cards, attacks, Intentions, tokens, and Hit Checks.',
    'In Play joins the pile controls. Pile menus are more compact, hero tokens are larger, and threats to the viewed rank are highlighted.'
  ]},
  {version:'v68', notes:['Local co-op enters a revealed encounter on selection without a Ready vote.']},
  {version:'v67', notes:['Locations are immune to Poison and Bleed and show their other tokens beside the card.']},
  {version:'v66', notes:[
    'Redesigned the run recap with visible fight cards, damage bars, enemy defeats, hero exhaustions, and illustrated deck changes.',
    'Stats & History has Tokens and Actions tabs. New fights track token changes, biggest hits, and Energy activations.'
  ]},
  {version:'v65', notes:[
    'Local Ready switches to the next unready hero. The In Play heading shows the card count.',
    'Adjacent and consecutive effects prefer enemies unless you select a Location or no other target is available.',
    'Updated Hobgoblin artwork and limited its Grunt-death Tough trigger to the Hero Turn.'
  ]},
  {version:'v64', notes:[
    'Hover or tap In Play to see every card played. Resolved cards are dimmed in the hero preview.',
    'Local and online co-op advance turns and shared adventure steps when every hero is Ready.',
    'Improve swaps in the full-size upgraded card on hover or keyboard focus.'
  ]},
  {version:'v63', notes:['Narrower combat hero counters with a divider between C and E.']},
  {version:'v62', notes:['Hero previews hide the In Play section when it is empty.']},
  {version:'v61', notes:['Combat hero tabs abbreviate their card and Energy counts as C and E.']},
  {version:'v60', notes:[
    'Fix a blank screen when the browser has older game modules cached.',
    'Hero tabs show the deck preview without a separate Decks label outside combat.'
  ]},
  {version:'v59', notes:[
    'Outside combat, hover a hero tab or tap Decks to preview their Ability Deck and Energy Deck.'
  ]},
  {version:'v58', notes:[
    'Combat hero tabs show hand size and available Energy. Hover a hero or tap their counters to preview Hand, Energy, and In Play.'
  ]},
  {version:'v57', notes:[
    'Hero selection and the online lobby scroll as one page on phones, with four heroes per row.'
  ]},
  {version:'v56', notes:[
    'Combat previews highlight each affected enemy and show their damage and token changes. The arrow uses the active hero’s color.',
    'Choice prompts name their source card or effect.',
    'Neverending Hallway has 9 HP and can take damage. Spend 1 Move to make it lose 3 HP.',
    'The landing page, game, and rulebook use Studio’s Reaver site icon.'
  ]},
  {version:'v55', notes:[
    'Targeted card drags use an arrow from the hand and preview damage, token changes, and follow-up effects.',
    'Travel confirmation shows the selected map hex with its encounter and Location art.'
  ]},
  {version:'v54', notes:[
    'Portrait Rewards shows all six pairs in each row without sideways scrolling. Drag a pair into the wide center gap to select or deselect it.'
  ]},
  {version:'v53', notes:[
    'The portrait toolbar keeps Legend of Myria at the top left with its controls on one row.',
    'The Rewards drop zone spans nearly the full width and height of the gap between the pairs.'
  ]},
  {version:'v52', notes:[
    'Abandoned runs are excluded from Stats & History by default. Include them with the Abandoned runs filter.',
    'Cycle through teammates with X in online co-op. Teammate views are read-only.',
    'Drag Reward pairs to the center to select or deselect them. Click either card to inspect it.',
    'Portrait combat uses a full-width hand above Energy and In Play. Reward side previews are desktop only.'
  ]},
  {version:'v51', notes:[
    'Stats & History replaces Run History with a dedicated screen and illustrated run recaps.',
    'New adventures record draft offers and passes, Virtue changes, fight damage, card and Relic use, campfire timing, and difficulty results.',
    'Filter and sort aggregate stats or export a run or filtered sample as JSON for playtesting.'
  ]},
  {version:'v50', notes:[
    'Press Tab to enter Ping mode. Change the shortcut in Settings under Keybinds.',
    'The GitHub release includes a downloadable offline game with its card art, maps, boards, and 2027 rulebook.'
  ]},
  {version:'v49', notes:[
    'Hover or focus a rank’s damage badge to see the attackers and modifiers. Dragging a hero forecasts damage in the new rank.',
    'Routine events appear on the board. Transformations and new Relics still show card art in the center.',
    'Virtues show eligible deck sections and let you preview upgrades and permanent removals.',
    'Use Ping to mark an enemy, rank, or reward pair in solo and co-op.',
    'Enter an optional adventure seed. Run History keeps a recap with your route, rewards, final decks, and seed.'
  ]},
  {version:'v48', notes:['Relics with a Lose action show Inspect, Activate, and Lose in thirds on the card. Combat card action overlays let the artwork show through.']},
  {version:'v47', notes:['Hero selection and reward highlights use colors matched to the 2027 card frames, including Pathfinder brown and Crow teal.']},
  {version:'v46', notes:['Main Deck and Relic Deck previews are available from the top bar during adventure setup and in the online lobby.']},
  {version:'v45', notes:['Hero tabs show the player’s account on hover and name the second Heroic Energy in one- and two-player games. Signed-in developers have Debug and Undo in offline and online runs.']},
  {version:'v44', notes:['Exhausted Legendary heroes refresh during RED. During the Energy step they lose one in-play Energy card in place of playing one, then draw five. Hero selection and the 2027 rulebook show the corrected rule.']},
  {version:'v43', notes:['The main menu version badge is at the top left. Click it to open patch notes.']},
  {version:'v42', notes:['Invite links open the hero selection lobby directly. Hosts sign in, and guests can join without an account.']},
  {version:'v41', notes:['Offline saves and online adventures have separate Continue buttons. Confirm the play mode before opening setup.','Online lobbies grow as players join. Choose heroes and send invites on the same screen, then the host can Begin Adventure once everyone is Ready.','Hero selection shows the 2027 difficulty rules.']},
  {version:'v40', notes:['Choose Online or Offline below the player count in Start Adventure. Join Adventure opens the invite screen.','Account Settings are available on the landing page and game menu. Developer accounts can manage the account directory.']},
  {version:'v39', notes:['Each account has one reusable lobby. Hosts can close it before starting a run and reopen it later with the same invite link.']},
  {version:'v38', notes:['The game menu has a top-right account control and a permanent Online Co-op button. Local copies can open the hosted lobby from that button.']},
  {version:'v37', kind:'major', notes:['Sign in from the Legend of Myria landing page. Existing Studio accounts can use the same login for Studio and online play. Player accounts can create and join online rooms.']},
  {version:'v36', notes:['Online co-op supports accounts and private invite rooms for two to six players when connected to the room service. Each player controls their own hero and the party ends its turn once every active hero is ready.']},
  {version:'v35', notes:['The website beta supports solo and shared-device play. Undo and Debug are available in the local development build.']},
  {version:'v34', notes:['The web staging build adds a Legend of Myria landing page and serves the game and rulebook under /lom/game.']},
  {version:'v33', notes:['The party switcher floats below the top bar. Toolbar controls show their names on hover and keyboard focus.']},
  {version:'v32', notes:['The party switcher stays in the top bar throughout the run. The toolbar uses icon buttons, card backs for deck counters, and the Curse icon.']},
  {version:'v31', notes:['Reward pairs show full hero names centered between the cards and use thicker selection borders. Adept’s accent is more orange.']},
  {version:'v30', notes:[
    'Reward picks retain their hero’s color. Card highlights, menus, and the top bar follow the active hero.',
    'Press X to cycle through the party. Change the shortcut in Settings under Keybinds.'
  ]},
  {version:'v29', notes:['Player counts highlight on hover and keyboard focus.']},
  {version:'v28', notes:[
    'New adventures support one to six players sharing one device. Each player chooses a hero and can switch to their own hand, Energy, and Rewards.',
    'Starting decks, Heroic Energy, hero slots, and Intention cards follow the 2027 player-count table. The whole party shares the Hero Turn.'
  ]},
  {version:'v27', notes:['Hobgoblin and Hobgoblin+ grant all living enemies 1 Tough after each Grunt dies. The battlefield and previews use the new faces.']},
  {version:'v26', notes:[
    'Baleful Spirit starts at 25 HP and Baleful Spirit+ at 30 HP. Either side loses 5 HP after successfully summoning at least one Mist Walker.',
    'Living Armor+ attacks for 3 and Mist Walker attacks for 4. The battlefield and previews show the updated enemy faces.'
  ]},
  {version:'v25', notes:['Heroic Energy can be downgraded again whenever it upgrades, including when Spellslinger’s Mastery re-upgrades during the same fight.']},
  {version:'v24', notes:['Stance of Unrest and the other attack Stances ask for a target when another Sustain triggers their attack.']},
  {version:'v23', notes:[
    'Reinforcements starts at 3 HP and loses 1 HP each time it successfully summons a 4 HP Grunt in the back.',
    'The Even Angrier Twin starts in front of the Angry Twin.'
  ]},
  {version:'v22', notes:[
    'Energy and in-play cards animate when they turn sideways or ready again.',
    'Upgraded Heroic Energy shows Inspect, Activate, and Downgrade directly on the card.',
    'Playing an ability spends only its Energy cost. Keep any remaining floating Energy until cleanup.'
  ]},
  {version:'v21', notes:[
    'Replayed cards, including Spell Flux, enter play upright and ready.',
    'The in-game top bar shows the beta version beside the title. Click it to open the patch notes.'
  ]},
  {version:'v20', notes:[
    'Creeping Darkness asks you to choose Blind or copy adjacent tokens before highlighting enemy targets.',
    'Battlefield-only choices use a short centered prompt and leave your Energy cards visible.',
    'Click empty combat space or press Escape to cancel an unfinished card action. Activated cards turn sideways when they finish resolving.'
  ]},
  {version:'v19', notes:[
    'Hand cards and their previews now show modified Energy costs, including Arsenal and discounts from Focus or Mana.',
    'Creeping Darkness and similar cards enter play without a target. Choose targets only when their effects need them.'
  ]},
  {version:'v18', notes:['Activating Spell Flux highlights Enhancements in your hand and shows their discounted Energy costs until you play one or end the turn.']},
  {version:'v17', notes:[
    'Spell Flux stays in play until activated. Activation turns it sideways and discounts the next Enhancement that turn.',
    'Unfinished Sustains stay in play. Spent Sustains are cleared at the next cleanup.'
  ]},
  {version:'v16', notes:[
    'The run timer pauses when you switch tabs or minimize the window and resumes when you return.',
    'Click the beta version on the main menu or in Settings to read these patch notes.'
  ]},
  {version:'v15', notes:['The run timer pauses at the main menu and resumes when you continue.']},
  {version:'v14', notes:['Refresh restores the current screen. The top bar shows elapsed run time.']},
  {version:'v13', notes:[
    'Reroll Rewards shuffles the offer back into the Main Deck and leaves its discard pile intact.',
    'The Main Deck tracker opens Draw or Discard directly. Shared deck viewers show card faces without ID labels.'
  ]},
  {version:'v12', notes:['The top bar tracks the Main Deck, Relic Deck, and 30-card Curse supply. Main and Relic piles can be inspected.']},
  {version:'v11', notes:['The main menu opens the current 2027 rulebook. Debug can reroll unclaimed Rewards.']},
  {version:'v10', notes:['Ability and Energy decks display up to eight cards per row.']},
  {version:'v9', notes:['The six Add choices fit in one row.']},
  {version:'v8', notes:['Grey menus, a translucent top bar, and darkened hero or regional artwork replace the brown interface.']},
  {version:'v7', notes:['Core cards are protected from Alter and Refine. Virtues move into a compact strip above the decks.']},
  {version:'v6', notes:['Reward picks have enlarged side previews. Virtues highlight eligible cards in the deck. Desktop card layouts use a 100 px minimum.']},
  {version:'v5', notes:['The six Add choices fit in two rows of three.']},
  {version:'v4', notes:['Rewards get a larger draft board and a separate Virtue step. Opening Rewards lead to starting rank placement. Proceed is configurable and defaults to Enter.']},
  {version:'v3', notes:['The combat badge shows floating Energy over maximum spendable Energy.']},
  {version:'v2', notes:['Map hexes reveal before prompting for travel. The Energy counter sits beside End Hero Turn.']},
  {version:'v1', notes:['Enter claims Rewards after both pairs are selected.']},
  {version:'v0', notes:['First numbered beta with solo setup, Rewards, Map, and Battlefield.']}
];
