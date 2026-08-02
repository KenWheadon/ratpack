/**
 * SettingsPopup — extends BasePopup
 * 
 * Configures audio settings (Mute, Music Volume, SFX Volume) and provides
 * navigation buttons to open HelpCarousel and CreditsPopup.
 * Achievements references have been completely removed as requested.
 */
class SettingsPopup extends BasePopup {
    constructor(config = {}, callbacks = {}) {
        // Callbacks
        const onHelp    = callbacks.onHelp    || (() => { });
        const onCredits = callbacks.onCredits || (() => { });
        const onClose   = callbacks.onClose   || (() => { });
        const onVolume  = callbacks.onVolumeChange || (() => { });

        super({
            ...config,
            title: 'SETTINGS',
            dialogWidth: 540,
            dialogHeight: 660,
            onCloseButton: onClose,
            buttons: [
                {
                    text: 'HELP',
                    themeColor: '#39ff14',
                    glowColor: '#00ff66',
                    getPosition: (dw, dh, sf) => ({
                        x: 0,
                        y: dh * 0.26,
                        w: dw * 0.85,
                        h: (dw < 400 ? 48 : 54 * sf)
                    }),
                    callback: onHelp
                },
                {
                    text: 'CREDITS',
                    themeColor: '#2196f3',
                    glowColor: '#00f0ff',
                    getPosition: (dw, dh, sf) => ({
                        x: 0,
                        y: dh * 0.38,
                        w: dw * 0.85,
                        h: (dw < 400 ? 48 : 54 * sf)
                    }),
                    callback: onCredits
                }
            ]
        });

        this.onVolumeChange = onVolume;

        // Default Volume States
        this.isMuted   = false;
        this.bgVolume  = 0.5;
        this.sfxVolume = 0.7;

        // Interactive Drag & Hover States
        this.draggingBG     = false;
        this.draggingSFX    = false;
        this.hoveredElement = null; // 'mute', 'bgSlider', 'sfxSlider'

        this.hitboxes = {};
    }

    recalculateLayout() {
        super.recalculateLayout();

        const dw = this.dims.w;
        const dh = this.dims.h;

        this.row1Y = -dh * 0.28; // Mute option row
        this.row2Y = -dh * 0.10; // Music volume slider row
        this.row3Y = dh * 0.08;  // SFX volume slider row

        this.hitboxes = {
            mute: {
                x: dw * 0.18,
                y: this.row1Y,
                w: 140,
                h: 44
            },
            bgSlider: {
                x: 0,
                y: this.row2Y + 8,
                w: dw * 0.84,
                h: 48,
                startX: -dw * 0.42,
                width: dw * 0.84
            },
            sfxSlider: {
                x: 0,
                y: this.row3Y + 8,
                w: dw * 0.84,
                h: 48,
                startX: -dw * 0.42,
                width: dw * 0.84
            }
        };
    }

    _onUpdate(dt, lerpdt) {
        if (this.hoveredElement === 'mute' || this.hoveredElement === 'bgSlider' || this.hoveredElement === 'sfxSlider') {
            this.cursor = 'pointer';
        }
    }

    _onMouseMove(tx, ty) {
        const bgBox = this.hitboxes.bgSlider;
        const sfxBox = this.hitboxes.sfxSlider;

        if (this.draggingBG && bgBox) {
            const val = (tx - bgBox.startX) / bgBox.width;
            this.bgVolume = Math.max(0, Math.min(1, val));
            this.onVolumeChange('bg', this.bgVolume);
        } else if (this.draggingSFX && sfxBox) {
            const val = (tx - sfxBox.startX) / sfxBox.width;
            this.sfxVolume = Math.max(0, Math.min(1, val));
            this.onVolumeChange('sfx', this.sfxVolume);
        }

        this.hoveredElement = null;
        for (const [key, box] of Object.entries(this.hitboxes)) {
            if (this.isPointInLocalRect(tx, ty, box.x, box.y, box.w, box.h)) {
                this.hoveredElement = key;
                break;
            }
        }
    }

    _onMouseDown(tx, ty) {
        const bgBox = this.hitboxes.bgSlider;
        const sfxBox = this.hitboxes.sfxSlider;

        if (this.hoveredElement === 'mute') {
            this.isMuted = !this.isMuted;
            this.onVolumeChange('mute', this.isMuted);
        } else if (this.hoveredElement === 'bgSlider' && bgBox) {
            this.draggingBG = true;
            const val = (tx - bgBox.startX) / bgBox.width;
            this.bgVolume = Math.max(0, Math.min(1, val));
            this.onVolumeChange('bg', this.bgVolume);
        } else if (this.hoveredElement === 'sfxSlider' && sfxBox) {
            this.draggingSFX = true;
            const val = (tx - sfxBox.startX) / sfxBox.width;
            this.sfxVolume = Math.max(0, Math.min(1, val));
            this.onVolumeChange('sfx', this.sfxVolume);
        }
    }

    _onMouseUp(tx, ty) {
        this.draggingBG = false;
        this.draggingSFX = false;
    }

