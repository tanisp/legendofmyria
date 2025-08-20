function onLoad()
    self.createButton({
      --label="label",
      click_function="gainCurse",
      tooltip="Gain a Curse",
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

--This button puts a curse in your discard

function gainCurse()
    DISCARD_GUID = "d45871"
    CURSE_DECK_GUID = "fd79ca"

    curseDeck = getObjectFromGUID(CURSE_DECK_GUID).getObjects()
    discardPosition = getObjectFromGUID(DISCARD_GUID).getPosition()

    curseDeck[1].takeObject({position=discardPosition + Vector(0,0.2,0)})
    
end
