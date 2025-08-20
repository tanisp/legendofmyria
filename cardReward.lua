function onload()
    self.createButton({
        click_function="draw3CardsFromMainDeck",
        tooltip="3 Card Reward",
        function_owner=self,
        height=600,
        width=600,
        position={0, 0, 0},
    })
end

function draw3CardsFromMainDeck(buttonClicked,color)
    MAIN_DECK_GUID = "faff91"
    MAIN_DECK = getObjectFromGUID(MAIN_DECK_GUID).getObjects()
    MAIN_DECK[1].randomize()
    MAIN_DECK[1].deal(3,color)
end