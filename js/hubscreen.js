/**
 * HubScreen
 * Main gameplay loop screen. Manages Drag-and-Drop inventory, Shops, and Travel.
 * Extends MainScreen.
 */
class HubScreen extends MainScreen {
    constructor(config = {}) {
        super(config);
        this.player = config.playerData;

        // Managers & Popups
        this.mapShopPopup = new MapShopPopup({ player: this.player });
        this.upgradeShopPopup = new UpgradeShopPopup({ player: this.player });
        this.cheeseMinigame = new CheeseMinigamePopup({ player: this.player });
        this.ratPopup = new RatPopup({ player: this.player });
        this.travelManager = new TravelManager({
            player: this.player,
            onComplete: () => this.handleRatReturn()
        });

        // UI Buttons
        this.mapShopBtn = new ArcadeButton({ text: 'MAP SHOP', themeColor: '#e5c158', glowColor: '#e5c158' });
        this.upgradeShopBtn = new ArcadeButton({ text: 'UPGRADES', themeColor: '#00f3ff', glowColor: '#00f3ff' });
        this.sendRatBtn = new ArcadeButton({ text: 'SEND RAT', themeColor: '#ff007f', glowColor: '#ff007f' });

        // Failsafe Button (Replaces drawer when broke)
        this.createCheeseBtn = new ArcadeButton({ text: 'CREATE FAKE CHEESE', themeColor: '#ff007f', glowColor: '#ff007f' });

        // State Machine & Drag Logic
        this.activeLocation = null;
        this.mode = 'IDLE'; // IDLE, BUY, SELL
        this.shopInventory = []; // Items available at selected location

        this.dragState = {
            isDragging: false,
            item: null, // { source: 'drawer'|'shop', index: 0, key: 'fake_cheese', ... }
            x: 0, y: 0
        };

        // Bounding Boxes for Hit Detection
        this.zones = {
            shop: { x: 0, y: 0, w: 0, h: 0 },
            bag: { x: 0, y: 0, w: 0, h: 0 },
            drawer: { x: 0, y: 0, w: 0, h: 0 }
        };

        this.positionElements();
    }

    resize(w, h) {
        super.resize(w, h);
        // Safety check: only position elements if they have been instantiated
        if (this.mapShopBtn) {
            this.positionElements();
            this.mapShopPopup.resize(w, h);
            this.upgradeShopPopup.resize(w, h);
            this.cheeseMinigame.resize(w, h);
            this.ratPopup.resize(w, h);
            this.travelManager.resize(w, h);
        }
    }

    positionElements() {
        const cx = this.bgRect.x + this.bgRect.w / 2;
        const topY = this.bgRect.y + 40 * this.scaleFactor;
        const bottomY = this.bgRect.y + this.bgRect.h - 60 * this.scaleFactor;

        this.mapShopBtn.setPosition(this.bgRect.x + this.bgRect.w - 70, topY, 110, 36, this.scaleFactor);
        this.upgradeShopBtn.setPosition(this.bgRect.x + this.bgRect.w - 190, topY, 110, 36, this.scaleFactor);
        this.sendRatBtn.setPosition(cx, bottomY - 140 * this.scaleFactor, 200, 50, this.scaleFactor);
        this.createCheeseBtn.setPosition(cx, bottomY, 250, 60, this.scaleFactor);

        // Define Interaction Zones
        this.zones.shop = {
            x: this.bgRect.x, y: this.bgRect.y + 100 * this.scaleFactor,
            w: this.bgRect.w, h: 200 * this.scaleFactor
        };
        this.zones.bag = {
            x: cx - 40 * this.scaleFactor, y: bottomY - 240 * this.scaleFactor,
            w: 80 * this.scaleFactor, h: 80 * this.scaleFactor // 1x1 default
        };
        // Expand bag hitbox if upgrade purchased
        if (this.player.data.unlockedUpgrades.includes('bag_col_1')) {
            this.zones.bag.w = 160 * this.scaleFactor;
            this.zones.bag.x = cx - 80 * this.scaleFactor;
        }
        this.zones.drawer = {
            x: this.bgRect.x, y: this.bgRect.y + this.bgRect.h - 100 * this.scaleFactor,
            w: this.bgRect.w, h: 100 * this.scaleFactor
        };
    }

