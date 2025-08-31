Enemy_Ranks = 
{
    "b76336",
    "6952af",
    "4c35b5",
    "e5859f",
    "c108be",
    "b6288c",
    "91d265",
    "7420ee"
}
--enemy ranks
RANK_1_GUID = "b76336"
RANK_2_GUID = "6952af"
RANK_3_GUID = "4c35b5"
RANK_4_GUID = "e5859f"
RANK_5_GUID = "c108be"
RANK_6_GUID = "b6288c"
RANK_7_GUID = "91d265"
RANK_8_GUID = "7420ee"

COMPANION_DECK_SCRIPTING_ZONE_GUID = "fce35d"
COMPANION_DISCARD_SCRIPTING_ZONE_GUID = "c1b59a"
INTENTION_DECK_SCRIPTING_ZONE_GUID = "8da5c9"

maindeck = "faff91"
curses = "fd79ca"

--hero ranks
r1 = "4eaa2b"
r2 = "822917"
r3 = "6bb2ac"
r4 = "13f627"

roundCounter = 1
startingEnergy = 2
moveOnKill = true
freeze = false
bgAvailable = true
maAvailable = true
uwAvailable = true
crAvailable = true
waitFrameCount = 15

colorToPlayer = {
    Purple = {
        DECK_GUID = "0c9010",
        DISCARD_GUID = "e08cd2",
        LOSS_GUID = "57cb00",
        ENERGY_DECK_GUID = "32ad21",

        PLAY_AREA_GUID = "bd7589",
        ONGOING_AREA_GUID = "573fcc",
        ENERGY_AREA_GUID = "ea867b",
        CLASS_ENERGY_GUID = "c8caa2",

        BUTTON_GUID = "fd3328",

        STARTING_ENERGY = 2,
    },
    White = {
        DECK_GUID = "5154ee",
        DISCARD_GUID = "d45871",
        LOSS_GUID = "e58246",
        ENERGY_DECK_GUID = "d56b09",

        PLAY_AREA_GUID = "b58096",
        ONGOING_AREA_GUID = "d5c7b1",
        ENERGY_AREA_GUID = "12ab60",
        CLASS_ENERGY_GUID = "5fac44",

        BUTTON_GUID = "87404f",

        STARTING_ENERGY = 2,
    },
    Green = {
        DECK_GUID = "214ccb",
        DISCARD_GUID = "488641",
        LOSS_GUID = "6339e3",
        ENERGY_DECK_GUID = "327b5d",

        PLAY_AREA_GUID = "d3fb55",
        ONGOING_AREA_GUID = "3cc607",
        ENERGY_AREA_GUID = "83da60",
        CLASS_ENERGY_GUID = "a1870f",

        BUTTON_GUID = "7b6644",

        STARTING_ENERGY = 2,
    },
    Red = {
        DECK_GUID = "e9bcb5",
        DISCARD_GUID = "10c26c",
        LOSS_GUID = "2f3e2e",
        ENERGY_DECK_GUID = "e7133e",

        PLAY_AREA_GUID = "0abc60",
        ONGOING_AREA_GUID = "672f91",
        ENERGY_AREA_GUID = "0d7885",
        CLASS_ENERGY_GUID = "5dd5f9",

        BUTTON_GUID = "f13eb1",

        STARTING_ENERGY = 2,
    },
}
gameDecks = {
    MainDeck = {
        DECK_GUID = "faff91",
        DISCARD_GUID = ""
    },
    CompanionDeck = {
        DECK_GUID = "",
        DISCARD_GUID = ""
    },
    Intentions = {
        DECK_GUID = ""
    },
    Virtues = {
        DECK_GUID = ""
    },
    Relics = {
        DECK_GUID = "b93bdd"
    },
    Events = {
        DECK_GUID = "",
        DISCARD_GUID = ""
    },
    Curses = {
        DECK_GUID = "fd79ca"
    }
}

function turnStart(buttonClicked, color)
    
    DECK_GUID =  colorToPlayer[color].DECK_GUID
    DISCARD_GUID = colorToPlayer[color].DISCARD_GUID
    ENERGY_DECK_GUID = colorToPlayer[color].ENERGY_DECK_GUID

    ONGOING_AREA_GUID = colorToPlayer[color].ONGOING_AREA_GUID
    ENERGY_AREA_GUID = colorToPlayer[color].ENERGY_AREA_GUID

    STARTING_ENERGY = colorToPlayer[color].STARTING_ENERGY
    
    deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()
    
    if (deck[1] == nil) then
        if shuffleDiscardIntoDeck(DECK_GUID, DISCARD_GUID) then
            Wait.frames(function() drawHand(color,DECK_GUID,DISCARD_GUID) end,waitFrameCount)
        end
    else
        drawHand(color, DECK_GUID, DISCARD_GUID)
    end
    unTap(ONGOING_AREA_GUID, ENERGY_AREA_GUID)
    playEnergy(ENERGY_DECK_GUID, ENERGY_AREA_GUID, STARTING_ENERGY)
