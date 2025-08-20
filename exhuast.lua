function onLoad()
    self.createButton({
      --label="text on button",
      click_function="exhuast",
      tooltip="Exhuast",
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

function exhuast() 
    
    RANK_1_GUID = "4eaa2b"
    RANK_2_GUID = "822917"
    RANK_3_GUID = "6bb2ac"
    RANK_4_GUID = "13f627"

    hero = getObjectFromGUID(RANK_1_GUID).getObjects()

    for _,obj in pairs(hero) do
        if obj.hasTag("Hero") then
            objPos = obj.getPosition()+ Vector(0,0.2,0)
            obj.setRotation({0,180,180})
            obj.setPosition(objPos)
        end
    end
end
