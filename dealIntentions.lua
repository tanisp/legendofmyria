function onLoad()
    self.createButton({
      --label="3 Card Reward",
      click_function="dealIntentions",
      tooltip="Deal",
      function_owner=self,
      position={0, 0, 0},
      height=1600,
      width=1600,
      --alignment = 3,
      --scale=scale,
      --font_size=100,
      --font_color=#FFFFFF,
      --color={0,0,0,0}
      })
end
function dealIntentions()

    returnIntentions() 
    Wait.time(function()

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

        INTENTION_DECK_SCRIPTING_ZONE_GUID = "8da5c9"
        INTENTION_DECK = getObjectFromGUID(INTENTION_DECK_SCRIPTING_ZONE_GUID).getObjects()

        local count = 0
        for _,obj in ipairs(INTENTION_DECK) do count = count + 1 end
        if (count == 0) then do return end end
        
        INTENTION_DECK[1].randomize()
        
        for _,rank in ipairs(Enemy_Ranks) do
            
            local thisZoneObjects = getObjectFromGUID(rank).getObjects()
            for _,obj in ipairs(thisZoneObjects) do

                if(obj.hasTag("Enemy") and not obj.hasTag("EnemyNoIntention")) then

                    local intentionPosition = getObjectFromGUID(rank).getPosition() + Vector(0,0.1,-6)
                    if(INTENTION_DECK[1].type == 'Card') then
                        
                        INTENTION_DECK[1].setPositionSmooth(intentionPosition)
                        INTENTION_DECK[1].setRotationSmooth({0,180,0})

                    else 

                        INTENTION_DECK[1].takeObject({position=intentionPosition, flip = true})
                    end
                    break
                end
            end
        end

        dealCompanionCards()
    end,2)
end

function dealCompanionCards()
    HERO_RANK_GUID = 
    {
        "4eaa2b",
        "822917",
        "6bb2ac",
        "13f627"
    }

    R1_GUID = "4eaa2b"
    R2_GUID = "822917"
    R3_GUID = "6bb2ac"
    R4_GUID = "13f627"

    COMPANION_DECK_GUID = "fce35d"
    COMPANION_DISCARD_GUID = "c1b59a"

    deck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
    discard = getObjectFromGUID(COMPANION_DISCARD_GUID).getObjects()

    deckPosition = getObjectFromGUID(COMPANION_DECK_GUID).getPosition()

    r1 = getObjectFromGUID(R1_GUID).getObjects()
    r2 = getObjectFromGUID(R2_GUID).getObjects()
    r3 = getObjectFromGUID(R3_GUID).getObjects()
    r4 = getObjectFromGUID(R4_GUID).getObjects()

    r1Companion = nil
    r2Companion = nil
    r3Companion = nil
    r4Companion = nil

    companions = 0
    if deck[1] then
        deckSize = deck[1].getQuantity()
    end

    for _,obj in pairs(r1) do
        if obj.hasTag("Companion") then
            cardPos1 = obj.getPosition() + Vector(0,0.3,-6)
            companions = companions + 1
            r1Companion = true
        end
    end

    for _,obj in pairs(r2) do
        if obj.hasTag("Companion") then
            cardPos2 = obj.getPosition() + Vector(0,0.3,-6)
            companions = companions + 1
            r2Companion = true
        end
    end

    for _,obj in pairs(r3) do
        if obj.hasTag("Companion") then
            cardPos3 = obj.getPosition() + Vector(0,0.3,-6)
            companions = companions + 1
            r3Companion = true
        end
    end

    for _,obj in pairs(r4) do
        if obj.hasTag("Companion") then
            cardPos4 = obj.getPosition() + Vector(0,0.3,-6)
            companions = companions + 1
            r4Companion = true
        end
    end

    if r1Companion then
        if deck[1] then
            if (deck[1].type == 'Card') then
                deck[1].setPositionSmooth(cardPos1)
                deck[1].setRotationSmooth({0,180,0})
            else
                deck[1].takeObject({position=cardPos1, flip = true})
            end
        else
            shuffleDiscardIntoDeck(COMPANION_DECK_GUID,COMPANION_DISCARD_GUID)
            Wait.time(function()
                local newDeck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
                newDeck[1].takeObject({position=cardPos1, flip = true})
            end,1)
        end
    end

    Wait.time(function()
        deck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
    if r2Companion then
        if deck[1] then
            if (deck[1].type == 'Card') then
                deck[1].setPositionSmooth(cardPos2)
                deck[1].setRotationSmooth({0,180,0})
            else
                deck[1].takeObject({position=cardPos2, flip = true})
            end
        else
            shuffleDiscardIntoDeck(COMPANION_DECK_GUID,COMPANION_DISCARD_GUID)
            Wait.time(function()
                local newDeck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
                newDeck[1].takeObject({position=cardPos2, flip = true})
            end,1)
        end
    end
    end,1.5)

    Wait.time(function()
        deck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
    if r3Companion then
        if deck[1] then
            if (deck[1].type == 'Card') then
                deck[1].setPositionSmooth(cardPos3)
                deck[1].setRotationSmooth({0,180,0})
            else
                deck[1].takeObject({position=cardPos3, flip = true})
            end
        else
            shuffleDiscardIntoDeck(COMPANION_DECK_GUID,COMPANION_DISCARD_GUID)
            Wait.time(function()
                local newDeck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
                newDeck[1].takeObject({position=cardPos3, flip = true})
            end,1)
        end
    end
    end,3)

    Wait.time(function()
        deck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
    if r4Companion then
        if deck[1] then
            if (deck[1].type == 'Card') then
                deck[1].setPositionSmooth(cardPos4)
                deck[1].setRotationSmooth({0,180,0})
            else
                deck[1].takeObject({position=cardPos4, flip = true})
            end
        else
            shuffleDiscardIntoDeck(COMPANION_DECK_GUID,COMPANION_DISCARD_GUID)
            Wait.time(function()
                local newDeck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
                newDeck[1].takeObject({position=cardPos4, flip = true})
            end,1)
        end
    end
    end,4.5)
