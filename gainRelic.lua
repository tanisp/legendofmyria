function onload()
    self.createButton({
        click_function="draw2CardsFromRelicDeck",
        tooltip="3 Card Reward",
        function_owner=self,
        height=600,
        width=600,
        position={0, 0, 0},
    })
end

function draw2CardsFromRelicDeck(buttonClicked,color)
    RELIC_DECK_GUID = "b93bdd"
    RELIC_DECK = getObjectFromGUID(RELIC_DECK_GUID).getObjects()
    RELIC_DECK[1].randomize()
    RELIC_DECK[1].deal(2,color)
end