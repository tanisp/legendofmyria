function onCollisionEnter(info)
    if info.collision_object.getName():find('Map Setup') then
      Global.call("setUpHexMap", {info.collision_object, self, cardLetter="F"})
    end
end