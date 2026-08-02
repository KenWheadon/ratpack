/**
 * BasePopup
 *
 * Shared base class for every popup overlay in Ratpack.
 *
 * Features
 * ─────────
 *  • Standard neo-brutalist CRT shell (shadow, panel, scanlines, corner
 *    brackets, header title, pink divider)
 *  • Spring-physics show / hide animation (scale + alpha)
 *  • Corner close button (X) via CloseButton — always present
 *  • N configurable ArcadeButtons, each with a getPosition factory so
 *    positions recalculate correctly on every resize
 *  • Mouse-wheel scroll interception while the popup is on-screen
 *  • Mobile / Tablet / Desktop responsive sizing
 *
 * Subclass usage
 * ──────────────
 *   class MyPopup extends BasePopup {
 *     constructor(config) {
 *       super({
 *         ...config,
 *         title: 'MY POPUP',
 *         dialogWidth: 520,
 *         dialogHeight: 560,
 *         buttons: [
 *           {
 *             text: 'OK',
 *             themeColor: '#39ff14',
 *             glowColor:  '#00ff66',
 *             // Center-relative position returned per resize call
 *             getPosition: (dw, dh, sf) => ({ x: 0, y: dh/2 - 54, w: dw*0.82, h: 42*sf }),
 *             callback: () => this.hide()   // ← set AFTER super() returns
 *           }
 *         ]
 *       });
 *       // patch callbacks that reference `this` (unavailable before super())
 *       this._buttonDefs[0].callback = () => this.hide();
 *     }
 *     recalculateLayout() { super.recalculateLayout(); /* add hitboxes etc. */ }
 *     drawContent(ctx, bw, bh)  { /* subclass inner content */ }
 *     _onMouseMove(tx, ty) { }
 *     _onMouseDown(tx, ty) { }
 *     _onMouseUp  (tx, ty) { }
 *     _onUpdate   (dt, lerpdt) { }
 *     _onKeyDown  (key) { }
 *   }
 */
class BasePopup {
    /**
     * @param {Object}   config
     * @param {number}   config.width            Parent canvas width
     * @param {number}   config.height           Parent canvas height
     * @param {number}  [config.dialogWidth=520]  Base dialog width (scaled by breakpoint)
     * @param {number}  [config.dialogHeight=560] Base dialog height (scaled by breakpoint)
     * @param {string}  [config.title='']         Header text above the pink divider
     * @param {Function}[config.onCloseButton]    Extra callback fired when the X is clicked
     * @param {Array}   [config.buttons=[]]       ArcadeButton definitions:
     *   { text, themeColor, glowColor, getPosition(dw,dh,sf):{x,y,w,h}, callback }
     */
    constructor(config = {}) {
        this.width  = config.width  || 800;
        this.height = config.height || 600;
        this.scaleFactor = 1.0;
        this.isMobile    = false;

        this._dialogWidthBase  = config.dialogWidth  || 520;
        this._dialogHeightBase = config.dialogHeight || 560;
        this.dims = { w: this._dialogWidthBase, h: this._dialogHeightBase };

        this.title          = config.title || '';
        this._onCloseButton = config.onCloseButton || null;

        // Button definitions — positions come from factory fns so they adapt on resize
        this._buttonDefs = config.buttons || [];

        // ── Visibility & spring animation ──────────────────────────────────
        this.isVisible = false;
        this.anim = {
            alpha: 0, targetAlpha: 0,
            scale: 0, targetScale: 0, scaleVel: 0
        };

        // ── Mouse tracking ─────────────────────────────────────────────────
        this.mouse  = { x: 0, y: 0, tx: 0, ty: 0 };
        this.cursor = 'default';

        // Wheel handler ref (kept for cleanup)
        this._boundWheelHandler = null;

        // ── Sub-components ─────────────────────────────────────────────────
        this.closeButton = new CloseButton({ size: 24 });
        this.buttons = this._buttonDefs.map(def => new ArcadeButton({
            text:       def.text       || 'BUTTON',
            themeColor: def.themeColor || '#ff007f',
            glowColor:  def.glowColor  || '#ff00ff'
        }));

        this.resize(this.width, this.height);
    }

    // ═══════════════════════════════════════════════════════════ LAYOUT ═══

    resize(width, height) {
        this.width  = width;
        this.height = height;

        const baseScale  = Math.min(width / 800, height / 600);
        this.scaleFactor = Math.min(Math.max(baseScale, 0.7), 1.2);
        this.isMobile    = width < 480;

        if (this.isMobile) {
            this.dims.w = Math.min(width  * 0.94, this._dialogWidthBase);
            this.dims.h = Math.min(height * 0.94, this._dialogHeightBase);
        } else {
            this.dims.w = Math.min(Math.max(this._dialogWidthBase  * this.scaleFactor, 300), 700);
            this.dims.h = Math.min(Math.max(this._dialogHeightBase * this.scaleFactor, 440), 780);
        }

        this.recalculateLayout();
    }

