/**
 * GameManager
 * 
 * Orchestrator for the Rat Merchant game.
 * ┌──────────────────────── State Machine ─────────────────────────────────┐
 * │  LOADING → START → HUB ↔ PREP → TRAVEL → HUB (loop)                   │
 * │                     ↕                                                  │
 * │                   MARKET                                               │
 * └────────────────────────────────────────────────────────────────────────┘
 * Supports overlay popups (SettingsPopup, HelpCarousel, CreditsPopup, GamePopup).
 */
class GameManager {
  constructor(config = {}) {
    this._canvasId = config.canvasId || 'gameCanvas';
    this._width = window.innerWidth;
    this._height = window.innerHeight;
    this._canvas = null;
    this._ctx = null;
    this._assets = config.assets || [];

    // State machine
    this._state = 'LOADING';

    this._components = config.components || {};
    this._popups = config.popups || {}; // { settings, help, credits, gamePopup }
    this._layout = config.layout || {};
    this._onResizeCallback = config.onResize || null;

    // Optional Loader/Neon Configs
    this._loadingNeon = config.loadingNeon || null;
    this._loaderConfig = config.loaderConfig || {};
    this._loader = null;

    this._rafId = null;
    this._lastTime = null;
    this._running = false;
    this.onAssetsLoaded = config.onAssetsLoaded || null;

    this._boundMouseMove = this._onMouseMove.bind(this);
    this._boundMouseDown = this._onMouseDown.bind(this);
    this._boundMouseUp = this._onMouseUp.bind(this);
    this._boundMouseClick = this._onMouseClick.bind(this);
    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundResize = this.resize.bind(this);
  }

  init() {
    this._canvas = document.getElementById(this._canvasId);
    this._width = window.innerWidth;
    this._height = window.innerHeight;
    this._canvas.width = this._width;
    this._canvas.height = this._height;
    this._ctx = this._canvas.getContext('2d');

    if (typeof GameLoader !== 'undefined') {
      this._loader = new GameLoader({ width: this._width, height: this._height, ...this._loaderConfig });
      this._loader.start();
    }

    this._loadingNeon?.animateIn();
    this._attachInputListeners();
    window.addEventListener('resize', this._boundResize);
    this.resize();

    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loop.bind(this));

    AssetManager.load(
      this._assets,
      (pct) => this._loader?.setProgress(pct * 100),
      () => {
        this._loadingNeon?.animateOut();
        if (typeof this.onAssetsLoaded === 'function') this.onAssetsLoaded();
      }
    );
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this._width = w;
    this._height = h;

    if (this._canvas) {
      this._canvas.width = w;
      this._canvas.height = h;
    }

    if (typeof this._onResizeCallback === 'function') this._onResizeCallback(w, h);
    if (this._loadingNeon) this._loadingNeon.setPosition(w / 2, h * 0.18);
    if (this._loader && typeof this._loader.resize === 'function') this._loader.resize(w, h);

    for (const [name, component] of Object.entries(this._components)) {
      if (component && typeof component.resize === 'function') {
        const bounds = this._layout[name] || { x: 0, y: 0, w: w, h: h };
        component.resize(bounds.w || w, bounds.h || h);
      }
    }