    refreshShop(locationKey) {
        this.activeLocation = locationKey;
        this.shopInventory = [];
        const loc = GameData.locations[locationKey];

        // Multiplier Generation (0.5x to 3.0x based on logic, simplified here to Tutorial Specs)
        let multiplier = 1.0;
        if (this.player.data.tutorialPhase === 3) multiplier = 2.0; // Phase 4 Sell Mission
        if (this.player.data.tutorialPhase >= 6) multiplier = 3.0; // Forced Sell

        loc.possibleItems.forEach(key => {
            const itemDef = GameData.items[key];
            const price = Math.max(1, Math.floor(itemDef.basePrice * multiplier));
            this.shopInventory.push({ key, price });
        });
    }

    handleRatReturn() {
        if (this.mode === 'BUY') {
            const purchasedItem = this.player.data.ratBackpack[0];
            this.ratPopup.showResult({ type: 'buy', itemKey: purchasedItem.key });
            this.player.data.ratBackpack = []; // Empty bag

            // Tutorial progression
            if (this.player.data.tutorialPhase === 2) this.player.setTutorialPhase(3);
        } else if (this.mode === 'SELL') {
            let earnings = 0;
            // Calculate earnings based on current shop multiplier
            const loc = GameData.locations[this.activeLocation];
            let multiplier = (this.player.data.tutorialPhase >= 6) ? 3.0 : 2.0;

            this.player.data.ratBackpack.forEach(item => {
                earnings += Math.floor(GameData.items[item.key].basePrice * multiplier);
            });

            this.ratPopup.showResult({ type: 'sell', moneyAmount: earnings });
            this.player.data.ratBackpack = []; // Items consumed

            if (this.player.data.tutorialPhase === 3) {
                this.player.setTutorialPhase(4); // Trigger Upgrade phase
            }
        }

        this.mode = 'IDLE';
        this.activeLocation = null;
    }

    update(dt) {
        super.update(dt);

        // Update Overlays first
        if (this.mapShopPopup.isVisible) { this.mapShopPopup.update(dt); return; }
        if (this.upgradeShopPopup.isVisible) { this.upgradeShopPopup.update(dt); return; }
        if (this.cheeseMinigame.isVisible) { this.cheeseMinigame.update(dt); return; }
        if (this.ratPopup.isVisible) { this.ratPopup.update(dt); return; }
        if (this.travelManager.isActive) { this.travelManager.update(dt); return; }

        this.mapShopBtn.update(dt);

        if (this.player.data.tutorialPhase === 4) {
            this.upgradeShopPopup.show(); // Force upgrade shop open
        }

        // Failsafe state check
        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5) {
            this.createCheeseBtn.update(dt);
        }

        // Send Rat Logic
        let canSend = false;
        if (this.mode === 'BUY' && this.player.data.ratBackpack.length > 0) canSend = true;
        if (this.mode === 'SELL' && this.player.data.ratBackpack.length > 0 && this.activeLocation) canSend = true;

        if (canSend) this.sendRatBtn.update(dt);
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.fillStyle = '#1e1a17';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.fillStyle = '#2c2520';
        ctx.fillRect(this.bgRect.x, this.bgRect.y, this.bgRect.w, this.bgRect.h);
        ctx.restore();

        // 1. TOP BAR
        ctx.fillStyle = '#111';
        ctx.fillRect(this.bgRect.x, this.bgRect.y, this.bgRect.w, 80 * this.scaleFactor);

