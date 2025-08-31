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
    Wait.frames(function()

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
                        
                        INTENTION_DECK[1].setPosition(intentionPosition)
                        INTENTION_DECK[1].setRotation({0,180,0})

                    else 

                        INTENTION_DECK[1].takeObject({position=intentionPosition, flip = true})
                    end
                    break
                end
            end
        end

    end,15)
end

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
        end,15)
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
        obj.setPosition(intentionPosition)
        obj.setRotation({0,180,180})
    end
end