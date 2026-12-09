/**
 * @file AudioController.ts
 * @description Audio controller managing HTML5 Audio playback for .wav music tracks and sound effects,
 * with race-safe track switching (preventing overlapping music) and pooled/throttled SFX playback.
 */

export class AudioController {
    private currentMusic: HTMLAudioElement | null = null;
    private currentMusicSrc: string | null = null;
    private activeMusicElements: Set<HTMLAudioElement> = new Set();
    private musicGeneration: number = 0;
    private pendingAutoplayUnlock: boolean = false;
    private masterVolume: number = 0.7;
    private musicVolume: number = 0.6;
    private sfxVolume: number = 0.8;
    private muted: boolean = false;

    // Pool and throttle SFX elements to prevent memory leaks and audio thread saturation
    private sfxCache: Map<string, HTMLAudioElement> = new Map();
    private lastSfxPlayedAt: Map<string, number> = new Map();
    private readonly sfxCooldownMs = 45;

    public setVolumes(
        masterVolume: number,
        musicVolume: number,
        sfxVolume: number,
        muted: boolean
    ): void {
        this.masterVolume = Math.max(0, Math.min(1, masterVolume));
        this.musicVolume = Math.max(0, Math.min(1, musicVolume));
        this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
        this.muted = muted;

        const effectiveVol = this.getEffectiveMusicVolume();
        if (this.currentMusic) {
            this.currentMusic.volume = effectiveVol;
            if (effectiveVol <= 0) {
                try {
                    this.currentMusic.pause();
                } catch {}
            } else if (this.currentMusic.paused && this.currentMusicSrc) {
                this.currentMusic.play().catch(() => {});
            }
        }
    }

    private getEffectiveMusicVolume(): number {
        if (this.muted) return 0;
        return Math.max(0, Math.min(1, this.masterVolume * this.musicVolume));
    }

    private getEffectiveSfxVolume(): number {
        if (this.muted) return 0;
        return Math.max(0, Math.min(1, this.masterVolume * this.sfxVolume));
    }

    public playMusic(src: string): void {
        if (!src) return;
        const effectiveVol = this.getEffectiveMusicVolume();

        if (this.currentMusicSrc === src && this.currentMusic) {
            this.currentMusic.volume = effectiveVol;
            if (effectiveVol <= 0) {
                try {
                    this.currentMusic.pause();
                } catch {}
            } else if (this.currentMusic.paused) {
                this.currentMusic.play().catch(() => {});
            }
            return;
        }

        this.stopMusic();
        const gen = ++this.musicGeneration;

        try {
            const audio = new Audio(src);
            audio.loop = true;
            audio.volume = effectiveVol;
            this.currentMusic = audio;
            this.currentMusicSrc = src;
            this.activeMusicElements.add(audio);

            if (effectiveVol <= 0) {
                return;
            }

            const playPromise = audio.play();
            if (playPromise && typeof playPromise.then === "function") {
                playPromise
                    .then(() => {
                        // If track changed, stopped, or muted while play() was resolving, immediately halt this stream
                        if (
                            this.musicGeneration !== gen ||
                            this.currentMusic !== audio ||
                            this.getEffectiveMusicVolume() <= 0
                        ) {
                            try {
                                audio.pause();
                                audio.currentTime = 0;
                                if (this.musicGeneration !== gen) {
                                    audio.removeAttribute("src");
                                    audio.load();
                                    this.activeMusicElements.delete(audio);
                                }
                            } catch {}
                        }
                    })
                    .catch(() => {
                        // Browser autoplay policy blocked initial play; retry on first user gesture
                        if (!this.pendingAutoplayUnlock && typeof window !== "undefined") {
                            this.pendingAutoplayUnlock = true;
                            const unlock = () => {
                                this.pendingAutoplayUnlock = false;
                                window.removeEventListener("pointerdown", unlock);
                                window.removeEventListener("keydown", unlock);
                                if (this.currentMusic && this.currentMusic.paused && this.getEffectiveMusicVolume() > 0) {
                                    this.currentMusic.play().catch(() => {});
                                }
                            };
                            window.addEventListener("pointerdown", unlock, { once: true });
                            window.addEventListener("keydown", unlock, { once: true });
                        }
                    });
            }
        } catch {
            // Ignore autoplay or missing asset errors
        }
    }

    public stopMusic(): void {
        this.musicGeneration++;
        for (const audio of this.activeMusicElements) {
            try {
                audio.pause();
                audio.currentTime = 0;
                audio.removeAttribute("src");
                audio.load();
            } catch {}
        }
        this.activeMusicElements.clear();
        this.currentMusic = null;
        this.currentMusicSrc = null;
    }

    public playSfx(src: string): void {
        if (!src || this.muted) return;
        const vol = this.getEffectiveSfxVolume();
        if (vol <= 0) return;

        const now = performance.now();
        const lastPlayed = this.lastSfxPlayedAt.get(src) ?? 0;
        if (now - lastPlayed < this.sfxCooldownMs) {
            return;
        }
        this.lastSfxPlayedAt.set(src, now);

        try {
            let audio = this.sfxCache.get(src);
            if (!audio) {
                audio = new Audio(src);
                if (this.sfxCache.size >= 40) {
                    const oldestKey = this.sfxCache.keys().next().value;
                    if (oldestKey) this.sfxCache.delete(oldestKey);
                }
                this.sfxCache.set(src, audio);
            } else {
                audio.currentTime = 0;
            }
            audio.volume = vol;
            audio.play().catch(() => {});
        } catch {
            // Ignore missing/empty placeholder audio errors
        }
    }
}

export const audioController = new AudioController();
