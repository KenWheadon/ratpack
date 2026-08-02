/**
 * TravelManager
 * Handles the rat's expedition timer, animation overlay, and the gamble event.
 */
class TravelManager {
    constructor(config = {}) {
        this.player = config.player;
        this.onComplete = config.onComplete;

        this.isActive = false;
        this.timer = 0;
        this.totalDuration = 10;

        this.ratX = 0;
        this.direction = 1;
        this.bgRect = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };

        this.gambleTriggered = false;
        this.gambleBtn = new ArcadeButton({
            text: '$1 GAMBLE',
            themeColor: '#ffcc00',
            glowColor: '#ffcc00',
            width: 150,
            height: 50
        });

        this.gamblePopup = new BasePopup({
            title: 'GAMBLE RULES',
            content: '5-6 you win $2, 1-4 you lose. Either way, reduce travel time by 10 seconds.',
            width: 320,
            height: 200,
            showCloseButton: true
        });

        this.gamblePopup.onClose = () => this.rollDice();
    }

    startTrip(duration) {
        this.isActive = true;
        this.totalDuration = duration;
        this.timer = duration;
        this.ratX = 0;
        this.direction = 1;
        this.gambleTriggered = false;
    }

    // Fix #6: Accept bgRect from HubScreen to constrain bounds
    resize(w, h, bgRect) {
        if (bgRect) this.bgRect = bgRect;
        this.gambleBtn.setPosition(w / 2, h / 2, 150, 50, 1.0);
        this.gamblePopup.resize(w, h);
    }

    update(dt) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) {
            this.gamblePopup.update(dt);
            return;
        }

        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered && this.timer <= this.totalDuration / 2) {
            this.gambleBtn.update(dt);
            return;
        }

        this.timer -= dt;

        // Fix #6: Constrain speed and bounds to 9:16 layout
        const ratWidth = 64;
        const speed = (this.bgRect.w - ratWidth) / (this.totalDuration / 2);
        this.ratX += speed * this.direction * dt;

        if (this.ratX > this.bgRect.w - ratWidth) {
            this.ratX = this.bgRect.w - ratWidth;
            this.direction = -1;
        } else if (this.ratX < 0) {
            this.ratX = 0;
            this.direction = 1;
        }

        if (this.timer <= 0) {
            this.isActive = false;
            if (this.onComplete) this.onComplete();
        }
    }

    draw(ctx) {
        if (!this.isActive) return;

        ctx.save();
        // Fix #6: Render within the 9:16 constraint coordinates
        ctx.translate(this.bgRect.x, this.bgRect.y);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`TIME: ${Math.ceil(this.timer)}s`, this.bgRect.w / 2, 100);

        const ratImg = typeof AssetManager !== 'undefined' ? AssetManager.get('rat-idle') : null;
        if (ratImg) {
            // Flip image context if moving left
            ctx.save();
            ctx.translate(this.ratX + 32, this.bgRect.h / 2 - 32);
            if (this.direction === -1) ctx.scale(-1, 1);
            ctx.drawImage(ratImg, -32, -32, 64, 64);
            ctx.restore();
        } else {
            ctx.fillStyle = '#ffaaaa';
            ctx.fillRect(this.ratX, this.bgRect.h / 2 - 32, 64, 64);
        }

        ctx.restore(); // Restore back to global coordinates

        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered && this.timer <= this.totalDuration / 2) {
            this.gambleBtn.draw(ctx);
        }
        if (this.gamblePopup.isVisible) {
            this.gamblePopup.draw(ctx, 0, 0);
        }
    }

    rollDice() {
        const roll = (this.player.data.tutorialPhase === 6) ? 6 : Math.floor(Math.random() * 6) + 1;
        if (roll >= 5) this.player.updateMoney(2);

        this.timer = 0;
        this.gambleTriggered = true;
        if (this.player.data.tutorialPhase === 6) this.player.setTutorialPhase(7);
    }

    handleMouseMove(mx, my) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) { this.gamblePopup.handleMouseMove(mx, my); return; }
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered) this.gambleBtn.handleMouseMove(mx, my);
    }
    handleMouseDown(mx, my) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) { this.gamblePopup.handleMouseDown(mx, my); return; }
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered) this.gambleBtn.handleMouseDown(mx, my);
    }
    handleMouseUp(mx, my) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) { this.gamblePopup.handleMouseUp(mx, my); return; }
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered) {
            this.gambleBtn.handleMouseUp(mx, my, () => {
                this.player.updateMoney(-1);
                this.gamblePopup.show();
            });
        }
    }
}