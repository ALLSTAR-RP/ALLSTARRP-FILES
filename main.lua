--==============================================================
-- qb-inventory / client / main.lua
-- Backend-only, ALLSTAR-compatible, no UI, no TAB, no /inventory
-- Keeps: weapons, drops, stashes, trunks, gloveboxes, robbing, ItemBox
--==============================================================

local QBCore = exports['qb-core']:GetCoreObject()

local PlayerData = {}
local Drops = {}
local DropsNear = {}
local CurrentDrop = nil
local CurrentVehicle = nil
local CurrentGlovebox = nil
local CurrentStash = nil
local currentWeapon = nil

--==============================================================
-- UTIL
--==============================================================

local function LoadAnimDict(dict)
    if HasAnimDictLoaded(dict) then return end
    RequestAnimDict(dict)
    while not HasAnimDictLoaded(dict) do
        Wait(10)
    end
end

local function IsBackEngine(vehModel)
    return BackEngineVehicles and BackEngineVehicles[vehModel] or false
end

--==============================================================
-- DROPS (BACKEND + WORLD OBJECTS)
--==============================================================

local function RemoveNearbyDrop(index)
    if not DropsNear[index] then return end

    local dropObj = DropsNear[index].object
    if DoesEntityExist(dropObj) then
        DeleteEntity(dropObj)
    end

    DropsNear[index] = nil

    if Drops[index] then
        Drops[index].object = nil
        Drops[index].isDropShowing = nil
    end
end

local function RemoveAllNearbyDrops()
    for k in pairs(DropsNear) do
        RemoveNearbyDrop(k)
    end
end

local function CreateItemDrop(index)
    if not DropsNear[index] then return end

    local coords = DropsNear[index].coords
    local dropObj = CreateObject(Config.ItemDropObject, coords.x, coords.y, coords.z, false, false, false)

    DropsNear[index].object = dropObj
    DropsNear[index].isDropShowing = true

    PlaceObjectOnGroundProperly(dropObj)
    FreezeEntityPosition(dropObj, true)

    if Config.UseTarget then
        exports['qb-target']:AddTargetEntity(dropObj, {
            options = {
                {
                    icon = 'fa-solid fa-bag-shopping',
                    label = "Open Bag",
                    action = function()
                        TriggerServerEvent("inventory:server:OpenInventory", "drop", index)
                    end,
                }
            },
            distance = 2.5,
        })
    end
end

--==============================================================
-- CORE EVENTS
--==============================================================

RegisterNetEvent('QBCore:Client:OnPlayerLoaded', function()
    LocalPlayer.state:set("inv_busy", false, true)
    PlayerData = QBCore.Functions.GetPlayerData()

    QBCore.Functions.TriggerCallback("inventory:server:GetCurrentDrops", function(theDrops)
        Drops = theDrops or {}
    end)
end)

RegisterNetEvent('QBCore:Client:OnPlayerUnload', function()
    LocalPlayer.state:set("inv_busy", true, true)
    PlayerData = {}
    RemoveAllNearbyDrops()
end)

RegisterNetEvent('QBCore:Client:UpdateObject', function()
    QBCore = exports['qb-core']:GetCoreObject()
end)

RegisterNetEvent('QBCore:Player:SetPlayerData', function(val)
    PlayerData = val
end)

AddEventHandler('onResourceStop', function(name)
    if name ~= GetCurrentResourceName() then return end
    if Config.UseItemDrop then RemoveAllNearbyDrops() end
end)

--==============================================================
-- ITEMBOX (ONLY UI WE KEEP)
--==============================================================

RegisterNetEvent('inventory:client:ItemBox', function(itemData, type, amount)
    amount = amount or 1
    SendNUIMessage({
        action = "itemBox",
        item = itemData,
        type = type,
        itemAmount = amount
    })
end)

--==============================================================
-- ROBBING COMPAT (NO UI)
--==============================================================

RegisterNetEvent('inventory:server:RobPlayer', function(TargetId)
    -- intentionally empty for compatibility
end)