end

function globalTurnStart()
    for _,player in ipairs(Player.getPlayers()) do
        if (player.color=="Purple" or player.color=="White" or player.color=="Green" or player.color=="Red") then
            turnStart(false, player.color)
        end
    end
    broadcastToAll("Start of round "..roundCounter)
    roundCounter = roundCounter + 1
    
    dealIntentionsButton = getObjectFromGUID("5a4614")
    dealIntentionsButton.call('dealIntentions')
end

--player button enabled
function shuffleDiscardIntoDeck(DECK_GUID,DISCARD_GUID)
    
    --deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()

    --Checks the discard to see if there is one and shuffles it into the deck
    if  discard[1] then
        discard[1].setPosition(deckPosition)
        discard[1].setRotation({0,180,180})
        Wait.frames(
            function()
            local newDeck = getObjectFromGUID(DECK_GUID).getObjects()
            newDeck[1].randomize()
        end,waitFrameCount)
        return true
    else 
        return nil
    end
end

function shuffleDiscardIntoDeckButton(buttonGuid, color)
    DECK_GUID =  colorToPlayer[color].DECK_GUID
    DISCARD_GUID = colorToPlayer[color].DISCARD_GUID

    deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()

    --Checks the discard to see if there is one and shuffles it into the deck
    if  discard[1] then
        discard[1].setPosition(deckPosition)
        discard[1].setRotation({0,180,180})
        Wait.frames(
            function()
            local newDeck = getObjectFromGUID(DECK_GUID).getObjects()
            newDeck[1].randomize()
        end,waitFrameCount)
    else 
        return nil
    end
end

--Draw new hand of 5
function drawHand(color, DECK_GUID, DISCARD_GUID)
    --Get hand size to see how many new cards to draw
    cardsToDraw = 5
    for _, obj in ipairs(Player[color].getHandObjects()) do cardsToDraw = cardsToDraw - 1 end

    --Draw cards based on deck size
    --If deck has 5 or more cards then draw 5
    deck = getObjectFromGUID(colorToPlayer[color].DECK_GUID).getObjects()
    deckSize = deck[1].getQuantity()
    if deckSize >= cardsToDraw then
        deck[1].deal(cardsToDraw,color)

    --If deck has exactly 1 card then draw 1, then shuffle and draw 4
    elseif (deck[1].type == 'Card') then
        deck[1].deal(1,color)
        local cardsLeftToDraw = cardsToDraw - 1
        shuffleDiscardIntoDeck(colorToPlayer[color].DECK_GUID, colorToPlayer[color].DISCARD_GUID)
        Wait.frames(
            function()
            local newDeck = getObjectFromGUID(colorToPlayer[color].DECK_GUID).getObjects()
            if newDeck[1] then
                newDeck[1].deal(cardsLeftToDraw,color)
            end
        end,waitFrameCount)

    --If deck has 2 to 4 cards then draw that many, then shuffle and draw the rest
    else
        deck[1].deal(deckSize,color)
        local cardsLeftToDraw = cardsToDraw - deckSize
        shuffleDiscardIntoDeck(DECK_GUID, DISCARD_GUID)
        --Wait for discard to shuffle into the new deck
        Wait.frames(
            function()
            local newDeck = getObjectFromGUID(DECK_GUID).getObjects()
            newDeck[1].deal(cardsLeftToDraw,color)
        end,waitFrameCount)
    end
end

--Plays one Energy from the Energy Deck
function playEnergy(ENERGY_DECK_GUID, ENERGY_AREA_GUID, STARTING_ENERGY)
    local energyDeck = getObjectFromGUID(ENERGY_DECK_GUID).getObjects()
    local energyInPlay = getObjectFromGUID(ENERGY_AREA_GUID).getObjects()

    --Check number of energy cards in play
    local energy = 0
    for _,obj in ipairs(energyInPlay) do 
        energy = energy + 1
    end
    
    --Position the energy card will be dealt to depending on how many energy in play
    local startingEnergyPosition = -2.86
    local energyPosition = getObjectFromGUID(ENERGY_DECK_GUID).getPosition() + Vector(startingEnergyPosition + energy * -2.25,0,-0.02)

    --combat start extra energy
    if (energy == 0) and energyDeck[1] then
        startingPosition = energyPosition
        for i=1,STARTING_ENERGY do
            startingPosition = startingPosition - Vector(2.25,0,0)
            energyDeck[1].takeObject({position=startingPosition, flip = true})
        end
    end

    --play energy if its a deck
    if energyDeck[1] then
        if (energyDeck[1].type == 'Deck') then
            energyDeck[1].takeObject({position=energyPosition, flip = true})

        --if its a card
        else
            energyDeck[1].setPositionSmooth(energyPosition)
            energyDeck[1].setRotationSmooth({0,180,0})
        end
    end
