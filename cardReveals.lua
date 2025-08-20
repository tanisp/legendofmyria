MIN_VALUE = 0
MAX_VALUE = 10
VALUE = 0

function onLoad()
    
    self.max_typed_number = MAX_VALUE
    self.createButton({
        label=tostring(VALUE),
        click_function="add_subtract",
        function_owner=self,
        position={0, 0.1,-1.25},
        height=200,
        scale={5,0,5},
        width=200,
        font_size=175,
        font_color={100,100,100,100},
        color={0,0,0,0}
    })

    self.createButton({
      --label="3 Card Reward",
      click_function="dealCardReveal",
      tooltip="Card Reveal",
      --tooltip=tostring(VALUE) .. " Card Reveal",
      function_owner=self,
      position={0, 0, 1.3},
      height=1200,
      width=1200,
      --alignment = 3,
      --scale=scale,
      --font_size=100,
      --font_color=#FFFFFF,
      color={0,0,0,0}
      })
end

function dealCardReveal()
    
    MAIN_DECK_GUID = "faff91"
    REVEAL_ZONE_GUID = "6dfd6e"
    SPREAD_DISTANCE = 2.2
    MAIN_DECK = getObjectFromGUID(MAIN_DECK_GUID).getObjects()
    REVEAL_ZONE = getObjectFromGUID(REVEAL_ZONE_GUID).getObjects()
    MAIN_DECK_DISCARD = Vector(-38.39,.89,20.86)

    local countOfObjectsInRevealZone = 0
    for _,obj in ipairs(REVEAL_ZONE) do
        countOfObjectsInRevealZone = countOfObjectsInRevealZone + 1
    end

    local areWeCleaningUp = false

    if (countOfObjectsInRevealZone>0) then
        areWeCleaningUp = true
    end

    if (areWeCleaningUp == true) then 
        for _,obj in ipairs(REVEAL_ZONE) do
            if ((obj.type == "Card" or obj.type == "Deck") and obj.hasTag("MainDeckCard")) then
                obj.setPosition(MAIN_DECK_DISCARD)
            end
        end
    end

    if (areWeCleaningUp == false) then 
        MAIN_DECK[1].randomize()
        local index = 0
        local endIndex = VALUE
        while (index < endIndex)
        do 
            MAIN_DECK[1].takeObject({
                position = MAIN_DECK[1].getPosition() + Vector(10, 0, 0)
            })
            index = index + 1
        end
        
        Wait.time(function() 
            REVEAL_DECK = getObjectFromGUID(REVEAL_ZONE_GUID).getObjects()
            REVEAL_DECK[1].spread(SPREAD_DISTANCE)
        end,1)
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
