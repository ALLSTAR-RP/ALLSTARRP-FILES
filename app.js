// ============================================================
// ALLSTAR RP INVENTORY - app.js (FULL, CLEANED)
// ============================================================

// ----------------------
// DOM CACHE
// ----------------------

const root            = document.getElementById("inventory-root");
const invBgLayer      = document.getElementById("inv-bg-layer");
const itemGrid        = document.getElementById("item-grid");
const itemCard        = document.querySelector(".inv-item-card");
const weightFill      = document.getElementById("weight-fill");
const weightText      = document.getElementById("weight-text");
const amountInput     = document.getElementById("amount-input");
const hotbar          = document.getElementById("hotbar");
const contextMenu     = document.getElementById("context-menu");
const giveRadial      = document.getElementById("give-radial");
const giveRadialOpts  = document.getElementById("give-radial-options");
const stickersLayer   = document.getElementById("stickers-layer");
const stickersPanel   = document.getElementById("stickers-panel");
const stickersClose   = document.getElementById("stickers-close");
const stickerUrlInput = document.getElementById("sticker-url-input");
const stickerAddBtn   = document.getElementById("sticker-add-btn");
const stickersList    = document.getElementById("stickers-list");
const settingsPop     = document.getElementById("settings-popover");
const themeLink       = document.getElementById("theme-link");
const invMain         = document.querySelector(".inv-main");
const invHeader       = document.querySelector(".inv-header");
const invCloseBtn     = document.getElementById("inv-close-btn");
const btnVicinity     = document.getElementById("btn-vicinity");

// ----------------------
// STATE
// ----------------------

let currentItems      = {};
let selectedItem      = null;
let contextTargetItem = null;
let Stickers          = [];
let Settings          = {
    sfx: true,
    bgAnimated: true,
    bgUrl: "",
    themeUrl: "",
    scale: 1.0
};

// ----------------------
// SETTINGS LOAD / SAVE
// ----------------------

function loadSettings() {
    try {
        const raw = localStorage.getItem("allstar_inv_settings");
        if (!raw) return;
        const parsed = JSON.parse(raw);
        Settings = Object.assign(Settings, parsed);
    } catch (e) {
        console.warn("Failed to load settings", e);
    }
}

function saveSettings() {
    try {
        localStorage.setItem("allstar_inv_settings", JSON.stringify(Settings));
    } catch (e) {
        console.warn("Failed to save settings", e);
    }
}

function applySettings() {
    if (invBgLayer) {
        if (Settings.bgAnimated) {
            invBgLayer.classList.add("animated");
        } else {
            invBgLayer.classList.remove("animated");
        }
        if (Settings.bgUrl && Settings.bgUrl.trim() !== "") {
            invBgLayer.style.backgroundImage  = `url("${Settings.bgUrl}")`;
            invBgLayer.style.backgroundSize   = "cover";
            invBgLayer.style.backgroundRepeat = "no-repeat";
        } else {
            invBgLayer.style.backgroundImage = "";
        }
    }

    if (themeLink) {
        if (Settings.themeUrl && Settings.themeUrl.trim() !== "") {
            themeLink.href = Settings.themeUrl;
        } else {
            themeLink.href = "";
        }
    }

    if (invMain) {
        invMain.style.transform = `scale(${Settings.scale})`;
        invMain.style.transformOrigin = "center center";
    }

    const setSfx      = document.getElementById("set-sfx");
    const setBgAnim   = document.getElementById("set-bg-anim");
    const setBgUrl    = document.getElementById("set-bg-url");
    const setThemeUrl = document.getElementById("set-theme-url");
    const setScale    = document.getElementById("set-scale");

    if (setSfx) setSfx.checked = !!Settings.sfx;
    if (setBgAnim) setBgAnim.checked = !!Settings.bgAnimated;
    if (setBgUrl) setBgUrl.value = Settings.bgUrl || "";
    if (setThemeUrl) setThemeUrl.value = Settings.themeUrl || "";
    if (setScale) setScale.value = Settings.scale || 1.0;
}
// ----------------------
// SETTINGS UI BINDINGS
// ----------------------

