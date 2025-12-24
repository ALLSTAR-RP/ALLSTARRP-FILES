------------------------------------------------------------
-- CLOSE INVENTORY
------------------------------------------------------------
RegisterNetEvent("qb-inventory:client:closeinv", function()
    TriggerEvent("allstar-inventory-ui:client:CloseInventory")
end)

------------------------------------------------------------
-- REQUEST VICINITY (CLIENT → SERVER)
------------------------------------------------------------
RegisterNUICallback("requestVicinity", function(_, cb)
    TriggerServerEvent("allstar:server:requestVicinity")
    cb({})
end)

------------------------------------------------------------
-- RECEIVE VICINITY FROM SERVER
------------------------------------------------------------
RegisterNetEvent("allstar-inventory-ui:client:UpdateVicinity", function(drops)
    -- Convert vector3 → table if needed
    for k, v in pairs(drops) do
        if v.coords and type(v.coords) == "vector3" then
            v.coords = { x = v.coords.x, y = v.coords.y, z = v.coords.z }
        end
    end

    SendNUIMessage({
        action = "allstar_updateVicinity",
        drops = drops
    })
end)

------------------------------------------------------------
-- DEBUG COMMAND
------------------------------------------------------------
RegisterCommand("checkclientdrops", function()
    TriggerServerEvent("allstar:server:requestVicinity")
end)
