/**
 * UpgradeShopPopup
 * Extends BasePopup to handle purchasing backpack/speed upgrades.
 */
class UpgradeShopPopup extends BasePopup {
    constructor(config = {}) {
        super({ ...config, title: 'UPGRADES', width: 350, height: 400 });
        this.player = config.player;
        this.shopItems = [];
        this.buttons = [];
        this.refreshShop();
    }

    refreshShop() {
        this.shopItems = [];
        this.buttons = [];

        let startY = -this.height / 2 + 80;

        for (const [key, upg] of Object.entries(GameData.upgrades)) {
            if (!this.player.data.unlockedUpgrades.includes(key)) {
                this.shopItems.push({ key, ...upg });

                const btn = new ArcadeButton({
                    text: `BUY $${upg.baseCost}`,
                    themeColor: '#00f3ff',
                    glowColor: '#00f3ff',
                    width: 120,
                    height: 40
                });

                this.buttons.push({ btn, key, cost: upg.baseCost, yOffset: startY });
                startY += 80;
            }
        }
    }

    show() {
        this.refreshShop();
        super.show();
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
            ctx.font = 'bold 14px "Courier New", monospace';
            ctx.textAlign = 'left';
            ctx.fillText(item.name, -this.width / 2 + 30, b.yOffset - 10);

            ctx.fillStyle = '#aaaaaa';
            ctx.font = '10px "Courier New", monospace';
            ctx.fillText(item.description, -this.width / 2 + 30, b.yOffset + 10);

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
            ctx.fillText('FULLY UPGRADED!', 0, 0);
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
                // Verification prompt could be implemented here as another popup overlay
                if (this.player.data.money >= b.cost) {
                    this.player.updateMoney(-b.cost);
                    this.player.unlockUpgrade(b.key);

                    // Tutorial Phase 4 Progression (Trigger Failsafe next)
                    if (this.player.data.tutorialPhase === 4) {
                        this.player.setTutorialPhase(5);
                    }

                    this.refreshShop();
                    this.hide();
                }
            });
        });
    }
}