        ctx.fillStyle = '#4ade80';
        ctx.font = `bold ${24 * this.scaleFactor}px "Courier New"`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`$${this.player.data.money}`, this.bgRect.x + 20, this.bgRect.y + 40 * this.scaleFactor);

        this.mapShopBtn.draw(ctx);
        if (this.player.data.unlockedUpgrades.length > 0 || this.player.data.tutorialPhase >= 4) {
            this.upgradeShopBtn.draw(ctx);
        }

        // 2. LOCATIONS / SHOP UI
        if (this.activeLocation) {
            // Draw Shop Inventory
            ctx.fillStyle = '#1a1512';
            ctx.fillRect(this.zones.shop.x, this.zones.shop.y, this.zones.shop.w, this.zones.shop.h);
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText(GameData.locations[this.activeLocation].name, this.bgRect.x + this.bgRect.w / 2, this.zones.shop.y + 30);

            // Draw Items available to buy
            if (this.mode !== 'SELL') {
                this.shopInventory.forEach((item, idx) => {
                    if (this.dragState.item && this.dragState.item.source === 'shop' && this.dragState.item.index === idx) return; // Hide if dragging

                    const itemX = this.zones.shop.x + 60 + (idx * 80);
                    const itemY = this.zones.shop.y + 100;

                    ctx.fillStyle = (this.player.data.money >= item.price) ? '#e5c158' : '#555';
                    ctx.fillRect(itemX - 30, itemY - 30, 60, 60);
                    ctx.fillStyle = '#000';
                    ctx.fillText(`$${item.price}`, itemX, itemY + 5);
                });
            }
        } else {
            // Draw Map Location Cards
            this.player.data.unlockedMaps.forEach((mapKey, idx) => {
                const locX = this.bgRect.x + 60 + (idx * 100);
                const locY = this.bgRect.y + 150;
                ctx.fillStyle = '#00f3ff';
                ctx.fillRect(locX - 40, locY - 40, 80, 80);
                ctx.fillStyle = '#000';
                ctx.fillText(GameData.locations[mapKey].name.substring(0, 5), locX, locY);
            });
        }

        // 3. RAT BACKPACK
        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.zones.bag.x, this.zones.bag.y, this.zones.bag.w, this.zones.bag.h);

        // Draw items in bag
        this.player.data.ratBackpack.forEach((item, idx) => {
            if (this.dragState.item && this.dragState.item.source === 'bag' && this.dragState.item.index === idx) return;
            const itemX = this.zones.bag.x + 10 + (idx * 80);
            const itemY = this.zones.bag.y + 10;
            ctx.fillStyle = '#e5c158';
            ctx.fillRect(itemX, itemY, 60, 60);
        });

        // 4. ACTION ZONE
        let canSend = (this.mode === 'BUY' && this.player.data.ratBackpack.length > 0) ||
            (this.mode === 'SELL' && this.player.data.ratBackpack.length > 0 && this.activeLocation);
        if (canSend) this.sendRatBtn.draw(ctx);

        // 5. PLAYER DRAWER (Or Failsafe Button)
        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5) {
            this.createCheeseBtn.draw(ctx);
        } else {
            ctx.fillStyle = '#111';
            ctx.fillRect(this.zones.drawer.x, this.zones.drawer.y, this.zones.drawer.w, this.zones.drawer.h);

            this.player.data.inventory.forEach((itemKey, idx) => {
                if (this.dragState.item && this.dragState.item.source === 'drawer' && this.dragState.item.index === idx) return;
                const itemX = this.zones.drawer.x + 50 + (idx * 80);
                const itemY = this.zones.drawer.y + 50;
                ctx.fillStyle = '#e5c158';
                ctx.fillRect(itemX - 30, itemY - 30, 60, 60);
            });
        }

        // 6. DRAW DRAGGED ITEM
        if (this.dragState.isDragging && this.dragState.item) {
            ctx.fillStyle = '#ffffff'; // Highlight white while dragging
            ctx.fillRect(this.dragState.x - 30, this.dragState.y - 30, 60, 60);
        }

        // 7. OVERLAYS
        this.travelManager.draw(ctx, 0, 0);
        this.mapShopPopup.draw(ctx, 0, 0);
        this.upgradeShopPopup.draw(ctx, 0, 0);
        this.cheeseMinigame.draw(ctx, 0, 0);
        this.ratPopup.draw(ctx, 0, 0);
    }

    _isPointInRect(x, y, rect) {
        return (x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h);
    }

    handleMouseMove(mx, my) {
        if (this.mapShopPopup.isVisible) { this.mapShopPopup.handleMouseMove(mx, my); return; }
        if (this.upgradeShopPopup.isVisible) { this.upgradeShopPopup.handleMouseMove(mx, my); return; }
        if (this.cheeseMinigame.isVisible) { this.cheeseMinigame.handleMouseMove(mx, my); return; }
        if (this.ratPopup.isVisible) { this.ratPopup.handleMouseMove(mx, my); return; }
        if (this.travelManager.isActive) { this.travelManager.handleMouseMove(mx, my); return; }

        this.mapShopBtn.handleMouseMove(mx, my);
        this.upgradeShopBtn.handleMouseMove(mx, my);
        this.sendRatBtn.handleMouseMove(mx, my);

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5) this.createCheeseBtn.handleMouseMove(mx, my);

        if (this.dragState.isDragging) {
            this.dragState.x = mx;
            this.dragState.y = my;
        }
    }

    handleMouseDown(mx, my) {
        if (this.mapShopPopup.isVisible) { this.mapShopPopup.handleMouseDown(mx, my); return; }
        if (this.upgradeShopPopup.isVisible) { this.upgradeShopPopup.handleMouseDown(mx, my); return; }
        if (this.cheeseMinigame.isVisible) { this.cheeseMinigame.handleMouseDown(mx, my); return; }
        if (this.ratPopup.isVisible) { this.ratPopup.handleMouseDown(mx, my); return; }
        if (this.travelManager.isActive) { this.travelManager.handleMouseDown(mx, my); return; }

        this.mapShopBtn.handleMouseDown(mx, my);
        this.upgradeShopBtn.handleMouseDown(mx, my);
        this.sendRatBtn.handleMouseDown(mx, my);

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5) this.createCheeseBtn.handleMouseDown(mx, my);

        // Map Selection Collision
        if (!this.activeLocation && this._isPointInRect(mx, my, this.zones.shop)) {
            this.player.data.unlockedMaps.forEach((mapKey, idx) => {
                const locX = this.bgRect.x + 60 + (idx * 100);
                const locY = this.bgRect.y + 150;
                if (mx > locX - 40 && mx < locX + 40 && my > locY - 40 && my < locY + 40) {
                    if (this.player.data.ratBackpack.length === 0) {
                        this.mode = 'BUY';
                        this.refreshShop(mapKey);
                    } else if (this.mode === 'SELL') {
                        this.activeLocation = mapKey; // Target location for sell
                    }
                }
            });
        }

        // Drag Detection: Drawer (Sell Mode initialization)
        if (this._isPointInRect(mx, my, this.zones.drawer)) {
            this.player.data.inventory.forEach((itemKey, idx) => {
                const itemX = this.zones.drawer.x + 50 + (idx * 80);
                const itemY = this.zones.drawer.y + 50;
                if (mx > itemX - 30 && mx < itemX + 30 && my > itemY - 30 && my < itemY + 30) {
                    this.dragState = { isDragging: true, item: { source: 'drawer', index: idx, key: itemKey }, x: mx, y: my };
                    this.mode = 'SELL';
                }
            });
        }

        // Drag Detection: Shop (Buy Mode)
        if (this.activeLocation && this.mode === 'BUY' && this._isPointInRect(mx, my, this.zones.shop)) {
            this.shopInventory.forEach((item, idx) => {
                const itemX = this.zones.shop.x + 60 + (idx * 80);
                const itemY = this.zones.shop.y + 100;
                if (mx > itemX - 30 && mx < itemX + 30 && my > itemY - 30 && my < itemY + 30) {
                    if (this.player.data.money >= item.price) {
                        this.dragState = { isDragging: true, item: { source: 'shop', index: idx, key: item.key, price: item.price }, x: mx, y: my };
                    }
                }
            });
        }

        // Drag Detection: Bag (Removing item)
        if (this._isPointInRect(mx, my, this.zones.bag)) {
            this.player.data.ratBackpack.forEach((item, idx) => {
                const itemX = this.zones.bag.x + 40 + (idx * 80); // Adjusted for center
                const itemY = this.zones.bag.y + 40;
                if (mx > itemX - 30 && mx < itemX + 30 && my > itemY - 30 && my < itemY + 30) {
                    this.dragState = { isDragging: true, item: { source: 'bag', originalSource: item.originalSource, index: idx, key: item.key, price: item.price }, x: mx, y: my };
                }
            });
        }
    }

    handleMouseUp(mx, my) {
        if (this.mapShopPopup.isVisible) { this.mapShopPopup.handleMouseUp(mx, my); return; }
        if (this.upgradeShopPopup.isVisible) { this.upgradeShopPopup.handleMouseUp(mx, my); return; }
        if (this.cheeseMinigame.isVisible) { this.cheeseMinigame.handleMouseUp(mx, my); return; }
        if (this.ratPopup.isVisible) { this.ratPopup.handleMouseUp(mx, my); return; }
        if (this.travelManager.isActive) { this.travelManager.handleMouseUp(mx, my); return; }

        this.mapShopBtn.handleMouseUp(mx, my, () => this.mapShopPopup.show());
        this.upgradeShopBtn.handleMouseUp(mx, my, () => this.upgradeShopPopup.show());

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5) {
            this.createCheeseBtn.handleMouseUp(mx, my, () => this.cheeseMinigame.show());
        }

        let canSend = (this.mode === 'BUY' && this.player.data.ratBackpack.length > 0) ||
            (this.mode === 'SELL' && this.player.data.ratBackpack.length > 0 && this.activeLocation);

        if (canSend) {
            this.sendRatBtn.handleMouseUp(mx, my, () => {
                const time = GameData.locations[this.activeLocation || this.player.data.unlockedMaps[0]].travelTime;
                this.travelManager.startTrip(time);
            });
        }

        // Handle Drag Drop Math
        if (this.dragState.isDragging && this.dragState.item) {
            const item = this.dragState.item;
            const droppedInBag = this._isPointInRect(mx, my, this.zones.bag);
            const droppedInDrawer = this._isPointInRect(mx, my, this.zones.drawer);
            const droppedInShop = this._isPointInRect(mx, my, this.zones.shop);

            // Max Capacity Calculation
            const maxCapacity = this.player.data.unlockedUpgrades.includes('bag_col_1') ? 2 : 1;

            if (item.source === 'shop' && droppedInBag) {
                if (this.player.data.ratBackpack.length < maxCapacity) {
                    this.player.updateMoney(-item.price);
                    this.player.data.ratBackpack.push({ key: item.key, price: item.price, originalSource: 'shop' });
                    this.shopInventory.splice(item.index, 1);
                }
            } else if (item.source === 'drawer' && droppedInBag) {
                if (this.player.data.ratBackpack.length < maxCapacity) {
                    this.player.removeItemFromInventory(item.index);
                    this.player.data.ratBackpack.push({ key: item.key, originalSource: 'drawer' });
                }
            } else if (item.source === 'bag') {
                if (item.originalSource === 'shop' && droppedInShop) {
                    // Refund to shop
                    this.player.updateMoney(item.price);
                    this.player.data.ratBackpack.splice(item.index, 1);
                    this.shopInventory.push({ key: item.key, price: item.price });
                } else if (item.originalSource === 'drawer' && droppedInDrawer) {
                    // Return to player inventory
                    this.player.data.ratBackpack.splice(item.index, 1);
                    this.player.addItemToInventory(item.key);
                }
                // If the bag is now empty, reset state
                if (this.player.data.ratBackpack.length === 0) {
                    this.mode = 'IDLE';
                    this.activeLocation = null;
                }
            }
        }

        this.dragState = { isDragging: false, item: null, x: 0, y: 0 };
    }
}