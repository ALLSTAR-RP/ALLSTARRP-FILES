local QBCore = exports['qb-core']:GetCoreObject()

------------------------------------------------------------
-- OPEN INVENTORY (ALLSTAR)
------------------------------------------------------------

RegisterNetEvent("allstar-inventory-ui:server:RequestOpen", function()
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return end

    local items = Player.PlayerData.items or {}
    local weight = exports['qb-inventory']:GetTotalWeight(items)
    local maxWeight = Player.PlayerData.maxweight or 120000

    local stickers = Player.PlayerData.metadata.allstar_stickers or {}

    TriggerClientEvent("allstar-inventory-ui:client:OpenInventory", src, items, weight, maxWeight, stickers)
end)

------------------------------------------------------------
-- USE ITEM (BACKEND)
------------------------------------------------------------

RegisterNetEvent("allstar:server:useItem", function(item)
    local src = source
    if not item or not item.name then return end

    TriggerEvent("inventory:server:UseItem", item.name, item.slot)
end)

------------------------------------------------------------
-- DROP ITEM (BACKEND) — FIXED TO USE AddDropItem
------------------------------------------------------------

RegisterNetEvent("allstar:server:dropItem", function(item, amount)
    local src = source
    if not item or not item.name then return end

    amount = tonumber(amount) or 1
    if amount <= 0 then amount = 1 end

    local ped = GetPlayerPed(src)
    local coords = GetEntityCoords(ped)

    -- Send structured item data + coords into your new drop system
    TriggerEvent("inventory:server:AddDropItem", {
        name = item.name,
        amount = amount,
        slot = item.slot,
        info = item.info or {}
    }, coords)
end)

------------------------------------------------------------
-- MOVE ITEM (DRAG & DROP)
-- IMPORTANT: We DO NOT override the backend MoveItem event.
-- We simply call it.
------------------------------------------------------------

RegisterNetEvent("allstar:server:moveItem", function(fromSlot, toSlot)
    local src = source
    TriggerEvent("inventory:server:MoveItem", fromSlot, toSlot)
end)

------------------------------------------------------------
-- VICINITY REQUEST
------------------------------------------------------------

RegisterNetEvent("allstar:server:requestVicinity", function()
    local src = source
    local ped = GetPlayerPed(src)
    local coords = GetEntityCoords(ped)

    local drops = {}

    if exports['qb-inventory'] and exports['qb-inventory'].GetNearbyDrops then
        local nearby = exports['qb-inventory']:GetNearbyDrops(coords, 3.0)

        for _, drop in ipairs(nearby) do
            drops[#drops+1] = {
                label = drop.label,
                amount = drop.amount,
                image = drop.image
            }
        end
    end

    TriggerClientEvent("allstar-inventory-ui:client:UpdateVicinity", src, drops)
end)

------------------------------------------------------------
-- GIVE ITEM (RADIAL)
------------------------------------------------------------

RegisterNetEvent("allstar-inventory-ui:server:RequestGiveTargets", function(item, amount)
    local src = source
    local players = {}

    for _, v in pairs(QBCore.Functions.GetPlayers()) do
        if v ~= src then
            local pedSrc = GetPlayerPed(src)
            local ped    = GetPlayerPed(v)
            local coords = GetEntityCoords(pedSrc)
            local dist   = #(coords - GetEntityCoords(ped))

            if dist < 3.0 then
                players[#players+1] = {
                    id   = v,
                    name = GetPlayerName(v)
                }
            end
        end
    end

    TriggerClientEvent("allstar-inventory-ui:client:OpenGiveRadial", src, players, item, amount)
end)

RegisterNetEvent("allstar-inventory-ui:server:ConfirmGive", function(targetId, item, amount)
    local src    = source
    local Player = QBCore.Functions.GetPlayer(src)
    local Target = QBCore.Functions.GetPlayer(targetId)
    if not Player or not Target then return end

    amount = tonumber(amount) or 1
    if amount <= 0 then amount = 1 end

    if Player.Functions.RemoveItem(item.name, amount, item.slot) then
        Target.Functions.AddItem(item.name, amount, false, item.info)
    end
end)

------------------------------------------------------------
-- UNLOAD AMMO
------------------------------------------------------------

RegisterNetEvent("allstar-inventory-ui:server:UnloadAmmo", function(item)
    local src = source
    TriggerEvent("qb-weapons:server:UnloadWeaponAmmo", src, item)
end)

------------------------------------------------------------
-- SAVE STICKERS (PER-PLAYER METADATA)
------------------------------------------------------------

RegisterNetEvent("allstar-inventory-ui:server:SaveStickers", function(stickers)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return end

    if type(stickers) ~= "table" then
        stickers = {}
    end

    Player.Functions.SetMetaData("allstar_stickers", stickers)
end)

RegisterNetEvent("allstar:server:requestVicinity", function()
    local src = source
    local ped = GetPlayerPed(src)
    local coords = GetEntityCoords(ped)

    local drops = {}

    -- Pull real drops from your drop system
    local allDrops = Drops or {}

    for id, drop in pairs(allDrops) do
        if drop.coords then
            local dist = #(coords - vector3(drop.coords.x, drop.coords.y, drop.coords.z))
            if dist < 3.0 then
                drops[#drops+1] = {
                    id = id,
                    coords = drop.coords,
                    items = drop.items
                }
            end
        end
    end

    TriggerClientEvent("allstar-inventory-ui:client:UpdateVicinity", src, drops)
end)

