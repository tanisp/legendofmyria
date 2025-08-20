MIN_VALUE = 0
MAX_VALUE = 10
CONFIG = {
    FONT_COLOR = {100,100,100,100},
    FONT_SIZE = 300,
    COLOR_HEX = "#000000",
    TOOLTIP_SHOW = true,
    VALUE = 0,
    NUMBER_TYPED = true,
}

function onload(saved_data)
    if saved_data ~= "" then
        local loaded_data = JSON.decode(saved_data)
        CONFIG = loaded_data
    end
    self.max_typed_number = MAX_VALUE
    self.createButton({
        label=tostring(CONFIG.VALUE),
        click_function="add_subtract",
        function_owner=self,
        position={0, 0.1,0},
        tooltip="Charge",
        height=250,
        width=250,
        scale = {1.5,0,1.5},
        font_size=CONFIG.FONT_SIZE,
        font_color=CONFIG.FONT_COLOR,
        color={0,0,0,0}
    })
end

function onNumberTyped(player_color, number_typed)
    updateNumber(number_typed)
    updateSave()
end

function add_subtract(_obj, _color, alt_click)
    mod = alt_click and -1 or 1
    updateNumber(CONFIG.VALUE + mod)
    updateSave()
end

function updateNumber(number)
    new_value = math.min(math.max(number, MIN_VALUE), MAX_VALUE)
    if CONFIG.VALUE ~= new_value then
        CONFIG.VALUE = new_value
        updateVal()
    end
end

function updateVal()
    self.editButton({
        index = 0,
        label = tostring(CONFIG.VALUE)
        })
end

function updateSave()
    saved_data = JSON.encode(CONFIG)
    self.script_state = saved_data
end

function setToZero()
    updateNumber(0)
    updateSave()
end