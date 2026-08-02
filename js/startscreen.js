/**
 * StartScreen
 * Entry point of the game. Extends MainScreen[cite: 4].
 */
class StartScreen extends MainScreen {
    constructor(config = {}) {
        super(config);
        this.onPlay = config.onPlay;

        // Initialize the glowing arcade button[cite: 3]
        this.playBtn = new ArcadeButton({
            text: 'NEW RAT',
            width: 220,
            height: 60,
            themeColor: '#00f3ff',
            glowColor: '#00f3ff'
        });

        // Initialize the Lore Popup using the BasePopup class
        this.introPopup = new BasePopup({
            title: 'MEET YOUR RAT',
            content: 'This is your rat. He is your sole way of communicating with the outside world and will be your only way to amass a fortune.',
            width: 350,
            height: 250
        });

        this.introPopup.onClose = () => {
            if (this.onPlay) this.onPlay();
        };

        this.positionElements();
    }

    resize(w, h) {
        super.resize(w, h);
        // Safety check: only position elements if they have been instantiated
        if (this.playBtn) {
            this.positionElements();
            this.introPopup.resize(w, h);
        }
    }

    positionElements() {
        const cx = this.bgRect.x + this.bgRect.w / 2;
        const cy = this.bgRect.y + this.bgRect.h / 2;
        this.playBtn.setPosition(cx, cy + 100 * this.scaleFactor, 220, 60, this.scaleFactor);
    }

    update(dt) {
        super.update(dt);
        this.playBtn.update(dt);
        this.introPopup.update(dt);
    }

    draw(ctx, x, y) {
        super.draw(ctx, x, y); // Draws the 9:16 background frame[cite: 4]

        ctx.save();

        // Title Text
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${48 * this.scaleFactor}px "Courier New", monospace`;
        ctx.textAlign = 'center';

        // Split shadow effect for Title
        const cx = this.bgRect.x + this.bgRect.w / 2;
        const cy = this.bgRect.y + this.bgRect.h / 3;

        ctx.fillStyle = '#ff007f';
        ctx.fillText('RAT PACK', cx + 3, cy + 3);
        ctx.fillStyle = '#00f3ff';
        ctx.fillText('RAT PACK', cx - 3, cy - 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('RAT PACK', cx, cy);

        // Draw Rat Graphic (Fallback if asset manager missing)
        const ratImg = typeof AssetManager !== 'undefined' ? AssetManager.get('rat-idle') : null;
        if (ratImg) {
            ctx.drawImage(ratImg, cx - 64, cy - 150, 128, 128);
        }

        ctx.restore();

        // Draw UI Elements
        this.playBtn.draw(ctx);
        this.introPopup.draw(ctx, x, y);
    }

    handleMouseMove(mx, my) {
        if (this.introPopup.isVisible) {
            this.introPopup.handleMouseMove(mx, my);
            return;
        }
        this.playBtn.handleMouseMove(mx, my);
    }

    handleMouseDown(mx, my) {
        if (this.introPopup.isVisible) {
            this.introPopup.handleMouseDown(mx, my);
            return;
        }
        this.playBtn.handleMouseDown(mx, my);
    }

    handleMouseUp(mx, my) {
        if (this.introPopup.isVisible) {
            this.introPopup.handleMouseUp(mx, my);
            return;
        }
        this.playBtn.handleMouseUp(mx, my, () => {
            // Trigger the intro pop-up instead of going straight to play
            this.introPopup.show();
        });
    }
}