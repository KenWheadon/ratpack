/**
 * RatPopup
 * Extends BasePopup to handle the "Rat Returns" notification.
 */
class RatPopup extends BasePopup {
    constructor(config = {}) {
        super({ ...config, title: 'RAT RETURNS!', width: 300, height: 200 });
        this.player = config.player;
        this.resultData = null; // { type: 'buy'|'sell', itemKey: 'fake_cheese', moneyAmount: 2 }
    }

    showResult(resultData) {
        this.resultData = resultData;

        if (resultData.type === 'buy') {
            this.content = `Your rat purchased:\n1x ${GameData.items[resultData.itemKey].name}`;
            this.player.addItemToInventory(resultData.itemKey);
        } else if (resultData.type === 'sell') {
            this.content = `Your rat sold items for:\n$${resultData.moneyAmount}`;
            this.player.updateMoney(resultData.moneyAmount);
        }

        this.show();
    }

    drawCustomContent(ctx) {
        if (!this.resultData) return;

        ctx.save();
        ctx.translate(0, 40);

        if (this.resultData.type === 'buy') {
            ctx.fillStyle = '#e5c158';
            ctx.font = '40px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('📦', 0, 0); // Placeholder for item icon
        } else {
            ctx.fillStyle = '#4ade80';
            ctx.font = 'bold 32px "Courier New"';
            ctx.textAlign = 'center';
            ctx.fillText(`+$${this.resultData.moneyAmount}`, 0, 0);
        }

        ctx.restore();
    }
}