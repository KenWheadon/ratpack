/**
 * CreditsPopup — extends BasePopup
 *
 * Scrollable list of credits cards.  The "BACK" arcade button is injected as
 * the first button def so BasePopup manages it; callers can append extra
 * button defs via config.buttons.
 */
class CreditsPopup extends BasePopup {
    constructor(config = {}) {
        // Build a combined buttons array: built-in BACK first, then any caller extras
        const extraButtons = config.buttons || [];
        super({
            ...config,
            title: 'CREDITS',
            dialogWidth:  520,
            dialogHeight: 560,
            buttons: [
                {
                    text:       'BACK',
                    themeColor: '#ff007f',
                    glowColor:  '#ff00ff',
                    getPosition: (dw, dh, sf) => ({
                        x: 0,
                        y: dh / 2 - Math.round(42 * sf) - 12,
                        w: dw * 0.82,
                        h: Math.round(42 * sf)
                    }),
                    callback: null   // patched below after super()
                },
                ...extraButtons
            ]
        });

        // Patch the BACK button callback — `this` is now available
        this._buttonDefs[0].callback = () => this.hide();

        // ── Credits data ──────────────────────────────────────────────────
        this.credits = [
            {
                name:   'Ken Wheadon',
                image:  'kenwheadon',
                title:  'Founder',
                roles:  ['Dev', 'PM', 'UI/UX', 'Graphics', 'QA'],
                flavor: 'Nothing quite like a game about rats hauling cheese through the sewers!'
            },
            {
                name:   'Jessy Jean-Kafka',
                image:  'jessyjeankafka',
                title:  'QA',
                roles:  ['QA', 'Brainstorming'],
                flavor: 'I fuel the game by looking, playing and giving feedback.'
            },
            {
                name:   'AI',
                image:  null,
                title:  'Assistant',
                roles:  ['Code', 'Assets', 'Backend'],
                flavor: '01001000 01100101 01101100 01110000'
            }
        ];

        // ── Scroll animation state (extends base anim object) ─────────────
        this.anim.scrollY       = 0;
        this.anim.targetScrollY = 0;
        this.anim.maxScroll     = 0;
        this.anim.cardHovers    = Array(this.credits.length).fill(0);

        // ── Drag / scroll interaction state ───────────────────────────────
        this.draggingScrollbar  = false;
        this.draggingList       = false;
        this.dragStartY         = 0;
        this.dragStartScrollY   = 0;
        this.scrollbarHovered   = false;

        // ── Card layout metrics (set in recalculateLayout) ────────────────
        this.cardHeight  = 160;
        this.cardGap     = 20;
        this.contentY    = 0;
        this.clipHeight  = 0;
        this.listWidth   = 0;
        this.listX       = 0;
        this.hitboxes    = { cards: [] };
    }

    // ─────────────────────────────────────────────────────── LAYOUT ───────

    recalculateLayout() {
        super.recalculateLayout();

        const { w: bw, h: bh } = this.dims;

        this.cardHeight = this.isMobile ? 145 : 160;
        this.cardGap    = this.isMobile ?  15 :  20;

        this.contentY   = -bh / 2 + 70;
        this.clipHeight = bh - 180;   // reserves room for BACK button
        this.listWidth  = bw - 44;
        this.listX      = -this.listWidth / 2;

        const totalContent = this.credits.length * (this.cardHeight + this.cardGap);
        this.anim.maxScroll     = Math.max(0, totalContent - this.clipHeight + 10);
        this.anim.targetScrollY = Math.max(0, Math.min(this.anim.targetScrollY || 0, this.anim.maxScroll));
    }

    // ────────────────────────────────────────────────────── UPDATE HOOK ───