    for (const popup of Object.values(this._popups)) {
      if (popup && typeof popup.resize === 'function') {
        popup.resize(w, h);
      }
    }
  }

  destroy() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._detachInputListeners();
    window.removeEventListener('resize', this._boundResize);
  }

  get state() { return this._state; }

  _loop(timestamp) {
    if (!this._running) return;
    const dt = Math.min((timestamp - this._lastTime) / 1000, 0.1);
    this._lastTime = timestamp;
    this._update(dt);
    this._draw();
    this._rafId = requestAnimationFrame(this._loop.bind(this));
  }

  _getActiveScreenKey() {
    const map = {
      'START': 'start',
      'HUB': 'hub',
      'PREP': 'prep',
      'TRAVEL': 'travel',
      'MARKET': 'market'
    };
    return map[this._state];
  }

  _getActivePopups() {
    const active = [];
    for (const popup of Object.values(this._popups)) {
      if (!popup) continue;
      // Check BasePopup subclasses or GamePopup
      const isVisible = popup.isVisible || (popup.anim && popup.anim.scale > 0.001) || popup.isOpen || popup.isTransitioning;
      if (isVisible) {
        active.push(popup);
      }
    }
    return active;
  }

  _update(dt) {
    this._loadingNeon?.update(dt);
    if (this._state === 'LOADING') {
      this._loader?.update(dt);
    } else {
      const activeScreen = this._getActiveScreenKey();
      const comp = this._components[activeScreen];
      if (comp && typeof comp.update === 'function') comp.update(dt);

      // Update overlay popups
      for (const popup of Object.values(this._popups)) {
        if (popup && typeof popup.update === 'function') {
          popup.update(dt);
        }
      }
    }
  }

  _draw() {
    const ctx = this._ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this._width, this._height);

    if (this._state === 'LOADING') {
      this._loader?.draw(ctx, 0, 0);
      this._loadingNeon?.draw(ctx, 0, 0);
    } else {
      const activeScreen = this._getActiveScreenKey();
      const comp = this._components[activeScreen];
      if (comp && typeof comp.draw === 'function') {
        const bounds = this._layout[activeScreen] ?? { x: 0, y: 0 };
        comp.draw(ctx, bounds.x, bounds.y);
      }

      // Draw overlay popups on top
      for (const popup of Object.values(this._popups)) {
        if (popup && typeof popup.draw === 'function') {
          popup.draw(ctx, 0, 0);
        }
      }
    }
  }

  _transitionTo(nextState) {
    if (this._state === nextState) return;
    this._state = nextState;
    console.log(`[GameManager] State → ${nextState}`);
    this._onStateEnter(nextState);
  }

  _onStateEnter(state) {
    const activeScreen = this._getActiveScreenKey();
    if (!activeScreen) return;

    const comp = this._components[activeScreen];
    if (comp && typeof comp.reset === 'function') {
      comp.reset();
    }
  }

  _attachInputListeners() {
    const c = this._canvas;
    c.addEventListener('mousemove', this._boundMouseMove);
    c.addEventListener('mousedown', this._boundMouseDown);
    c.addEventListener('mouseup', this._boundMouseUp);
    c.addEventListener('click', this._boundMouseClick);
    window.addEventListener('keydown', this._boundKeyDown);
  }

  _detachInputListeners() {
    const c = this._canvas;
    if (!c) return;
    c.removeEventListener('mousemove', this._boundMouseMove);
    c.removeEventListener('mousedown', this._boundMouseDown);
    c.removeEventListener('mouseup', this._boundMouseUp);
    c.removeEventListener('click', this._boundMouseClick);
    window.removeEventListener('keydown', this._boundKeyDown);
  }

  _canvasCoords(e) {
    const rect = this._canvas.getBoundingClientRect();
    const scaleX = this._width / rect.width;
    const scaleY = this._height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  _routeInput(handlerName, cx, cy) {
    if (this._state === 'LOADING') {
      if (this._loader && typeof this._loader[handlerName] === 'function') {
        this._loader[handlerName](cx, cy);
      }
      return;
    }

    // Check if any popup is active; if so, route input to topmost popup first
    const activePopups = this._getActivePopups();
    if (activePopups.length > 0) {
      // Prioritize top/last popup
      const topPopup = activePopups[activePopups.length - 1];
      if (typeof topPopup[handlerName] === 'function') {
        topPopup[handlerName](cx, cy);
      }

      // Update cursor style if popup provides it
      if (topPopup.getCursorStyle) {
        this._canvas.style.cursor = topPopup.getCursorStyle();
      }
      return;
    } else {
      this._canvas.style.cursor = 'default';
    }

    const activeScreen = this._getActiveScreenKey();
    const comp = this._components[activeScreen];
    if (comp && typeof comp[handlerName] === 'function') {
      const bounds = this._layout[activeScreen] ?? { x: 0, y: 0 };
      comp[handlerName](cx - bounds.x, cy - bounds.y);
    }
  }

  _onMouseMove(e) { const { x, y } = this._canvasCoords(e); this._routeInput('handleMouseMove', x, y); }
  _onMouseDown(e) { const { x, y } = this._canvasCoords(e); this._routeInput('handleMouseDown', x, y); }
  _onMouseUp(e) { const { x, y } = this._canvasCoords(e); this._routeInput('handleMouseUp', x, y); }
  _onMouseClick(e) { const { x, y } = this._canvasCoords(e); this._routeInput('handleMouseClick', x, y); }

  _onKeyDown(e) {
    const activePopups = this._getActivePopups();
    if (activePopups.length > 0) {
      const topPopup = activePopups[activePopups.length - 1];
      if (typeof topPopup.handleKeyDown === 'function') {
        topPopup.handleKeyDown(e.key);
      }
    }
  }
}