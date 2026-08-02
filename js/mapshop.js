/**
 * MapShopPopup
 * Extends BasePopup to handle purchasing new locations.
 */
class MapShopPopup extends BasePopup {
    constructor(config = {}) {
        super({ ...config, title: 'MAP SHOP', width: 350, height: 400 });
        this.player = config.player;
        this.shopItems = [];
        this.buttons = [];
        this.refreshShop();
    }

    refreshShop() {
        this.shopItems = [];
        this.buttons = [];

        let startY = -this.height / 2 + 80;

        for (const [key, loc] of Object.entries(GameData.locations)) {
            // Fix #4: Only show Sewer Market once the tutorial is fully completed (Phase 7)
            if (key === 'sewer_market' && this.player.data.tutorialPhase < 7) continue;

            // Only show maps the player hasn't unlocked yet
            if (!this.player.data.unlockedMaps.includes(key)) {
                this.shopItems.push({ key, ...loc });

                const btn = new ArcadeButton({
                    text: `BUY $${loc.unlockCost}`,
                    themeColor: '#4ade80',
                    glowColor: '#4ade80',
                    width: 120,
                    height: 40
                });

                this.buttons.push({ btn, key, cost: loc.unlockCost, yOffset: startY });
                startY += 80; // Space out the items
            }
        }
    }

    show() {
        this.refreshShop();
        super.show();
    }

    resize(w, h) {
        super.resize(w, h);
        this.buttons.forEach(b => {
            b.btn.setPosition(0, b.yOffset, 120, 40);
        });
    }

    update(dt) {
        super.update(dt);
        if (this.isVisible && this.scale >= 0.9) {
            this.buttons.forEach(b => b.btn.update(dt));
        }
    }

    drawCustomContent(ctx) {
        this.buttons.forEach((b, index) => {
            const item = this.shopItems[index];

            ctx.fillStyle = '#1e1a17';
            ctx.fillRect(-this.width / 2 + 20, b.yOffset - 30, this.width - 40, 60);

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 16px "Courier New", monospace';
            ctx.textAlign = 'left';
            ctx.fillText(item.name, -this.width / 2 + 30, b.yOffset - 5);

            ctx.save();
            ctx.translate(this.width / 2 - 90, b.yOffset);
            b.btn.x = 0;
            b.btn.y = 0;
            b.btn.draw(ctx);
            ctx.restore();
        });

        if (this.shopItems.length === 0) {
            ctx.fillStyle = '#aaaaaa';
            ctx.font = '16px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('ALL MAPS PURCHASED!', 0, 0);
        }
    }

    handleMouseMove(mx, my) {
        super.handleMouseMove(mx, my);
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);
        this.buttons.forEach(b => b.btn.handleMouseMove(local.x - (this.width / 2 - 90), local.y - b.yOffset));
    }

    handleMouseDown(mx, my) {
        super.handleMouseDown(mx, my);
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);
        this.buttons.forEach(b => b.btn.handleMouseDown(local.x - (this.width / 2 - 90), local.y - b.yOffset));
    }

    handleMouseUp(mx, my) {
        super.handleMouseUp(mx, my);
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);

        this.buttons.forEach(b => {
            b.btn.handleMouseUp(local.x - (this.width / 2 - 90), local.y - b.yOffset, () => {
                if (this.player.data.money >= b.cost) {
                    this.player.updateMoney(-b.cost);
                    this.player.unlockMap(b.key);

                    if (this.player.data.tutorialPhase === 1 && b.key === 'garbage_dump') {
                        this.player.setTutorialPhase(2);
                    }

                    this.refreshShop();
                    this.hide(); // Fix #4: Close automatically on purchase
                }
            });
        });
    }
}