    _onUpdate(dt, lerpdt) {
        this.anim.scrollY = lerpdt(this.anim.scrollY, this.anim.targetScrollY, 0.15);

        const { w: bw } = this.dims;
        const trackX = bw / 2 - 14;
        const { tx, ty } = this.mouse;

        // Scrollbar hover detection
        this.scrollbarHovered = this.draggingScrollbar || (
            this.anim.maxScroll > 0 &&
            tx >= trackX - 12 && tx <= trackX + 12 &&
            ty >= this.contentY && ty <= this.contentY + this.clipHeight
        );
        if (this.scrollbarHovered) this.cursor = 'pointer';

        // Per-card hover lerp
        for (let i = 0; i < this.credits.length; i++) {
            const inCard = this.hitboxes.cards[i] && this._isHit(tx, ty, this.hitboxes.cards[i]);
            if (inCard) this.cursor = 'pointer';
            this.anim.cardHovers[i] = lerpdt(this.anim.cardHovers[i], inCard ? 1 : 0, 0.2);
        }
    }

    // ─────────────────────────────────────────────────────── INPUT HOOKS ─

    _onMouseMove(tx, ty) {
        if (this.draggingScrollbar) {
            const ratio = (ty - this.contentY) / this.clipHeight;
            this.anim.targetScrollY = Math.max(0, Math.min(ratio * this.anim.maxScroll, this.anim.maxScroll));
        } else if (this.draggingList) {
            const delta = ty - this.dragStartY;
            this.anim.targetScrollY = Math.max(0, Math.min(this.dragStartScrollY - delta, this.anim.maxScroll));
        }
    }

    _onMouseDown(tx, ty) {
        const { w: bw } = this.dims;
        const trackW = 16;
        const trackX = bw / 2 - 14;
        const trackY = this.contentY;
        const trackH = this.clipHeight;

        if (this.anim.maxScroll > 0) {
            if (tx >= trackX - trackW / 2 && tx <= trackX + trackW / 2 && ty >= trackY && ty <= trackY + trackH) {
                // Click on scrollbar track
                this.draggingScrollbar = true;
                const ratio = (ty - trackY) / trackH;
                this.anim.targetScrollY = Math.max(0, Math.min(ratio * this.anim.maxScroll, this.anim.maxScroll));
            } else if (tx >= -bw / 2 && tx <= bw / 2 && ty >= trackY && ty <= trackY + trackH) {
                // Click-drag inside list content area
                this.draggingList      = true;
                this.dragStartY        = ty;
                this.dragStartScrollY  = this.anim.targetScrollY;
            }
        }
    }

    _onMouseUp(tx, ty) {
        this.draggingScrollbar = false;
        this.draggingList      = false;
    }

    handleMouseWheel(deltaY) {
        if (!this.isVisible) return;
        this.anim.targetScrollY = Math.max(0, Math.min(this.anim.targetScrollY + deltaY * 0.8, this.anim.maxScroll));
    }

    _onKeyDown(key) {
        if (key === 'ArrowUp')   this.anim.targetScrollY = Math.max(0, this.anim.targetScrollY - 100);
        if (key === 'ArrowDown') this.anim.targetScrollY = Math.min(this.anim.maxScroll, this.anim.targetScrollY + 100);
    }

    // ──────────────────────────────────────────────────────────── DRAW ────

    drawContent(ctx, bw, bh) {
        this._drawCards(ctx, bw, bh);
        this._drawScrollbar(ctx, bw, bh);
    }

