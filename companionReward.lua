function onLoad()
    self.createButton({
      --label="3 Card Reward",
      click_function="companionReward",
      tooltip="Companion Reward",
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

function companionReward()
    cards = 
    {
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
    }

    COMPANION_DECK_GUID = "fce35d"
    COMPANION_DISCARD_GUID = "c1b59a"

    deck = getObjectFromGUID(COMPANION_DECK_GUID).getObjects()
    discard = getObjectFromGUID(COMPANION_DISCARD_GUID).getObjects()

    deckPosition = getObjectFromGUID(COMPANION_DECK_GUID).getPosition()
    positionSpread = {-10.54, 1.12, -6.51}

    if deck[1] then

        deckSize = deck[1].getQuantity()

        for i, card in pairs(cards) do

            if (deck[1].type == 'Card') then
                deck[1].setPositionSmooth(positionSpread)
                deck[1].setRotationSmooth({0,180,0})

            else
                deck[1].takeObject({position=positionSpread, flip = true})
                positionSpread = positionSpread + Vector(2.2,0,0)

            end
        end
    end
end
