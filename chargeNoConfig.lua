MIN_VALUE = 0
MAX_VALUE = 10
FONT_COLOR = {100,100,100,100}
FONT_SIZE = 300
COLOR_HEX = "#000000"
TOOLTIP_SHOW = true
VALUE = 0
NUMBER_TYPED = true

function onload()

    self.max_typed_number = MAX_VALUE
    self.createButton({
        label=tostring(VALUE),
        click_function="add_subtract",
        function_owner=self,
        position={0, 0.1,0},
        tooltip="Charge",
        height=300,
        width=300,
        scale = {3.5,0,3.5},
        font_size=FONT_SIZE,
        font_color=FONT_COLOR,
        color={0,0,0,0}
    })
end

function onNumberTyped(player_color, number_typed)
    updateNumber(number_typed)
end

function add_subtract(_obj, _color, alt_click)
    mod = alt_click and -1 or 1
    updateNumber(VALUE + mod)
end

function updateNumber(number)
    new_value = math.min(math.max(number, MIN_VALUE), MAX_VALUE)
    if VALUE ~= new_value then
        VALUE = new_value
        updateVal()
    end
end

function updateVal()
    self.editButton({
        index = 0,
        label = tostring(VALUE)
        })
end
