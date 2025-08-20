function onLoad()
    self.createButton({
      --label="text on button",
      click_function="removeEnemy",
      tooltip="Kill",
      function_owner=self,
      position={0, 0, 0},
      height=1600,
      width=1600,
      --alignment = 3,
      --scale=scale,
      --font_size=100,
      --font_color=#FFFFFF,
      --color={0,0,0,0}
      })
end

function removeEnemy() 
    
    RANK_1_GUID = "b76336"
    RANK_2_GUID = "6952af"
    RANK_3_GUID = "4c35b5"
    RANK_4_GUID = "e5859f"
    RANK_5_GUID = "c108be"
    RANK_6_GUID = "b6288c"
    RANK_7_GUID = "91d265"
    RANK_8_GUID = "7420ee"

    INTENTIONS_ZONE = "8da5c9"

    LEFT_RANK = ""
    THIS_RANK = "b76336"
    RIGHT_RANK = "6952af"

    --local enemyObjects = getEnemyObjects()
    isLarge = false
    returnIntentionCard()
    Wait.time(function() killEnemy() end, 0.25)
    Wait.time(function() moveEverythingUp() end, 0.5)

end

function killEnemy()
    local enemyObjects = getEnemyObjects()
    for _,obj in ipairs(enemyObjects) do
        obj.destruct()
    end
end

function moveEverythingUp()
    local allObjectsToMove = {}

    local rankTwoObjects = getObjectFromGUID(RANK_2_GUID).getObjects()
    for _,obj in ipairs(rankTwoObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end    
    local rankThreeObjects = getObjectFromGUID(RANK_3_GUID).getObjects()
    for _,obj in ipairs(rankThreeObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end
    local rankFourObjects = getObjectFromGUID(RANK_4_GUID).getObjects()
    for _,obj in ipairs(rankFourObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end
    local rankFiveObjects = getObjectFromGUID(RANK_5_GUID).getObjects()
    for _,obj in ipairs(rankFiveObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end
    local rankSixObjects = getObjectFromGUID(RANK_6_GUID).getObjects()
    for _,obj in ipairs(rankSixObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end
    local rankSevenObjects = getObjectFromGUID(RANK_7_GUID).getObjects()
    for _,obj in ipairs(rankSevenObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end
    local rankEightObjects = getObjectFromGUID(RANK_8_GUID).getObjects()
    for _,obj in ipairs(rankEightObjects) do
        local isUnique = true
        for _,obj2 in ipairs(allObjectsToMove) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(allObjectsToMove,obj)
        end
        
    end
    
    if (Global.getVar("moveOnKill")==true) then
        for _,obj in ipairs(allObjectsToMove) do
            offset = -7.2
            if (isLarge) then
                offset = 2*offset
            end
            obj.setPosition(obj.getPosition() + Vector(offset,0,0))
            obj.setRotation({0,180,0})
            
        end
    end
end

function returnIntentionCard()
    local enemyObjects = getEnemyObjects()
    --if not next(enemyObjects) == nil then
        for _,obj in ipairs(enemyObjects) do
            if(obj.hasTag("Intention")) then
                --obj.setPosition(getObjectFromGUID(INTENTIONS_ZONE).getPosition())
                obj.setPosition({-16.42,1.57,-7.84})
                obj.setRotation({0,180,180})
            end
        end
    --end

end

function getEnemyObjects()
    
    local thisZoneEnemy = {} 
    local thisZoneObjects = getObjectFromGUID(THIS_RANK).getObjects()
    for _,obj in ipairs(thisZoneObjects) do
        if(obj.hasTag("Enemy")) then
            table.insert(thisZoneEnemy,obj)
        end
    end
    --local count = 0
    --for _,obj in ipairs(thisZoneObjects) do count = count + 1 end
    --if (count == 0) then do return end end
    
    --if not next(thisZoneEnemy)== nil then 
    
        if(thisZoneEnemy[1].hasTag("EnemyLarge")) then
            isLarge = true
            local rightZoneEnemy =  {} 
            local rightZoneObjects = getObjectFromGUID(RIGHT_RANK).getObjects()

            for _,obj in ipairs(rightZoneObjects) do
                if(obj.hasTag("Enemy")) then table.insert(rightZoneEnemy,obj)
                end
            end
            
            local rightZoneEnemyCount = 0
            for _,obj in ipairs(rightZoneEnemy) do rightZoneEnemyCount = rightZoneEnemyCount + 1 end

            
            --if not next(rightZoneEnemy)== nil then
                if (not rightZoneEnemyCount == 0 and rightZoneEnemy[1].guid == thisZoneEnemy[1].guid) then
                    local largeEnemyObjects = getObjectFromGUID(RIGHT_RANK).getObjects()
                    for _,obj in ipairs(thisZoneObjects) do
                        local isUnique = true
                        for _,obj2 in ipairs(largeEnemyObjects) do
                            if obj2.guid == obj.guid then isUnique = false
                            end
    
                        end
                        if isUnique then 
                            table.insert(largeEnemyObjects,obj)
                        end
                    end
                    return largeEnemyObjects
                end
            --end

        end
        return thisZoneObjects
    --end
    --return thisZoneObjects
end
