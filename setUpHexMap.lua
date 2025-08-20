HEX_1_1 = {69.72, 1.17, 12.15}
HEX_1_2 = {80.11, 1.17, 12.15}
HEX_2_1 = {64.54, 1.17, 3.10}
HEX_2_2 = {74.89, 1.17, 3.10}
HEX_2_3 = {85.36, 1.17, 3.10}
HEX_3_1 = {69.77, 1.17, -6.02}
HEX_3_2 = {80.20, 1.17, -6.02}

ENCOUNTER_OFFSET = {.2, .12, 0}
REWARD_OFFSET_1 = {-3.2, .12, 0}
REWARD_OFFSET_2 = {3.2, .12, 0}

ACTIVE_REGIONS = {}
regionCount = 0
currentIndex = 0
currentRegion = ""

BG_BAG_GUID = "a69276"
MA_BAG_GUID = "2ae49c"
UW_BAG_GUID = "de1654"
CR_BAG_GUID = "4309b7"
regions = {}
--region1 = {}
--region2 = {}
--region3 = {}
--region4 = {}

function setUpHexMap(params)

    if params.cardLetter == "F" then
        regionCount = 4
        regions[1] = {HEX_1_1, HEX_2_1}
        regions[2] = {HEX_1_2, HEX_2_3}
        regions[3] = {HEX_2_2}
        regions[4] = {HEX_3_1, HEX_3_2}
    end

    populateActiveRegions()
    for i=1,regionCount,1 do
        getRegion() 
        setUpRegion(i)
    end
    --get active regions
    --randomly choose 1, removing it from the list
    --setup locations from region1 using tiles from the randomly chosen region. Be sure to put the boss only on row 1.
        --this involves taking the tiles out of the bag and placing them, then the encounters (boss only on row 1), and then the rewards
    --repeat for regions 3-4
    --if there are fewer than 4 regions, then region4 will just be empty. Also, the active regions list will be empty by this point. We can just check if it's empty or not
end

function populateActiveRegions()
    if Global.getVar("bgAvailable")==true then ACTIVE_REGIONS.insert(BG_BAG_GUID) end
    if Global.getVar("maAvailable")==true then ACTIVE_REGIONS.insert(MA_BAG_GUID) end
    if Global.getVar("uwAvailable")==true then ACTIVE_REGIONS.insert(UW_BAG_GUID) end
    if Global.getVar("crAvailable")==true then ACTIVE_REGIONS.insert(CR_BAG_GUID) end
    if #ACTIVE_REGIONS < regionCount then
        broadcastToAll("Not Enough Active Regions!!!")
    end
end

function getRegion()
    currentIndex = math.rand(#ACTIVE_REGIONS)
    currentRegion = ACTIVE_REGIONS[currentIndex]
    table.remove(ACTIVE_REGIONS, currentIndex)
end

function setUpRegion(regionIndex)
    --get hex bag       0
    --get boss card     1
    --get encounters    2
    --get rewards       3
    --place the rest?
    for location in regions[regionIndex] do
        --place hex
        --place boss if in row 1, otherwise place encounter
        --place 2 rewards
    end
end