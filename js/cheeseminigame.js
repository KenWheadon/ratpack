/**
 * CheeseMinigamePopup
 * Extends BasePopup to handle the failsafe card-flip minigame.
 */
class CheeseMinigamePopup extends BasePopup {
    constructor(config = {}) {
        super({ ...config, title: 'CREATE CHEESE', width: 400, height: 250, showCloseButton: false });
        this.player = config.player;
        this.cards = [];
        this.resetGame();
    }

    resetGame() {
        // Create 3 cards, one is the cheese
        const types = ['empty', 'cheese', 'empty'];
        // Simple shuffle
        types.sort(() => Math.random() - 0.5);

        this.cards = types.map((type, index) => ({
            type: type,
            isFlipped: false,
            xOffset: -120 + (index * 120), // Spaced out horizontally
            width: 80,
            height: 120,
            scale: 1.0
        }));
    }

    show() {
        this.resetGame();
        super.show();
    }

    update(dt) {
        super.update(dt);
        if (!this.isVisible) return;

        // Hover scale effects
        this.cards.forEach(c => {
            if (c.isHovered && !c.isFlipped) {
                c.scale = Math.min(c.scale + dt * 5, 1.1);
            } else {
                c.scale = Math.max(c.scale - dt * 5, 1.0);
            }
        });
    }

    drawCustomContent(ctx) {
        ctx.save();
        ctx.translate(0, 20); // Shift down slightly from title

        this.cards.forEach(c => {
            ctx.save();
            ctx.translate(c.xOffset, 0);
            ctx.scale(c.scale, c.scale);

            // Card Base
            ctx.fillStyle = c.isFlipped ? '#1e1a17' : '#ff007f';
            ctx.strokeStyle = c.isFlipped ? '#444' : '#00f3ff';
            ctx.lineWidth = 3;

            ctx.beginPath();
            ctx.roundRect(-c.width / 2, -c.height / 2, c.width, c.height, 8);
            ctx.fill();
            ctx.stroke();

            // Card Content
            if (c.isFlipped) {
                if (c.type === 'cheese') {
                    // Draw Cheese
                    ctx.fillStyle = '#e5c158';
                    ctx.font = '32px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('🧀', 0, 0);
                } else {
                    // Draw X
                    ctx.strokeStyle = '#ff4444';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(-15, -15); ctx.lineTo(15, 15);
                    ctx.moveTo(15, -15); ctx.lineTo(-15, 15);
                    ctx.stroke();
                }
            } else {
                // Card Back Pattern
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 24px "Courier New"';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('?', 0, 0);
            }
            ctx.restore();
        });

        ctx.restore();
    }

    handleMouseMove(mx, my) {
        super.handleMouseMove(mx, my);
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);

        this.cards.forEach(c => {
            c.isHovered = (
                local.x > c.xOffset - c.width / 2 && local.x < c.xOffset + c.width / 2 &&
                local.y > 20 - c.height / 2 && local.y < 20 + c.height / 2
            );
        });
    }

    handleMouseDown(mx, my) {
        super.handleMouseDown(mx, my);
        // Only checking on MouseUp for click confirmation
    }

    handleMouseUp(mx, my) {
        super.handleMouseUp(mx, my);
        if (!this.isVisible || this.scale < 0.9) return;

        const local = this.getLocalMouse(mx, my);

        this.cards.forEach(c => {
            const clicked = (
                local.x > c.xOffset - c.width / 2 && local.x < c.xOffset + c.width / 2 &&
                local.y > 20 - c.height / 2 && local.y < 20 + c.height / 2
            );

            if (clicked && !c.isFlipped) {
                c.isFlipped = true;

                if (c.type === 'cheese') {
                    setTimeout(() => {
                        this.player.addItemToInventory('fake_cheese');
                        if (this.player.data.tutorialPhase === 5) {
                            this.player.setTutorialPhase(6);
                        }
                        this.hide();
                    }, 1000); // Wait 1 second before closing so player sees they won
                }
            }
        });
    }
}