end

function shuffleDiscardIntoDeck(DECK_GUID,DISCARD_GUID)
    
    --deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()

    --Checks the discard to see if there is one and shuffles it into the deck
    if  discard[1] then
        discard[1].setPositionSmooth(deckPosition)
        discard[1].setRotationSmooth({0,180,180})
        Wait.time(
            function()
            local newDeck = getObjectFromGUID(DECK_GUID).getObjects()
            newDeck[1].randomize()
        end,1)
    else 
        return nil
    end
end

function returnIntentions()
    
    INTENTION_DECK_SCRIPTING_ZONE_GUID = "8da5c9"
    intentionDeck = getObjectFromGUID(INTENTION_DECK_SCRIPTING_ZONE_GUID)
    intentionPosition = intentionDeck.getPosition()
    intentionCards = getObjectsWithTag("Intention")
    for _,obj in ipairs(intentionCards) do
        obj.setPositionSmooth(intentionPosition)
        obj.setRotationSmooth({0,180,180})
    end

    Hero_Ranks = 
    {
        "4eaa2b",
        "822917",
        "6bb2ac",
        "13f627"
    }

    COMPANION_DISCARD_SCRIPTING_ZONE_GUID = "c1b59a"
    companionDiscard = getObjectFromGUID(COMPANION_DISCARD_SCRIPTING_ZONE_GUID)
    companionPosition = companionDiscard.getPosition()
    --companionCards = getObjectsWithTag("Card Companion")
    --for _,obj in ipairs(companionCards) do
        --obj.setPositionSmooth(companionPosition)
        --obj.setRotationSmooth({0,180,0})
    --end
--end

    for _,rank in ipairs(Hero_Ranks) do
        
        local thisZoneObjects = getObjectFromGUID(rank).getObjects()
        for _,obj in ipairs(thisZoneObjects) do

            if obj.hasTag("Card Companion") then

                obj.setPositionSmooth(companionPosition)
                obj.setRotationSmooth({0,180,0})

                --break
            end
        end
    end
end