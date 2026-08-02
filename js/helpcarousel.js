/**
 * HelpCarousel — extends BasePopup
 *
 * 5-page tutorial carousel with sliding transitions, pagination dots,
 * left/right navigation arrows, and Ratpack-specific content.
 *
 * Pages use optional `page-N` image assets; falls back to emoji placeholders
 * if the assets don't exist.
 */
class HelpCarousel extends BasePopup {
    constructor(config = {}) {
        const extraButtons = config.buttons || [];
        super({
            ...config,
            title: 'HOW TO PLAY',
            dialogWidth:  560,
            dialogHeight: 560,
            buttons: [
                {
                    text:       'BACK',
                    themeColor: '#ff007f',
                    glowColor:  '#ff00ff',
                    getPosition: (dw, dh, sf) => ({
                        x: 0,
                        y: dh / 2 - Math.round(40 * sf) / 2 - 12,
                        w: dw * 0.82,
                        h: Math.round(40 * sf)
                    }),
                    callback: null   // patched after super()
                },
                ...extraButtons
            ]
        });

        // Patch BACK callback
        this._buttonDefs[0].callback = () => this.hide();

        // ── Pagination state ───────────────────────────────────────────────
        this.currentPage = 1;
        this.totalPages  = 5;

        this.anim.currentPage    = 1;   // interpolated for slide transition
        this.anim.hover = {
            leftArrow:  0,
            rightArrow: 0,
            dots: Array(this.totalPages).fill(0)
        };

        // ── Ratpack page content ───────────────────────────────────────────
        this.pageTitles = [
            'Your Mission',
            'Pack & Travel',
            'The Market',
            'Upgrades',
            'Tips & Tricks'
        ];

        this.pageInstructions = [
            "You're a rat merchant in a world of sewers and alleyways. Buy items cheap, haul them to better markets, and sell high to grow your fortune.",
            "Choose items from your inventory and pack your backpack, then send your rat on the road. Travel takes real time — the further the location, the longer the journey.",
            "At each market you can buy and sell goods. Prices shift between locations, so buy what's cheap here and sell it somewhere else for a profit.",
            "Spend your gold at the Upgrades Shop to expand your backpack, boost travel speed, and unlock new abilities that change how you trade.",
            "Watch the market carefully — prices fluctuate. Stack similar items efficiently to use backpack space wisely. Faster travel means more runs and more gold!"
        ];

        this.pageFallbackIcons = ['🐀', '🎒', '🏪', '⚙️', '💡'];

        // ── Hit-boxes (set in recalculateLayout) ──────────────────────────
        this.hitboxes = { leftArrow: null, rightArrow: null, dots: [] };

        // ── Clip viewport metrics ──────────────────────────────────────────
        this.clipY      = 0;
        this.clipHeight = 0;
        this.clipWidth  = 0;
        this.clipX      = 0;
    }

    // ─────────────────────────────────────────────────────── LAYOUT ───────

    recalculateLayout() {
        super.recalculateLayout();

        const { w: bw, h: bh } = this.dims;
        const sf = this.scaleFactor;

        // Back button height (mirrors getPosition above)
        const btnH    = Math.round(40 * sf);
        const btnY    = bh / 2 - btnH / 2 - 12;
        const arrowY  = btnY - btnH / 2 - 18 * sf;

        // Sliding content clip zone
        this.clipY      = -bh / 2 + 65;
        const clipBottom = arrowY - 15 * sf;
        this.clipHeight  = clipBottom - this.clipY;
        this.clipWidth   = bw - 44;
        this.clipX       = -this.clipWidth / 2;

        // Close button is handled by super

        // Arrow hit-boxes (center-relative)
        this.hitboxes.leftArrow  = { x: -bw * 0.38 - 20, y: arrowY - 20, w: 40, h: 40 };
        this.hitboxes.rightArrow = { x:  bw * 0.38 - 20, y: arrowY - 20, w: 40, h: 40 };

        // Dot hit-boxes
        const dotSpacing  = 22 * sf;
        const startDotX   = -((this.totalPages - 1) * dotSpacing) / 2;
        this.hitboxes.dots = [];
        for (let i = 0; i < this.totalPages; i++) {
            const dx = startDotX + i * dotSpacing;
            this.hitboxes.dots.push({ x: dx - 10, y: arrowY - 10, w: 20, h: 20 });
        }
    }

    // ────────────────────────────────────────────────────── UPDATE HOOK ───