function bindSettingsUI() {
    const btnSettings   = document.getElementById("btn-settings");
    const btnBgMode     = document.getElementById("btn-bgmode");
    const setSfx        = document.getElementById("set-sfx");
    const setBgAnim     = document.getElementById("set-bg-anim");
    const setBgUrl      = document.getElementById("set-bg-url");
    const setBgApply    = document.getElementById("set-bg-apply");
    const setBgClear    = document.getElementById("set-bg-clear");
    const setThemeUrl   = document.getElementById("set-theme-url");
    const setThemeApply = document.getElementById("set-theme-apply");
    const setThemeClear = document.getElementById("set-theme-clear");
    const setScale      = document.getElementById("set-scale");

    if (btnSettings && settingsPop) {
        btnSettings.addEventListener("click", () => {
            settingsPop.classList.toggle("hidden");
        });
    }

    if (btnBgMode && invBgLayer) {
        btnBgMode.addEventListener("click", () => {
            Settings.bgAnimated = !Settings.bgAnimated;
            saveSettings();
            applySettings();
        });
    }

    if (setSfx) {
        setSfx.addEventListener("change", () => {
            Settings.sfx = !!setSfx.checked;
            saveSettings();
        });
    }

    if (setBgAnim) {
        setBgAnim.addEventListener("change", () => {
            Settings.bgAnimated = !!setBgAnim.checked;
            saveSettings();
            applySettings();
        });
    }

    if (setBgApply && setBgUrl) {
        setBgApply.addEventListener("click", () => {
            Settings.bgUrl = (setBgUrl.value || "").trim();
            saveSettings();
            applySettings();
        });
    }

    if (setBgClear && setBgUrl) {
        setBgClear.addEventListener("click", () => {
            Settings.bgUrl = "";
            setBgUrl.value = "";
            saveSettings();
            applySettings();
        });
    }

    if (setThemeApply && setThemeUrl) {
        setThemeApply.addEventListener("click", () => {
            Settings.themeUrl = (setThemeUrl.value || "").trim();
            saveSettings();
            applySettings();
        });
    }

    if (setThemeClear && setThemeUrl) {
        setThemeClear.addEventListener("click", () => {
            Settings.themeUrl = "";
            setThemeUrl.value = "";
            saveSettings();
            applySettings();
        });
    }

    if (setScale) {
        setScale.addEventListener("input", () => {
            const val = parseFloat(setScale.value);
            if (!isNaN(val)) {
                Settings.scale = val;
                saveSettings();
                applySettings();
            }
        });
    }
}

// ----------------------
// INVENTORY RENDER + DRAG & DROP
// ----------------------