end

--unTaps all cards
function unTap(ONGOING_AREA_GUID, ENERGY_AREA_GUID)
    local cardsInPlay = getObjectFromGUID(ONGOING_AREA_GUID).getObjects()
    local energyInPlay = getObjectFromGUID(ENERGY_AREA_GUID).getObjects()

    --If Ongoing has cards, untap them
    local card = 1
    if cardsInPlay then
        for _,obj in ipairs(cardsInPlay) do 
            cardsInPlay[card].setRotationSmooth({0,180,0})
            card = card + 1
        end
    end

    --If Energy has cards, untap them
    local energy = 1
    if energyInPlay then
        for _,obj in ipairs(energyInPlay) do 
            energyInPlay[energy].setRotationSmooth({0,180,0})
            energy = energy + 1
        end
    end
end

function cleanup(buttonClicked,color)
    
    DISCARD_GUID = colorToPlayer[color].DISCARD_GUID
    LOSS_GUID = colorToPlayer[color].LOSS_GUID
    PLAY_AREA_GUID = colorToPlayer[color].PLAY_AREA_GUID
    playAreaCards = getObjectFromGUID(PLAY_AREA_GUID).getObjects()
    discardPos = getObjectFromGUID(DISCARD_GUID).getPosition()
    lossPos = getObjectFromGUID(LOSS_GUID).getPosition()

    --discardPile = -2.73 .99 -18.21
    cards = 1
    if playAreaCards ~= nill then
        for _, obj in ipairs(playAreaCards) do
            if obj.hasTag("Loss") then
                obj.setPositionSmooth(lossPos)
                obj.setRotation({0, 180, 0})
            end
        end
    end
    for _, obj in ipairs(playAreaCards) do
        if playAreaCards ~= nil then
            if (playAreaCards[cards].hasTag("Loss") ~= true) then
                playAreaCards[cards].setPositionSmooth(discardPos)
                playAreaCards[cards].setRotation({0,180,0})
            end
            cards = cards + 1
        end
    end

    for _, obj in ipairs(Player[color].getHandObjects()) do
        if (not obj.hasTag("Curse") or freeze==false) then
            obj.setPosition(discardPos)
            obj.setRotation({0,180,0})
        end
    end
end

function globalCleanup()
    for _,player in ipairs(Player.getPlayers()) do
        if (player.color=="Purple" or player.color=="White" or player.color=="Green" or player.color=="Red") then
            cleanup(false, player.color)
        end
    end
end

function gainCurse(buttonClicked,color)
    DISCARD_GUID = colorToPlayer[color].DISCARD_GUID
    CURSE_DECK_GUID = gameDecks["Curses"].DECK_GUID

    curseDeck = getObjectFromGUID(CURSE_DECK_GUID).getObjects()
    discardPosition = getObjectFromGUID(DISCARD_GUID).getPosition()

    if (curseDeck[1].type == "Card") then
        curseDeck[1].setPosition(discardPosition + Vector(0,0.2,0))
    end

    if (curseDeck[1].type == "Deck") then
        curseDeck[1].takeObject({position=discardPosition + Vector(0,0.2,0)})
    end
end

function resetPlayerArea(buttonClicked,color)
    
    DECK_GUID =  colorToPlayer[color].DECK_GUID
    DISCARD_GUID = colorToPlayer[color].DISCARD_GUID
    ENERGY_DECK_GUID = colorToPlayer[color].ENERGY_DECK_GUID
    LOSS_GUID =  colorToPlayer[color].LOSS_GUID

    PLAY_AREA_GUID = colorToPlayer[color].PLAY_AREA_GUID
    ONGOING_AREA_GUID = colorToPlayer[color].ONGOING_AREA_GUID
    ENERGY_AREA_GUID = colorToPlayer[color].ENERGY_AREA_GUID
    CLASS_ENERGY_GUID = colorToPlayer[color].CLASS_ENERGY_GUID
    BUTTON_GUID = colorToPlayer[color].BUTTON_GUID
    
    buttons = getObjectFromGUID(BUTTON_GUID).getObjects()
    deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()
    loss = getObjectFromGUID(LOSS_GUID).getObjects()
    classEnergy = getObjectFromGUID(CLASS_ENERGY_GUID).getObjects()
    --discardPosition = getObjectFromGUID(DISCARD_GUID).getPosition()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()
    energyDeckPosition = getObjectFromGUID(ENERGY_DECK_GUID).getPosition()

    sendToDeck(PLAY_AREA_GUID,ONGOING_AREA_GUID,LOSS_GUID,color)
    Wait.frames(function() returnCurses(colorToPlayer[color].DECK_GUID) end, waitFrameCount)
    remakeEnergyDeck(ENERGY_AREA_GUID, ENERGY_DECK_GUID)

    if classEnergy[1] then
        currentRotation = classEnergy[1].getRotation()
        classEnergy[1].setRotationSmooth({0,180,currentRotation.z})
    end

    for _,obj in ipairs(buttons) do
        obj.call('setToZero')
    end
