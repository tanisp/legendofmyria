export const patchNotes = [
  {version:'1.163', notes:['Battlefield previews keep live HP, tokens, and Intention damage visible. Enemy hover outlines cover the whole tray, and Intention help only describes the Intention.','Move and Swap span the bottom third of eligible slots. Removed the soft rank border. Updated the Curse description.']},
  {version:'1.162', notes:['Cards with lower Energy costs glow yellow, and cards with higher costs glow red. The current cost stays visible in previews.']},
  {version:'1.161', notes:['Battlefield previews scale with their pieces. Enemies highlight on hover and explain their effects, and Location HP uses a grey frame.','Cards glow yellow when a bonus breakpoint is met. Card glows are half as wide.']},
  {version:'1.160', notes:['Red playability and yellow conditional glows are visible on cards in the hand before hovering.','Debug can toggle Infinite Health for individual heroes.']},
  {version:'1.159', notes:['Playability warnings appear above the card. Blocked cards glow red and ready conditional effects glow yellow. Glows move with the card.']},
  {version:'1.158', notes:['Hover-only card messages, Virtue previews, and help boxes appear after the card finishes enlarging.']},
  {version:'1.157', notes:['Heroic Energy flips to its basic face when downgraded. Combat card previews drop the Resolved and Spent labels.']},
  {version:'1.156', notes:['Desktop card actions appear when the card has finished enlarging and the pointer is over its bottom half.']},
  {version:'1.155', notes:['Hover now enlarges the card itself and returns it to its original slot when you move away.']},
  {version:'1.154', notes:['Card faces and previews now have an 8 px corner radius.']},
  {version:'1.153', notes:['Desktop Rewards pairs are selected by clicking. On mobile, tap a card to preview it or drag the pair to select it.']},
  {version:'1.152', notes:['On touch screens, tap a card face to preview it. Rewards pairs are selected by dragging them to the center. Intention cards appear beside their enemies on mobile.']},
  {version:'1.151', notes:['Confirm Ranks now uses the same bottom-right footer as the Rewards proceed buttons.','The title sits directly above the Starting Ranks board, which sits higher when the screen has room.']},
  {version:'1.150', notes:['Starting Ranks has a hero-specific title and a frame fitted to the board. Choose positions on the board and confirm from the heading.']},
  {version:'1.149', notes:['On mobile, Virtues appear in a row above the decks during Rewards resolution.']},
  {version:'1.148', notes:['During Rewards resolution, Virtues stay in a column on the left and gray out when completed. Deck and Add cards wrap at the 200 px desktop size.']},
  {version:'1.147', notes:['Selected Rewards pairs show Virtues and Ability cards at the same width, up to the 200 px desktop standard.','Desktop submenu cards are 100 px wide. Decks, piles, and hero previews size themselves to their visible cards.']},
  {version:'1.146', notes:['The Rewards board scales to fit all twelve reward pairs. Click a pair to select or deselect it. The six Add choices also fit in one row.']},
  {version:'1.145', notes:['Clicking a hovered card keeps its preview open. Selecting a second Heroic Energy updates the highlight without replaying the preview animation.']},
  {version:'1.144', notes:['Hero selection shows each Core card’s full upgrade path from its starting tier through tier IV.']},
  {version:'1.143', notes:['Card faces no longer open previews when clicked.','Hover previews keep the card highlight and reposition help boxes near screen edges.','Hero portraits fill the selection tiles.']},
  {version:'1.142', notes:['Use the arrow keys to cycle through available heroes. Hero portraits keep the same size before and after selection, and chosen difficulty modifiers highlight their rules. Core upgrades and Heroic Energy cards now resize to fit the desktop setup screen.']},
  {version:'1.141', notes:['Desktop cards use 200 px faces, with combat scaling down to 100 px. Standard Preview grows to 250 px and Small Preview takes 75 px submenu cards to 200 px. Previews ease out and shrink twice as fast.']},
  {version:'1.140', notes:['Alter only replaces eligible Ability cards. Click a selected Virtue again to deselect it. The resolution area uses card highlights without the instruction panel.']},
  {version:'1.139', notes:['The top bar keeps the Enemy Turn and round visible until the next Hero Turn banner appears.']},
  {version:'1.138', notes:['Ghostly Tendrils keeps its Intention outside its artwork. Intention cards stay in place until they launch, and combat choices wait for queued animations.']},
  {version:'1.137', notes:['Ghostly Tendrils has a smaller Intention card in the bottom-right corner of its battlefield slot.']},
  {version:'1.136', notes:['Enemy actions animate one at a time. Intentions fly to the center of the targeted rank, and damage flashes that rank. Tactical highlights appear only for enemies taking a Tactical action.']},
  {version:'1.135', notes:['Hero Turn and Enemy Turn banners stay on screen twice as long.']},
  {version:'1.134', notes:['Card preview help boxes use a darkened hero color. Neutral cards use the current hero’s color.','The secondary hero’s name uses a brighter shade on the hero tab.']},
  {version:'1.133', notes:['Updated all six Virtue descriptions. Refine removes eligible Ability cards only.']},
  {version:'1.132', notes:['Solo and two-player hero tabs show the second Heroic Energy hero’s name in that hero’s color.']},
  {version:'1.131', notes:['If you have no Basic Energy, Hone adds the top card of the Relic Deck to your Energy deck. The Virtue help and rulebook explain this fallback.']},
  {version:'1.130', notes:['Fast hover previews center on the source card in Rewards and submenus, with room reserved at the screen edges.']},
  {version:'1.129', notes:['Heroic Energy hover help explains the passive and its printed actions and tokens. Submenu hover previews show the enlarged artwork without help boxes.']},
  {version:'1.128', notes:['Card subtypes sit below ranks and range. Hover previews use the name printed on the artwork.','Fast preview opens after 0.1 seconds in Rewards and submenus. Rewards cards grow to double size, and submenu previews grow by at least half as much when space allows.']},
  {version:'1.127', notes:['Hover help fades in after the card grows. Ranks and range appear on the left, actions and tokens on the right, and Virtue rules below their card.']},
  {version:'1.126', notes:['Card hover previews no longer show a separate name tooltip.']},
  {version:'1.125', notes:['Numbered Hero Turn and Enemy Turn banners play before the turn animations. Enemies glow red for Aggressive actions and blue for Tactical actions.']},
  {version:'1.124', notes:['The stack waits until the new Hero Turn is ready. Effects triggered during turn setup, including Tidecaller’s Ease, wait until setup finishes.','Multi-hit attacks such as Flurry of Blows show a separate damage box for each hit in rapid succession.']},
  {version:'1.123', notes:['Travel previews show all starting enemy cards at the same height. The encounter’s Region Bonus Virtue appears to the left of the map hex.']},
  {version:'1.122', notes:['Open Map with M, Player Reference with P, Settings with Escape, Adventure Log with L, and Decks with D. Escape closes open menus. F now plays a focused card. Change the shortcuts in Settings.']},
  {version:'1.121', notes:['Hero-tab Ability and Energy cards enlarge after the same short hover as Rewards. Small deck thumbnails open at a larger reading size.']},
  {version:'1.120', notes:['Tidecaller’s Ease can be the first private choice in a co-op room. If another hero triggers it for a readied teammate, that teammate can choose the target before readying again.']},
  {version:'1.119', notes:['Select a hero in the run recap for personal damage, DPS, fights, and card usage. Poison and Bleed credit the hero who applied them.','Co-op prepares end-of-turn choices when a hero clicks Ready and applies them when the party ends the turn. Online targeted activations and Tidecaller’s Ease wait for a private target before entering the stack.']},
  {version:'1.118', notes:['Attack previews show full damage after modifiers, even when it exceeds the target’s remaining HP.']},
  {version:'1.117', notes:['Push directions are chosen when the effect resolves. Queued Push previews show possible destinations and swaps.']},
  {version:'1.116', notes:['Hover or focus a queued Push to see where targets and swapped enemies will land, alongside other effects.','Arcane Brilliance stays highlighted until its double-play effect triggers each turn.']},
  {version:'1.115', notes:['Lightbringer’s Zeal skips the prompt when nobody in range needs healing, heals the only eligible hero automatically, and offers a choice when several eligible heroes are injured.']},
  {version:'1.114', notes:['The unused campfire is highlighted on the map. If you save it for the Zenith, it automatically heals the party before combat and shows each hero’s healing.','X-cost abilities spend all floating Energy. With none floating, choose an amount starting at 0.']},
  {version:'1.113', notes:['Eligible discard and loss cards highlight on hover. The final selection confirms the choice automatically.','Hover previews enlarge small cards in deck previews and the Adventure Log to at least normal card width when space allows.','Enemy attacks send the Intention card flying toward the targeted hero.','Post-combat Rewards shows the Party Region Bonus and its Virtue artwork.']},
  {version:'1.112', notes:['The stack floats beside the hero tabs beneath the toolbar.','Make available card choices before committing a play. Energy is paid as the card enters the queue and refunded if it becomes illegal. Choices that depend on a draw still happen after the draw.','Discard and loss choices outline only the cards you select.']},
  {version:'1.111', notes:['Hover a stack card to highlight its targets and preview damage and token changes.','Before Rewards lock, selecting an occupied pair transfers it to your hero. A new pick replaces your existing pick when that row is full.']},
  {version:'1.110', notes:['Shared resolving-effect previews appear above the hero performing the effect. The action stack hides when nothing is resolving or queued.','Committed board cards appear on your stack while the server validates them. Rejected plays return to hand.','Error messages float beneath the top bar and auto-dismiss after one second. Click to keep a message open.']},
  {version:'1.109', notes:['The shared online action stack shows the current card or effect and queued actions in hero colors throughout adventures.','The Adventure Log shows newest entries first and includes artwork for cards and targets.','The hero-tab Ability Deck uses the adjustable hover preview delay during Rewards.','Choose multiple cards together for discard or loss.','Shared effects show the card and prompt in the center, and readied hero tabs use a green outline.']},
  {version:'1.108', notes:['Hero-colored teammate cursors now follow players throughout online adventures, including Combat, Map and starting ranks.','Online Combat queues actions while teammates resolve choices and applies them in submission order.','Slow Mode plays animations at half speed and keeps event popups visible twice as long.']},
  {version:'1.107', notes:['Online teammates see live, hero-colored cursors and names on hovered heroes, second Heroic Energy in two-player lobbies, and shared Rewards cards and Virtues.','Rewards enlargement stays on the draft board and no longer appears while resolving Virtues.','Outside Rewards, cards enlarge to 200% on hover after 0.5 seconds. Settings lets you change the delay or turn it off.','Travel confirmations show larger enemy cards in a panel next to the hex, sized to the lineup.','The selected hero’s portrait stays as the backdrop during Map and Combat.']},
  {version:'1.106', notes:['Rewards cards enlarge to 180% on hover when there’s room on screen.']},
  {version:'1.105', notes:['Summoned enemies materialize in their battlefield slots. The Graveyard uses the same entrance for returning enemies.']},
  {version:'1.104', notes:['On desktop, pin the Adventure Log to the right. Hide or restore it with the toolbar, or pop it back out as a dialog.','Log entries group a card’s effects and show damage, healing, and before-and-after HP.','Hits show larger damage numbers, and heroes briefly flash red when hit.']},
  {version:'1.103', notes:['Updated all 18 Relics. Refresh abilities resolve during RED and when another effect refreshes the Relic. Either/or Relics offer both effects on manual activation.','Seeds accept 1 to 12 characters. During Rewards, hover over a card to enlarge it or a Virtue to read its effect.','Player Reference includes a how-to-play guide, keybinds, keywords and card symbols. Travel confirmation previews each unique starting enemy. Click the Intention deck to view undealt Intentions.','Adventure Log groups events by phase and turn. Hover a section for a preview.']},
  {version:'1.102', notes:['Restored the top border of Activate on cards with a Lose or Downgrade action.']},
  {version:'1.101', notes:['Outgoing attack previews show damage ranges and hit odds for each target. Push previews also show follow-up token changes. Strength, Weak, and Blind are spent even when an attack misses.','Spent Heroic Energy shows its Downgrade action when available.']},
  {version:'1.100', notes:['Resuming a second combat started on an Elite’s regular side updates it to the + side and preserves damage already dealt.']},
  {version:'1.99', notes:['The adventure’s second combat always starts with every Elite on its harder + side.']},
  {version:'1.98', notes:['Larger token art in combat choices. Hover or focus a choice to see the token’s name and rules.']},
  {version:'1.97', notes:['Token choices show the printed token art beside their labels.']},
  {version:'1.96', notes:[
    'Updated both faces of Shifter’s Cunning. The first Aggressive card played each turn draws one card on either face.'
  ]},
  {version:'1.95', notes:[
    'Developers can erase a saved run from its recap after confirming.',
    'Run previews show the game version and the combat where the run ended.'
  ]},
  {version:'1.94', notes:['Back from a run recap returns to the same account, filters, and position in the run list.']},
  {version:'1.93', notes:['Stats & History, Run Recap, and Run Replay have a Back button at the top left.']},
  {version:'1.92', notes:['Run history sync preserves recaps that include Heroic Energy upgrades.']},
  {version:'1.91', notes:['Previously synced recaps no longer upload again when the game reloads.']},
  {version:'1.90', notes:[
    'Developers can select an account in Stats & History to review its recorded runs, recaps, and available replays.',
    'Signed-in website players can see completed offline recaps across devices after their original browser syncs them.'
  ]},
  {version:'1.89', notes:[
    'Flare of Colors now flips back to Fallen Star after its Tactical effect.',
    'Damage to an already exhausted hero makes every hero lose one Energy in play. Losing your last Energy in play ends the run.',
    'The Intention pile displays how many cards remain after the deal.'
  ]},
  {version:'1.88', notes:['Replay has its own heading and keeps the active adventure’s deck counts out of playback.']},
  {version:'1.87', notes:[
    'Run recaps open a read-only replay with Back, Forward, arrow keys, and a step slider.',
    'New offline and online runs record decisions. Stats & History can open a single-run JSON export. Older unrecorded runs show a recap timeline.'
  ]},
  {version:'1.86', notes:[
    'Gained Curses go to the receiving hero’s ability discard pile unless the effect specifies a different destination.',
    'Three to six players use nine Intentions, with three of each rank.',
    'Exhausted heroes switch to their 2027 exhausted artwork and hide the HP tracker.'
  ]},
  {version:'1.85', notes:['The Zenith finale lets combat animations finish and fades to black before revealing Victory!. The loss screen is titled Defeat.']},
  {version:'1.84', notes:['Defeat waits for the final combat animations, fades the battlefield to black, then reveals Party Exhausted.']},
  {version:'1.83', notes:['Combat damage forecasts show the possible minimum and maximum while keeping hit odds in parentheses.']},
  {version:'1.82', notes:['Rank and movement previews show full damage if attacks land, with Blind and Stealth hit odds in parentheses.']},
  {version:'1.81', notes:[
    'The rank tooltip shows your personal damage forecast only for other slots.',
    'Combat choices stay open after any part of an effect resolves, including after drawing cards.'
  ]},
  {version:'1.80', notes:['The incoming damage tooltip lists the slot total, each attacker’s damage, and what your selected hero would take after tokens.']},
  {version:'1.79', notes:[
    'Mixed hit checks mark each target with Hit! or Miss!. Slot damage previews sit below the ranks and hover shows the selected hero’s expected damage if moved there.',
    'Damage previews use a 50% hit chance with Blind or Stealth and 16% with both.',
    'The last enemy is selected automatically when it is the sole legal target, and lone enemies cannot be pushed.',
    'Upright and spent Energy groups sort Heroic Energy, relics, then Basic Energy.',
    'Enemies fade when defeated, and moving heroes or enemies slide between slots. Combat animates its opening and transitions from Combat Won! to Rewards.',
    'Updated six Location hexes. Push can move a targetable Location into an adjacent Location slot, and rank-based effects follow its current slot.'
  ]},
  {version:'1.78', notes:['The revealed Main Deck card displays Hit! or Miss! during the attack check. Shared checks show both when results differ.']},
  {version:'1.77', notes:[
    'Click the hand heading or press H to toggle Energy visibility. Focus Hand is rebindable in Settings.',
    'Click the Energy counter to activate ready Energy with no activation effect.',
    'Crowded hands give Energy and In Play only enough space for their ready cards. Scroll to see sideways cards or expand a fully spent strip.',
    'Combat uses the 2027 battlefield artwork for the current region.'
  ]},
  {version:'1.76', notes:['Large enemy tokens stay inset over the left side of the artwork, clear of the rules text.']},
  {version:'1.75', notes:[
    'Hero tokens sit at mid-height. Smaller enemy tokens wrap after three rows and stay above the printed attack badges.'
  ]},
  {version:'1.74', notes:[
    'Conditional card highlights appear on hover or keyboard focus.',
    'Hand cards receive pointer input only over the artwork, including when a discounted Energy cost is displayed.',
    'Energy groups upright and sideways cards first. Each group sorts Heroic Energy, Basic Energy, then relics.',
    'Hero and enemy token stacks sit lower, with 25% larger icons and counts.'
  ]},
  {version:'1.73', notes:[
    'Hero and enemy HP sit higher in the hearts. Both trays show smaller tokens in two columns with names in tooltips.',
    'Deck, Energy Deck, Discard, Loss, and In Play fit the number of cards. In Play shows Aggressive and Tactical counts in its preview.',
    'Heroic Energy appears first, followed by Basic Energy and relics. The left card sits on top of each sideways stack, and spent relics with Loss effects are highlighted.',
    'Cards such as Take Cover highlight when their conditions are met.'
  ]},
  {version:'1.72', notes:[
    'Automatic Energy payment saves relics with activation effects for last. Ready relics activate before a loss action.',
    'Card forecasts show the card effects followed by any relic effects. Optional relic choices and targets resolve before the paid card.',
    'Spent cards overlap beside the hand, discard and loss choices support dragging, and text prompts have larger controls.',
    'Rewards, ability cards, Energy, and Intentions animate into their slots. The Enemy Turn highlights each enemy as it acts.'
  ]},
  {version:'1.71', notes:['Hover over combat tokens, Focus, or Mana to read what they do.']},
  {version:'1.70', notes:[
    'Ongoing cards are visible beside Energy. When no cards are ongoing, the strip closes and the In Play preview stays available for other cards.',
    'Deck and Energy Deck return to the full-width gallery with card ID labels hidden.',
    'Solo opening Rewards show both top pairs on the left and both bottom pairs on the right.',
    'Tome of Slicing Fire asks whether to pay before targeting. Effects automatically select a hero when there is only one eligible choice.'
  ]},
  {version:'1.69', notes:[
    'Solo heroes start with tier II Core cards and draft two top and two bottom pairs in opening Rewards.',
    'Updated Moving Glacier and Cessario from their new enemy cards.',
    'Combat shows animated cards, attacks, Intentions, tokens, and Hit Checks.',
    'In Play joins the pile controls. Pile menus are more compact, hero tokens are larger, and threats to the viewed rank are highlighted.'
  ]},
  {version:'1.68', notes:['Local co-op enters a revealed encounter on selection without a Ready vote.']},
  {version:'1.67', notes:['Locations are immune to Poison and Bleed and show their other tokens beside the card.']},
  {version:'1.66', notes:[
    'Redesigned the run recap with visible fight cards, damage bars, enemy defeats, hero exhaustions, and illustrated deck changes.',
    'Stats & History has Tokens and Actions tabs. New fights track token changes, biggest hits, and Energy activations.'
  ]},
  {version:'1.65', notes:[
    'Local Ready switches to the next unready hero. The In Play heading shows the card count.',
    'Adjacent and consecutive effects prefer enemies unless you select a Location or no other target is available.',
    'Updated Hobgoblin artwork and limited its Grunt-death Tough trigger to the Hero Turn.'
  ]},
  {version:'1.64', notes:[
    'Hover or tap In Play to see every card played. Resolved cards are dimmed in the hero preview.',
    'Local and online co-op advance turns and shared adventure steps when every hero is Ready.',
    'Improve swaps in the full-size upgraded card on hover or keyboard focus.'
  ]},
  {version:'1.63', notes:['Narrower combat hero counters with a divider between C and E.']},
  {version:'1.62', notes:['Hero previews hide the In Play section when it is empty.']},
  {version:'1.61', notes:['Combat hero tabs abbreviate their card and Energy counts as C and E.']},
  {version:'1.60', notes:[
    'Fix a blank screen when the browser has older game modules cached.',
    'Hero tabs show the deck preview without a separate Decks label outside combat.'
  ]},
  {version:'1.59', notes:[
    'Outside combat, hover a hero tab or tap Decks to preview their Ability Deck and Energy Deck.'
  ]},
  {version:'1.58', notes:[
    'Combat hero tabs show hand size and available Energy. Hover a hero or tap their counters to preview Hand, Energy, and In Play.'
  ]},
  {version:'1.57', notes:[
    'Hero selection and the online lobby scroll as one page on phones, with four heroes per row.'
  ]},
  {version:'1.56', notes:[
    'Combat previews highlight each affected enemy and show their damage and token changes. The arrow uses the active hero’s color.',
    'Choice prompts name their source card or effect.',
    'Neverending Hallway has 9 HP and can take damage. Spend 1 Move to make it lose 3 HP.',
    'The landing page, game, and rulebook use Studio’s Reaver site icon.'
  ]},
  {version:'1.55', notes:[
    'Targeted card drags use an arrow from the hand and preview damage, token changes, and follow-up effects.',
    'Travel confirmation shows the selected map hex with its encounter and Location art.'
  ]},
  {version:'1.54', notes:[
    'Portrait Rewards shows all six pairs in each row without sideways scrolling. Drag a pair into the wide center gap to select or deselect it.'
  ]},
  {version:'1.53', notes:[
    'The portrait toolbar keeps Legend of Myria at the top left with its controls on one row.',
    'The Rewards drop zone spans nearly the full width and height of the gap between the pairs.'
  ]},
  {version:'1.52', notes:[
    'Abandoned runs are excluded from Stats & History by default. Include them with the Abandoned runs filter.',
    'Cycle through teammates with X in online co-op. Teammate views are read-only.',
    'Drag Reward pairs to the center to select or deselect them. Click either card to inspect it.',
    'Portrait combat uses a full-width hand above Energy and In Play. Reward side previews are desktop only.'
  ]},
  {version:'1.51', notes:[
    'Stats & History replaces Run History with a dedicated screen and illustrated run recaps.',
    'New adventures record draft offers and passes, Virtue changes, fight damage, card and Relic use, campfire timing, and difficulty results.',
    'Filter and sort aggregate stats or export a run or filtered sample as JSON for playtesting.'
  ]},
  {version:'1.50', notes:[
    'Press Tab to enter Ping mode. Change the shortcut in Settings under Keybinds.',
    'The GitHub release includes a downloadable offline game with its card art, maps, boards, and 2027 rulebook.'
  ]},
  {version:'1.49', notes:[
    'Hover or focus a rank’s damage badge to see the attackers and modifiers. Dragging a hero forecasts damage in the new rank.',
    'Routine events appear on the board. Transformations and new Relics still show card art in the center.',
    'Virtues show eligible deck sections and let you preview upgrades and permanent removals.',
    'Use Ping to mark an enemy, rank, or reward pair in solo and co-op.',
    'Enter an optional adventure seed. Run History keeps a recap with your route, rewards, final decks, and seed.'
  ]},
  {version:'1.48', notes:['Relics with a Lose action show Inspect, Activate, and Lose in thirds on the card. Combat card action overlays let the artwork show through.']},
  {version:'1.47', notes:['Hero selection and reward highlights use colors matched to the 2027 card frames, including Pathfinder brown and Crow teal.']},
  {version:'1.46', notes:['Main Deck and Relic Deck previews are available from the top bar during adventure setup and in the online lobby.']},
  {version:'1.45', notes:['Hero tabs show the player’s account on hover and name the second Heroic Energy in one- and two-player games. Signed-in developers have Debug and Undo in offline and online runs.']},
  {version:'1.44', notes:['Exhausted Legendary heroes refresh during RED. During the Energy step they lose one in-play Energy card in place of playing one, then draw five. Hero selection and the 2027 rulebook show the corrected rule.']},
  {version:'1.43', notes:['The main menu version badge is at the top left. Click it to open patch notes.']},
  {version:'1.42', notes:['Invite links open the hero selection lobby directly. Hosts sign in, and guests can join without an account.']},
  {version:'1.41', notes:['Offline saves and online adventures have separate Continue buttons. Confirm the play mode before opening setup.','Online lobbies grow as players join. Choose heroes and send invites on the same screen, then the host can Begin Adventure once everyone is Ready.','Hero selection shows the 2027 difficulty rules.']},
  {version:'1.40', notes:['Choose Online or Offline below the player count in Start Adventure. Join Adventure opens the invite screen.','Account Settings are available on the landing page and game menu. Developer accounts can manage the account directory.']},
  {version:'1.39', notes:['Each account has one reusable lobby. Hosts can close it before starting a run and reopen it later with the same invite link.']},
  {version:'1.38', notes:['The game menu has a top-right account control and a permanent Online Co-op button. Local copies can open the hosted lobby from that button.']},
  {version:'1.37', notes:['Sign in from the Legend of Myria landing page. Existing Studio accounts can use the same login for Studio and online play. Player accounts can create and join online rooms.']},
  {version:'1.36', notes:['Online co-op supports accounts and private invite rooms for two to six players when connected to the room service. Each player controls their own hero and the party ends its turn once every active hero is ready.']},
  {version:'1.35', notes:['The website beta supports solo and shared-device play. Undo and Debug are available in the local development build.']},
  {version:'1.34', notes:['The web staging build adds a Legend of Myria landing page and serves the game and rulebook under /lom/game.']},
  {version:'1.33', notes:['The party switcher floats below the top bar. Toolbar controls show their names on hover and keyboard focus.']},
  {version:'1.32', notes:['The party switcher stays in the top bar throughout the run. The toolbar uses icon buttons, card backs for deck counters, and the Curse icon.']},
  {version:'1.31', notes:['Reward pairs show full hero names centered between the cards and use thicker selection borders. Adept’s accent is more orange.']},
  {version:'1.30', notes:[
    'Reward picks retain their hero’s color. Card highlights, menus, and the top bar follow the active hero.',
    'Press X to cycle through the party. Change the shortcut in Settings under Keybinds.'
  ]},
  {version:'1.29', notes:['Player counts highlight on hover and keyboard focus.']},
  {version:'1.28', notes:[
    'New adventures support one to six players sharing one device. Each player chooses a hero and can switch to their own hand, Energy, and Rewards.',
    'Starting decks, Heroic Energy, hero slots, and Intention cards follow the 2027 player-count table. The whole party shares the Hero Turn.'
  ]},
  {version:'1.27', notes:['Hobgoblin and Hobgoblin+ grant all living enemies 1 Tough after each Grunt dies. The battlefield and previews use the new faces.']},
  {version:'1.26', notes:[
    'Baleful Spirit starts at 25 HP and Baleful Spirit+ at 30 HP. Either side loses 5 HP after successfully summoning at least one Mist Walker.',
    'Living Armor+ attacks for 3 and Mist Walker attacks for 4. The battlefield and previews show the updated enemy faces.'
  ]},
  {version:'1.25', notes:['Heroic Energy can be downgraded again whenever it upgrades, including when Spellslinger’s Mastery re-upgrades during the same fight.']},
  {version:'1.24', notes:['Stance of Unrest and the other attack Stances ask for a target when another Sustain triggers their attack.']},
  {version:'1.23', notes:[
    'Reinforcements starts at 3 HP and loses 1 HP each time it successfully summons a 4 HP Grunt in the back.',
    'The Even Angrier Twin starts in front of the Angry Twin.'
  ]},
  {version:'1.22', notes:[
    'Energy and in-play cards animate when they turn sideways or ready again.',
    'Upgraded Heroic Energy shows Inspect, Activate, and Downgrade directly on the card.',
    'Playing an ability spends only its Energy cost. Keep any remaining floating Energy until cleanup.'
  ]},
  {version:'1.21', notes:[
    'Replayed cards, including Spell Flux, enter play upright and ready.',
    'The in-game top bar shows the beta version beside the title. Click it to open the patch notes.'
  ]},
  {version:'1.20', notes:[
    'Creeping Darkness asks you to choose Blind or copy adjacent tokens before highlighting enemy targets.',
    'Battlefield-only choices use a short centered prompt and leave your Energy cards visible.',
    'Click empty combat space or press Escape to cancel an unfinished card action. Activated cards turn sideways when they finish resolving.'
  ]},
  {version:'1.19', notes:[
    'Hand cards and their previews now show modified Energy costs, including Arsenal and discounts from Focus or Mana.',
    'Creeping Darkness and similar cards enter play without a target. Choose targets only when their effects need them.'
  ]},
  {version:'1.18', notes:['Activating Spell Flux highlights Enhancements in your hand and shows their discounted Energy costs until you play one or end the turn.']},
  {version:'1.17', notes:[
    'Spell Flux stays in play until activated. Activation turns it sideways and discounts the next Enhancement that turn.',
    'Unfinished Sustains stay in play. Spent Sustains are cleared at the next cleanup.'
  ]},
  {version:'1.16', notes:[
    'The run timer pauses when you switch tabs or minimize the window and resumes when you return.',
    'Click the beta version on the main menu or in Settings to read these patch notes.'
  ]},
  {version:'1.15', notes:['The run timer pauses at the main menu and resumes when you continue.']},
  {version:'1.14', notes:['Refresh restores the current screen. The top bar shows elapsed run time.']},
  {version:'1.13', notes:[
    'Reroll Rewards shuffles the offer back into the Main Deck and leaves its discard pile intact.',
    'The Main Deck tracker opens Draw or Discard directly. Shared deck viewers show card faces without ID labels.'
  ]},
  {version:'1.12', notes:['The top bar tracks the Main Deck, Relic Deck, and 30-card Curse supply. Main and Relic piles can be inspected.']},
  {version:'1.11', notes:['The main menu opens the current 2027 rulebook. Debug can reroll unclaimed Rewards.']},
  {version:'1.10', notes:['Ability and Energy decks display up to eight cards per row.']},
  {version:'1.9', notes:['The six Add choices fit in one row.']},
  {version:'1.8', notes:['Grey menus, a translucent top bar, and darkened hero or regional artwork replace the brown interface.']},
  {version:'1.7', notes:['Core cards are protected from Alter and Refine. Virtues move into a compact strip above the decks.']},
  {version:'1.6', notes:['Reward picks have enlarged side previews. Virtues highlight eligible cards in the deck. Desktop card layouts use a 100 px minimum.']},
  {version:'1.5', notes:['The six Add choices fit in two rows of three.']},
  {version:'1.4', notes:['Rewards get a larger draft board and a separate Virtue step. Opening Rewards lead to starting rank placement. Proceed is configurable and defaults to Enter.']},
  {version:'1.3', notes:['The combat badge shows floating Energy over maximum spendable Energy.']},
  {version:'1.2', notes:['Map hexes reveal before prompting for travel. The Energy counter sits beside End Hero Turn.']},
  {version:'1.1', notes:['Enter claims Rewards after both pairs are selected.']},
  {version:'1.0', notes:['First numbered beta with solo setup, Rewards, Map, and Battlefield.']}
];