function renderInventory(items) {
    if (!itemGrid) return;

    itemGrid.innerHTML = "";
    currentItems = items || {};

    const slotsCount = 40;

    for (let slot = 1; slot <= slotsCount; slot++) {
        const item = currentItems[slot];

        const div = document.createElement("div");
        div.classList.add("inv-slot");
        div.dataset.slot = slot;

        if (item) {
            div.dataset.item = JSON.stringify(item);

            const quality = item.info && typeof item.info.quality === "number"
                ? item.info.quality
                : null;

            const durabilityHtml = (() => {
                if (quality === null || quality >= 99) return "";
                const clamped = Math.max(0, Math.min(100, quality));
                return `
                    <div class="slot-durability">
                        <div class="slot-durability-fill" style="width:${clamped}%"></div>
                    </div>
                `;
            })();

            div.innerHTML = `
                <div class="slot-icon">
                    <img src="https://cfx-nui-qb-inventory/html/images/${item.image}" alt="">
                </div>
                <div class="slot-amount">${item.amount}</div>
                <div class="slot-label">${item.label}</div>
                <div class="slot-hotkey">${slot <= 6 ? slot : ""}</div>
                ${durabilityHtml}
            `;
        } else {
            div.innerHTML = `
                <div class="slot-icon"></div>
                <div class="slot-amount"></div>
                <div class="slot-label"></div>
                <div class="slot-hotkey">${slot <= 6 ? slot : ""}</div>
            `;
        }

        div.addEventListener("click", () => {
            selectSlot(div);
        });

        div.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            e.stopPropagation();

            const dataItem = div.dataset.item ? JSON.parse(div.dataset.item) : null;
            if (!dataItem) return;

            contextTargetItem = dataItem;
            openContextMenu(dataItem, e.clientX, e.clientY);

        });

        div.draggable = true;

        div.addEventListener("dragstart", (e) => {
            const fromSlot = div.dataset.slot;
            if (!fromSlot) {
                e.preventDefault();
                return;
            }
            e.dataTransfer.setData("text/plain", fromSlot);
            e.dataTransfer.effectAllowed = "move";
        });

        div.addEventListener("dragover", (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
        });

        div.addEventListener("drop", (e) => {
            e.preventDefault();

            const fromSlotStr = e.dataTransfer.getData("text/plain");
            const fromSlot = parseInt(fromSlotStr, 10);
            const toSlot = parseInt(e.currentTarget.dataset.slot, 10);

            console.log("Dragging from", fromSlot, "to", toSlot);

            if (!fromSlot || !toSlot || fromSlot === toSlot) return;

            postNUI("allstar_moveItem", {
                fromSlot: fromSlot,
                toSlot: toSlot
            });
        });

        itemGrid.appendChild(div);
    }
}
// ----------------------
// HOTBAR RENDER
// ----------------------

function renderHotbar(items) {
    if (!hotbar || !items) return;

    const itemArray = Array.isArray(items) ? items : Object.values(items);
    const mapBySlot = {};
    itemArray.forEach((it) => {
        if (it && it.slot) mapBySlot[it.slot] = it;
    });

    const slots = hotbar.querySelectorAll(".hotbar-slot");
    slots.forEach((slotDiv) => {
        const slotIndex = parseInt(slotDiv.dataset.slot);
        const iconImg = slotDiv.querySelector(".hotbar-icon");
        const item = mapBySlot[slotIndex];

        if (item && iconImg) {
            iconImg.src = `https://cfx-nui-qb-inventory/html/images/${item.image}`;
            iconImg.style.opacity = "1";
            slotDiv.classList.add("active");
        } else if (iconImg) {
            iconImg.src = "";
            iconImg.style.opacity = "0.15";
            slotDiv.classList.remove("active");
        }
    });
}

// ----------------------
// SELECT ITEM
// ----------------------

function selectSlot(slotDiv) {
    document.querySelectorAll(".inv-slot").forEach(s => s.classList.remove("selected"));
    slotDiv.classList.add("selected");

    const item = slotDiv.dataset.item ? JSON.parse(slotDiv.dataset.item) : null;
    selectedItem = item;

    if (!item) {
        if (itemCard) itemCard.classList.add("hidden");
        return;
    }

    renderItemCard(item);
}

// ----------------------
// ITEM CARD
// ----------------------

function renderItemCard(item) {
    if (!itemCard) return;

    itemCard.classList.remove("hidden");

    const nameEl = document.getElementById("card-name");
    const iconEl = document.getElementById("card-icon");

    if (nameEl) nameEl.innerText = item.label;
    if (iconEl) {
        iconEl.src = `https://cfx-nui-qb-inventory/html/images/${item.image}`;
        iconEl.alt = item.label || item.name || "";
    }
}

// ----------------------
// WEIGHT BAR
// ----------------------

function updateWeight(weight, maxWeight) {
    if (!weightFill || !weightText) return;

    const pct = maxWeight > 0 ? (weight / maxWeight) * 100 : 0;
    weightFill.style.width = `${pct}%`;
    weightText.innerText = `${(weight / 1000).toFixed(2)} / ${(maxWeight / 1000).toFixed(2)} kg`;
}

// ----------------------
// AMOUNT HELPER
// ----------------------

