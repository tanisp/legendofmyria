X_SCALE= 0.75
CONFIG = {
    MIN_VALUE = 0,
    MAX_VALUE = 999,
    FONT_COLOR = {100,100,100,100},
    FONT_SIZE = 200,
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
    if CONFIG.NUMBER_TYPED then
        self.max_typed_number = CONFIG.MAX_VALUE
    end

    if self.hasTag("EnemySmall") then
        X_SCALE = 1.5
    end

    self.createButton({
        label=tostring(CONFIG.VALUE),
        click_function="add_subtract",
        function_owner=self,
        position={0, 0.5,-1.3},
        height=205,
        scale = {X_SCALE, 1, 1},
        width=395,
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
    new_value = math.min(math.max(number, CONFIG.MIN_VALUE), CONFIG.MAX_VALUE)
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