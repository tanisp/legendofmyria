ACT_1_LOCATION_LEFT = Vector(65.75, 1.09, -5.42)
ACT_1_LOCATION_RIGHT = Vector(74.51, 1.09, -5.42)
ACT_2_LOCATION_LEFT = Vector(65.70, 1.09, 14.59)
ACT_2_LOCATION_RIGHT = Vector(74.46, 1.09, 14.68)

ACT_1_ENCOUNTER_LEFT = Vector(65.73, 1.10, -3.49)
ACT_1_ENCOUNTER_RIGHT = Vector(74.49, 1.10, -3.39)
ACT_2_ENCOUNTER_LEFT = Vector(65.68, 1.10, 16.52)
ACT_2_ENCOUNTER_RIGHT = Vector(74.44, 1.10, 16.561)

ACT_1_BOSS = Vector(70.01, 1.09, 4.99)
ACT_2_BOSS = Vector(69.97, 1.09, 24.99)
ACT_3_BOSS = Vector(69.99, 1.09, 34.69)

MAP_ZONE_GUID = "14718e"
BAG_ZONE_GUID = "7c3819"

function onLoad()
    createButtons()
end

function createButtons()
    self.createButton({
      click_function = "setupBattlegrounds",
      function_owner = self,
      label          = "The Battlegrounds",
      position       = {0, 0, -11},
      rotation       = {0, 0, 0},
      width          = 4500,
      height         = 700,
      tooltip        = "",
      font_color     = {1, 1, 1},
      font_size      = 500,
      color          = "Grey"
    })

    self.createButton({
      click_function = "setupManor",
      function_owner = self,
      label          = "The Manor",
      position       = {0, 0, -9},
      rotation       = {0, 0, 0},
      width          = 4500,
      height         = 700,
      tooltip        = "",
      font_color     = {1, 1, 1},
      font_size      = 500,
      color          = "Grey"
    })

    self.createButton({
      click_function = "setupUnderworld",
      function_owner = self,
      label          = "The Underworld",
      position       = {0, 0, -7},
      rotation       = {0, 0, 0},
      width          = 4500,
      height         = 700,
      tooltip        = "",
      font_color     = {1, 1, 1},
      font_size      = 500,
      color          = "Grey"
    })

    self.createButton({
      click_function = "setupCrater",
      function_owner = self,
      label          = "The Crater",
      position       = {0, 0, -5},
      rotation       = {0, 0, 0},
      width          = 4500,
      height         = 700,
      tooltip        = "",
      font_color     = {1, 1, 1},
      font_size      = 500,
      color          = "Grey"
    })

    self.createButton({
      click_function = "setupZenith",
      function_owner = self,
      label          = "The Zenith",
      position       = {0, 0, -3},
      rotation       = {0, 0, 0},
      width          = 4500,
      height         = 700,
      tooltip        = "",
      font_color     = {1, 1, 1},
      font_size      = 500,
      color          = "Grey"
    })
end

rgb = {1,0,0}

function setupBattlegrounds()
    for _,obj in ipairs(getObjects()) do
        if obj.getName() == "The Battlegrounds Bag" then
            bag = obj
        end
    end
    setupAct1(bag)
    Global.call("setBattlefieldState", 1)
    setMapState(1,1)
end

function setupManor()
    for _,obj in ipairs(getObjects()) do
        if obj.getName() == "The Manor Bag" then
            bag = obj
        end
    end
    setupAct1(bag)
    Global.call("setBattlefieldState", 3)
    setMapState(1,2)
end

function setupUnderworld()
    for _,obj in ipairs(getObjects()) do
        if obj.getName() == "The Underworld Bag" then
            bag = obj
        end
    end
    setupAct2(bag)
    Global.call("setBattlefieldState", 2)
    setMapState(2,2)
end

function setupCrater()
    for _,obj in ipairs(getObjects()) do
        if obj.getName() == "The Crater Bag" then
            bag = obj
        end
    end
    setupAct2(bag)
    Global.call("setBattlefieldState", 4)
    setMapState(2,1)
end

function setupZenith()
    for _,obj in ipairs(getObjects()) do
        if obj.getName() == "The Zenith Bag" then
            bag = obj
        end
    end
    setupAct3(bag)
    Global.call("setBattlefieldState", 5)
    setMapState(3,1)
end

function setupAct1(bag)
    setup(bag, ACT_1_LOCATION_LEFT, ACT_1_LOCATION_RIGHT, ACT_1_ENCOUNTER_LEFT, ACT_1_ENCOUNTER_RIGHT, ACT_1_BOSS)
end

function setupAct2(bag)
    setup(bag, ACT_2_LOCATION_LEFT, ACT_2_LOCATION_RIGHT, ACT_2_ENCOUNTER_LEFT, ACT_2_ENCOUNTER_RIGHT, ACT_2_BOSS)
end

function setupAct3(bag)
    for _,j in ipairs(bag.getObjects()) do
        if j.name == "Boss" then
            bag.takeObject({
                guid = j.guid,
                position = ACT_3_BOSS,
                rotation = Vector(0,180,0),
            })
        end
    end

    iterator = 0
    for _,obj in ipairs(bag.getObjects()) do
        bag.takeObject({
            guid = obj.guid,
            position = Vector(30-(5*iterator), 1, 20)
        })
        iterator = iterator + 1
    end
end

function setup(bag, left_location, right_location, left_encounter, right_encounter, boss)
    ENCOUNTERS_DECK = {}
    for _,j in ipairs(bag.getObjects()) do
        if j.name == "Encounters" then
            ENCOUNTERS_DECK = bag.takeObject({
                guid = j.guid,
            })
            ENCOUNTERS_DECK.randomize()
            ENCOUNTERS_DECK.takeObject({
                index = 1,
                position = left_encounter,
                rotation = Vector(0,180,0),
            })
            ENCOUNTERS_DECK.takeObject({
                index = 1,
                position = right_encounter,
                rotation = Vector(0,180,0),
            })
        end
    end

    LOCATIONS_DECK = {}
    for _,j in ipairs(bag.getObjects()) do
        if j.name == "Locations" then
            LOCATIONS_DECK = bag.takeObject({
                guid = j.guid,
            })
            LOCATIONS_DECK.randomize()
            LOCATIONS_DECK.takeObject({
                index = 1,
                position = left_location,
                rotation = Vector(0,180,0),
            })
            LOCATIONS_DECK.takeObject({
                index = 1,
                position = right_location,
                rotation = Vector(0,180,0),
            })
        end
    end

    for _,j in ipairs(bag.getObjects()) do
        if j.name == "Boss" then
            bag.takeObject({
                guid = j.guid,
                position = boss,
                rotation = Vector(0,180,0),
            })
        end
    end

    iterator = 0
    for _,obj in ipairs(bag.getObjects()) do
        bag.takeObject({
            guid = obj.guid,
            position = Vector(30-(5*iterator), 1, 20)
        })
        iterator = iterator + 1
    end
end

function setMapState(act, state)
   for _, obj in ipairs(getObjects()) do
        if act==1 then
            if ((obj.guid == "79bae8") or (obj.guid == "f0f70e")) then
                map = obj
            end
        end
        if act==2 then
            if ((obj.guid == "ef6f7b") or (obj.guid == "dca00a")) then
                map = obj
            end
        end
        if act==3 then
            if ((obj.guid == "359a6c")) then
                map = obj
            end
        end
   end
   if (map.getStateId()~=state) then
       map.setState(state)
   end
end