function getDesiredAmount() {
    if (!amountInput) return 1;
    const val = parseInt(amountInput.value);
    return isNaN(val) || val <= 0 ? 1 : val;
}

// ----------------------
// BUTTON ACTIONS
// ----------------------

const btnUse      = document.getElementById("btn-use");
const btnGive     = document.getElementById("btn-give");
const btnDrop     = document.getElementById("btn-drop");
const btnInfo     = document.getElementById("btn-info");
const btnPreview  = document.getElementById("btn-preview");
const btnStickers = document.getElementById("btn-stickers");

if (btnUse) {
    btnUse.addEventListener("click", () => {
        if (!selectedItem) return;
        const amount = getDesiredAmount();
        postNUI("allstar_useItem", { item: selectedItem, amount });
    });
}

if (btnGive) {
    btnGive.addEventListener("click", () => {
        if (!selectedItem) return;
        const amount = getDesiredAmount();
        postNUI("allstar_requestGiveTargets", { item: selectedItem, amount });
    });
}

if (btnDrop) {
    btnDrop.addEventListener("click", () => {
        if (!selectedItem) return;
        const amount = getDesiredAmount();
        postNUI("allstar_dropItem", { item: selectedItem, amount });
    });
}

if (btnInfo) {
    btnInfo.addEventListener("click", () => {
        if (!selectedItem) return;
        openInfoModal(selectedItem);
    });
}

if (btnPreview) {
    btnPreview.addEventListener("click", () => {
        if (!selectedItem) return;
        openPreviewModal(selectedItem);
    });
}

if (btnStickers) {
    btnStickers.addEventListener("click", () => {
        if (!stickersPanel) return;
        if (stickersPanel.classList.contains("hidden")) {
            buildStickersList();
            stickersPanel.classList.remove("hidden");
        } else {
            stickersPanel.classList.add("hidden");
        }
    });
}

if (btnVicinity) {
    btnVicinity.addEventListener("click", () => {
        postNUI("allstar_toggleVicinity", {});
    });
}

function openPreviewModal(item) {
    if (!item) return;

    const modal = document.getElementById("preview-modal");
    const canvas = document.getElementById("preview-canvas");

    if (!modal || !canvas) {
        console.error("Preview modal or canvas missing");
        return;
    }

    // Show modal
    modal.classList.remove("hidden");

    // Clear previous scene if needed
    if (window.previewRenderer && window.previewScene) {
        window.previewRenderer.dispose();
        window.previewScene = null;
    }

    // Initialize Three.js preview
    initPreview3D(item);
}


// ----------------------
// POST TO LUA
// ----------------------

function postNUI(eventName, data) {
    fetch(`https://${GetParentResourceName()}/${eventName}`, {
        method: "POST",
        body: JSON.stringify(data || {})
    });
}

// ----------------------
// MESSAGE HANDLER
// ----------------------

window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || !data.action) return;

    switch (data.action) {
        case "allstar_open":
            if (root) root.classList.remove("hidden");
            if (data.items) {
                renderInventory(data.items);
                renderHotbar(data.items);
            }
            if (typeof data.weight === "number" && typeof data.maxWeight === "number") {
                updateWeight(data.weight, data.maxWeight);
            }
            Stickers = data.satickers || [];
            renderStickers();
            break;

        case "allstar_close":
            if (root) root.classList.add("hidden");
            break;

        case "refresh_items":
            if (data.items) {
                renderInventory(data.items);
                renderHotbar(data.items);
            }
            if (typeof data.weight === "number" && typeof data.maxWeight === "number") {
                updateWeight(data.weight, data.maxWeight);
            }
            break;
if (event.data.action === "allstar_updateVicinity") { const drops = event.data.drops || {}; console.log("Vicinity items:", drops); if (Object.keys(drops).length > 0) { renderVicinityGrid(drops); } else { console.log("No drops found."); } }
        case "allstar_updateVicinity":
            console.log("Vicinity items:", data.drops);
            // You can render vicinity items here if you add a grid
            break;

        case "allstar_openGiveRadial":
            openGiveRadial(data.players || [], data.item, data.amount);
            break;

        case "allstar_notifyItem":
            showItemNotification(data.changeType, data.item, data.amount);
            break;

        case "toggle_hotbar":
            if (hotbar) {
                hotbar.classList.toggle("hidden");
            }
            break;
    }
});

