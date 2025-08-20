function onCollisionEnter(info)
    if info.collision_object.getName():find('Encounter Setup') then
      Global.call("setUpEncounter", {info.collision_object, self})
    end
  end