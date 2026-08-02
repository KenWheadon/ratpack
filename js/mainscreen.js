/**
 * MainScreen (Generic UI Container)
 * Stripped down base class for a responsive 9:16 aspect ratio screen.
 */
class MainScreen {
    constructor(config = {}) {
        this.width = config.width || 1280;
        this.height = config.height || 720;
        this.scaleFactor = 1.0;

        // Base layout target (9:16)
        this.bgRect = { x: 0, y: 0, w: 0, h: 0 };

        this.resize(this.width, this.height);
    }

    resize(width, height) {
        this.width = width;
        this.height = height;

        // Establish 9:16 Aspect-Ratio Geometry Boundaries
        const targetRatio = 9 / 16;
        const bgWidth = height * targetRatio;
        const bgX = (width - bgWidth) / 2;

        this.bgRect = { x: bgX, y: 0, w: bgWidth, h: height };
        this.scaleFactor = height / 960;
    }

    reset() {
        // Reset local UI states here
    }

    update(dt) {
        // Tick nested sub-components here
    }

    draw(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);

        // 1. Render Outer Solid Backdrop Fill
        ctx.fillStyle = '#0f766e'; // Teal letterbox background
        ctx.fillRect(0, 0, this.width, this.height);

        // 2. Render Centered 9:16 Core Canvas Frame
        ctx.fillStyle = '#0f172a'; // Inner container
        ctx.fillRect(this.bgRect.x, this.bgRect.y, this.bgRect.w, this.bgRect.h);

        ctx.restore();
    }

    handleMouseDown(x, y) { }
    handleMouseMove(x, y) { }
    handleMouseUp(x, y) { }
    handleMouseClick(x, y) { }
}