/**
 * TravelManager
 * Handles the rat's expedition timer, animation overlay, and the gamble event.
 */
class TravelManager {
    constructor(config = {}) {
        this.player = config.player;
        this.onComplete = config.onComplete; // Callback for when rat returns

        this.isActive = false;
        this.timer = 0;
        this.totalDuration = 10;

        // Animation variables
        this.ratX = 0;
        this.direction = 1; // 1 for right, -1 for left
        this.bounds = { w: window.innerWidth, h: window.innerHeight };

        // Phase 6 Gamble Logic
        this.gambleTriggered = false;
        this.gambleBtn = new ArcadeButton({
            text: '$1 GAMBLE',
            themeColor: '#ffcc00',
            glowColor: '#ffcc00',
            width: 150,
            height: 50
        });

        // Event Rules Popup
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

    resize(w, h) {
        this.bounds = { w, h };
        this.gambleBtn.setPosition(w / 2, h / 2, 150, 50, 1.0);
        this.gamblePopup.resize(w, h);
    }

    update(dt) {
        if (!this.isActive) return;

        if (this.gamblePopup.isVisible) {
            this.gamblePopup.update(dt);
            return; // Pause timer while popup is open
        }

        // The Gamble Interruption (Tutorial Phase 6 check)
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered && this.timer <= this.totalDuration / 2) {
            this.gambleBtn.update(dt);
            return; // Pause timer, wait for gamble interaction
        }

        // Standard Timer Countdown
        this.timer -= dt;

        // Rat Animation Logic (Ping Pong left to right)
        const speed = (this.bounds.w - 100) / (this.totalDuration / 2);
        this.ratX += speed * this.direction * dt;

        if (this.ratX > this.bounds.w - 100) {
            this.ratX = this.bounds.w - 100;
            this.direction = -1; // Turn back
        } else if (this.ratX < 0) {
            this.ratX = 0;
            this.direction = 1;
        }

        if (this.timer <= 0) {
            this.isActive = false;
            if (this.onComplete) this.onComplete();
        }
    }

    draw(ctx, boundsX, boundsY) {
        if (!this.isActive) return;

        ctx.save();
        ctx.translate(boundsX, boundsY);

        // Draw Timer
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`TIME: ${Math.ceil(this.timer)}s`, this.bounds.w / 2, 100);

        // Draw Rat (Box placeholder if no image)
        const ratImg = typeof AssetManager !== 'undefined' ? AssetManager.get('rat-sit') : null;
        if (ratImg) {
            ctx.drawImage(ratImg, this.ratX, this.bounds.h / 2 - 32, 64, 64);
        } else {
            ctx.fillStyle = '#ffaaaa';
            ctx.fillRect(this.ratX, this.bounds.h / 2 - 32, 64, 64);
        }

        // Draw Gamble Button if interrupted
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered && this.timer <= this.totalDuration / 2) {
            this.gambleBtn.draw(ctx);
        }

        ctx.restore();

        if (this.gamblePopup.isVisible) {
            this.gamblePopup.draw(ctx, 0, 0);
        }
    }

    rollDice() {
        // Hardcoded 6 for tutorial purposes as requested, otherwise Random 1-6
        const roll = (this.player.data.tutorialPhase === 6) ? 6 : Math.floor(Math.random() * 6) + 1;

        if (roll >= 5) {
            this.player.updateMoney(2); // Win $2
        }

        this.timer = 0; // Instant finish
        this.gambleTriggered = true;

        if (this.player.data.tutorialPhase === 6) {
            this.player.setTutorialPhase(7); // Tutorial Complete!
        }
    }

    handleMouseMove(mx, my) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) {
            this.gamblePopup.handleMouseMove(mx, my);
            return;
        }
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered) {
            this.gambleBtn.handleMouseMove(mx, my);
        }
    }

    handleMouseDown(mx, my) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) {
            this.gamblePopup.handleMouseDown(mx, my);
            return;
        }
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered) {
            this.gambleBtn.handleMouseDown(mx, my);
        }
    }

    handleMouseUp(mx, my) {
        if (!this.isActive) return;
        if (this.gamblePopup.isVisible) {
            this.gamblePopup.handleMouseUp(mx, my);
            return;
        }
        if (this.player.data.tutorialPhase === 6 && !this.gambleTriggered) {
            this.gambleBtn.handleMouseUp(mx, my, () => {
                this.player.updateMoney(-1); // Lose $1 to gamble
                this.gamblePopup.show();
            });
        }
    }
}