class PrepScreen {
    constructor(config = {}) {
        this.width = config.width || 800;
        this.height = config.height || 600;
        this.onSendRat = config.onSendRat || (() => { });

        // Ensure initial prices exist
        if (Object.keys(PlayerState.currentCityPrices).length === 0) refreshCityPrices();

        this.selectedCity = null;
        this.draggedItem = null;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;

        // Gamble State
        this.gambleGuess = 'EVEN';
        this.btnGambleToggle = new ArcadeButton({ text: 'BET: EVEN', themeColor: '#00f3ff' });
        this.btnGamble = new ArcadeButton({ text: 'GAMBLE (1GP)', themeColor: '#e5c158' });
        this.btnSend = new ArcadeButton({ text: 'TRAVEL', themeColor: '#39ff14' });
        this.btnFailsafe = new ArcadeButton({ text: 'MAKE FAKE CHEESE', themeColor: '#ff007f' });

        // Minigame State
        this.minigameActive = false;
        this.cards = [];
        this.cheeseMatched = 0;

        this.resize(this.width, this.height);
    }

    resize(w, h) {
        this.width = w; this.height = h;
        this.btnGambleToggle.setPosition(w - 150, 100, 120, 40);
        this.btnGamble.setPosition(w - 150, 150, 160, 40);
        this.btnSend.setPosition(w - 150, h - 80, 200, 50);
        this.btnFailsafe.setPosition(w / 2, h / 2, 250, 60);
    }

    update(dt) {
        this.btnGambleToggle.update(dt);
        this.btnGamble.update(dt);
        this.btnSend.update(dt);
        if (this.shouldShowFailsafe() && !this.minigameActive) {
            this.btnFailsafe.update(dt);
        }
    }

    shouldShowFailsafe() {
        return PlayerState.gold === 0 && PlayerState.inventory.length === 0 && PlayerState.backpack.items.length === 0;
    }

    startFailsafeMinigame() {
        this.minigameActive = true;
        this.cheeseMatched = 0;
        this.cards = [];
        for (let i = 0; i < 5; i++) {
            this.cards.push({ x: 150 + i * 100, y: this.height / 2, isCheese: Math.random() > 0.5, flipped: false });
        }
    }

    processGamble() {
        if (PlayerState.gold < 1) return;
        PlayerState.gold -= 1;

        const roll = Math.floor(Math.random() * 6) + 1;
        const isEven = roll % 2 === 0;

        if ((this.gambleGuess === 'EVEN' && isEven) || (this.gambleGuess === 'ODD' && !isEven)) {
            PlayerState.gold += PlayerState.dicePayout;
            console.log("Win! +Gold");
        } else {
            console.log("Lose.");
        }
        refreshCityPrices();
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#222233';
        ctx.fillRect(0, 0, this.width, this.height);

        // Header Gold
        ctx.fillStyle = '#e5c158';
        ctx.font = '24px sans-serif';
        ctx.fillText(`GOLD: ${PlayerState.gold}`, 20, 40);

        if (this.minigameActive) {
            this.drawMinigame(ctx);
        } else {
            this.drawCityGrid(ctx);
            this.drawBackpack(ctx);
            this.drawInventory(ctx);

            this.btnGambleToggle.draw(ctx);
            this.btnGamble.draw(ctx);

            if (this.selectedCity && PlayerState.unlockedCities.includes(this.selectedCity)) {
                this.btnSend.draw(ctx);
            }

            if (this.shouldShowFailsafe()) {
                this.btnFailsafe.draw(ctx);
            }
        }
        ctx.restore();
    }

    drawMinigame(ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillText(`MATCH 3 CHEESE! (${this.cheeseMatched}/3)`, this.width / 2 - 100, 100);
        this.cards.forEach(c => {
            ctx.fillStyle = c.flipped ? (c.isCheese ? '#f9d423' : '#555') : '#00f3ff';
            ctx.fillRect(c.x, c.y, 80, 120);
        });
    }

