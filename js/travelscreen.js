class TravelScreen {
    constructor(config = {}) {
        this.width = config.width || 800;
        this.height = config.height || 600;
        this.onArrive = config.onArrive || (() => { });
        this.showSummary = false;
        this.summaryText = [];
    }

    update(dt) {
        if (this.showSummary) return; // Halt time if summary is showing

        PlayerState.currentTrip.timeLeft -= dt;

        if (PlayerState.currentTrip.timeLeft <= 0) {
            PlayerState.currentTrip.timeLeft = 0;
            this.processTransaction();
        }
    }

    processTransaction() {
        const destId = PlayerState.currentTrip.destinationId;
        const prices = PlayerState.currentCityPrices[destId];
        let totalGoldChange = 0;
        this.summaryText = [`Arrived at ${GameData.locations[destId].name}!`];

        if (PlayerState.backpack.items.length > 0) {
            // Sell logic
            PlayerState.backpack.items.forEach(itemKey => {
                const sellPrice = prices[itemKey] || GameData.items[itemKey].basePrice;
                totalGoldChange += sellPrice;
                this.summaryText.push(`Sold ${GameData.items[itemKey].name} for ${sellPrice} GP`);
            });
            PlayerState.backpack.items = []; // Empty bag
            PlayerState.gold += totalGoldChange;
            this.summaryText.push(`TOTAL EARNED: +${totalGoldChange} GP`);
        } else {
            // Buy Logic (If bag is empty, auto-buy cheap items)
            const availableItems = GameData.locations[destId].possibleItems;
            let spaceLeft = PlayerState.inventory.length < 10;

            for (let itemKey of availableItems) {
                const cost = prices[itemKey];
                if (PlayerState.gold >= cost && spaceLeft) {
                    PlayerState.gold -= cost;
                    PlayerState.inventory.push(itemKey);
                    this.summaryText.push(`Bought ${GameData.items[itemKey].name} for ${cost} GP`);
                    spaceLeft = PlayerState.inventory.length < 10;
                }
            }
        }

        PlayerState.isFirstTrip = false;
        refreshCityPrices(); // Reroll for next return
        this.showSummary = true;
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, this.width, this.height);

        if (this.showSummary) {
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.font = '28px sans-serif';
            ctx.fillText("TRIP SUMMARY", this.width / 2, 100);

            ctx.font = '20px monospace';
            this.summaryText.forEach((text, i) => {
                ctx.fillText(text, this.width / 2, 160 + (i * 30));
            });

            ctx.fillStyle = '#39ff14';
            ctx.fillText("Click anywhere to return to Hub", this.width / 2, this.height - 100);
        } else {
            const destId = PlayerState.currentTrip.destinationId;
            const destName = destId ? GameData.locations[destId].name : 'Unknown';

            ctx.fillStyle = '#00f3ff';
            ctx.font = '24px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`Traveling to: ${destName}`, this.width / 2, 150);

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 48px monospace';
            const displayTime = Math.max(0, Math.ceil(PlayerState.currentTrip.timeLeft));
            ctx.fillText(`TIME: ${displayTime}s`, this.width / 2, 250);
        }

        ctx.restore();
    }

    handleMouseUp(lx, ly) {
        if (this.showSummary) {
            this.showSummary = false;
            this.onArrive();
        }
    }
}