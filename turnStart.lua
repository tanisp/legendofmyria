--TURN START: This is what the button should do
--Deal 5 cards to the player
--Play 1 Energy
--UnTap all tapped cards

function onLoad()
    self.createButton({
      --label="label",
      click_function="turnStart",
      tooltip="Start Turn",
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

function turnStart()
    DECK_GUID = "5154ee"
    DISCARD_GUID = "d45871"
    ENERGY_DECK_GUID = "d56b09"
    
    ONGOING_GUID = "d5c7b1"
    ENERGY_GUID = "12ab60"
    
    deck = getObjectFromGUID(DECK_GUID).getObjects()
    discard = getObjectFromGUID(DISCARD_GUID).getObjects()
    deckPosition = getObjectFromGUID(DECK_GUID).getPosition()
    
    playerColor = "White"

    if (deck[1] == nil) then
        shuffleDiscard()
        if shuffleDiscard() then
            Wait.time(function() drawHand() end,1)
        end
    else
        drawHand()
    end
    unTap()
    playEnergy()
end

--Checks the discard to see if there is one and shuffles it into the deck
function shuffleDiscard()
    if discard[1] then
        discard[1].setPositionSmooth(deckPosition)
        discard[1].setRotationSmooth({0,180,180})
        discard[1].randomize()
        discard = getObjectFromGUID(DISCARD_GUID).getObjects()
        return 1
    else
        return nil
    end
end

--Draw new hand of 5
function drawHand()
    --Draw cards based on deck size
    --If deck has 5 or more cards then draw 5
    deck = getObjectFromGUID(DECK_GUID).getObjects()
    deckSize = deck[1].getQuantity()
    if deckSize >= 5 then
        deck[1].deal(5,playerColor)

    --If deck has exactly 1 card then draw 1, then shuffle and draw 4
    elseif (deck[1].type == 'Card') then
        deck[1].deal(1,playerColor)
        local cardsLeftToDraw = 4
        shuffleDiscard()
        Wait.time(
            function()
            local newDeck = getObjectFromGUID(DECK_GUID).getObjects()
            if newDeck[1] then
                newDeck[1].deal(cardsLeftToDraw,playerColor)
            end
        end,1)

    --If deck has 2 to 4 cards then draw that many, then shuffle and draw the rest
    else
        deck[1].deal(deckSize,playerColor)
        local cardsLeftToDraw = 5 - deckSize
        shuffleDiscard()
        --Wait for discard to shuffle into the new deck
        Wait.time(
            function()
            local newDeck = getObjectFromGUID(DECK_GUID).getObjects()
            newDeck[1].deal(cardsLeftToDraw,playerColor)
        end,1)
    end
end

--Plays one Energy from the Energy Deck
function playEnergy()
    local energyDeck = getObjectFromGUID(ENERGY_DECK_GUID).getObjects()
    local energyInPlay = getObjectFromGUID(ENERGY_GUID).getObjects()

    --Check number of energy cards in play
    local energy = 0
    for _,obj in ipairs(energyInPlay) do 
        energy = energy + 1
    end
    
    --Position the energy card will be dealt to depending on how many energy in play
    local energyPosition = getObjectFromGUID(ENERGY_DECK_GUID).getPosition() + Vector(-3.17 + energy * -2.4,0,0)

    --combat start extra energy
    if (energy == 0) then
        energyDeck[1].takeObject({position=energyPosition - Vector(2.4,0,0), flip = true})
    end

    --play energy if its a deck
    if energyDeck[1] then
        if (energyDeck[1].type == 'Deck') then
            energyDeck[1].takeObject({position=energyPosition, flip = true})

        --if its a card
        else
            energyDeck[1].setPositionSmooth(energyPosition)
            energyDeck[1].setRotationSmooth({0,180,0})
        end
    end
end

--unTaps all cards
function unTap()
    local cardsInPlay = getObjectFromGUID(ONGOING_GUID).getObjects()
    local energyInPlay = getObjectFromGUID(ENERGY_GUID).getObjects()

    --If Ongoing has cards, untap them
    local card = 1
    if cardsInPlay then
        for _,obj in ipairs(cardsInPlay) do 
            cardsInPlay[card].setRotationSmooth({0,180,0})
            card = card + 1
        end
    end

    --If Energy has cards, untap them
    local energy = 1
    if energyInPlay then
        for _,obj in ipairs(energyInPlay) do 
            energyInPlay[energy].setRotationSmooth({0,180,0})
            energy = energy + 1
        end
    end
end
