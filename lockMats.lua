function onLoad()
    self.createButton({
      --label="text on button",
      click_function="lockMats",
      tooltip="Lock",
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

function lockMats() 
    
    RANK_1_GUID = "b76336"
    RANK_2_GUID = "6952af"
    RANK_3_GUID = "4c35b5"
    RANK_4_GUID = "e5859f"
    RANK_5_GUID = "c108be"
    RANK_6_GUID = "b6288c"
    RANK_7_GUID = "91d265"
    RANK_8_GUID = "7420ee"

    enemies = getObjectsWithTag("Enemy")
    for _,obj in ipairs(enemies) do
        obj.setLock(true)
    end

    heroes = getObjectsWithTag("Hero")
    for _,obj in ipairs(heroes) do
        obj.setLock(true)
    end

end