    isPointInLocalRect(lx, ly, rx, ry, rw, rh) {
        return lx > rx - rw / 2 &&
            lx < rx + rw / 2 &&
            ly > ry - rh / 2 &&
            ly < ry + rh / 2;
    }

    drawContent(ctx, dw, dh) {
        const sf = this.scaleFactor;

        // Standard Row Typography
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(12 * sf)}px "Courier New", Courier, monospace`;
        ctx.textAlign = 'left';

        // ─────────────────────────────────────────────────────────
        // ROW 1: MUTE SYSTEM
        // ─────────────────────────────────────────────────────────
        ctx.fillText('MUTE ALL AUDIO', -dw * 0.4, this.row1Y);

        const muteBox = this.hitboxes.mute;
        if (muteBox) {
            ctx.save();
            ctx.translate(muteBox.x, muteBox.y);

            // Solid track backing
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 3;
            ctx.fillRect(-muteBox.w / 2, -muteBox.h / 2, muteBox.w, muteBox.h);
            ctx.strokeRect(-muteBox.w / 2, -muteBox.h / 2, muteBox.w, muteBox.h);

            // Backdrop indicator text
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.font = 'bold 11px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('LIVE', -muteBox.w / 4, 0);
            ctx.fillText('MUTED', muteBox.w / 4, 0);

            // Slide Handle Block
            const handleW = muteBox.w / 2 - 6;
            const handleH = muteBox.h - 8;
            const toggleTargetX = this.isMuted ? (muteBox.w / 4) : (-muteBox.w / 4);

            ctx.fillStyle = this.isMuted ? '#ff007f' : '#39ff14';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.fillRect(toggleTargetX - handleW / 2, -handleH / 2, handleW, handleH);
            ctx.strokeRect(toggleTargetX - handleW / 2, -handleH / 2, handleW, handleH);

            // Handle Switch Label
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 11px "Courier New", monospace';
            ctx.fillText(this.isMuted ? 'ON' : 'OFF', toggleTargetX, 0);
            ctx.restore();
        }

        // ─────────────────────────────────────────────────────────
        // ROW 2 & 3: SLIDER INPUT PLATES (Music & SFX)
        // ─────────────────────────────────────────────────────────
        const drawSlider = (label, value, yPos, isHovered, isDragging, key) => {
            const sBox = this.hitboxes[key];
            if (!sBox) return;

            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.round(18 * sf)}px "Courier New", Courier, monospace`;
            ctx.textAlign = 'left';
            ctx.fillText(label, sBox.startX, yPos - 22);

            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 3;
            ctx.fillRect(sBox.startX, yPos - 12, sBox.width, 24);
            ctx.strokeRect(sBox.startX, yPos - 12, sBox.width, 24);

            if (value > 0) {
                const fillWidth = value * sBox.width;
                const grad = ctx.createLinearGradient(sBox.startX, 0, sBox.startX + fillWidth, 0);
                if (key === 'bgSlider') {
                    grad.addColorStop(0, '#ff007f');
                    grad.addColorStop(1, '#ff00aa');
                } else {
                    grad.addColorStop(0, '#00f0ff');
                    grad.addColorStop(1, '#39ff14');
                }
                ctx.fillStyle = grad;
                ctx.fillRect(sBox.startX + 1.5, yPos - 10.5, fillWidth - 3, 21);
            }

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.lineWidth = 1;
            for (let step = 1; step < 10; step++) {
                const tickX = sBox.startX + (sBox.width / 10) * step;
                ctx.beginPath();
                ctx.moveTo(tickX, yPos - 11);
                ctx.lineTo(tickX, yPos + 11);
                ctx.stroke();
            }

            const handleX = sBox.startX + value * sBox.width;
            ctx.save();
            ctx.translate(handleX, yPos);
            ctx.rotate(Math.PI / 4);

            if (isHovered || isDragging) {
                ctx.shadowColor = (key === 'bgSlider') ? '#ff007f' : '#00f0ff';
                ctx.shadowBlur = 10;
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = (key === 'bgSlider') ? '#ff007f' : '#00f0ff';
                ctx.lineWidth = 3;
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = 2.5;
            }

            const ds = 14 * sf;
            ctx.fillRect(-ds, -ds, ds * 2, ds * 2);
            ctx.strokeRect(-ds, -ds, ds * 2, ds * 2);
            ctx.restore();

            ctx.fillStyle = (key === 'bgSlider') ? '#ff007f' : '#00f0ff';
            ctx.font = `bold ${Math.round(16 * sf)}px "Courier New", Courier, monospace`;
            ctx.textAlign = 'right';
            ctx.fillText(`${Math.round(value * 100)}%`, sBox.startX + sBox.width, yPos - 22);
        };

        drawSlider('MUSIC VOLUME', this.bgVolume, this.row2Y, this.hoveredElement === 'bgSlider', this.draggingBG, 'bgSlider');
        drawSlider('SFX VOLUME', this.sfxVolume, this.row3Y, this.hoveredElement === 'sfxSlider', this.draggingSFX, 'sfxSlider');

        // Cyber Bottom Panel Separator
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-dw * 0.42, dh * 0.18);
        ctx.lineTo(dw * 0.42, dh * 0.18);
        ctx.stroke();
    }
}