--==============================================================
-- DROPS SYNC
--==============================================================

RegisterNetEvent('inventory:client:AddDropItem', function(dropId, player, coords)
    local ped = GetPlayerPed(GetPlayerFromServerId(player))
    local forward = GetEntityForwardVector(ped)
    local x, y, z = table.unpack(coords + forward * 0.5)

    Drops[dropId] = {
        id = dropId,
        coords = { x = x, y = y, z = z - 0.3 },
    }
end)

RegisterNetEvent('inventory:client:RemoveDropItem', function(dropId)
    Drops[dropId] = nil

    if Config.UseItemDrop then
        RemoveNearbyDrop(dropId)
    else
        DropsNear[dropId] = nil
    end
end)

RegisterNetEvent('inventory:client:DropItemAnim', function()
    local ped = PlayerPedId()
    LoadAnimDict("pickup_object")
    TaskPlayAnim(ped, "pickup_object", "pickup_low", 8.0, -8.0, -1, 1, 0, false, false, false)
    Wait(2000)
    ClearPedTasks(ped)
end)
--==============================================================
-- SNOWBALLS
--==============================================================

RegisterNetEvent('inventory:client:PickupSnowballs', function()
    local ped = PlayerPedId()
    LoadAnimDict('anim@mp_snowball')

    TaskPlayAnim(ped, 'anim@mp_snowball', 'pickup_snowball', 3.0, 3.0, -1, 0, 1, 0, 0, 0)

    QBCore.Functions.Progressbar("pickupsnowball", "Collecting snowballs..", 1500, false, true, {
        disableMovement = true,
        disableCarMovement = true,
        disableMouse = false,
        disableCombat = true,
    }, {}, {}, {}, function()
        ClearPedTasks(ped)
        TriggerServerEvent('inventory:server:snowball', 'add')
        TriggerEvent('inventory:client:ItemBox', QBCore.Shared.Items["snowball"], "add")
    end, function()
        ClearPedTasks(ped)
        QBCore.Functions.Notify("Canceled", "error")
    end)
end)

RegisterNetEvent('inventory:client:UseSnowball', function(amount)
    local ped = PlayerPedId()
    GiveWeaponToPed(ped, `weapon_snowball`, amount, false, false)
    SetPedAmmo(ped, `weapon_snowball`, amount)
    SetCurrentPedWeapon(ped, `weapon_snowball`, true)
end)

--==============================================================
-- WEAPON USE / HOLSTER / ATTACHMENTS (qb-weapons compatible)
--==============================================================

