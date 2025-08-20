TRANSFORM_GUID = "a9ad62"
MAIN_DECK_GUID = "faff91"
MAIN_DECK_DISCARD = Vector(-38.39,.89,20.86)
TRASH = Vector(-100,.89,-27)

function onLoad(saved_game_data)
    createButtons()
end

function createButtons()
    self.createButton({
      click_function = "transform",
      function_owner = self,
      label          = "Transform",
      position       = {0, 0.75, -7},
      rotation       = {0, 0, 0},
      width          = 4500,
      height         = 700,
      tooltip        = "",
      font_color     = {1, 1, 1},
      font_size      = 500,
      color          = "Grey"
    })
end

function transform()
    local cardToTransform = getObjectFromGUID(TRANSFORM_GUID).getObjects()

    local count = 0
    for _,obj in ipairs(cardToTransform) do
        count = count + 1
    end

    if(count==0) then do return end end
    local transformPosition = cardToTransform[1].getPosition()

    for _,obj in ipairs(cardToTransform) do
        if (obj.type == "Card" and obj.hasTag("MainDeckCard")) then
            obj.setPosition(MAIN_DECK_DISCARD)
        elseif (obj.type == "Card") then
            obj.setPosition(TRASH)
        end
    end

    local mainDeckZone = getObjectFromGUID(MAIN_DECK_GUID).getObjects()
    for _,obj in ipairs(mainDeckZone) do
        if (obj.type == "Deck") then
            obj.takeObject({position = transformPosition, flip = true, smooth = false})
        end
    end
end
