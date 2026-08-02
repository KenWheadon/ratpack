/**
 * HubScreen
 * Main gameplay loop screen. Manages Drag-and-Drop inventory, Shops, and Travel.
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
        this.createCheeseBtn = new ArcadeButton({ text: 'CREATE CHEESE', themeColor: '#ff007f', glowColor: '#ff007f' });

        // State Machine
        this.activeLocation = null;
        this.mode = 'IDLE';
        this.shopInventory = [];
        this.dragState = { isDragging: false, item: null, x: 0, y: 0 };
        this.zones = { maps: {}, shop: {}, bag: {}, drawer: {} };

        if (this.bgRect.w > 0) this.positionElements();
    }

    resize(w, h) {
        super.resize(w, h);
        if (this.mapShopBtn) {
            this.positionElements();
            this.mapShopPopup.resize(w, h);
            this.upgradeShopPopup.resize(w, h);
            this.cheeseMinigame.resize(w, h);
            this.ratPopup.resize(w, h);
            this.travelManager.resize(w, h, this.bgRect); // Fix #6: Pass bounds
        }
    }

    positionElements() {
        const cx = this.bgRect.x + this.bgRect.w / 2;
        const topY = this.bgRect.y + 40 * this.scaleFactor;
        const bottomY = this.bgRect.y + this.bgRect.h - 60 * this.scaleFactor;

        this.mapShopBtn.setPosition(this.bgRect.x + this.bgRect.w - 70, topY, 110, 36, this.scaleFactor);
        this.upgradeShopBtn.setPosition(this.bgRect.x + this.bgRect.w - 190, topY, 110, 36, this.scaleFactor);
        this.sendRatBtn.setPosition(cx, bottomY - 180 * this.scaleFactor, 200, 50, this.scaleFactor);
        this.createCheeseBtn.setPosition(cx, bottomY - 30 * this.scaleFactor, 250, 60, this.scaleFactor);

        // Fix #3: Explicitly define Map Locations Zone 
        this.zones.maps = { x: this.bgRect.x, y: this.bgRect.y + 80 * this.scaleFactor, w: this.bgRect.w, h: 140 * this.scaleFactor };
        this.zones.shop = { x: this.bgRect.x, y: this.zones.maps.y + this.zones.maps.h, w: this.bgRect.w, h: 180 * this.scaleFactor };
        this.zones.drawer = { x: this.bgRect.x, y: this.bgRect.y + this.bgRect.h - 130 * this.scaleFactor, w: this.bgRect.w, h: 130 * this.scaleFactor };

        // Bag Zone
        this.zones.bag = { x: cx - 40 * this.scaleFactor, y: bottomY - 300 * this.scaleFactor, w: 80 * this.scaleFactor, h: 80 * this.scaleFactor };
        if (this.player.data.unlockedUpgrades.includes('bag_col_1')) {
            this.zones.bag.w = 160 * this.scaleFactor;
            this.zones.bag.x = cx - 80 * this.scaleFactor;
        }
    }

    // Fix #7: Dynamic multiplier retrieval
    getMultiplier() {
        if (this.player.data.tutorialPhase >= 6) return 3.0;
        if (this.player.data.tutorialPhase >= 3) return 2.0;
        return 1.0;
    }

    refreshShop(locationKey) {
        this.activeLocation = locationKey;
        this.shopInventory = [];
        const loc = GameData.locations[locationKey];

        loc.possibleItems.forEach(key => {
            const itemDef = GameData.items[key];
            const price = Math.max(1, Math.floor(itemDef.basePrice * this.getMultiplier()));
            this.shopInventory.push({ key, price });
        });
    }

    handleRatReturn() {
        if (this.mode === 'BUY') {
            const purchasedItem = this.player.data.ratBackpack[0];
            this.ratPopup.showResult({ type: 'buy', itemKey: purchasedItem.key });
            this.player.data.ratBackpack = [];
            if (this.player.data.tutorialPhase === 2) this.player.setTutorialPhase(3);
        } else if (this.mode === 'SELL') {
            let earnings = 0;
            this.player.data.ratBackpack.forEach(item => {
                earnings += Math.floor(GameData.items[item.key].basePrice * this.getMultiplier());
            });
            this.ratPopup.showResult({ type: 'sell', moneyAmount: earnings });
            this.player.data.ratBackpack = [];
            if (this.player.data.tutorialPhase === 3) this.player.setTutorialPhase(4);
        }
        this.mode = 'IDLE';
        this.activeLocation = null;
    }

    update(dt) {
        super.update(dt);
        if (this.mapShopPopup.isVisible) { this.mapShopPopup.update(dt); return; }
        if (this.upgradeShopPopup.isVisible) { this.upgradeShopPopup.update(dt); return; }
        if (this.cheeseMinigame.isVisible) { this.cheeseMinigame.update(dt); return; }
        if (this.ratPopup.isVisible) { this.ratPopup.update(dt); return; }
        if (this.travelManager.isActive) { this.travelManager.update(dt); return; }

        this.mapShopBtn.update(dt);
        this.upgradeShopBtn.update(dt); // Fix #9: Always update physics so it renders cleanly when drawn

        if (this.player.data.tutorialPhase === 4 && !this.upgradeShopPopup.isVisible && this.player.data.unlockedUpgrades.length === 0) {
            this.upgradeShopPopup.show();
        }

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        // Fix #10: Check if rat is traveling
        const showFailsafe = isBroke && this.player.data.tutorialPhase === 5 && !this.travelManager.isActive;
        if (showFailsafe) {
            this.createCheeseBtn.update(dt);
        }

        let canSend = (this.mode === 'BUY' && this.player.data.ratBackpack.length > 0) ||
            (this.mode === 'SELL' && this.player.data.ratBackpack.length > 0 && this.activeLocation);
        if (canSend) this.sendRatBtn.update(dt);
    }

    // Helper for AssetManager & Texts (Fix #2 & #5)
    drawItem(ctx, key, x, y, extraText = '', textColor = '#ffffff') {
        const itemDef = GameData.items[key];
        const assetKey = itemDef.image.replace('.webp', '');
        const img = typeof AssetManager !== 'undefined' ? AssetManager.get(assetKey) : null;

        ctx.save();
        if (img) {
            ctx.drawImage(img, x - 30, y - 30, 60, 60);
        } else {
            ctx.fillStyle = '#e5c158';
            ctx.fillRect(x - 30, y - 30, 60, 60);
        }

        ctx.fillStyle = '#aaaaaa';
        ctx.font = '11px "Courier New"';
        ctx.textAlign = 'center';
        ctx.fillText(itemDef.name.substring(0, 10), x, y + 42); // Fix #5: Name below item

        if (extraText) {
            ctx.fillStyle = textColor;
            ctx.font = 'bold 16px "Courier New"';
            ctx.fillText(extraText, x, y + 10);
        }
        ctx.restore();
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.fillStyle = '#1e1a17';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.fillStyle = '#2c2520';
        ctx.fillRect(this.bgRect.x, this.bgRect.y, this.bgRect.w, this.bgRect.h);
        ctx.restore();

        // TOP BAR
        ctx.fillStyle = '#111';
        ctx.fillRect(this.bgRect.x, this.bgRect.y, this.bgRect.w, 80 * this.scaleFactor);

        ctx.fillStyle = '#4ade80';
        ctx.font = `bold ${24 * this.scaleFactor}px "Courier New"`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`$${this.player.data.money}`, this.bgRect.x + 20, this.bgRect.y + 40 * this.scaleFactor);

        this.mapShopBtn.draw(ctx);

        // Fix #9: Show upgrade button once money > 2 (Phase 4 implies $2 earned in previous loop)
        if (this.player.data.unlockedUpgrades.length > 0 || this.player.data.tutorialPhase >= 4) {
            this.upgradeShopBtn.draw(ctx);
        }

        // Fix #3: MAP LOCATIONS ZONE
        ctx.fillStyle = '#1f1814';
        ctx.fillRect(this.zones.maps.x, this.zones.maps.y, this.zones.maps.w, this.zones.maps.h);

        // Draw Map Location Cards
        this.player.data.unlockedMaps.forEach((mapKey, idx) => {
            const locX = this.zones.maps.x + 70 + (idx * 110);
            const locY = this.zones.maps.y + 60;

            const isSelected = this.activeLocation === mapKey;
            ctx.fillStyle = isSelected ? '#ff007f' : '#2a2a35';
            ctx.fillRect(locX - 45, locY - 45, 90, 90);

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(GameData.locations[mapKey].name.substring(0, 8), locX, locY - 5);

            // Fix #7: Show Multiplier
            ctx.fillStyle = '#4ade80';
            ctx.fillText(`${this.getMultiplier()}x`, locX, locY + 15);
        });

        // SHOP UI
        if (this.activeLocation && this.mode !== 'SELL') {
            this.shopInventory.forEach((item, idx) => {
                if (this.dragState.item && this.dragState.item.source === 'shop' && this.dragState.item.index === idx) return;
                const itemX = this.zones.shop.x + 70 + (idx * 90);
                const itemY = this.zones.shop.y + 70;
                this.drawItem(ctx, item.key, itemX, itemY, `$${item.price}`, (this.player.data.money >= item.price) ? '#4ade80' : '#ff4444');
            });
        } else if (this.activeLocation && this.mode === 'SELL') {
            ctx.fillStyle = '#aaaaaa';
            ctx.font = '16px "Courier New"';
            ctx.textAlign = 'center';
            ctx.fillText('TARGET LOCATION SET', this.bgRect.x + this.bgRect.w / 2, this.zones.shop.y + 70);
        }

        // Fix #1: Draw transparent rat behind bag
        ctx.save();
        ctx.globalAlpha = 0.35;
        const ratImg = typeof AssetManager !== 'undefined' ? AssetManager.get('rat-idle') : null;
        if (ratImg) {
            ctx.drawImage(ratImg, this.zones.bag.x + this.zones.bag.w / 2 - 70, this.zones.bag.y + this.zones.bag.h / 2 - 70, 140, 140);
        }
        ctx.restore();

        // RAT BACKPACK
        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.zones.bag.x, this.zones.bag.y, this.zones.bag.w, this.zones.bag.h);

        this.player.data.ratBackpack.forEach((item, idx) => {
            if (this.dragState.item && this.dragState.item.source === 'bag' && this.dragState.item.index === idx) return;
            const itemX = this.zones.bag.x + 40 + (idx * 80);
            const itemY = this.zones.bag.y + 40;

            // Fix #8: Show sell value over item if in SELL mode and location selected
            let sellText = '';
            if (this.mode === 'SELL' && this.activeLocation) {
                const val = Math.floor(GameData.items[item.key].basePrice * this.getMultiplier());
                sellText = `+$${val}`;
            }
            this.drawItem(ctx, item.key, itemX, itemY, sellText, '#4ade80');
        });

        // ACTION ZONE
        let canSend = (this.mode === 'BUY' && this.player.data.ratBackpack.length > 0) ||
            (this.mode === 'SELL' && this.player.data.ratBackpack.length > 0 && this.activeLocation);
        if (canSend) this.sendRatBtn.draw(ctx);

        // PLAYER DRAWER
        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        const showFailsafe = isBroke && this.player.data.tutorialPhase === 5 && !this.travelManager.isActive; // Fix #10

        if (showFailsafe) {
            this.createCheeseBtn.draw(ctx);
        } else {
            ctx.fillStyle = '#111';
            ctx.fillRect(this.zones.drawer.x, this.zones.drawer.y, this.zones.drawer.w, this.zones.drawer.h);

            this.player.data.inventory.forEach((itemKey, idx) => {
                if (this.dragState.item && this.dragState.item.source === 'drawer' && this.dragState.item.index === idx) return;
                // Fix #5: Fit gracefully on screen
                const itemX = this.zones.drawer.x + 60 + (idx * 85);
                const itemY = this.zones.drawer.y + 50;
                this.drawItem(ctx, itemKey, itemX, itemY);
            });
        }

        // DRAW DRAGGED ITEM
        if (this.dragState.isDragging && this.dragState.item) {
            this.drawItem(ctx, this.dragState.item.key, this.dragState.x, this.dragState.y);
        }

        // OVERLAYS
        this.travelManager.draw(ctx);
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
        if (this.player.data.unlockedUpgrades.length > 0 || this.player.data.tutorialPhase >= 4) {
            this.upgradeShopBtn.handleMouseMove(mx, my);
        }
        this.sendRatBtn.handleMouseMove(mx, my);

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5 && !this.travelManager.isActive) this.createCheeseBtn.handleMouseMove(mx, my);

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
        if (this.player.data.unlockedUpgrades.length > 0 || this.player.data.tutorialPhase >= 4) {
            this.upgradeShopBtn.handleMouseDown(mx, my);
        }
        this.sendRatBtn.handleMouseDown(mx, my);

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5 && !this.travelManager.isActive) this.createCheeseBtn.handleMouseDown(mx, my);

        if (!this.activeLocation && this._isPointInRect(mx, my, this.zones.maps)) {
            this.player.data.unlockedMaps.forEach((mapKey, idx) => {
                const locX = this.zones.maps.x + 70 + (idx * 110);
                const locY = this.zones.maps.y + 60;
                if (mx > locX - 45 && mx < locX + 45 && my > locY - 45 && my < locY + 45) {
                    if (this.player.data.ratBackpack.length === 0) {
                        this.mode = 'BUY';
                        this.refreshShop(mapKey);
                    } else if (this.mode === 'SELL') {
                        this.activeLocation = mapKey;
                    }
                }
            });
        }

        if (this._isPointInRect(mx, my, this.zones.drawer)) {
            this.player.data.inventory.forEach((itemKey, idx) => {
                const itemX = this.zones.drawer.x + 60 + (idx * 85);
                const itemY = this.zones.drawer.y + 50;
                if (mx > itemX - 30 && mx < itemX + 30 && my > itemY - 30 && my < itemY + 30) {
                    this.dragState = { isDragging: true, item: { source: 'drawer', index: idx, key: itemKey }, x: mx, y: my };
                    this.mode = 'SELL';
                }
            });
        }

        if (this.activeLocation && this.mode === 'BUY' && this._isPointInRect(mx, my, this.zones.shop)) {
            this.shopInventory.forEach((item, idx) => {
                const itemX = this.zones.shop.x + 70 + (idx * 90);
                const itemY = this.zones.shop.y + 70;
                if (mx > itemX - 30 && mx < itemX + 30 && my > itemY - 30 && my < itemY + 30) {
                    if (this.player.data.money >= item.price) {
                        this.dragState = { isDragging: true, item: { source: 'shop', index: idx, key: item.key, price: item.price }, x: mx, y: my };
                    }
                }
            });
        }

        if (this._isPointInRect(mx, my, this.zones.bag)) {
            this.player.data.ratBackpack.forEach((item, idx) => {
                const itemX = this.zones.bag.x + 40 + (idx * 80);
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
        if (this.player.data.unlockedUpgrades.length > 0 || this.player.data.tutorialPhase >= 4) {
            this.upgradeShopBtn.handleMouseUp(mx, my, () => this.upgradeShopPopup.show());
        }

        const isBroke = (this.player.data.money === 0 && this.player.data.inventory.length === 0 && this.player.data.ratBackpack.length === 0);
        if (isBroke && this.player.data.tutorialPhase === 5 && !this.travelManager.isActive) {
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

        if (this.dragState.isDragging && this.dragState.item) {
            const item = this.dragState.item;
            const droppedInBag = this._isPointInRect(mx, my, this.zones.bag);
            const droppedInDrawer = this._isPointInRect(mx, my, this.zones.drawer);
            const droppedInShop = this._isPointInRect(mx, my, this.zones.shop);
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
                    this.player.updateMoney(item.price);
                    this.player.data.ratBackpack.splice(item.index, 1);
                    this.shopInventory.push({ key: item.key, price: item.price });
                } else if (item.originalSource === 'drawer' && droppedInDrawer) {
                    this.player.data.ratBackpack.splice(item.index, 1);
                    this.player.addItemToInventory(item.key);
                }
                if (this.player.data.ratBackpack.length === 0) {
                    this.mode = 'IDLE';
                    this.activeLocation = null;
                }
            }
        }

        this.dragState = { isDragging: false, item: null, x: 0, y: 0 };
    }
}