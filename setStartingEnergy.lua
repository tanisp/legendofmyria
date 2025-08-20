MIN_VALUE = 0
MAX_VALUE = 9
VALUE = 1
COLOR = ""

--Set starting energy
function onLoad()
  self.max_typed_number = MAX_VALUE
  self.createButton({
    label=tostring(VALUE),
    click_function="add_subtract",
    function_owner = self,
    tooltip="Set starting energy",
    position={0, 0.1,0},
    height=300,
    width=300,
    scale = {3.5,0,3.5},
    font_size=300,
    font_color={1,0,0,100},
    color={0,0,0,0}
    })
end

function onNumberTyped(player_color, number_typed)
    updateNumber(number_typed)
    COLOR = player_color
end

function add_subtract(_obj, _color, alt_click)
    mod = alt_click and -1 or 1
    COLOR = _color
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
    Global.call("setStartingEnergy", {newStartingEnergy=VALUE, playerColor=COLOR})
end
