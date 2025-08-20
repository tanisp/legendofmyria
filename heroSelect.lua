function cleanArea(params)
    local pos = params[1].getPosition()
    local selfObject = params[2]
    selfObject.setPosition({pos.x - 5, pos.y + 1, pos.z + 12})
    local bagPos = {pos.x + 0.62, pos.y + 1, pos.z - 33}
    
    local name = selfObject.getName()
    local hittedBag = false
 
    local hitlist = Physics.cast({
       origin = bagPos,
       direction = {0, 1, 0},
       type = 2,
       size = {3, 3, 3},
       max_distance = 0,
       debug = false
    }) -- returns {{Vector point, Vector normal, float distance, Object hit_object}, ...}
 
    
 
 
    selfObject.setPosition(bagPos)
    selfObject.setRotation({0, 180, 0})
 
    Wait.frames(function() checkInside({name, pos, selfObject}) end, 5)
 
    params[1].destruct()
 end
 
 function checkInside(params)
    
    local bag = params[3]
    local posMat = params[2]
    local bagContent = {}
    for i, j in pairs(bag.getObjects()) do
       local name = j.name
       if name:find('Player Mat') then
          bagContent.playerMat = {
             guid = j.guid,
             pos = posMat,
             lock = true,
             hide = true,
             PM = true
          }
       end
       if name == "Character Mat" then
          bagContent.charMat = {
             guid = j.guid,
             pos = {posMat.x + 2.2, posMat.y + 1, posMat.z - 0.3}
          }
       end
       
       if name == params[1] then
 
          bagContent.figure = {
             guid = j.guid,
             pos = {posMat.x, posMat.y + 1, posMat.z + 6}
          }
       end
       if name == "Starter Deck" then
          bagContent.startAbi = {
             guid = j.guid,
             pos = {posMat.x+8, posMat.y + 1, posMat.z+0.8 },
             flip = true
             
          }
       end
       if name == "Upgrades 1"  then
          bagContent.advAbi1 = {
             guid = j.guid,
             pos = {posMat.x - 7, posMat.y + 2, posMat.z - 32.4}
          }
       end
       if name == "Upgrades 2"  then
        bagContent.advAbi2 = {
           guid = j.guid,
           pos = {posMat.x - 3.2, posMat.y + 2, posMat.z - 32.4}
        }
        end
        if name == "Energy Deck"  then
            bagContent.energy = {
               guid = j.guid,
               pos = {posMat.x + 8.5, posMat.y + 1, posMat.z - 4.2},
               flip = true
            }
            end
       
       if name == "Character Sheet" then
          bagContent.charSheet = {
             guid = j.guid,
             pos = {posMat.x + 6.31, posMat.y + 1, posMat.z - 34.23}
          }
       end
       if name == "Attack Modifiers" then
          bagContent.attMod = {
             guid = j.guid,
             pos = {posMat.x + - 7, posMat.y + 2, posMat.z - 31.5}
          }
       end
       
    end
 
   
    local amDeck = nil
    for u, v in pairs(bagContent) do
       local content = bag.takeObject({
          position = v.pos,
          smooth = false,
          guid = v.guid,
       })
       if v.PM then content.setRotation({0, 180, 0}) end
       if v.flip then content.setRotation({0, 180, 0})
        broadcastToAll('flip') end
    --    if u == "figure" then content.setRotation({0, 0, 0}) end
       if not bag.getDescription():find("Repacked") then
          
          
          if v.draw then
             local player = ""
             Wait.frames(function() content.deal(25, 'Purple') end, 5)
          end
       else
          if u == "attMod" then
             amDeck = {content, v.pos}
          end
       end
       if v.lock then content.lock() end
    end