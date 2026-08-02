class TravelScreen {
    constructor(config = {}) {
        this.width = config.width || 800;
        this.height = config.height || 600;
        this.onArrive = config.onArrive || (() => { });

        this.guess = 'EVEN';

        this.btnEven = new ArcadeButton({ text: 'EVEN', themeColor: '#00f3ff' });
        this.btnOdd = new ArcadeButton({ text: 'ODD', themeColor: '#ff0055' });
        this.btnRoll = new ArcadeButton({ text: 'ROLL (1G)', themeColor: '#e5c158' });

        this.floaters = [];

        this.resize(this.width, this.height);
    }

    resize(w, h) {
        this.width = w; this.height = h;
        const cx = w / 2;
        this.btnEven.setPosition(cx - 120, h - 150, 150, 50);
        this.btnOdd.setPosition(cx + 120, h - 150, 150, 50);
        this.btnRoll.setPosition(cx, h - 70, 200, 60);
    }

    reset() {
        this.floaters = [];
    }

    spawnText(x, y, text, color) {
        const ft = new FloatingText();
        ft.reset(x, y, text, color);
        this.floaters.push(ft);
    }

    rollDice() {
        if (PlayerState.gold < 1) return;
        PlayerState.gold -= 1;

        const roll = Math.floor(Math.random() * 6) + 1;
        const isEven = roll % 2 === 0;

        if ((this.guess === 'EVEN' && isEven) || (this.guess === 'ODD' && !isEven)) {
            PlayerState.gold += PlayerState.dicePayout;
            this.spawnText(this.width / 2, this.height / 2 + 50, `+${PlayerState.dicePayout} GOLD!`, "#00ff00");
        } else {
            this.spawnText(this.width / 2, this.height / 2 + 50, "MISS!", "#ff0000");
        }

        let timeReduced = 0;
        if (roll === 1) timeReduced = 1;
        else if (roll === 6) timeReduced = 360;
        else timeReduced = roll * 10;

        PlayerState.currentTrip.timeLeft -= timeReduced;
        this.spawnText(this.width / 2, this.height / 2 - 50, `-${timeReduced}s! (Rolled ${roll})`, "#00f3ff");
    }

    update(dt) {
        PlayerState.currentTrip.timeLeft -= dt;

        if (PlayerState.currentTrip.timeLeft <= 0) {
            PlayerState.currentTrip.timeLeft = 0;
            this.onArrive();
        }

        this.btnEven.update(dt);
        this.btnOdd.update(dt);
        this.btnRoll.update(dt);

        for (let i = this.floaters.length - 1; i >= 0; i--) {
            this.floaters[i].update(dt);
            if (!this.floaters[i].active) this.floaters.splice(i, 1);
        }
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, this.width, this.height);

        const destId = PlayerState.currentTrip.destinationId;
        const destName = destId ? GameData.locations[destId].name : 'Unknown';

        ctx.fillStyle = '#00f3ff';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Traveling to: ${destName}`, this.width / 2, 50);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 48px monospace';
        const displayTime = Math.max(0, Math.ceil(PlayerState.currentTrip.timeLeft));
        ctx.fillText(`TIME: ${displayTime}s`, this.width / 2, 120);

        ctx.font = '24px sans-serif';
        ctx.fillStyle = this.guess === 'EVEN' ? '#00f3ff' : '#ff0055';
        ctx.fillText(`BETTING: ${this.guess}`, this.width / 2, this.height - 220);

        this.btnEven.draw(ctx);
        this.btnOdd.draw(ctx);
        this.btnRoll.draw(ctx);

        this.floaters.forEach(f => f.draw(ctx));
        ctx.restore();
    }

    handleMouseMove(lx, ly) {
        this.btnEven.handleMouseMove(lx, ly);
        this.btnOdd.handleMouseMove(lx, ly);
        this.btnRoll.handleMouseMove(lx, ly);
    }
    handleMouseDown(lx, ly) {
        this.btnEven.handleMouseDown(lx, ly);
        this.btnOdd.handleMouseDown(lx, ly);
        this.btnRoll.handleMouseDown(lx, ly);
    }
    handleMouseUp(lx, ly) {
        this.btnEven.handleMouseUp(lx, ly, () => this.guess = 'EVEN');
        this.btnOdd.handleMouseUp(lx, ly, () => this.guess = 'ODD');
        this.btnRoll.handleMouseUp(lx, ly, () => this.rollDice());
    }
}