    /**
     * Positions the X close button and every configured ArcadeButton.
     * Subclasses MUST call super.recalculateLayout() first, then append
     * their own hit-box / clip-zone calculations.
     */
    recalculateLayout() {
        const { w: bw, h: bh } = this.dims;
        const sf = this.scaleFactor;

        this.closeButton.setPosition(bw / 2 - 22, -bh / 2 + 22, 24, sf);

        this._buttonDefs.forEach((def, i) => {
            if (typeof def.getPosition === 'function') {
                const { x, y, w, h } = def.getPosition(bw, bh, sf);
                this.buttons[i].setPosition(x, y, w, h, sf);
            }
        });
    }

    // ═══════════════════════════════════════════════════════ VISIBILITY ═══

    show() {
        this.isVisible       = true;
        this.anim.targetAlpha = 1;
        this.anim.targetScale = 1;

        if (!this._boundWheelHandler) {
            this._boundWheelHandler = this._onWindowWheel.bind(this);
            window.addEventListener('wheel', this._boundWheelHandler, { passive: false });
        }
    }

    hide() {
        this.isVisible       = false;
        this.anim.targetAlpha = 0;
        this.anim.targetScale = 0;

        if (this._boundWheelHandler) {
            window.removeEventListener('wheel', this._boundWheelHandler);
            this._boundWheelHandler = null;
        }
    }

    _onWindowWheel(e) {
        if (!this.isVisible || this.anim.scale < 0.9) return;
        const { tx, ty }   = this.mouse;
        const { w: bw, h: bh } = this.dims;
        if (tx >= -bw / 2 && tx <= bw / 2 && ty >= -bh / 2 && ty <= bh / 2) {
            e.preventDefault();
            this.handleMouseWheel(e.deltaY);
        }
    }

    /** Override to handle scroll within the popup (e.g. scrollable cards). */
    handleMouseWheel(deltaY) { }

    // ════════════════════════════════════════════════════════════ UPDATE ═══

    update(dt) {
        const lerpdt = (cur, tgt, spd) => {
            const f = 1 - Math.exp(-spd * dt * 60);
            return cur + (tgt - cur) * Math.min(1, Math.max(0, f));
        };

        this.anim.alpha = lerpdt(this.anim.alpha, this.anim.targetAlpha, 0.15);

        // Spring-physics scale
        const stiffness = 0.2 * 60;
        const friction  = Math.pow(0.7, dt * 60);
        this.anim.scaleVel += (this.anim.targetScale - this.anim.scale) * stiffness * dt;
        this.anim.scaleVel *= friction;
        this.anim.scale    += this.anim.scaleVel * dt * 60;

        this.closeButton.update(dt);
        this.buttons.forEach(btn => btn.update(dt));

        this._onUpdate(dt, lerpdt);
    }

    /** Hook for subclasses to tick additional per-frame animations. */
    _onUpdate(dt, lerpdt) { }

    // ════════════════════════════════════════════════════════════ INPUT ════

    _mapMouse(localX, localY) {
        this.mouse.x  = localX;
        this.mouse.y  = localY;
        // Convert to center-relative popup-local space
        this.mouse.tx = (localX - this.width  / 2) / Math.max(0.001, this.anim.scale);
        this.mouse.ty = (localY - this.height / 2) / Math.max(0.001, this.anim.scale);
    }

    handleMouseMove(localX, localY) {
        this._mapMouse(localX, localY);
        const { tx, ty } = this.mouse;
        this.cursor = 'default';

        this.closeButton.handleMouseMove(tx, ty);
        if (this.closeButton.isHovered) this.cursor = 'pointer';

        this.buttons.forEach(btn => {
            btn.handleMouseMove(tx, ty);
            if (btn.scale > 1.01 || btn.targetScale > 1.0) this.cursor = 'pointer';
        });

        this._onMouseMove(tx, ty);
    }

    handleMouseDown(localX, localY) {
        this._mapMouse(localX, localY);
        if (!this.isVisible || this.anim.scale < 0.9) return;
        const { tx, ty } = this.mouse;

        this.closeButton.handleMouseDown(tx, ty);
        // ArcadeButton.handleMouseDown performs its own isPointInRect check internally
        this.buttons.forEach(btn => btn.handleMouseDown(tx, ty));

        this._onMouseDown(tx, ty);
    }

