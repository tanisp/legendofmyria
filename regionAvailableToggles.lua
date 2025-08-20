--Toggle Region Availability
function onLoad()
    createButtons()
end

function createButtons()
    self.createButton({
        click_function = "toggleBG",
        function_owner = self,
        label          = "The Battlegrounds",
        font_color     = stringColorToRGB('Red'),
        tooltip        = "Toggle BG On/Off",
        position       = {0, 0, -11},
        rotation       = {0, 0, 0},
        width          = 4500,
        height         = 700,
        font_size      = 500,
        color          = "Grey"
    })
    self.createButton({
        click_function = "toggleMA",
        function_owner = self,
        label          = "The Manor",
        font_color     = stringColorToRGB('Red'),
        tooltip        = "Toggle MA On/Off",
        position       = {0, 0, -9},
        rotation       = {0, 0, 0},
        width          = 4500,
        height         = 700,
        font_size      = 500,
        color          = "Grey"
    })
    self.createButton({
        click_function = "toggleUW",
        function_owner = self,
        label          = "The Underworld",
        font_color     = stringColorToRGB('Red'),
        tooltip        = "Toggle UW On/Off",
        position       = {0, 0, -7},
        rotation       = {0, 0, 0},
        width          = 4500,
        height         = 700,
        font_size      = 500,
        color          = "Grey"
    })
    self.createButton({
        click_function = "toggleCR",
        function_owner = self,
        label          = "The Crater",
        font_color     = stringColorToRGB('Red'),
        tooltip        = "Toggle CR On/Off",
        position       = {0, 0, -5},
        rotation       = {0, 0, 0},
        width          = 4500,
        height         = 700,
        font_size      = 500,
        color          = "Grey"
    })
end

red = {255,0,0}
white = {255,255,255}

function toggleBG()
    bgAvailable = Global.getVar('bgAvailable')
    toggleRegion('bgAvailable', bgAvailable, 0)
end
function toggleMA()
    maAvailable = Global.getVar('maAvailable')
    toggleRegion('maAvailable', maAvailable, 1)
end
function toggleUW()
    uwAvailable = Global.getVar('uwAvailable')
    toggleRegion('uwAvailable', uwAvailable, 2)
end
function toggleCR()
    crAvailable = Global.getVar('crAvailable')
    toggleRegion('crAvailable', crAvailable, 3)
end

function toggleRegion(currentRegion, currentAvailability, regionIndex)
    if currentAvailability == true then
        self.editButton({index=regionIndex, font_color=white})
        Global.setVar(currentRegion, false)
    else
        self.editButton({index=regionIndex, font_color=red})
        Global.setVar(currentRegion, true)
    end
end