    _drawCards(ctx, bw, bh) {
        const { contentY, clipHeight, listWidth, listX } = this;
        const sf = this.scaleFactor;

        ctx.save();
        ctx.beginPath();
        ctx.rect(listX - 10, contentY, listWidth + 20, clipHeight);
        ctx.clip();

        this.hitboxes.cards = [];

        for (let i = 0; i < this.credits.length; i++) {
            const cardY = contentY + i * (this.cardHeight + this.cardGap) - this.anim.scrollY;

            // Frustum cull
            if (cardY > contentY + clipHeight || cardY + this.cardHeight < contentY) {
                this.hitboxes.cards[i] = null;
                continue;
            }

            const data     = this.credits[i];
            const hoverAmt = this.anim.cardHovers[i];

            ctx.save();
            ctx.translate(0, -hoverAmt * 4);

            // Brutalist orange drop shadow
            ctx.fillStyle = '#ff9800';
            ctx.fillRect(listX + 6, cardY + 6, listWidth, this.cardHeight);

            // Card body
            ctx.fillStyle   = '#121215';
            ctx.strokeStyle = hoverAmt > 0.01 ? '#00f0ff' : '#222228';
            ctx.lineWidth   = 3;
            ctx.fillRect  (listX, cardY, listWidth, this.cardHeight);
            ctx.strokeRect(listX, cardY, listWidth, this.cardHeight);

            this.hitboxes.cards[i] = { x: listX, y: cardY, w: listWidth, h: this.cardHeight };

            // ── Avatar image ──────────────────────────────────────────────
            const padY   = (this.cardHeight - 110) / 2;
            const imgSize = 110;
            const imgX   = listX + 16;
            const imgY   = cardY + padY;

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(imgX, imgY, imgSize, imgSize, 6);
            ctx.clip();

            const img = (typeof AssetManager !== 'undefined' && data.image)
                ? AssetManager.get(data.image) : null;

            if (img && img.complete && img.naturalWidth !== 0) {
                ctx.drawImage(img, imgX, imgY, imgSize, imgSize);
            } else {
                const colors = ['#f1c40f', '#9b59b6', '#2ecc71'];
                ctx.fillStyle = colors[i % colors.length];
                ctx.fillRect(imgX, imgY, imgSize, imgSize);
                ctx.fillStyle    = '#ffffff';
                ctx.font         = 'bold 36px "Courier New", monospace';
                ctx.textAlign    = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(data.name.charAt(0), imgX + imgSize / 2, imgY + imgSize / 2);
            }
            ctx.restore();

            ctx.strokeStyle = hoverAmt > 0.01 ? '#00f0ff' : '#ff007f';
            ctx.lineWidth   = 2;
            ctx.strokeRect(imgX, imgY, imgSize, imgSize);

            // ── Text panel ────────────────────────────────────────────────
            const textX   = listX + 142;
            let   textRow = cardY + 16;

            ctx.fillStyle    = '#ffffff';
            ctx.font         = `bold ${Math.round(18 * sf)}px "Courier New", Courier, monospace`;
            ctx.textAlign    = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(data.name.toUpperCase(), textX, textRow);

            textRow += 24;
            ctx.fillStyle = '#ffe600';
            ctx.font      = `bold ${Math.round(11 * sf)}px "Courier New", Courier, monospace`;
            ctx.fillText(`// STATUS: ${data.title.toUpperCase()}`, textX, textRow);

            textRow += 18;
            ctx.fillStyle = '#00f0ff';
            ctx.font      = `bold ${Math.round(10 * sf)}px "Courier New", Courier, monospace`;
            ctx.fillText(`ROLES: [${data.roles.join(', ').toUpperCase()}]`, textX, textRow);

            textRow += 18;
            ctx.fillStyle = '#8a8a9a';
            ctx.font      = `italic ${Math.round(11 * sf)}px "Courier New", Courier, monospace`;
            this._wrapText(ctx, `"${data.flavor}"`, textX, textRow, listWidth - 160, 14);

            ctx.restore();
        }

        ctx.restore();
    }

    _drawScrollbar(ctx, bw, bh) {
        if (this.anim.maxScroll <= 0) return;

        const trackW = 6;
        const trackH = this.clipHeight;
        const trackX = bw / 2 - 14;
        const trackY = this.contentY;

        // Track backing
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(trackX, trackY, trackW, trackH);

        // Thumb
        const thumbH = Math.max(30, (this.clipHeight / (this.clipHeight + this.anim.maxScroll)) * trackH);
        const thumbY = trackY + (this.anim.scrollY / this.anim.maxScroll) * (trackH - thumbH);

        ctx.fillStyle = this.scrollbarHovered ? '#ff007f' : '#00f0ff';
        ctx.fillRect(trackX - 1, thumbY, trackW + 2, thumbH);
    }

    _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '', currentY = y;
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            if (ctx.measureText(testLine).width > maxWidth && n > 0) {
                ctx.fillText(line, x, currentY);
                line      = words[n] + ' ';
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, currentY);
    }
}