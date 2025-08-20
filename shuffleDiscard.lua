function onLoad()
    self.createButton({
      --label="Label",
      click_function="shuffleDiscard",
      tooltip="Shuffle Discard",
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

--This Button shuffles the discard into a new deck if there is a discard

function shuffleDiscard()
    DECK_GUID = "5154ee"
    DISCARD_GUID = "d45871"
    
    deck = getObjectFromGUID(DECK_GUID).getObjects()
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
    end
end