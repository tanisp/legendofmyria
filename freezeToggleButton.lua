--Toggle Freeze
function onLoad()
    self.createButton({
      click_function="toggleFreeze",
      function_owner = self,
      tooltip="Toggle Freeze",
      height=1600,
      width=1600,
      })
  end
  
  currentColor = 'White'
  freeze = false
  function toggleFreeze()
    if currentColor == 'Blue' then
        currentColor = 'White'
        freeze = false
    else
        currentColor = 'Blue'
        freeze = true
    end
    self.setColorTint(stringColorToRGB(currentColor))
    Global.call("setFreeze", {freezeStatus=freeze})
  end