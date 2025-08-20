MIN_VALUE = 1
MAX_VALUE = 4
VALUE = 1
REWARD_COUNT = 0

function onLoad()
    
    self.max_typed_number = MAX_VALUE
    self.createButton({
        label=tostring(VALUE),
        click_function="add_subtract",
        function_owner=self,
        position={-2.75, 0.1,-.25},
        height=200,
        scale={2,0,2},
        width=200,
        font_size=175,
        font_color={100,100,100,100},
        color={0,0,0,0}
    })

    self.createButton({
      --label="3 Card Reward",
      click_function="dealRewardPhase",
      tooltip="Reward Phase",
      --tooltip=tostring(VALUE) .. " Reward Phase",
      function_owner=self,
      position={-2.75, 0, .6},
      height=400,
      width=400,
      --alignment = 3,
      --scale=scale,
      --font_size=100,
      --font_color=#FFFFFF,
      color={0,0,0,0}
      })
      self.createButton({
          click_function="globalCleanup",
          tooltip="Cleanup All Players",
          height=850,
          width=850,
          position={.5, 0, 0},
      })
      self.createButton({
          click_function="globalReset",
          tooltip="Reset All Players",
          height=850,
          width=850,
          position={-1.35, 0, 0},
      })
      self.createButton({
          click_function="globalTurnStart",
          tooltip="Turn Start All Players",
          height=850,
          width=850,
          position={2.35, 0, 0},
      })
end

function dealRewardPhase()
    
    MAIN_DECK_GUID = "faff91"
    VIRTUE_DECK_GUID = "26f7b9"
    RELIC_DECK_GUID = "b93bdd"
    REVEAL_ZONE_TOP_GUID = "690429"
    REVEAL_ZONE_BOTTOM_GUID = "07d657"
    VIRTUE_ZONE_TOP_GUID = "367b4f"
    VIRTUE_RELIC_ZONE_GUID = "08028e"
    SPREAD_DISTANCE = 2.65

    MAIN_DECK = getObjectFromGUID(MAIN_DECK_GUID).getObjects()
    MAIN_DECK_DISCARD = Vector(-38.39,.89,20.86)
    VIRTUE_DECK = getObjectFromGUID(VIRTUE_DECK_GUID).getObjects()
    VIRTUE_DECK_POSITION = getObjectFromGUID(VIRTUE_DECK_GUID).getPosition()
    RELIC_DECK = getObjectFromGUID(RELIC_DECK_GUID).getObjects()
    RELIC_DECK_POSITION = getObjectFromGUID(RELIC_DECK_GUID).getPosition()
    RELIC_DISCARD_POSITION = Vector(-32.31, 1.19, 20.85)

    REVEAL_ZONE_TOP = getObjectFromGUID(REVEAL_ZONE_TOP_GUID).getObjects()
    REVEAL_ZONE_BOTTOM = getObjectFromGUID(REVEAL_ZONE_BOTTOM_GUID).getObjects()
    VIRTUE_ZONE_TOP = getObjectFromGUID(VIRTUE_ZONE_TOP_GUID).getObjects()
    VIRTUE_RELIC_ZONE = getObjectFromGUID(VIRTUE_RELIC_ZONE_GUID).getObjects()

    local countOfObjectsInRevealZoneTop = 0
    for _,obj in ipairs(REVEAL_ZONE_TOP) do
        countOfObjectsInRevealZoneTop = countOfObjectsInRevealZoneTop + 1
    end

    local areWeCleaningUp = false

    if (countOfObjectsInRevealZoneTop>0) then
        areWeCleaningUp = true
    end

    if (areWeCleaningUp == true) then 
        for _,obj in ipairs(REVEAL_ZONE_TOP) do
            if ((obj.type == "Card" or obj.type == "Deck") and obj.hasTag("MainDeckCard")) then
                obj.setPosition(MAIN_DECK_DISCARD)
            end
        end
        for _,obj in ipairs(REVEAL_ZONE_BOTTOM) do
            if ((obj.type == "Card" or obj.type == "Deck") and obj.hasTag("MainDeckCard")) then
                obj.setPosition(MAIN_DECK_DISCARD)
            end
        end
        virtueCards = getObjectsWithTag("Virtue")
        for _,obj in ipairs(virtueCards) do
            obj.setPosition(VIRTUE_DECK_POSITION)
            obj.setRotationSmooth({0,180,180})
        end
        for _,obj in ipairs(VIRTUE_RELIC_ZONE) do
            if ((obj.type == "Card" or obj.type == "Deck") and obj.hasTag("Relic")) then
                obj.setPosition(RELIC_DISCARD_POSITION)
                obj.setRotationSmooth({0,180,0})
            end
        end
    end

    if (areWeCleaningUp == false) then 

        for _, obj in ipairs(getObjects()) do
            if ((obj.guid == "1d8f82") or (obj.guid == "7df530") or (obj.guid == "23b490") or (obj.guid == "8ac94a") or (obj.guid == "5450f4") or (obj.guid == "85fd74")) then
                battlefield = obj
            end
        end
        if battlefield.guid ~= "85fd74" then
            battlefield.setState(6)
        end

        MAIN_DECK[1].randomize()
        VIRTUE_DECK[1].randomize()
        RELIC_DECK[1].randomize()
        local index = 0
        local endIndex = VALUE + 2
        while (index < endIndex)
        do 
            MAIN_DECK[1].takeObject({
                position = Vector(7.43,1.08,-0.91)
            })
            MAIN_DECK[1].takeObject({
                position = Vector(7.43,1.08,5.10)
            })
            VIRTUE_DECK[1].takeObject({
                position = Vector(7.43,1.08,8.83)
            })
            if (REWARD_COUNT % 2 == 0) then
                VIRTUE_DECK[1].takeObject({
                    position = Vector(7.43,1.08,-4.56)
                })
            else 
                RELIC_DECK[1].takeObject({
                    position = Vector(7.43,1.08,-4.56)
                })
            end
            index = index + 1
        end
        
        Wait.time(function() 
            REVEAL_DECK_1 = getObjectFromGUID(VIRTUE_ZONE_TOP_GUID).getObjects()
            REVEAL_DECK_1[1].spread(SPREAD_DISTANCE)
            REVEAL_DECK_2 = getObjectFromGUID(REVEAL_ZONE_TOP_GUID).getObjects()
            REVEAL_DECK_2[1].spread(SPREAD_DISTANCE)
            REVEAL_DECK_3 = getObjectFromGUID(REVEAL_ZONE_BOTTOM_GUID).getObjects()
            REVEAL_DECK_3[1].spread(SPREAD_DISTANCE)
            REVEAL_DECK_4 = getObjectFromGUID(VIRTUE_RELIC_ZONE_GUID).getObjects()
            REVEAL_DECK_4[1].spread(SPREAD_DISTANCE)
        end,2)

        REWARD_COUNT = REWARD_COUNT + 1
    end
end

function onNumberTyped(player_color, number_typed)
    updateNumber(number_typed)
end

function add_subtract(_obj, _color, alt_click)
    mod = alt_click and -1 or 1
    updateNumber(VALUE + mod)
end

function updateNumber(number)
    new_value = math.min(math.max(number, MIN_VALUE), MAX_VALUE)
    if VALUE ~= new_value then
        VALUE = new_value
        updateVal()
    end
end

function updateVal()
    self.editButton({
        index = 0,
        label = tostring(VALUE)
        })
end