// ----------------------
// GLOBAL CLOSE (ESC + HEADER BUTTON)
// ----------------------

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        postNUI("allstar_escape", {});
    }
});

if (invCloseBtn) {
    invCloseBtn.addEventListener("click", () => {
        postNUI("allstar_escape", {});
    });
}

function openContextMenu(item, mouseX, mouseY, isOtherInventory = false) {
    const menu = document.getElementById("context-menu");
    if (!menu || !item) return;

    menu.classList.remove("hidden");
    menu.style.display = "block";
    menu.style.left = `${mouseX + 5}px`;
    menu.style.top = `${mouseY}px`;

    menu.dataset.slot = item.slot;
    menu.dataset.inv = isOtherInventory ? "other" : "main";
}



function closeContextMenu() {
    const menu = document.getElementById("context-menu");
    if (menu) {
        menu.classList.add("hidden");
        menu.style.display = "none";
        delete menu.dataset.slot;
        delete menu.dataset.inv;
    }
}

// Optional: Close context menu on outside click
document.addEventListener("click", (e) => {
    const menu = document.getElementById("context-menu");
    if (menu && !menu.contains(e.target)) {
        closeContextMenu();
    }
});

// Optional: Handle context menu actions
document.querySelectorAll("#context-menu .ctx-option").forEach(opt => {
    opt.addEventListener("click", () => {
        const action = opt.dataset.action;
        const slot = document.getElementById("context-menu").dataset.slot;
        const inv = document.getElementById("context-menu").dataset.inv;

        if (action && slot) {
            handleContextAction(action, slot, inv);
        }

        closeContextMenu();
    });
});

function handleContextAction(action, slot, inv) {
    // Replace with your actual logic
    console.log(`Context action: ${action} on slot ${slot} in ${inv} inventory`);
    // Example: postNUI("useItem", { slot: parseInt(slot), inventory: inv });
}

// ----------------------
// INIT
// ----------------------

window.addEventListener("load", () => {
    loadSettings();
    applySettings();
    bindSettingsUI();
    enableInventoryDrag();
});
// ----------------------
// STICKERS
// ----------------------

function renderStickers() {
    if (!stickersLayer) return;
    stickersLayer.innerHTML = "";

    Stickers.forEach(stk => {
        const div = document.createElement("div");
        div.className = "sticker-item";
        div.dataset.id = stk.id;
        div.style.left = stk.x + "%";
        div.style.top  = stk.y + "%";

        div.innerHTML = `<img src="${stk.url}" alt="">`;

        enableStickerDrag(div, stk);
        stickersLayer.appendChild(div);
    });
}

function enableStickerDrag(el, stk) {
    let dragging = false;
    let startX = 0, startY = 0;
    let startLeft = 0, startTop = 0;

    el.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragging = true;
        el.classList.add("dragging");

        const rect = root.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        startLeft = (stk.x / 100) * rect.width;
        startTop  = (stk.y / 100) * rect.height;

        function onMouseMove(ev) {
            if (!dragging) return;
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;

            const newLeftPx = startLeft + dx;
            const newTopPx  = startTop + dy;

            const newX = Math.min(100, Math.max(0, (newLeftPx / rect.width) * 100));
            const newY = Math.min(100, Math.max(0, (newTopPx  / rect.height) * 100));

            stk.x = newX;
            stk.y = newY;

            el.style.left = newX + "%";
            el.style.top  = newY + "%";
        }

        function onMouseUp() {
            if (!dragging) return;
            dragging = false;
            el.classList.remove("dragging");
            document.removeEventListener("mousemove", onMouseMove);
            document.removeEventListener("mouseup", onMouseUp);
            saveStickers();
        }

        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
    });
}