    _onUpdate(dt, lerpdt) {
        // Smooth page slide interpolation
        this.anim.currentPage = lerpdt(this.anim.currentPage, this.currentPage, 0.15);

        const { tx, ty }   = this.mouse;
        const { w: bw, h: bh } = this.dims;
        const sf           = this.scaleFactor;
        const btnH         = Math.round(40 * sf);
        const btnY         = bh / 2 - btnH / 2 - 12;
        const arrowY       = btnY - btnH / 2 - 18 * sf;

        // Arrow hover states
        const leftActive  = this.currentPage > 1;
        const rightActive = this.currentPage < this.totalPages;
        this.anim.hover.leftArrow  = lerpdt(this.anim.hover.leftArrow,
            this._isHit(tx, ty, this.hitboxes.leftArrow)  && leftActive  ? 1 : 0, 0.2);
        this.anim.hover.rightArrow = lerpdt(this.anim.hover.rightArrow,
            this._isHit(tx, ty, this.hitboxes.rightArrow) && rightActive ? 1 : 0, 0.2);

        if (this.anim.hover.leftArrow  > 0.05) this.cursor = 'pointer';
        if (this.anim.hover.rightArrow > 0.05) this.cursor = 'pointer';

        // Dot hover states
        for (let i = 0; i < this.totalPages; i++) {
            const dotHovered = this._isHit(tx, ty, this.hitboxes.dots[i]) ? 1 : 0;
            this.anim.hover.dots[i] = lerpdt(this.anim.hover.dots[i], dotHovered, 0.2);
            if (dotHovered) this.cursor = 'pointer';
        }
    }

    // ─────────────────────────────────────────────────────── INPUT HOOKS ─

    _onMouseUp(tx, ty) {
        if (this._isHit(tx, ty, this.hitboxes.leftArrow) && this.currentPage > 1) {
            this.currentPage = Math.max(1, this.currentPage - 1);
        } else if (this._isHit(tx, ty, this.hitboxes.rightArrow) && this.currentPage < this.totalPages) {
            this.currentPage = Math.min(this.totalPages, this.currentPage + 1);
        } else {
            for (let i = 0; i < this.hitboxes.dots.length; i++) {
                if (this._isHit(tx, ty, this.hitboxes.dots[i])) {
                    this.currentPage = i + 1;
                    break;
                }
            }
        }
    }

    handleMouseWheel(deltaY) {
        if (!this.isVisible) return;
        if (deltaY >  5) this.currentPage = Math.min(this.totalPages, this.currentPage + 1);
        if (deltaY < -5) this.currentPage = Math.max(1,               this.currentPage - 1);
    }

    _onKeyDown(key) {
        if (key === 'ArrowLeft')  this.currentPage = Math.max(1,               this.currentPage - 1);
        if (key === 'ArrowRight') this.currentPage = Math.min(this.totalPages, this.currentPage + 1);
    }

    // ──────────────────────────────────────────────────────────── DRAW ────

    drawContent(ctx, bw, bh) {
        this._drawCarouselViewport(ctx, bw, bh);
        this._drawNavigation(ctx, bw, bh);
    }

    _drawCarouselViewport(ctx, bw, bh) {
        const { clipX, clipY, clipWidth: clipW, clipHeight: clipH } = this;

        ctx.save();
        ctx.beginPath();
        ctx.rect(clipX, clipY, clipW, clipH);
        ctx.clip();

        for (let i = 1; i <= this.totalPages; i++) {
            const xOffset = (i - this.anim.currentPage) * clipW;
            if (Math.abs(xOffset) < clipW) {
                this._drawPage(ctx, i, clipX + xOffset, clipY, clipW, clipH);
            }
        }

        ctx.restore();
    }

    _drawPage(ctx, pageNum, offsetX, clipY, clipW, clipH) {
        const sf      = this.scaleFactor;
        const padding = 15 * sf;
        const title   = this.pageTitles[pageNum - 1]        || '';
        const text    = this.pageInstructions[pageNum - 1]  || '';
        const icon    = this.pageFallbackIcons[pageNum - 1] || '📦';

        if (this.isMobile) {
            // ── Mobile: stacked vertically ────────────────────────────────
            const imgW = clipW - padding * 2;
            const imgH = clipH * 0.46;
            const imgX = offsetX + padding;
            const imgY = clipY + padding;

            this._drawThumbnail(ctx, pageNum, imgX, imgY, imgW, imgH, icon, sf);

            const textY = imgY + imgH + 15;
            ctx.fillStyle    = '#ffe600';
            ctx.font         = `bold ${Math.round(14 * sf)}px "Courier New", Courier, monospace`;
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(`// STEP 0${pageNum}: ${title.toUpperCase()}`, offsetX + clipW / 2, textY);

            ctx.fillStyle = '#ffffff';
            ctx.font      = `bold ${Math.round(11 * sf)}px "Courier New", Courier, monospace`;
            this._wrapText(ctx, text, offsetX + padding, textY + 24, clipW - padding * 2, 14, 'center');
        } else {
            // ── Desktop / Tablet: split horizontally ──────────────────────
            const isImageLeft = pageNum % 2 !== 0;
            const imgW = clipW * 0.46;
            const imgH = clipH - padding * 2;
            const imgX = isImageLeft ? offsetX + padding : offsetX + clipW - padding - imgW;
            const imgY = clipY + padding;

            this._drawThumbnail(ctx, pageNum, imgX, imgY, imgW, imgH, icon, sf);

            const textX       = isImageLeft ? offsetX + padding * 2 + imgW : offsetX + padding;
            let   currentTextY = imgY + 16;

            ctx.fillStyle    = '#ff007f';
            ctx.font         = `bold ${Math.round(11 * sf)}px "Courier New", Courier, monospace`;
            ctx.textAlign    = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(`// PROTOCOL: PAGE 0${pageNum}/0${this.totalPages}`, textX, currentTextY);

            currentTextY += 20;
            ctx.fillStyle = '#ffffff';
            ctx.font      = `bold ${Math.round(20 * sf)}px "Courier New", Courier, monospace`;
            ctx.fillText(title.toUpperCase(), textX, currentTextY);

            currentTextY += 30;
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
            ctx.lineWidth   = 1;
            ctx.beginPath();
            ctx.moveTo(textX, currentTextY);
            ctx.lineTo(textX + imgW - padding, currentTextY);
            ctx.stroke();

            currentTextY += 18;
            ctx.fillStyle = '#8a8a9a';
            ctx.font      = `italic ${Math.round(12 * sf)}px "Courier New", Courier, monospace`;
            this._wrapText(ctx, `"${text}"`, textX, currentTextY, imgW - padding * 2, 16, 'left');
        }
    }

