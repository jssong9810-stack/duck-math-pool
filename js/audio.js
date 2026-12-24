/* Original audio for 꽥! 수학 수영장. See assets/audio/CREDITS.txt. */
const FILES = new Set(['poolside', 'rooftop', 'water', 'splash', 'correct', 'discover', 'purchase', 'slide', 'quack', 'robot', 'party']);
const EFFECT_GAIN = { splash: .88, correct: .53, discover: .70, purchase: .57, slide: .62, quack: .50, robot: .46, party: .67 };

export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicBus = null;
    this.ambientBus = null;
    this.fxBus = null;
    this.buffers = new Map();
    this.loads = new Map();
    this.scene = 'garden';
    this.muted = false;
    this.volume = .68;
    this.unlocked = false;
    this.music = null;
    this.ambience = null;
    this.musicRequest = 0;
    this.epoch = 0;
    this.lastPlayed = new Map();
    this.activeFX = new Set();
    this._unlockPromise = null;
    try {
      this.muted = localStorage.getItem('duck-pool-audio-muted-v1') === '1';
      const saved = localStorage.getItem('duck-pool-audio-volume-v1');
      if (saved !== null && Number.isFinite(Number(saved))) this.volume = Math.min(1, Math.max(0, Number(saved)));
    } catch (_) { /* Storage can be unavailable in a private browsing session. */ }
    this._visibility = () => {
      if (!this.context || !this.unlocked) return;
      if (document.hidden) this.context.suspend().catch(() => {});
      else this.context.resume().catch(() => {});
    };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this._visibility);
  }

  async unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return false;
    if (!this.context) {
      this.context = new Context({ latencyHint: 'interactive' });
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.context.destination);
      this.musicBus = this.context.createGain();
      this.musicBus.gain.value = .40;
      this.musicBus.connect(this.master);
      this.ambientBus = this.context.createGain();
      this.ambientBus.gain.value = .19;
      this.ambientBus.connect(this.master);
      this.fxBus = this.context.createGain();
      this.fxBus.gain.value = .78;
      this.fxBus.connect(this.master);
    }
    await this.context.resume().catch(() => {});
    if (this.context.state !== 'running') return false;
    this.unlocked = true;
    if (!this._unlockPromise) {
      this.epoch = this.context.currentTime;
      this._unlockPromise = Promise.allSettled([
        this._switchMusic(this.scene === 'rooftop' ? 'rooftop' : 'poolside'),
        this._startAmbience(),
        ...Object.keys(EFFECT_GAIN).map(name => this._load(name)),
      ]).then(() => true);
    }
    // Loading/decoding continues in the background; Start never waits on audio.
    return true;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._setMaster();
    try { localStorage.setItem('duck-pool-audio-muted-v1', this.muted ? '1' : '0'); } catch (_) {}
    return this.muted;
  }

  setVolume(volume) {
    const value = Number(volume);
    if (!Number.isFinite(value)) return this.volume;
    this.volume = Math.min(1, Math.max(0, value));
    this._setMaster();
    try { localStorage.setItem('duck-pool-audio-volume-v1', String(this.volume)); } catch (_) {}
    return this.volume;
  }

  _setMaster() {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, .045);
  }

  setScene(scene) {
    if (!['garden', 'waterpark', 'rooftop', 'blossom', 'snow', 'space'].includes(scene)) return;
    if (scene === 'space') scene = 'rooftop';
    this.scene = scene;
    if (!this.context || !this.unlocked) return;
    const now = this.context.currentTime;
    this.musicBus.gain.setTargetAtTime(scene === 'rooftop' ? .44 : scene === 'waterpark' ? .43 : .40, now, .55);
    this.ambientBus.gain.setTargetAtTime(scene === 'rooftop' ? .13 : scene === 'waterpark' ? .23 : .19, now, .65);
    this._switchMusic(scene === 'rooftop' ? 'rooftop' : 'poolside').catch(() => {});
  }

  async _load(name) {
    if (!FILES.has(name)) return null;
    if (this.buffers.has(name)) return this.buffers.get(name);
    if (this.loads.has(name)) return this.loads.get(name);
    const promise = (async () => {
      const probe = typeof Audio !== 'undefined' ? new Audio() : null;
      const formats = ['mp3']; // 게시본에는 mp3만 싣는다(ogg는 외부 공유 검토 대상 형식이 아님)
      for (const ext of formats) {
        try {
          const response = await fetch(new URL(`../assets/audio/${name}.${ext}`, import.meta.url));
          if (!response.ok) continue;
          const bytes = await response.arrayBuffer();
          const buffer = await this.context.decodeAudioData(bytes);
          this.buffers.set(name, buffer);
          return buffer;
        } catch (_) { /* Try the alternate browser codec. */ }
      }
      return null;
    })();
    this.loads.set(name, promise);
    const result = await promise;
    if (!result) this.loads.delete(name);
    return result;
  }

  async _switchMusic(name) {
    const request = ++this.musicRequest;
    if (this.music?.name === name) return;
    const buffer = await this._load(name);
    if (!buffer || request !== this.musicRequest || !this.context) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(this.musicBus);
    const offset = Math.max(0, now - this.epoch) % buffer.duration;
    source.start(now + .025, offset);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 2.1);
    const previous = this.music;
    this.music = { name, source, gain };
    if (previous) {
      previous.gain.gain.cancelScheduledValues(now);
      previous.gain.gain.setTargetAtTime(0, now, .48);
      previous.source.stop(now + 2.5);
      previous.source.onended = () => { previous.source.disconnect(); previous.gain.disconnect(); };
    }
  }

  async _startAmbience() {
    if (this.ambience) return;
    const buffer = await this._load('water');
    if (!buffer || !this.context) return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.ambientBus);
    source.start();
    this.ambience = source;
  }

  play(name) {
    if (!(name in EFFECT_GAIN) || !this.context || !this.unlocked || this.muted) return;
    const now = this.context.currentTime;
    // Avoid overlapping every click / bobbing animation with an identical effect.
    const cooldown = name === 'quack' ? .7 : name === 'slide' ? .45 : .065;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < cooldown || this.activeFX.size > 14) return;
    this.lastPlayed.set(name, now);
    this._load(name).then(buffer => {
      if (!buffer || !this.context || this.muted) return;
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = buffer;
      // A little organic variation for environmental sounds; rewards stay in tune.
      if (['splash', 'slide', 'quack'].includes(name)) source.playbackRate.value = .965 + Math.random() * .07;
      gain.gain.value = EFFECT_GAIN[name];
      source.connect(gain);
      gain.connect(this.fxBus);
      this.activeFX.add(source);
      source.onended = () => { source.disconnect(); gain.disconnect(); this.activeFX.delete(source); };
      source.start();
    }).catch(() => {});
  }

  destroy() {
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this._visibility);
    for (const source of this.activeFX) { try { source.stop(); } catch (_) {} }
    try { this.music?.source.stop(); this.ambience?.stop(); } catch (_) {}
    this.activeFX.clear();
    this.context?.close().catch(() => {});
    this.context = null;
    this.unlocked = false;
  }
}
