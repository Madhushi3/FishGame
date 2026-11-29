// Sound API Client Service
// Integrates with Backend Sound REST API (/api/sounds) powered by Freesound.org API v2

const DEFAULT_AUDIO_CATALOG = {
    click: '/api/sounds/stream/click',
    matchStart: '/api/sounds/stream/whistle',
    gameStartJingle: '/api/sounds/stream/win',
    swimStroke: '/api/sounds/stream/swim-stroke',
    fishCollect: '/api/sounds/stream/beep',
    bubble: '/api/sounds/stream/beep',
    coin: '/api/sounds/stream/coin',
    chestOpen: '/api/sounds/stream/chest-open',
    obstacleHit: '/api/sounds/stream/thud',
    mineExplosion: '/api/sounds/stream/explosion',
    anchorHit: '/api/sounds/stream/metal-hit',
    seaweedHit: '/api/sounds/stream/splash',
    splash: '/api/sounds/stream/splash',
    correct: '/api/sounds/stream/correct',
    incorrect: '/api/sounds/stream/wrong',
    fanfare: '/api/sounds/stream/win',
    victory: '/api/sounds/stream/win',
    lose: '/api/sounds/stream/game-over',
    chomp: '/api/sounds/stream/beep',
};

class SoundService {
    soundEnabled = true;
    musicEnabled = true;
    audioCache = {};
    isInitialized = false;
    synthCtx = null;

    constructor() {
        if (typeof window !== 'undefined') {
            this.initAudio();
            const unlock = () => {
                this.unlockAudio();
                window.removeEventListener('pointerdown', unlock);
                window.removeEventListener('keydown', unlock);
            };
            window.addEventListener('pointerdown', unlock, { passive: true });
            window.addEventListener('keydown', unlock, { passive: true });
        }
    }