function buildStickersList() {
    if (!stickersList) return;
    stickersList.innerHTML = "";

    Stickers.forEach(stk => {
        const row = document.createElement("div");
        row.className = "sticker-row";
        row.innerHTML = `
            <span>${stk.url}</span>
            <button data-id="${stk.id}">REMOVE</button>
        `;

        const btn = row.querySelector("button");
        btn.addEventListener("click", () => {
            Stickers = Stickers.filter(s => s.id !== stk.id);
            renderStickers();
            buildStickersList();
            saveStickers();
        });

        stickersList.appendChild(row);
    });
}

function saveStickers() {
    postNUI("allstar_saveStickers", { stickers: Stickers });
}

// ----------------------
// ITEM CHANGE TOASTS
// ----------------------

function showItemNotification(changeType, item, amount) {
    const container = document.getElementById("item-toast-container");
    if (!container || !item) return;

    const toast = document.createElement("div");
    toast.className = "item-toast";

    if (changeType === "add") {
        toast.classList.add("item-toast-add");
    } else if (changeType === "remove") {
        toast.classList.add("item-toast-remove");
    }

    const iconUrl = item.image
        ? `https://cfx-nui-qb-inventory/html/images/${item.image}`
        : "";

    toast.innerHTML = `
        <div class="item-toast-icon">
            ${iconUrl ? `<img src="${iconUrl}" alt="">` : ""}
        </div>
        <div class="item-toast-text">
            <div class="item-toast-text-main">
                ${changeType === "add" ? "+ " : changeType === "remove" ? "- " : ""}${amount || 1}x ${item.label || item.name || "Item"}
            </div>
            <div class="item-toast-text-sub">
                Inventory updated
            </div>
        </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        if (toast.parentNode === container) {
            container.removeChild(toast);
        }
    }, 2600);
}

// ----------------------
// INVENTORY DRAGGING (WINDOW MOVE)
// ----------------------

function enableInventoryDrag() {
    if (!invMain || !invHeader) return;

    let isDraggingInv = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    invHeader.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;

        isDraggingInv = true;

        const rect = invMain.getBoundingClientRect();
        dragOffsetX = e.clientX - rect.left;
        dragOffsetY = e.clientY - rect.top;

        invMain.style.position = "absolute";
        invMain.style.left = `${rect.left}px`;
        invMain.style.top = `${rect.top}px`;
        invMain.style.margin = "0";
    });

    window.addEventListener("mousemove", (e) => {
        if (!isDraggingInv) return;
        e.preventDefault();

        const x = e.clientX - dragOffsetX;
        const y = e.clientY - dragOffsetY;

        invMain.style.left = `${x}px`;
        invMain.style.top = `${y}px`;
    });

    window.addEventListener("mouseup", () => {
        if (!isDraggingInv) return;
        isDraggingInv = false;
    });

    window.addEventListener("message", function (event) {
    const data = event.data;

if (data.drops && Object.keys(data.drops).length > 0) {
    console.log("✅ Drops received:", data.drops);
    renderVicinityGrid(data.drops);
} else {
    console.log("No drops found.");
}

});
function renderVicinityGrid(drops) {
    const container = document.getElementById("vicinity-items");
    container.innerHTML = ""; // Clear previous items

    Object.entries(drops).forEach(([dropId, dropData]) => {
        dropData.items.forEach(item => {
            const itemDiv = document.createElement("div");
            itemDiv.classList.add("vicinity-item");

            itemDiv.innerHTML = `
                <img src="images/${item.image}" alt="${item.label}" class="vicinity-item-image" />
                <div class="vicinity-item-info">
                    <span class="vicinity-item-label">${item.label}</span>
                    <span class="vicinity-item-amount">x${item.amount}</span>
                </div>
            `;

            // Optional: Add click or drag/drop logic here
            container.appendChild(itemDiv);
        });
    });
}
document.getElementById("btn-vicinity").addEventListener("click", () => {
    fetch(`https://${GetParentResourceName()}/requestVicinity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
    });
});

}
