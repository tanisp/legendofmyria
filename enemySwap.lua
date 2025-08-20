--SWAP 1/2

function onLoad()
    self.createButton({
      --label="text on button",
      click_function="swapRanks",
      tooltip="Swap",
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

RANK_1_GUID = "b76336"
RANK_2_GUID = "6952af"
RANK_3_GUID = "4c35b5"

function swapRanks()

    local leftZoneEnemy = {} 
    local leftZoneObjects = getObjectFromGUID(RANK_1_GUID).getObjects()
    for _,obj in ipairs(leftZoneObjects) do
        if(obj.hasTag("Enemy")) then
            table.insert(leftZoneEnemy,obj)
        end
    end


    local rightZoneEnemy =  {} 
    local rightZoneObjects = getObjectFromGUID(RANK_2_GUID).getObjects()

    for _,obj in ipairs(rightZoneObjects) do
        if(obj.hasTag("Enemy")) then table.insert(rightZoneEnemy,obj)
        end
    end

    local right2ZonesObjects = getObjectFromGUID(RANK_3_GUID).getObjects()
    for _,obj in ipairs(rightZoneObjects) do
        local isUnique = true
        for _,obj2 in ipairs(right2ZonesObjects) do
            if obj2.guid == obj.guid then isUnique = false
            end

        end
        if isUnique then 
            table.insert(right2ZonesObjects,obj)
        end
    end

    --case 0: swap with empty space
    local leftCount = 0
    for _,object in ipairs(leftZoneEnemy) do leftCount = leftCount + 1 end
    local rightCount = 0
    for _,object in ipairs(rightZoneEnemy) do rightCount = rightCount + 1 end
    
    if (leftCount == 0 and rightCount == 0) then
        do return end
    end
    
    -- case 0.a. left empty
    if (leftCount==0) then
        --if small
        if(rightZoneEnemy[1].hasTag("EnemySmall")) then
            for _,object in ipairs(rightZoneObjects) do
                object.setPosition(object.getPosition() + Vector(-7.20,0,0))
            end
        end
        --if large
        if(rightZoneEnemy[1].hasTag("EnemyLarge")) then
            for _,object in ipairs(right2ZonesObjects) do
                object.setPosition(object.getPosition() + Vector(-7.20,0,0))
            end
        end
        do return end
    end
    --case 0.b. right empty
    if (rightCount==0) then
        
        --if small
        if(leftZoneEnemy[1].hasTag("EnemySmall")) then
            for _,object in ipairs(leftZoneObjects) do
                object.setPosition(object.getPosition() + Vector(7.20,0,0))
                
            end
            do return end
        end
        --if large
        if(leftZoneEnemy[1].hasTag("EnemyLarge")) then
            
            for _,object in ipairs(left2ZonesObjects) do
                object.setPosition(object.getPosition() + Vector(7.20,0,0))
            end
        end
        do return end
    end

    --case 1: 2 smalls
    if (leftZoneEnemy[1].hasTag("EnemySmall") and rightZoneEnemy[1].hasTag("EnemySmall")) then
        for _,object in ipairs(leftZoneObjects) do
            object.setPosition(object.getPosition() + Vector(7.20,0,0))
            --object.setRotation({0,180,0})
        end
        for _,object in ipairs(rightZoneObjects) do
            object.setPosition(object.getPosition() + Vector(-7.20,0,0))
            --object.setRotation({0,180,0})
        end
    end


    --case 2: 1 small 1 large
    if (leftZoneEnemy[1].hasTag("EnemySmall") and rightZoneEnemy[1].hasTag("EnemyLarge")) then
        for _,object in ipairs(leftZoneObjects) do
            object.setPosition(object.getPosition() + Vector(14.40,0,0))
            --object.setRotation({0,180,0})
        end
        for _,object in ipairs(right2ZonesObjects) do
            object.setPosition(object.getPosition() + Vector(-7.20,0,0))
            --object.setRotation({0,180,0})
        end
    end


end