/**
 * SimpleAssetManager
 * Lightweight asset pre-loader for images and audio.
 */
class SimpleAssetManager {
  constructor() {
    this._registry = new Map();
    this._audioRegistry = new Map();
  }

  get MANIFEST() {
    return [
      // Images
      { key: 'bg-loading',        src: 'images/bg-loading.jpg' },
      { key: 'bg-main',           src: 'images/bg-main.jpg' },
      { key: 'bg-start',          src: 'images/bg-start.jpg' },
      { key: 'item-button',       src: 'images/item-button.webp' },
      { key: 'item-fakecheese',   src: 'images/item-fakecheese.webp' },
      { key: 'jessyjeankafka',    src: 'images/jessyjeankafka.jpg' },
      { key: 'kenwheadon',        src: 'images/kenwheadon.png' },
      { key: 'location-1',        src: 'images/location-1.webp' },
      { key: 'logo',              src: 'images/logo.webp' },
      { key: 'rat-idle',          src: 'images/rat-idle.webp' },
      { key: 'rat-sit',           src: 'images/rat-sit.webp' },
    ];
  }

  load(assetsArray, onProgress, onComplete) {
    if (!assetsArray || assetsArray.length === 0) {
      onProgress?.(1);
      onComplete?.();
      return;
    }

    const total = assetsArray.length;
    let loaded = 0;

    const settle = (key, asset, type) => {
      if (asset) {
        if (type === 'audio') this._audioRegistry.set(key, asset);
        else this._registry.set(key, asset);
      }
      loaded++;
      onProgress?.(loaded / total);
      if (loaded === total) onComplete?.();
    };

    for (const { key, src } of assetsArray) {
      const isAudio = /\.(mp3|wav|ogg|aac|m4a)$/i.test(src);
      if (isAudio) {
        const audio = new Audio();
        audio.preload = 'auto';
        let settled = false;
        audio.addEventListener('canplaythrough', () => {
          if (!settled) { settled = true; settle(key, audio, 'audio'); }
        });
        audio.addEventListener('error', () => {
          if (!settled) { settled = true; settle(key, null, 'audio'); }
        });
        audio.src = src;
      } else {
        const img = new Image();
        img.onload = () => settle(key, img, 'image');
        img.onerror = () => settle(key, null, 'image');
        img.src = src;
      }
    }
  }

  loadAllDefault(onProgress, onComplete) {
    this.load(this.MANIFEST, onProgress, onComplete);
  }

  get(key) { return this._registry.get(key) ?? null; }
  getAudio(key) { return this._audioRegistry.get(key) ?? null; }

  playAudio(key, options = {}) {
    const audio = this.getAudio(key);
    if (audio) {
      audio.volume = options.volume ?? 1.0;
      audio.loop = options.loop ?? false;
      audio.currentTime = 0;
      audio.play().catch(() => { });
    }
  }

  has(...keys) {
    return keys.every(k => {
      return (this._registry.has(k) && this._registry.get(k) !== null) ||
        (this._audioRegistry.has(k) && this._audioRegistry.get(k) !== null);
    });
  }

  clear() {
    this._registry.clear();
    this._audioRegistry.clear();
  }
}

const AssetManager = new SimpleAssetManager();