class MarketScreen {
    constructor(config = {}) {
        this.width = config.width || 800;
        this.height = config.height || 600;
        this.onClose = config.onClose || (() => { });

        this.upgradeKeys = Object.keys(GameData.upgrades);
        this.upgIndex = 0;

        this.btnClose = new CloseButton({ themeColor: '#ff007f' });
        this.btnNextUpg = new ArcadeButton({ text: 'NEXT UPGRADE', themeColor: '#00f3ff' });
        this.btnBuy = new ArcadeButton({ text: 'BUY', themeColor: '#f9d423' });

        this.resize(this.width, this.height);
    }

    resize(w, h) {
        this.width = w; this.height = h;
        this.btnClose.setPosition(w - 40, 40, 30);
        this.btnNextUpg.setPosition(w / 2, h - 150, 250, 50);
        this.btnBuy.setPosition(w / 2, h - 70, 250, 60);
    }

    reset() { }

    update(dt) {
        this.btnClose.update(dt);
        this.btnNextUpg.update(dt);
        this.btnBuy.update(dt);
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#2a1b3d';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RAT UPGRADES', this.width / 2, 60);

        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.fillText(`YOUR GOLD: ${PlayerState.gold}`, this.width / 2, 100);

        // Display current upgrade selection
        const upgId = this.upgradeKeys[this.upgIndex];
        const upg = GameData.upgrades[upgId];
        const isPurchased = PlayerState.purchasedUpgrades.includes(upgId);

        ctx.fillStyle = '#00f3ff';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`${upg.name}`, this.width / 2, this.height / 2 - 40);

        ctx.fillStyle = '#fff';
        ctx.font = '18px sans-serif';
        ctx.fillText(`${upg.description}`, this.width / 2, this.height / 2);

        if (isPurchased) {
            ctx.fillStyle = '#00ff00';
            ctx.font = 'bold 24px sans-serif';
            ctx.fillText(`ALREADY PURCHASED`, this.width / 2, this.height / 2 + 50);
        } else {
            ctx.fillStyle = PlayerState.gold >= upg.baseCost ? '#f9d423' : '#ff0000';
            ctx.font = 'bold 24px sans-serif';
            ctx.fillText(`COST: ${upg.baseCost}G`, this.width / 2, this.height / 2 + 50);
        }

        this.btnClose.draw(ctx);
        this.btnNextUpg.draw(ctx);
        if (!isPurchased) {
            this.btnBuy.draw(ctx);
        }

        ctx.restore();
    }

    handleMouseMove(lx, ly) {
        this.btnClose.handleMouseMove(lx, ly);
        this.btnNextUpg.handleMouseMove(lx, ly);
        this.btnBuy.handleMouseMove(lx, ly);
    }

    handleMouseDown(lx, ly) {
        this.btnClose.handleMouseDown(lx, ly);
        this.btnNextUpg.handleMouseDown(lx, ly);
        this.btnBuy.handleMouseDown(lx, ly);
    }

    handleMouseUp(lx, ly) {
        this.btnClose.handleMouseUp(lx, ly, () => this.onClose());
        this.btnNextUpg.handleMouseUp(lx, ly, () => {
            this.upgIndex = (this.upgIndex + 1) % this.upgradeKeys.length;
        });

        const upgId = this.upgradeKeys[this.upgIndex];
        const upg = GameData.upgrades[upgId];
        const isPurchased = PlayerState.purchasedUpgrades.includes(upgId);

        if (!isPurchased) {
            this.btnBuy.handleMouseUp(lx, ly, () => {
                if (PlayerState.gold >= upg.baseCost) {
                    PlayerState.gold -= upg.baseCost;
                    PlayerState.purchasedUpgrades.push(upgId);

                    // Apply upgrade logic based on type
                    if (upg.type === 'backpack_width') {
                        PlayerState.backpack.width += upg.statValue;
                    } else if (upg.type === 'backpack_height') {
                        PlayerState.backpack.height += upg.statValue;
                    } else if (upg.type === 'travel_speed') {
                        PlayerState.speedMultiplier *= upg.statValue;
                    } else if (upg.type === 'dice_payout') {
                        PlayerState.dicePayout = upg.statValue;
                    }

                    PlayerState.backpack.capacity = PlayerState.backpack.width * PlayerState.backpack.height;
                }
            });
        }
    }
}