    handleMouseUp(localX, localY) {
        this._mapMouse(localX, localY);
        if (!this.isVisible || this.anim.scale < 0.9) return;
        const { tx, ty } = this.mouse;

        this.closeButton.handleMouseUp(tx, ty, () => {
            this.hide();
            this._onCloseButton?.();
        });

        this._buttonDefs.forEach((def, i) => {
            this.buttons[i].handleMouseUp(tx, ty, () => {
                if (typeof def.callback === 'function') def.callback();
            });
        });

        this._onMouseUp(tx, ty);
    }

    /** Intentionally empty — avoids double-fire with handleMouseDown/Up. */
    handleMouseClick(localX, localY) { }

    handleKeyDown(key) {
        if (!this.isVisible) return;
        if (key === 'Escape') this.hide();
        this._onKeyDown(key);
    }

    // ── Override hooks ─────────────────────────────────────────────────────
    /** Subclass-specific mouse-move interactions (receives popup-local tx, ty). */
    _onMouseMove(tx, ty) { }
    /** Subclass-specific mouse-down interactions. */
    _onMouseDown(tx, ty) { }
    /** Subclass-specific mouse-up interactions. */
    _onMouseUp  (tx, ty) { }
    /** Subclass-specific key interactions (called after Escape check). */
    _onKeyDown  (key)    { }

    _isHit(x, y, box) {
        if (!box) return false;
        return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
    }

    getCursorStyle() { return this.cursor || 'default'; }

    // ═════════════════════════════════════════════════════════════ DRAW ════

    /**
     * Draws the standard neo-brutalist CRT shell.
     * Called from draw(); may also be reused by subclasses directly.
     */
    drawShell(ctx, bw, bh) {
        // 1. Neon pink brutalist offset shadow
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(-bw / 2 + 8, -bh / 2 + 8, bw, bh);

        // 2. Dark main panel with cyan border
        ctx.fillStyle   = '#0a0a0c';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth   = 4;
        ctx.fillRect  (-bw / 2, -bh / 2, bw, bh);
        ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);

        // 3. CRT phosphor scanlines
        ctx.save();
        ctx.beginPath();
        ctx.rect(-bw / 2, -bh / 2, bw, bh);
        ctx.clip();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
        ctx.lineWidth   = 1;
        for (let sy = -bh / 2; sy < bh / 2; sy += 3) {
            ctx.beginPath();
            ctx.moveTo(-bw / 2, sy);
            ctx.lineTo( bw / 2, sy);
            ctx.stroke();
        }
        ctx.restore();

        // 4. Tech corner bracket deco
        ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
        ctx.fillRect(-bw / 2 + 10, -bh / 2 + 10,  8,  2);
        ctx.fillRect(-bw / 2 + 10, -bh / 2 + 10,  2,  8);
        ctx.fillRect( bw / 2 - 18, -bh / 2 + 10,  8,  2);
        ctx.fillRect( bw / 2 - 12, -bh / 2 + 10,  2,  8);

        // 5. Header title + pink divider
        if (this.title) {
            ctx.fillStyle    = '#ffffff';
            ctx.font         = `bold ${Math.round(24 * this.scaleFactor)}px "Courier New", Courier, monospace`;
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.title, 0, -bh / 2 + 35);

            ctx.strokeStyle = '#ff007f';
            ctx.lineWidth   = 2;
            ctx.beginPath();
            ctx.moveTo(-bw * 0.42, -bh / 2 + 58);
            ctx.lineTo( bw * 0.42, -bh / 2 + 58);
            ctx.stroke();
        }

        // 6. Corner close [X] button
        this.closeButton.draw(ctx);
    }

    /**
     * Override in subclasses to draw popup-specific inner content.
     * Runs after drawShell, inside the scaled+translated popup transform.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} bw  Dialog width
     * @param {number} bh  Dialog height
     */
    drawContent(ctx, bw, bh) { }

    /**
     * Main draw entry point.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x  Left edge of parent canvas region
     * @param {number} y  Top  edge of parent canvas region
     */
    draw(ctx, x, y) {
        const { w: bw, h: bh } = this.dims;

        ctx.save();

        // Clip to parent bounds — prevents bleed-through on clipped screens
        ctx.beginPath();
        ctx.rect(x, y, this.width, this.height);
        ctx.clip();

        // Full-screen dim backdrop
        ctx.fillStyle = `rgba(10, 10, 14, ${this.anim.alpha * 0.7})`;
        ctx.fillRect(x, y, this.width, this.height);

        if (this.anim.scale <= 0.01) {
            ctx.restore();
            return;
        }

        // Center + spring scale transform
        ctx.save();
        ctx.translate(x + this.width / 2, y + this.height / 2);
        ctx.scale(this.anim.scale, this.anim.scale);

        this.drawShell(ctx, bw, bh);
        this.drawContent(ctx, bw, bh);

        // Draw all configured ArcadeButtons
        this.buttons.forEach(btn => btn.draw(ctx));

        ctx.restore();
        ctx.restore();
    }
}
