class HubScreen {
    constructor(config = {}) {
        this.width = config.width || 800;
        this.height = config.height || 600;

        this.onPrep = config.onPrep || (() => { });
        this.onMarket = config.onMarket || (() => { });

        this.btnPack = new ArcadeButton({ text: 'PACK & TRAVEL', y: 150, themeColor: '#00ffff' });
        this.btnMarket = new ArcadeButton({ text: 'UPGRADES SHOP', y: 250, themeColor: '#ff007f' });
        this.buttons = [this.btnPack, this.btnMarket];

        this.resize(this.width, this.height);
    }

    resize(w, h) {
        this.width = w; this.height = h;
        const cx = w / 2;
        this.btnPack.setPosition(cx, h / 2 + 50, 240, 60);
        this.btnMarket.setPosition(cx, h / 2 + 130, 240, 60);
    }

    reset() {
        this.buttons.forEach(b => { b.scale = 1; b.targetScale = 1; });
    }

    update(dt) {
        this.buttons.forEach(b => b.update(dt));
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);

        ctx.fillStyle = '#1a1a24';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`GOLD: ${PlayerState.gold}`, this.width / 2, this.height / 2 - 140);

        // Show dynamic stats
        ctx.fillStyle = '#00f3ff';
        ctx.font = '18px sans-serif';
        ctx.fillText(`Bag: ${PlayerState.backpack.width}x${PlayerState.backpack.height} | Speed: ${Math.round((1 - PlayerState.speedMultiplier) * 100)}% Boost`, this.width / 2, this.height / 2 - 100);

        ctx.fillStyle = '#aaaaaa';
        ctx.fillRect(this.width / 2 - 40, this.height / 2 - 60, 80, 80);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('RAT IDLE', this.width / 2, this.height / 2 - 20);

        this.buttons.forEach(b => b.draw(ctx));
        ctx.restore();
    }

    handleMouseMove(lx, ly) { this.buttons.forEach(b => b.handleMouseMove(lx, ly)); }
    handleMouseDown(lx, ly) { this.buttons.forEach(b => b.handleMouseDown(lx, ly)); }
    handleMouseUp(lx, ly) {
        this.btnPack.handleMouseUp(lx, ly, () => this.onPrep());
        this.btnMarket.handleMouseUp(lx, ly, () => this.onMarket());
    }
}