end

function globalReset()
    for _,player in ipairs(Player.getPlayers()) do
        if (player.color=="Purple" or player.color=="White" or player.color=="Green" or player.color=="Red") then
            resetPlayerArea(false, player.color)
        end
    end
    roundCounter = 1
    unExhaust()
end

function returnCurses(DECK_GUID)
    CURSE_DECK_GUID = "fd79ca"
    CURSE_DECK = getObjectFromGUID(CURSE_DECK_GUID)
    CURSE_DECK_POSITION = CURSE_DECK.getPosition() 
    curseCards = getObjectsWithTag("Curse")
    for _,obj in ipairs(getObjectFromGUID(DECK_GUID).getObjects()) do
        if obj.hasTag("Curse") then
            obj.setPosition(CURSE_DECK_POSITION)
            obj.setRotation({0,180,0})
        end

        if obj.type == "Deck" then
            local deckSize = obj.getQuantity()
            for i=1, deckSize do
                local card = obj.takeObject({position = obj.getPosition()})
                if card.hasTag("Curse") then
                    card.setPosition(CURSE_DECK_POSITION)
                    card.setRotation({0,180,0})
                end
            end
        end
    end
end

--Remakes the energy deck
function remakeEnergyDeck(ENERGY_AREA_GUID, ENERGY_DECK_GUID)
    energyInPlay = getObjectFromGUID(ENERGY_AREA_GUID).getObjects()
    energyDeck = getObjectFromGUID(ENERGY_DECK_GUID).getObjects()
    --If energy in play, place them in energy deck
    local energy = 1
    if energyInPlay then
        for _,obj in ipairs(energyInPlay) do 
            energyInPlay[energy].setPosition(energyDeckPosition)
            energyInPlay[energy].setRotation({0,180,180})
            energy = energy + 1
        end
    end

    --shuffle the energy deck
    if energyDeck then
        Wait.frames(
            function()
            energyDeck = getObjectFromGUID(ENERGY_DECK_GUID).getObjects()
            energyDeck[1].randomize()
        end,waitFrameCount)
    end
end

--sends ALL played cards to the deck
function sendToDeck(PLAY_AREA_GUID,ONGOING_AREA_GUID,LOSS_GUID,color)

    cardsInPlay = getObjectFromGUID(PLAY_AREA_GUID).getObjects()
    cardsInOngoing = getObjectFromGUID(ONGOING_AREA_GUID).getObjects()

    --send discard to deck
    if discard[1] then
        discard[1].setPosition(deckPosition)
        discard[1].setRotation({0,180,180})
    end

    if loss[1] then
        loss[1].setPosition(deckPosition)
        loss[1].setRotation({0,180,180})
    end

    --send cards in play area to deck
    local cardPlay = 1
    for _, obj in ipairs(cardsInPlay) do
        if cardsInPlay ~= nil then
            cardsInPlay[cardPlay].setPosition(deckPosition)
            cardsInPlay[cardPlay].setRotation({0,180,180})
            cardPlay = cardPlay + 1
        end
    end

    --send cards in ongoing area to deck
    local cardOngoing = 1
    for _, obj in ipairs(cardsInOngoing) do
        if cardsInOngoing ~= nil then
            cardsInOngoing[cardOngoing].setPosition(deckPosition)
            cardsInOngoing[cardOngoing].setRotation({0,180,180})
            cardOngoing = cardOngoing + 1
        end
    end

    --send cards in hand to deck
    for _, obj in ipairs(Player[color].getHandObjects()) do
        obj.setPosition(deckPosition)
        obj.setRotation({0,180,180})
    end

    --shuffle deck AFTER moving everything to it
    Wait.frames(
        function()
        deck = getObjectFromGUID(DECK_GUID).getObjects()
        deck[1].randomize()
    end,waitFrameCount)

end

function cleanArea(params)
    local pos = params[1].getPosition()
    local selfObject = params[2]
    local color = params[3]
    selfObject.setPosition({pos.x - 5, pos.y + 1, pos.z + 12})
    local bagPos = {pos.x + 0.62, pos.y + 1, pos.z - 33}
    
    local name = selfObject.getName()
    local hittedBag = false
 
    local hitlist = Physics.cast({
       origin = bagPos,
       direction = {0, 1, 0},
       type = 2,
       size = {3, 3, 3},
       max_distance = 0,
       debug = false
    }) -- returns {{Vector point, Vector normal, float distance, Object hit_object}, ...}
 
    
 
    selfObject.setPosition(bagPos)
    selfObject.setRotation({0, 180, 0})
 
    Wait.frames(function() checkInside({name, pos, selfObject, color}) end, waitFrameCount)
 
    params[1].destruct()
 end                                                        