    _drawThumbnail(ctx, pageNum, imgX, imgY, imgW, imgH, fallbackIcon, sf) {
        ctx.save();
        ctx.fillStyle   = '#121215';
        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth   = this.isMobile ? 2 : 3;
        ctx.beginPath();
        ctx.roundRect(imgX, imgY, imgW, imgH, 6);
        ctx.fill();
        ctx.stroke();

        const img = (typeof AssetManager !== 'undefined') ? AssetManager.get(`page-${pageNum}`) : null;
        if (img && img.complete && img.naturalWidth !== 0) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(imgX, imgY, imgW, imgH, 6);
            ctx.clip();
            ctx.drawImage(img, imgX, imgY, imgW, imgH);
            ctx.restore();
        } else {
            ctx.fillStyle    = '#1e1e24';
            ctx.fillRect(imgX + 3, imgY + 3, imgW - 6, imgH - 6);
            ctx.fillStyle    = '#ffe600';
            ctx.font         = `bold ${this.isMobile ? 36 : 48}px sans-serif`;
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(fallbackIcon, imgX + imgW / 2, imgY + imgH / 2);
        }
        ctx.restore();
    }

    _drawNavigation(ctx, bw, bh) {
        const sf   = this.scaleFactor;
        const btnH = Math.round(40 * sf);
        const btnY = bh / 2 - btnH / 2 - 12;
        const arrowY = btnY - btnH / 2 - 18 * sf;

        // Left arrow
        const leftActive   = this.currentPage > 1;
        const leftShift    = this.anim.hover.leftArrow * -5;
        ctx.save();
        ctx.translate(-bw * 0.38 + leftShift, arrowY);
        ctx.font         = `bold ${Math.round(26 * sf)}px Arial, sans-serif`;
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle    = leftActive
            ? (this.anim.hover.leftArrow > 0.5 ? '#00d8d6' : '#d2dae2')
            : '#485460';
        ctx.fillText('◀', 0, 0);
        ctx.restore();

        // Right arrow
        const rightActive  = this.currentPage < this.totalPages;
        const rightShift   = this.anim.hover.rightArrow * 5;
        ctx.save();
        ctx.translate(bw * 0.38 + rightShift, arrowY);
        ctx.font         = `bold ${Math.round(26 * sf)}px Arial, sans-serif`;
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle    = rightActive
            ? (this.anim.hover.rightArrow > 0.5 ? '#00d8d6' : '#d2dae2')
            : '#485460';
        ctx.fillText('▶', 0, 0);
        ctx.restore();

        // Pagination dots
        const dotSpacing = 22 * sf;
        const startDotX  = -((this.totalPages - 1) * dotSpacing) / 2;
        for (let i = 0; i < this.totalPages; i++) {
            const dx        = startDotX + i * dotSpacing;
            const isCurrent = (i + 1) === this.currentPage;
            const hoverPop  = this.anim.hover.dots[i] * 3;
            const radius    = ((isCurrent ? 7 : 5) + hoverPop) * sf;

            ctx.beginPath();
            ctx.arc(dx, arrowY, radius, 0, Math.PI * 2);
            ctx.fillStyle = isCurrent || this.anim.hover.dots[i] > 0.5 ? '#00d8d6' : '#808e9b';
            ctx.fill();
        }
    }

    _wrapText(ctx, text, x, y, maxWidth, lineHeight, align = 'left') {
        const words = text.split(' ');
        let line = '', currentY = y;
        ctx.textAlign = align;

        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            if (ctx.measureText(testLine).width > maxWidth && n > 0) {
                const drawX = align === 'center' ? x + maxWidth / 2 : x;
                ctx.fillText(line, drawX, currentY);
                line      = words[n] + ' ';
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        const drawX = align === 'center' ? x + maxWidth / 2 : x;
        ctx.fillText(line, drawX, currentY);
    }
}