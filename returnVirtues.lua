function onLoad()
    self.createButton({
      --label="3 Card Reward",
      click_function="returnVirtues",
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
function returnVirtues()
    
    VIRTUE_DECK_GUID = "26f7b9"
    VIRTUE_DECK = getObjectFromGUID(VIRTUE_DECK_GUID)
    VIRTUE_DECK_POSITION = VIRTUE_DECK.getPosition() 
    virtueCards = getObjectsWithTag("Virtue")
    for _,obj in ipairs(virtueCards) do
        obj.setPosition(VIRTUE_DECK_POSITION)
        obj.setRotationSmooth({0,180,180})
    end
end