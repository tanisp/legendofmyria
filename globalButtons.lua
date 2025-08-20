function onLoad()
    createButtons()
end

function createButtons()
    self.createButton({
        click_function="globalCleanup",
        tooltip="Cleanup All Players",
        height=300,
        width=300,
        position={0, 0, -3},
    })
    self.createButton({
        click_function="globalReset",
        tooltip="Reset All Players",
        height=300,
        width=300,
        position={0, 0, -5},
    })
    self.createButton({
        click_function="globalTurnStart",
        tooltip="Turn Start All Players",
        height=300,
        width=300,
        position={0, 0, -7},
    })
end