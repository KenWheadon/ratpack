/**
 * BasePopup
 * Reusable modal window with spring-based scale animations and an optional close button.
 */
class BasePopup {
    constructor(config = {}) {
        this.width = config.width || 400;
        this.height = config.height || 300;
        this.title = config.title || 'Popup';
        this.content = config.content || '';

        // State
        this.isVisible = false;
        this.scale = 0;
        this.targetScale = 0;
        this.velocity = 0;

        // Physics for bouncy open/close
        this.tension = 250;
        this.friction = 15;

        // UI Components
        if (config.showCloseButton !== false) {
            this.closeBtn = new CloseButton({
                size: 32,
                themeColor: '#ff007f' // Neon pink brutalist style[cite: 1]
            });
        }

        // Center coordinates
        this.x = window.innerWidth / 2;
        this.y = window.innerHeight / 2;
    }

    resize(w, h) {
        this.x = w / 2;
        this.y = h / 2;
        if (this.closeBtn) {
            this.closeBtn.setPosition(this.width / 2 - 20, -this.height / 2 + 20, 32);
        }
    }

    show() {
        this.isVisible = true;
        this.targetScale = 1.0;
        this.resize(window.innerWidth, window.innerHeight);
    }

    hide() {
        this.targetScale = 0.0;
    }

    update(dt) {
        if (!this.isVisible && this.scale <= 0.01) return;

        // Spring physics[cite: 1, 3]
        const delta = this.scale - this.targetScale;
        const accel = (-this.tension * delta) + (-this.friction * this.velocity);
        this.velocity += accel * dt;
        this.scale += this.velocity * dt;

        if (this.scale < 0.01 && this.targetScale === 0) {
            this.isVisible = false;
            this.scale = 0;
        }

        if (this.closeBtn && this.isVisible) {
            this.closeBtn.update(dt);
        }
    }

    draw(ctx, _x, _y) {
        if (!this.isVisible && this.scale <= 0.01) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Darken background
        ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(this.scale * 0.7, 0.7)})`;
        ctx.fillRect(-this.x, -this.y, window.innerWidth, window.innerHeight);

        // Apply scale to modal
        ctx.scale(this.scale, this.scale);

        // Modal Base
        ctx.fillStyle = '#121214';
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 12);
        ctx.fill();
        ctx.stroke();

        // Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(this.title, 0, -this.height / 2 + 20);

        // Content
        ctx.font = '16px "Courier New", monospace';
        ctx.fillStyle = '#aaaaaa';
        this.wrapText(ctx, this.content, 0, -this.height / 2 + 70, this.width - 60, 24);

        if (this.closeBtn) {
            this.closeBtn.draw(ctx);
        }

        this.drawCustomContent(ctx); // Hook for subclasses

        ctx.restore();
    }

    drawCustomContent(ctx) { } // Override in subclasses

    wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';
        for (let n = 0; n < words.length; n++) {
            let testLine = line + words[n] + ' ';
            let metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && n > 0) {
                ctx.fillText(line, x, y);
                line = words[n] + ' ';
                y += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, y);
    }

    // Pass input to local coordinate space
    getLocalMouse(mx, my) {
        return { x: mx - this.x, y: my - this.y };
    }

    handleMouseMove(mx, my) {
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);
        if (this.closeBtn) this.closeBtn.handleMouseMove(local.x, local.y);
    }

    handleMouseDown(mx, my) {
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);
        if (this.closeBtn) this.closeBtn.handleMouseDown(local.x, local.y);
    }

    handleMouseUp(mx, my) {
        if (!this.isVisible || this.scale < 0.9) return;
        const local = this.getLocalMouse(mx, my);
        if (this.closeBtn) {
            this.closeBtn.handleMouseUp(local.x, local.y, () => {
                this.hide();
                if (this.onClose) this.onClose();
            });
        }
    }
}