    unlockAudio() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                if (!this.synthCtx) {
                    this.synthCtx = new AudioCtx();
                }
                if (this.synthCtx.state === 'suspended') {
                    this.synthCtx.resume();
                }
            }
        } catch {
            // ignore
        }
    }

    async initAudio() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        let soundMap = DEFAULT_AUDIO_CATALOG;

        // Fetch dynamic sound catalog from Sound REST API
        try {
            const res = await fetch('/api/sounds');
            if (res.ok) {
                const data = await res.json();
                if (data.success && data.sounds) {
                    const fetchedMap = {};
                    Object.keys(data.sounds).forEach((key) => {
                        fetchedMap[key] = data.sounds[key].streamUrl || `/api/sounds/stream/${data.sounds[key].role || key}`;
                    });
                    soundMap = { ...DEFAULT_AUDIO_CATALOG, ...fetchedMap };
                    console.log('📡 Sound REST API connected! Total API endpoints:', Object.keys(fetchedMap).length);
                }
            }
        } catch {
            console.warn('Sound API using default stream endpoints');
        }

        // Preload audio streams from Sound API for 0ms latency
        Object.keys(soundMap).forEach((key) => {
            try {
                const audio = new Audio();
                audio.src = soundMap[key];
                audio.preload = 'auto';
                this.audioCache[key] = audio;
            } catch (e) {
                console.warn(`Could not preload API sound ${key}:`, e);
            }
        });
    }

    playSound(key, volume = 0.6) {
        if (!this.soundEnabled || typeof window === 'undefined') return;

        try {
            let audio = this.audioCache[key];

            if (!audio) {
                const url = DEFAULT_AUDIO_CATALOG[key] || `/api/sounds/stream/${key}`;
                audio = new Audio(url);
                this.audioCache[key] = audio;
            }

            const playInstance = audio.cloneNode();
            playInstance.volume = volume;
            const promise = playInstance.play();
            if (promise !== undefined) {
                promise.catch(() => {
                    // Fallback to local audio file or synth
                    this.playFallback(key, volume);
                });
            }
        } catch {
            this.playFallback(key, volume);
        }
    }

    playFallback(key, volume = 0.6) {
        try {
            // Local fallback audio
            const localMap = {
                fishCollect: '/audio/beep.wav',
                matchStart: '/audio/whistle.wav',
                swimStroke: '/audio/swim-stroke.wav',
                coin: '/audio/coin.wav',
                chestOpen: '/audio/chest-open.wav',
                obstacleHit: '/audio/thud.wav',
                mineExplosion: '/audio/explosion.wav',
                anchorHit: '/audio/metal-hit.wav',
                seaweedHit: '/audio/splash.wav',
                correct: '/audio/correct.wav',
                incorrect: '/audio/wrong.wav',
                fanfare: '/audio/win.wav',
                victory: '/audio/win.wav',
                lose: '/audio/game-over.wav',
                click: '/audio/click.wav',
            };
            const fallbackUrl = localMap[key];
            if (fallbackUrl) {
                const a = new Audio(fallbackUrl);
                a.volume = volume;
                a.play().catch(() => this.playSynthFallback(key));
            } else {
                this.playSynthFallback(key);
            }
        } catch {
            this.playSynthFallback(key);
        }
    }

    playSynthFallback(key) {
        if (!this.soundEnabled || typeof window === 'undefined') return;
        this.unlockAudio();
        if (!this.synthCtx) return;

        try {
            const now = this.synthCtx.currentTime;
            const osc = this.synthCtx.createOscillator();
            const gain = this.synthCtx.createGain();

            if (key === 'fishCollect' || key === 'bubble' || key === 'chomp') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(659.25, now);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.connect(gain);
                gain.connect(this.synthCtx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (key === 'matchStart') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(2400, now);
                osc.frequency.exponentialRampToValueAtTime(2800, now + 0.15);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                osc.connect(gain);
                gain.connect(this.synthCtx.destination);
                osc.start(now);
                osc.stop(now + 0.35);
            } else if (key === 'mineExplosion') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(90, now);
                osc.frequency.exponentialRampToValueAtTime(25, now + 0.4);
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                osc.connect(gain);
                gain.connect(this.synthCtx.destination);
                osc.start(now);
                osc.stop(now + 0.4);
            } else if (key === 'coin') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(987.77, now);
                osc.frequency.setValueAtTime(1318.51, now + 0.08);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
                osc.connect(gain);
                gain.connect(this.synthCtx.destination);
                osc.start(now);
                osc.stop(now + 0.25);
            } else if (key === 'obstacleHit' || key === 'thud') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(130, now);
                osc.frequency.exponentialRampToValueAtTime(35, now + 0.18);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.connect(gain);
                gain.connect(this.synthCtx.destination);
                osc.start(now);
                osc.stop(now + 0.18);
            }
        } catch {
            // ignore
        }
    }

    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
    }

    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
    }

    isSoundEnabled() {
        return this.soundEnabled;
    }

    isMusicEnabled() {
        return this.musicEnabled;
    }

    // Trigger Methods
    playMatchStart() {
        this.playSound('matchStart', 0.85);
    }

    playFishCollect() {
        this.playSound('fishCollect', 0.65);
    }

    playBubble() {
        this.playSound('fishCollect', 0.65);
    }

    playSwimStroke() {
        this.playSound('swimStroke', 0.45);
    }

    playMineExplosion() {
        this.playSound('mineExplosion', 0.95);
    }

    playAnchorHit() {
        this.playSound('anchorHit', 0.85);
    }

    playObstacleHit(obstacleType = '') {
        if (obstacleType === 'deep_mine') {
            this.playMineExplosion();
        } else if (obstacleType === 'rusted_anchor') {
            this.playAnchorHit();
        } else if (obstacleType === 'seaweed') {
            this.playSound('seaweedHit', 0.65);
        } else {
            this.playSound('obstacleHit', 0.85);
        }
    }

    playCoin() {
        this.playSound('coin', 0.65);
    }

    playCorrect() {
        this.playSound('correct', 0.7);
    }

    playIncorrect() {
        this.playSound('incorrect', 0.65);
    }

    playFanfare() {
        this.playSound('fanfare', 0.8);
    }

    playClick() {
        this.playSound('click', 0.5);
    }

    playSplash() {
        this.playSound('splash', 0.6);
    }

    playChomp() {
        this.playSound('chomp', 0.6);
    }

    playChestOpen() {
        this.playSound('chestOpen', 0.75);
    }

    playLose() {
        this.playSound('lose', 0.8);
    }

    playVictory() {
        this.playSound('victory', 0.8);
    }
}

export const soundService = new SoundService();
export default soundService;