    drawCityGrid(ctx) {
        let cy = 80;
        Object.keys(GameData.locations).forEach((locKey, idx) => {
            const loc = GameData.locations[locKey];
            const isUnlocked = PlayerState.unlockedCities.includes(locKey);

            ctx.fillStyle = this.selectedCity === locKey ? '#444' : '#333';
            ctx.fillRect(20, cy, 250, 60);

            ctx.fillStyle = '#fff';
            ctx.fillText(loc.name, 30, cy + 25);

            if (isUnlocked) {
                // Draw Prices
                ctx.fillStyle = '#00f3ff';
                ctx.fillText(`Prices Available`, 30, cy + 45);
            } else {
                ctx.fillStyle = '#ff0055';
                ctx.fillText(`Unlock: ${loc.unlockCost} GP`, 30, cy + 45);
            }
            cy += 70;
        });
    }

    drawBackpack(ctx) {
        const cellSize = 50;
        const startX = 350;
        const startY = 80;

        ctx.strokeStyle = '#555';
        for (let i = 0; i < PlayerState.backpack.width; i++) {
            for (let j = 0; j < PlayerState.backpack.height; j++) {
                ctx.strokeRect(startX + i * cellSize, startY + j * cellSize, cellSize, cellSize);
            }
        }
    }

    drawInventory(ctx) {
        const cellSize = 50;
        ctx.strokeStyle = '#888';
        for (let i = 0; i < 10; i++) {
            ctx.strokeRect(350 + (i % 5) * cellSize, 350 + Math.floor(i / 5) * cellSize, cellSize, cellSize);
        }
    }

    handleMouseUp(lx, ly) {
        if (this.minigameActive) {
            // Check Card clicks
            this.cards.forEach(c => {
                if (lx >= c.x && lx <= c.x + 80 && ly >= c.y && ly <= c.y + 120 && !c.flipped) {
                    c.flipped = true;
                    if (c.isCheese) {
                        this.cheeseMatched++;
                        if (this.cheeseMatched >= 3) {
                            PlayerState.inventory.push('fake_cheese');
                            this.minigameActive = false;
                        }
                    } else {
                        setTimeout(() => { c.isCheese = Math.random() > 0.5; c.flipped = false; }, 500);
                    }
                }
            });
            return;
        }

        // City Click Logic
        let cy = 80;
        Object.keys(GameData.locations).forEach((locKey) => {
            if (lx >= 20 && lx <= 270 && ly >= cy && ly <= cy + 60) {
                if (PlayerState.unlockedCities.includes(locKey)) {
                    this.selectedCity = locKey;
                } else if (PlayerState.gold >= GameData.locations[locKey].unlockCost) {
                    PlayerState.gold -= GameData.locations[locKey].unlockCost;
                    PlayerState.unlockedCities.push(locKey);
                    this.selectedCity = locKey;
                }
            }
            cy += 70;
        });

        this.btnGambleToggle.handleMouseUp(lx, ly, () => {
            this.gambleGuess = this.gambleGuess === 'EVEN' ? 'ODD' : 'EVEN';
            this.btnGambleToggle.text = `BET: ${this.gambleGuess}`;
        });

        this.btnGamble.handleMouseUp(lx, ly, () => this.processGamble());

        if (this.shouldShowFailsafe()) {
            this.btnFailsafe.handleMouseUp(lx, ly, () => this.startFailsafeMinigame());
        }

        this.btnSend.handleMouseUp(lx, ly, () => {
            if (this.selectedCity) {
                const loc = GameData.locations[this.selectedCity];
                PlayerState.currentTrip.destinationId = this.selectedCity;
                PlayerState.currentTrip.totalTime = loc.travelTime * PlayerState.speedMultiplier;
                PlayerState.currentTrip.timeLeft = PlayerState.currentTrip.totalTime;
                this.onSendRat();
            }
        });
    }

    handleMouseDown(lx, ly) {
        this.btnGambleToggle.handleMouseDown(lx, ly);
        this.btnGamble.handleMouseDown(lx, ly);
        this.btnSend.handleMouseDown(lx, ly);
        if (this.shouldShowFailsafe() && !this.minigameActive) this.btnFailsafe.handleMouseDown(lx, ly);
    }
}