RegisterNetEvent('inventory:client:UseWeapon', function(weaponData, shootbool)
    local ped = PlayerPedId()
    local weaponName = tostring(weaponData.name)
    local weaponHash = joaat(weaponData.name)
    local _, currentHash = GetCurrentPedWeapon(ped)

    if currentWeapon == weaponName and currentHash ~= `WEAPON_UNARMED` then
        TriggerEvent('qb-weapons:client:DrawWeapon', nil)
        SetCurrentPedWeapon(ped, `WEAPON_UNARMED`, true)
        RemoveAllPedWeapons(ped, true)
        TriggerEvent('qb-weapons:client:SetCurrentWeapon', nil, shootbool)
        currentWeapon = nil
        return
    end

    if weaponName == "weapon_stickybomb"
    or weaponName == "weapon_pipebomb"
    or weaponName == "weapon_smokegrenade"
    or weaponName == "weapon_flare"
    or weaponName == "weapon_proxmine"
    or weaponName == "weapon_ball"
    or weaponName == "weapon_molotov"
    or weaponName == "weapon_grenade"
    or weaponName == "weapon_bzgas" then
        TriggerEvent('qb-weapons:client:DrawWeapon', weaponName)
        GiveWeaponToPed(ped, weaponHash, 1, false, false)
        SetPedAmmo(ped, weaponHash, 1)
        SetCurrentPedWeapon(ped, weaponHash, true)
        TriggerEvent('qb-weapons:client:SetCurrentWeapon', weaponData, shootbool)
        currentWeapon = weaponName
        return
    end

    if weaponName == "weapon_snowball" then
        TriggerEvent('qb-weapons:client:DrawWeapon', weaponName)
        GiveWeaponToPed(ped, weaponHash, 10, false, false)
        SetPedAmmo(ped, weaponHash, 10)
        SetCurrentPedWeapon(ped, weaponHash, true)
        TriggerServerEvent('inventory:server:snowball', 'remove')
        TriggerEvent('qb-weapons:client:SetCurrentWeapon', weaponData, shootbool)
        currentWeapon = weaponName
        return
    end

    TriggerEvent('qb-weapons:client:DrawWeapon', weaponName)
    TriggerEvent('qb-weapons:client:SetCurrentWeapon', weaponData, shootbool)

    local ammo = tonumber(weaponData.info and weaponData.info.ammo) or 0
    if weaponName == "weapon_fireextinguisher" then
        ammo = 4000
    end

    GiveWeaponToPed(ped, weaponHash, ammo, false, false)
    SetPedAmmo(ped, weaponHash, ammo)
    SetCurrentPedWeapon(ped, weaponHash, true)

    if weaponData.info and weaponData.info.attachments then
        for _, attachment in pairs(weaponData.info.attachments) do
            if attachment.component then
                GiveWeaponComponentToPed(ped, weaponHash, joaat(attachment.component))
            end
        end
    end

    if weaponData.info and weaponData.info.tint then
        SetPedWeaponTintIndex(ped, weaponHash, weaponData.info.tint)
    end

    currentWeapon = weaponName
end)

RegisterNetEvent('inventory:client:CheckWeapon', function(weaponName)
    if not currentWeapon or currentWeapon ~= weaponName:lower() then return end

    local ped = PlayerPedId()
    TriggerEvent('qb-weapons:ResetHolster')
    SetCurrentPedWeapon(ped, `WEAPON_UNARMED`, true)
    RemoveAllPedWeapons(ped, true)
    currentWeapon = nil
end)

--==============================================================
-- VEHICLE / TRUNK / GLOVEBOX HELPERS
--==============================================================

local function OpenTrunk()
    local vehicle = QBCore.Functions.GetClosestVehicle()
    if vehicle == 0 then return end

    LoadAnimDict("amb@prop_human_bum_bin@idle_b")
    TaskPlayAnim(PlayerPedId(), "amb@prop_human_bum_bin@idle_b", "idle_d", 4.0, 4.0, -1, 50, 0, false, false, false)

    if IsBackEngine(GetEntityModel(vehicle)) then
        SetVehicleDoorOpen(vehicle, 4, false, false)
    else
        SetVehicleDoorOpen(vehicle, 5, false, false)
    end
end

local function CloseTrunk()
    local vehicle = QBCore.Functions.GetClosestVehicle()
    if vehicle == 0 then return end

    LoadAnimDict("amb@prop_human_bum_bin@idle_b")
    TaskPlayAnim(PlayerPedId(), "amb@prop_human_bum_bin@idle_b", "exit", 4.0, 4.0, -1, 50, 0, false, false, false)

    if IsBackEngine(GetEntityModel(vehicle)) then
        SetVehicleDoorShut(vehicle, 4, false)
    else
        SetVehicleDoorShut(vehicle, 5, false)
    end
end

--==============================================================
-- EXPORTS FOR ALLSTAR COMPATIBILITY
--==============================================================

exports('HasItem', function(itemName)
    local Player = QBCore.Functions.GetPlayerData()
    for _, item in pairs(Player.items or {}) do
        if item.name == itemName then
            return true
        end
    end
    return false
end)

exports('GetNearbyDrops', function()
    local copy = {}
    for k, v in pairs(Drops) do
        copy[k] = v
    end
    return copy
end)

RegisterNetEvent("inventory:client:UpdateVicinity", function(drops)
    SendNUIMessage({
        action = "allstar_updateVicinity",
        drops = drops
    })
end)