function onLoad()
    self.createButton({
      --label="label",
      click_function="combatEnd",
      tooltip="End Combat",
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

--This button will reset the players play area

function combatEnd()
    DECK_GUID = "5154ee"
    DISCARD_GUID = "d45871"
    ENERGY_DECK_GUID = "d56b09"
    
    PLAY_GUID = "b58096"
    ONGOING_GUID = "d5c7b1"
    ENERGY_GUID = "12ab60"
    
    deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()

    --discardPosition = getObjectFromGUID(DISCARD_GUID).getPosition()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()
    energyDeckPosition = getObjectFromGUID(ENERGY_DECK_GUID).getPosition()
    
    playerColor = "White"

    sendToDeck()
    remakeEnergyDeck()
end

--Remakes the energy deck
function remakeEnergyDeck()
    energyInPlay = getObjectFromGUID(ENERGY_GUID).getObjects()
    energyDeck = getObjectFromGUID(ENERGY_DECK_GUID).getObjects()
    --If energy in play, place them in energy deck
    local energy = 1
    if energyInPlay then
        for _,obj in ipairs(energyInPlay) do 
            energyInPlay[energy].setPositionSmooth(energyDeckPosition)
            energyInPlay[energy].setRotationSmooth({0,180,180})
            energy = energy + 1
        end
    end

    --shuffle the energy deck
    if energyDeck then
        Wait.time(
            function()
            energyDeck = getObjectFromGUID(ENERGY_DECK_GUID).getObjects()
            energyDeck[1].randomize()
        end,1.5)
    end
end

--sends ALL played cards to the deck
function sendToDeck()

    cardsInPlay = getObjectFromGUID(PLAY_GUID).getObjects()
    cardsInOngoing = getObjectFromGUID(ONGOING_GUID).getObjects()

    --send discard to deck
    if discard[1] then
        discard[1].setPositionSmooth(deckPosition)
        discard[1].setRotationSmooth({0,180,180})
    end

    --send cards in play area to deck
    local cardPlay = 1
    for _, obj in ipairs(cardsInPlay) do
        if cardsInPlay ~= nil then
            cardsInPlay[cardPlay].setPositionSmooth(deckPosition)
            cardsInPlay[cardPlay].setRotation({0,180,180})
            cardPlay = cardPlay + 1
        end
    end

    --send cards in ongoing area to deck
    local cardOngoing = 1
    for _, obj in ipairs(cardsInOngoing) do
        if cardsInOngoing ~= nil then
            cardsInOngoing[cardOngoing].setPositionSmooth(deckPosition)
            cardsInOngoing[cardOngoing].setRotation({0,180,180})
            cardOngoing = cardOngoing + 1
        end
    end

    --send cards in hand to deck
    for _, obj in ipairs(Player['White'].getHandObjects()) do
        obj.setPosition(deckPosition)
        obj.setRotation({0,180,180})
    end

    --shuffle deck AFTER moving everything to it
    Wait.time(
        function()
        deck = getObjectFromGUID(DECK_GUID).getObjects()
        deck[1].randomize()
    end,1.5)

end
