--Toggle Difficulty
function onLoad()
    self.createButton({
      click_function="toggle",
      function_owner = self,
      tooltip="Toggle D3 On/Off",
      height=1600,
      width=1600,
      })
  end
  
  currentColor = 'White'
  currentDifficultyLevel = 0
  function toggle(obj, player_clicker_color)
    if currentColor == 'Red' then
        currentColor = 'White'
        currentDifficultyLevel = 0
    else
        currentColor = 'Red'
        currentDifficultyLevel = 3
    end
    self.setColorTint(stringColorToRGB(currentColor))
    Global.call("setDifficulty", {newDifficultyLevel=currentDifficultyLevel, color=player_clicker_color})
  end