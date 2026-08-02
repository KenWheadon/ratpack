class PrepScreen {
    constructor(config = {}) {
        this.width = config.width || 800;
        this.height = config.height || 600;
        this.onSendRat = config.onSendRat || (() => { });
        this.onCancel = config.onCancel || (() => { });

        this.locationKeys = Object.keys(GameData.locations);
        this.locIndex = 0;

        this.btnNextLoc = new ArcadeButton({ text: 'NEXT CITY', themeColor: '#f9d423' });
        this.btnSend = new ArcadeButton({ text: 'SEND RAT!', themeColor: '#39ff14' });
        this.btnClose = new CloseButton({ themeColor: '#ff007f' });

        this.resize(this.width, this.height);
    }

    resize(w, h) {
        this.width = w; this.height = h;
        this.btnNextLoc.setPosition(w / 2, h - 150, 200, 50);
        this.btnSend.setPosition(w / 2, h - 80, 200, 50);
        this.btnClose.setPosition(w - 40, 40, 30);
    }

    reset() { }

    update(dt) {
        this.btnNextLoc.update(dt);
        this.btnSend.update(dt);
        this.btnClose.update(dt);
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#222233';
        ctx.fillRect(0, 0, this.width, this.height);

        // Draw Backpack Grid
        const cellSize = 60;
        const gridW = PlayerState.backpack.width * cellSize;
        const gridH = PlayerState.backpack.height * cellSize;
        const startX = (this.width - gridW) / 2;
        const startY = 120;

        ctx.strokeStyle = '#555';
        ctx.lineWidth = 2;
        for (let i = 0; i < PlayerState.backpack.width; i++) {
            for (let j = 0; j < PlayerState.backpack.height; j++) {
                ctx.strokeRect(startX + i * cellSize, startY + j * cellSize, cellSize, cellSize);
            }
        }

        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '24px sans-serif';
        ctx.fillText('PACK YOUR BAGS', this.width / 2, 60);

        // Location Info
        const locId = this.locationKeys[this.locIndex];
        const loc = GameData.locations[locId];
        const calculatedTime = Math.ceil(loc.travelTime * PlayerState.speedMultiplier);

        ctx.fillStyle = '#00f3ff';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`DESTINATION: ${loc.name}`, this.width / 2, this.height - 250);

        ctx.fillStyle = '#fff';
        ctx.font = '18px sans-serif';
        ctx.fillText(`Travel Time: ${calculatedTime}s | ${loc.description}`, this.width / 2, this.height - 210);

        this.btnNextLoc.draw(ctx);
        this.btnSend.draw(ctx);
        this.btnClose.draw(ctx);
        ctx.restore();
    }

    handleMouseMove(lx, ly) {
        this.btnNextLoc.handleMouseMove(lx, ly);
        this.btnSend.handleMouseMove(lx, ly);
        this.btnClose.handleMouseMove(lx, ly);
    }
    handleMouseDown(lx, ly) {
        this.btnNextLoc.handleMouseDown(lx, ly);
        this.btnSend.handleMouseDown(lx, ly);
        this.btnClose.handleMouseDown(lx, ly);
    }
    handleMouseUp(lx, ly) {
        this.btnClose.handleMouseUp(lx, ly, () => this.onCancel());
        this.btnNextLoc.handleMouseUp(lx, ly, () => {
            this.locIndex = (this.locIndex + 1) % this.locationKeys.length;
        });
        this.btnSend.handleMouseUp(lx, ly, () => {
            const locId = this.locationKeys[this.locIndex];
            const loc = GameData.locations[locId];
            PlayerState.currentTrip.destinationId = locId;
            PlayerState.currentTrip.totalTime = loc.travelTime * PlayerState.speedMultiplier;
            PlayerState.currentTrip.timeLeft = PlayerState.currentTrip.totalTime;
            this.onSendRat();
        });
    }
}