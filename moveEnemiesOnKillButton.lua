--Toggle Enemies moving on Death
function onLoad()
    self.createButton({
      click_function="toggleEnemyMovementOnKill",
      function_owner = self,
      tooltip="Toggle Enemy movement on Kill On/Off",
      height=1600,
      width=1600,
      })
  end
  
  currentColor = 'White'
  move = true
  function toggleEnemyMovementOnKill()
    if currentColor == 'Red' then
        currentColor = 'White'
        move = true
    else
        currentColor = 'Red'
        move = false
    end
    self.setColorTint(stringColorToRGB(currentColor))
    Global.call("setMoveOnKill", {moveOnKill=move})
  end