function unExhaust()

    unExhaustIndividual(r1)
    unExhaustIndividual(r2)
    unExhaustIndividual(r3)
    unExhaustIndividual(r4)
end

function unExhaustIndividual(rank)

    hero = getObjectFromGUID(rank).getObjects()

    for _,obj in pairs(hero) do
        if obj.hasTag("Hero") then
            obj.setRotation({0,180,0})
            obj.locked = false
            Wait.frames(function() obj.locked = true end,waitFrameCount)
        end
    end
end

function tableConcat(t1,t2)
    for i=1, #t2 do
        t1[#t1+i] = t2[i]
    end
    return t1
end

function findColor(pos)
    local c = ""
    if (pos < -20) then c = "Purple" end
    if (pos < 0 and pos > -20 ) then c = "White" end
    if (pos < 20 and pos > 0 ) then c = "Green" end
    if ( pos > 20 ) then c = "Red" end
        return c
end


 function checkInside(params)
    
    local bag = params[3]
    local posMat = params[2]

    local color = findColor(posMat.x)
    local bagContent = {}
    for i, j in pairs(bag.getObjects()) do
       local name = j.name

        if name:find('Player Mat') then
          bagContent.playerMat = {
             guid = j.guid,
             pos = posMat,
             lock = true,
             hide = true,
             PM = true
          }
       end

        if name == "Hero Mat" then
            local rankPos = {}
            --if color = purple, r4
            if (color == "Purple") then rankPos = {-40.25, 1.07, 3.75} end
            if (color == "White") then rankPos = {-33.05, 1.07, 3.75} end
            if (color == "Green") then rankPos = {-25.85, 1.07, 3.75} end
            if (color == "Red") then rankPos = {-18.65, 1.07, 3.75} end
            
          bagContent.charMat = {
             guid = j.guid,
             pos = rankPos,
             lock = true
          }
       end
       
        if name == params[1] then
 
          bagContent.figure = {
             guid = j.guid,
             pos = {posMat.x-5, posMat.y + 1, posMat.z-5}
          }
       end

        if name == "Starter Deck" and not isFirstTime then
          bagContent.startAbi = {
             guid = j.guid,
             pos = {posMat.x + 9.37, posMat.y + 0.17, posMat.z + 0.72 },
             rot = {0,180,180},
          }
       end

        if name == "Starter Deck FT" and isFirstTime then
          bagContent.startAbi = {
             guid = j.guid,
             pos = {posMat.x + 9.37, posMat.y + 0.17, posMat.z + 0.72 },
             rot = {0,180,180},
          }
       end

        if name == "Energy Deck"  and not isFirstTime then
        bagContent.energy = {
           guid = j.guid,
           pos = {posMat.x + 9.37, posMat.y + .14, posMat.z - 4.44},
           rot = {0,180,180},
        }
        end

        if name == "Energy Deck FT"  and isFirstTime then
        bagContent.energy = {
           guid = j.guid,
           pos = {posMat.x + 9.37, posMat.y + .14, posMat.z - 4.44},
           rot = {0,180,180},
        }
        end

        if name == "Upgrades 1"  then
          bagContent.advAbi1 = {
             guid = j.guid,
             pos = {posMat.x - 9.69, posMat.y + 1, posMat.z - 16.81},
             rot = {0,180,0},
             spread = true,
          }
       end

        if name == "Upgrades 2"  then
        bagContent.advAbi2 = {
           guid = j.guid,
           pos = {posMat.x - 9.69, posMat.y + 1, posMat.z - 20.31},
           rot = {0,180,0},
           spread = true,
        }
        end
       
       if name == "Heroic Energy" then
          bagContent.attMod = {
             guid = j.guid,
             pos = {posMat.x - 9.49, posMat.y + 1, posMat.z - 4.44},
             rot = {0,180,0},
          }
       end
       
    end
 
   
    local amDeck = nil
    for u, v in pairs(bagContent) do
       local content = bag.takeObject({
          position = v.pos,
          smooth = false,
          guid = v.guid,
          rotation = v.rot,
       })
       if v.spread==true then content.spread(2.2) end
       if not bag.getDescription():find("Repacked") then
          
          
          if v.draw then
             local player = ""
             Wait.frames(function() content.deal(25, 'Purple') end, waitFrameCount)
          end
       else
          if u == "attMod" then
             amDeck = {content, v.pos}
          end
       end
       if v.lock then content.lock() end
    end
    bag.destruct()
 end

 function setBattlefieldState(state)
    for _, obj in ipairs(getObjects()) do
        if ((obj.guid == "1d8f82") or (obj.guid == "7df530") or (obj.guid == "23b490") or (obj.guid == "8ac94a") or (obj.guid == "5450f4") or (obj.guid == "85fd74")) then
            battlefield = obj
        end
    end
    if (battlefield.getStateId()~=state) then
        battlefield.setState(state)
    end
end

function setUpEncounter(params)
    local RANK_1_GUID = "b76336"
    local RANK_1_POS = Vector(-10.5, 1.18, 3.75)
    local distance = Vector(7.2, 0, 0)
    local halfDistance = Vector(3.6, 0, 0)
    local zeroVector = Vector(0,0,0)
    local iter = 0
    --local leftCount = 0
    --local leftZoneObjects = getObjectFromGUID(RANK_1_GUID).getObjects()
    local isLarge = false
    local sizeBonus = zeroVector
    --for _,object in ipairs(leftZoneObjects) do leftCount = leftCount + 1 end
    --if (leftCount>0) then iter = iter + 1 end
    local locationEnemies = false

    if (params[2].getName()=="Androminus" or params[2].getName()=="Hobgoblin" or params[2].getName()=="Twins" or params[2].getName()=="Hobgoblin+" or params[2].getName()=="Twins+") then
        setBattlefieldState(1)
    elseif (params[2].getName()=="Cessario" or params[2].getName()=="Disrupter" or params[2].getName()=="Baleful Spirit" or params[2].getName()=="Disrupter+" or params[2].getName()=="Baleful Spirit+") then
        setBattlefieldState(2)
    elseif (params[2].getName()=="Mazarak" or params[2].getName()=="Living Armor" or params[2].getName()=="Dark Phantasm" or params[2].getName()=="Living Armor+" or params[2].getName()=="Dark Phantasm+") then
        setBattlefieldState(3)
    elseif (params[2].getName()=="Fallen Star" or params[2].getName()=="Moving Glacier" or params[2].getName()=="Infused Ursine" or params[2].getName()=="Moving Glacier+" or params[2].getName()=="Infused Ursine+") then
        setBattlefieldState(4)
    elseif (params[2].getName()=="Heart of Corruption") then
        setBattlefieldState(5)
    else
        locationEnemies = true
    end

    local bagSize = 0
    for _,object in ipairs(params[2].getObjects()) do bagSize = bagSize + 1 end

    if (locationEnemies == false) then 
        for i=1, bagSize do 
            local obj = params[2].takeObject({index = bagSize-i,position = params[2].getPosition()})
            if (obj.name=="Card" or obj.name=="CardCustom" or obj.name=="Bag" or obj.name=="Infinite_Bag" or obj.name=="Counter") then
                iter = iter + 1
                if (obj.hasTag("EnemyLarge")) then 
                    isLarge = true
                    sizeBonus = halfDistance
                end
                obj.setPositionSmooth(RANK_1_POS + sizeBonus + (distance*iter))
                if (isLarge) then iter = iter + 1 end
                isLarge = false
                sizeBonus = zeroVector
                if (obj.name=="Infinite_Bag" or obj.name=="Counter") then
                    obj.setRotationSmooth({0,0,0})
                end
            else
                obj.setPositionSmooth(RANK_1_POS + sizeBonus + (distance*iter) + Vector(0, 0.3, 0))
            end
        end
    end

    if (locationEnemies == true) then
        local obj1 = params[2].takeObject({index = bagSize-1,position = params[2].getPosition()})
        obj1.setPositionSmooth(RANK_1_POS)

        local obj2 = params[2].takeObject({index = bagSize-2,position = params[2].getPosition()})
        local firstEmptyRank = findEmptyRank()
        obj2.setPositionSmooth(RANK_1_POS + (distance*firstEmptyRank))

        if (bagSize>2) then
            
            local obj3 = params[2].takeObject({index = bagSize-3,position = params[2].getPosition()})
            obj3.setRotationSmooth({0,0,0})
            obj3.setPositionSmooth(RANK_1_POS + (distance*8))
        end
    end

    enemies = getObjectsWithTag("Enemy")
    for _,obj in ipairs(enemies) do
        obj.setLock(true)
    end
    
    params[2].destruct()
    if (locationEnemies == true) then
        dealIntentionsButton = getObjectFromGUID("5a4614")
        dealIntentionsButton.call('dealIntentions')
        Wait.frames(function() globalReset() end,waitFrameCount)
        Wait.frames(function() globalTurnStart() end,waitFrameCount)
    end
end

function findEmptyRank()
    if checkIfRankIsEmpty(RANK_4_GUID) then
        return 3
    elseif checkIfRankIsEmpty(RANK_5_GUID) then
        return 4
    elseif checkIfRankIsEmpty(RANK_6_GUID) then
        return 5
    elseif checkIfRankIsEmpty(RANK_7_GUID) then
        return 6
    else 
        return 7
    end
end

function checkIfRankIsEmpty(rankGuid)
    local count = 0
    local zoneEnemy = {}
    local rank = getObjectFromGUID(rankGuid).getObjects()
    for _,obj in ipairs(rank) do
        if(obj.hasTag("Enemy")) then
            table.insert(zoneEnemy,obj)
        end
    end
    for _,object in ipairs(zoneEnemy) do count = count + 1 end
    if (count>0) then
        return false
    end
    return true
end

function setStartingEnergy(params)
    colorToPlayer[params.playerColor].STARTING_ENERGY = params.newStartingEnergy
end

function setMoveOnKill(params)
    moveOnKill = params.moveOnKill
    broadcastToAll("Move Enemies on Kill = "..tostring(moveOnKill))
end

function setFreeze(params)
    freeze = params.freezeStatus
    broadcastToAll("Freeze = "..tostring(freeze))
end

HEX_1_1 = Vector(69.72, 1.17, 12.15)
HEX_1_2 = Vector(80.11, 1.17, 12.15)
HEX_2_1 = Vector(64.54, 1.17, 03.10)
HEX_2_2 = Vector(74.89, 1.17, 03.10)
HEX_2_3 = Vector(85.36, 1.17, 03.10)
HEX_3_1 = Vector(69.77, 1.17, -6.02)
HEX_3_2 = Vector(80.20, 1.17, -6.02)

QUEST_OFFSET = Vector(0, .3, -1)
Z_OFFSET = Vector(0, 0, 2.7)

ACTIVE_REGIONS = {}
regionCount = 0
currentIndex = 0
currentRegion = ""

BG_BAG_GUID = "a69276"
MA_BAG_GUID = "2ae49c"
UW_BAG_GUID = "de1654"
CR_BAG_GUID = "4309b7"
regions = {}
isFirstTime = false
FT_MAIN_GUID = "0063c7"
FT_ENERGY_GUID = "a44989"

function setUpHexMap(params)

    if params.cardLetter == "A" then
        regionCount = 3
        regions[1] = {HEX_1_1, HEX_2_1}
        regions[2] = {HEX_1_2, HEX_2_3, HEX_3_2}
        regions[3] = {HEX_2_2, HEX_3_1}
    end
    if params.cardLetter == "B" then
        regionCount = 3
        regions[1] = {HEX_1_2, HEX_2_3}
        regions[2] = {HEX_1_1, HEX_2_2, HEX_3_2}
        regions[3] = {HEX_2_1, HEX_3_1}
    end
    if params.cardLetter == "C" then
        regionCount = 3
        regions[1] = {HEX_1_1, HEX_2_1, HEX_3_1}
        regions[2] = {HEX_1_2, HEX_2_3, HEX_3_2}
        regions[3] = {HEX_2_2}
    end
    if params.cardLetter == "D" then
        regionCount = 4
        regions[1] = {HEX_2_1, HEX_3_1}
        regions[2] = {HEX_2_3, HEX_3_2}
        regions[3] = {HEX_1_1}
        regions[4] = {HEX_1_2, HEX_2_2}
    end
    if params.cardLetter == "E" then
        regionCount = 3
        regions[1] = {HEX_1_1, HEX_2_1, HEX_3_1}
        regions[2] = {HEX_1_2, HEX_2_2, HEX_2_3}
        regions[3] = {HEX_3_2}
    end
    if params.cardLetter == "F" then
        regionCount = 4
        regions[1] = {HEX_1_1, HEX_2_1}
        regions[2] = {HEX_1_2, HEX_2_3}
        regions[3] = {HEX_2_2}
        regions[4] = {HEX_3_1, HEX_3_2}
    end
    if params.cardLetter == "FT" then
        regionCount = 2
        regions[1] = {HEX_2_2}
        regions[2] = {HEX_1_1, HEX_2_1, HEX_3_1}
        isFirstTime = true
    end

    if not isFirstTime then
        ftMainDeck = getObjectFromGUID(FT_MAIN_GUID).getObjects()
        for _,obj in ipairs(ftMainDeck) do
            obj.setPosition(getObjectFromGUID(gameDecks["MainDeck"].DECK_GUID).getPosition())
        end

        ftEnergyDeck = getObjectFromGUID(FT_ENERGY_GUID).getObjects()
        for _,obj in ipairs(ftEnergyDeck) do
            obj.setPosition(getObjectFromGUID(gameDecks["Relics"].DECK_GUID).getPosition())
        end 
    end

    success = populateActiveRegions()
    if success==true then
        if (isFirstTime) then
            currentRegion=BG_BAG_GUID
            table.sort(ACTIVE_REGIONS)
            setUpRegion(2)
            currentRegion=ACTIVE_REGIONS[1]
            setUpRegion(1)
        else 
            for i=1,regionCount,1 do
                getRegion() 
                setUpRegion(i)
            end
        end
    end
    --get active regions
    --randomly choose 1, removing it from the list
    --setup locations from region1 using tiles from the randomly chosen region. Be sure to put the boss only on row 1.
        --this involves taking the tiles out of the bag and placing them, then the encounters (boss only on row 1), and then the rewards
    --repeat for regions 3-4
    --if there are fewer than 4 regions, then region4 will just be empty. Also, the active regions list will be empty by this point. We can just check if it's empty or not
end

function populateActiveRegions()
    if Global.getVar("bgAvailable")==true then table.insert(ACTIVE_REGIONS, BG_BAG_GUID) end
    if Global.getVar("maAvailable")==true then table.insert(ACTIVE_REGIONS, MA_BAG_GUID) end
    if Global.getVar("uwAvailable")==true then table.insert(ACTIVE_REGIONS, UW_BAG_GUID) end
    if Global.getVar("crAvailable")==true then table.insert(ACTIVE_REGIONS, CR_BAG_GUID) end
    if #ACTIVE_REGIONS < regionCount then
        broadcastToAll("Not Enough Active Regions!!!")
        return false
    end
    return true
end

function getRegion()
    currentIndex = math.random(1, #ACTIVE_REGIONS)
    currentRegion = ACTIVE_REGIONS[currentIndex]
    table.remove(ACTIVE_REGIONS, currentIndex)
end

function setUpRegion(regionIndex)
    bag = getObjectFromGUID(currentRegion)

    --setup hexes       0  
    setUpLocations(bag, regionIndex)

    --setup boss and encounters     1 and 2
    setUpEncounters(bag, regionIndex)

    --setup quests     3
    setUpQuests(bag, regionIndex)
    --place the rest?
end

function setUpLocations(bag, regionIndex)

    HEXES = {}
    for _,j in ipairs(bag.getObjects()) do
        --setup hexes       0
        if j.name == "Hex_Bot" then
            HEXES = bag.takeObject({
                guid = j.guid,
            })
            if (not isFirstTime) then 
                HEXES.randomize()
            end
        
            for location in pairs(regions[regionIndex]) do
                    hex = HEXES.takeObject({
                        index = 0,
                    })
                    hex.setPosition(regions[regionIndex][location]+(-1)*Z_OFFSET)
                    hex.setRotation(Vector(-180,-180,0))
                    hex.flip()
                    hex.setLock(true)
            end     
            
            HEXES.destruct()
        end
    end
end

function setUpQuests(bag, regionIndex)

    QUESTS = {}
    for _,j in ipairs(bag.getObjects()) do
        if j.name == "Quests" then
            QUESTS = bag.takeObject({
                guid = j.guid,
            })
            QUESTS.randomize()

            if (isFirstTime) then
                regions[2] = {HEX_2_1}
            end

            for location in pairs(regions[regionIndex]) do
                quest = QUESTS.takeObject({
                    index = 0,
                })
                quest.setPosition(regions[regionIndex][location] + QUEST_OFFSET)
                quest.setRotation(Vector(0,180,180))
            end     
            
            QUESTS.destruct()
        end
    end
end

function setUpEncounters(bag, regionIndex)

    ENCOUNTERS = {}
    bossUsed = false
    for _,j in ipairs(bag.getObjects()) do
        --setup boss    1
        if j.name == "Boss" then
            boss = bag.takeObject({
                guid = j.guid,
            })
            for location in pairs(regions[regionIndex]) do
                if (bossUsed==false and (compareVectors(regions[regionIndex][location], HEX_1_1) or compareVectors(regions[regionIndex][location], HEX_1_2))) then
                    boss.setPosition(regions[regionIndex][location] + Z_OFFSET)
                    boss.setRotation(Vector(0,180,180))
                    boss.flip()
                    boss.setLock(true)
                    bossUsed=true
                end
            end
    
            if bossUsed == false then boss.destruct() end
        end

        --setup encounters  2
        if j.name == "Hex_Top" then
            ENCOUNTERS = bag.takeObject({
                guid = j.guid,
            })
            
            if (not isFirstTime) then 
                ENCOUNTERS.randomize()
            end
            
            for location in pairs(regions[regionIndex]) do
                if ((not compareVectors(regions[regionIndex][location], HEX_1_1) and not compareVectors(regions[regionIndex][location], HEX_1_2))) then
                    encounter = ENCOUNTERS.takeObject({
                        index = 0,
                    })
                    encounter.setPosition(regions[regionIndex][location] + Z_OFFSET)
                    encounter.setRotation(Vector(0,180,180))
                    encounter.flip()
                    encounter.setLock(true)
                end
            end

            ENCOUNTERS.destruct()
        end
    end
end

function compareVectors(vector1, vector2)
    if (vector1.x==vector2.x and vector1.y==vector2.y and vector1.z==vector2.z) then
        return true
    else
        return false
    end
end