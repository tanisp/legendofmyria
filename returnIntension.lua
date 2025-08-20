function onLoad()
    self.createButton({
      --label="3 Card Reward",
      click_function="returnIntentions",
      tooltip="Return",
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
