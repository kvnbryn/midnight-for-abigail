/**
 * Lush Dual-Channel Audio Engine for Midnight Capsule:
 *  1. Music channel: optional custom MP3 (config.musicUrl) OR an emotional
 *     multi-layered felt-piano + celesta + warm bass + soft string pad loop
 *     running smoothly on Web Audio API (~72 BPM).
 *  2. SFX channel: layered firework launches, booming pops + realistic sizzling
 *     crackle chorus, crystalline love/star chimes, magical photo materialize
 *     glissando, sand-dissolve shimmer, rising countdown ticks, and a grand
 *     3-strike bronze Clock Tower midnight bell toll.
 */
window.MidnightAudio = (function () {
  let ctx = null;
  let noiseBuffer = null;
  let musicGain = null;
  let musicDelayL = null;
  let musicDelayR = null;
  let sfxGain = null;
  let customAudioEl = null;
  let customFadeTimer = null;

  // YouTube IFrame Player state (Tier 1 soundtrack)
  let ytVideoId = "";
  let ytPlayer = null;
  let ytReady = false;
  let ytActive = false;
  let ytFadeTimer = null;
  let ytWatchdogTimer = null;
  let usingFallback = false;

  const CUSTOM_TARGET_VOL = 0.52;
  const YT_TARGET_VOL = 78;

  function extractYoutubeId(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    const match = raw.match(
      /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : "";
  }

  function clearYtWatchdog() {
    if (ytWatchdogTimer) {
      clearTimeout(ytWatchdogTimer);
      ytWatchdogTimer = null;
    }
  }

  function fadeYoutubeVolume(targetVol, durationMs, pauseOnZero) {
    if (!ytPlayer || !ytReady || typeof ytPlayer.setVolume !== "function") return;
    if (ytFadeTimer) {
      clearInterval(ytFadeTimer);
      ytFadeTimer = null;
    }
    let startVol = 0;
    try {
      startVol = typeof ytPlayer.getVolume === "function" ? ytPlayer.getVolume() : 0;
    } catch (_) {
      startVol = 0;
    }
    const steps = Math.max(1, Math.round(durationMs / 50));
    let step = 0;
    ytFadeTimer = setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const ease = 1 - Math.pow(1 - t, 2);
      const v = Math.round(Math.max(0, Math.min(100, startVol + (targetVol - startVol) * ease)));
      try {
        ytPlayer.setVolume(v);
      } catch (_) {}
      if (t >= 1) {
        clearInterval(ytFadeTimer);
        ytFadeTimer = null;
        if (pauseOnZero && targetVol <= 0 && musicMuted) {
          try {
            ytPlayer.pauseVideo();
          } catch (_) {}
        }
      }
    }, 50);
  }

  function playYouTubeWithFade() {
    if (!ytPlayer || !ytReady || usingFallback || musicMuted) return;
    try {
      ytActive = true;
      ytPlayer.unMute();
      ytPlayer.setVolume(0);
      ytPlayer.playVideo();
      fadeYoutubeVolume(YT_TARGET_VOL, 1400, false);
    } catch (_) {
      triggerMusicFallback();
    }
  }

  function triggerMusicFallback() {
    if (usingFallback) return;
    usingFallback = true;
    ytActive = false;
    clearYtWatchdog();
    if (musicEnabled && !musicMuted) {
      startLocalOrSynthMusic();
    }
  }

  function initYouTubePlayer() {
    if (window.location.protocol === "file:") return;
    const rawId = (window.MidnightConfig && window.MidnightConfig.youtubeMusicId) || "";
    ytVideoId = extractYoutubeId(rawId);
    if (!ytVideoId) return;

    // Non-zero low-opacity host so Chrome does not throttle audio playback
    let host = document.getElementById("yt-music-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "yt-music-host";
      host.setAttribute("aria-hidden", "true");
      host.style.cssText =
        "position:fixed;right:0;bottom:0;width:200px;height:113px;opacity:0.001;pointer-events:none;z-index:-1;overflow:hidden;";
      document.body.appendChild(host);
    }

    const createPlayer = () => {
      if (ytPlayer || !window.YT || !window.YT.Player) return;
      try {
        ytPlayer = new window.YT.Player("yt-music-host", {
          videoId: ytVideoId,
          width: 200,
          height: 113,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            loop: 1,
            playlist: ytVideoId,
            origin: window.location.origin
          },
          events: {
            onReady: () => {
              ytReady = true;
              if (musicEnabled && !musicMuted && !usingFallback) {
                playYouTubeWithFade();
              }
            },
            onStateChange: (event) => {
              if (!window.YT || !window.YT.PlayerState) return;
              if (event.data === window.YT.PlayerState.PLAYING) {
                clearYtWatchdog();
                ytActive = true;
              } else if (event.data === window.YT.PlayerState.ENDED && !musicMuted) {
                try {
                  ytPlayer.seekTo(0, true);
                  ytPlayer.playVideo();
                } catch (_) {}
              }
            },
            onError: () => {
              triggerMusicFallback();
            }
          }
        });
      } catch (_) {
        triggerMusicFallback();
      }
    };

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prevReady === "function") prevReady();
      createPlayer();
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => triggerMusicFallback();
      document.head.appendChild(s);
    }
  }

  function startLocalOrSynthMusic() {
    const cfgUrl = (window.MidnightConfig && window.MidnightConfig.musicUrl) || "";
    if (cfgUrl) {
      initCustomMusic(cfgUrl);
      if (customAudioEl && !musicMuted) {
        customAudioEl.volume = 0;
        customAudioEl
          .play()
          .then(() => {
            fadeCustomAudio(CUSTOM_TARGET_VOL, 1200);
          })
          .catch(() => {
            startSynthLoop();
          });
      }
    } else if (!musicMuted) {
      startSynthLoop();
    }
  }

  let unlocked = false;
  let musicEnabled = false;
  let musicMuted = false;
  let sfxMuted = false;
  let synthTimer = null;
  let stepIdx = 0;

  // Romantic 8-bar midnight progression (~72 BPM, 8th-note steps)
  // Cmaj7 -> Em7 -> Fmaj7 -> G6 -> Am7 -> Fmaj7 -> Dm7 -> Gsus4
  const PROGRESSION = [
    {
      bass: 65.41, // C2
      pad: [130.81, 196.0, 246.94, 329.63],
      piano: [261.63, 329.63, 392.0, 493.88],
      melody: [783.99, null, 659.25, 783.99, 987.77, null, 783.99, 659.25]
    },
    {
      bass: 82.41, // E2
      pad: [164.81, 196.0, 246.94, 293.66],
      piano: [246.94, 293.66, 392.0, 493.88],
      melody: [739.99, null, 587.33, 659.25, 783.99, null, null, 659.25]
    },
    {
      bass: 87.31, // F2
      pad: [130.81, 174.61, 220.0, 261.63],
      piano: [220.0, 261.63, 329.63, 392.0],
      melody: [659.25, null, 523.25, 659.25, 880.0, null, 783.99, 659.25]
    },
    {
      bass: 98.0, // G2
      pad: [146.83, 196.0, 246.94, 329.63],
      piano: [246.94, 293.66, 392.0, 493.88],
      melody: [587.33, null, 493.88, 587.33, 783.99, null, 659.25, 587.33]
    },
    {
      bass: 55.0, // A1
      pad: [110.0, 164.81, 196.0, 261.63],
      piano: [220.0, 261.63, 329.63, 392.0],
      melody: [659.25, null, 783.99, 880.0, 1046.5, null, 880.0, 783.99]
    },
    {
      bass: 87.31, // F2
      pad: [130.81, 174.61, 220.0, 329.63],
      piano: [220.0, 261.63, 329.63, 440.0],
      melody: [880.0, null, 783.99, 659.25, 523.25, null, 659.25, 783.99]
    },
    {
      bass: 73.42, // D2
      pad: [146.83, 174.61, 220.0, 261.63],
      piano: [220.0, 261.63, 293.66, 349.23],
      melody: [659.25, null, 587.33, 523.25, 587.33, null, 659.25, null]
    },
    {
      bass: 98.0, // G2
      pad: [146.83, 196.0, 261.63, 293.66],
      piano: [246.94, 293.66, 392.0, 523.25],
      melody: [587.33, null, 659.25, 783.99, 783.99, null, 587.33, 493.88]
    }
  ];

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    musicGain = ctx.createGain();
    musicGain.gain.value = musicMuted ? 0 : 0.3;
    musicGain.connect(ctx.destination);

    // Subtle warm ping-pong echo send for dreamy nostalgic space
    musicDelayL = ctx.createDelay(1.0);
    musicDelayR = ctx.createDelay(1.0);
    musicDelayL.delayTime.value = 0.39;
    musicDelayR.delayTime.value = 0.56;
    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.24;
    fbR.gain.value = 0.2;
    const echoLP = ctx.createBiquadFilter();
    echoLP.type = "lowpass";
    echoLP.frequency.value = 1800;

    musicDelayL.connect(echoLP);
    musicDelayR.connect(echoLP);
    echoLP.connect(musicGain);
    musicDelayL.connect(fbL);
    fbL.connect(musicDelayR);
    musicDelayR.connect(fbR);
    fbR.connect(musicDelayL);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxMuted ? 0 : 0.58;
    sfxGain.connect(ctx.destination);

    // 2s white noise buffer for realistic firework whooshes & crackles
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 2.0);
    noiseBuffer = ctx.createBuffer(1, len, sr);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (c && c.state === "suspended") {
      c.resume().catch(() => {});
    }
    unlocked = true;
  }

  function initCustomMusic(url) {
    if (!url || customAudioEl) return;
    const el = new Audio(url);
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    customAudioEl = el;
  }

  function fadeCustomAudio(targetVol, durationMs) {
    if (!customAudioEl) return;
    if (customFadeTimer) {
      clearInterval(customFadeTimer);
      customFadeTimer = null;
    }
    const startVol = customAudioEl.volume;
    const steps = Math.max(1, Math.round(durationMs / 40));
    let step = 0;
    customFadeTimer = setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const ease = 1 - Math.pow(1 - t, 2);
      customAudioEl.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * ease));
      if (t >= 1) {
        clearInterval(customFadeTimer);
        customFadeTimer = null;
        if (targetVol <= 0.001 && musicMuted) {
          customAudioEl.pause();
        }
      }
    }, 40);
  }

  function playWarmStringPad(freqs, duration) {
    if (!ctx || !musicGain || musicMuted) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 540;
    filter.connect(musicGain);

    for (const f of freqs) {
      // Slightly detuned pair for lush warm chorus feel
      [-4, 4].forEach((det) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.detune.value = det;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.042, now + 0.85);
        g.gain.setValueAtTime(0.036, now + duration * 0.65);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.25);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + duration + 0.3);
      });
    }
  }

  function playDeepBass(freq, duration) {
    if (!ctx || !musicGain || musicMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    lp.type = "lowpass";
    lp.frequency.value = 260;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(lp);
    lp.connect(g);
    g.connect(musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playFeltPiano(freq, velocity) {
    if (!ctx || !musicGain || musicMuted) return;
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + 1.8);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o1.type = "triangle";
    o2.type = "sine";
    o1.frequency.value = freq;
    o2.frequency.value = freq * 2;
    o2.detune.value = 3;

    const o2g = ctx.createGain();
    o2g.gain.value = 0.14;

    const v = velocity || 0.095;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(v, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    o1.connect(lp);
    o2.connect(o2g);
    o2g.connect(lp);
    lp.connect(g);
    g.connect(musicGain);
    if (musicDelayL) g.connect(musicDelayL);

    o1.start(now);
    o2.start(now);
    o1.stop(now + 1.95);
    o2.stop(now + 1.95);
  }

  function playCelestaNote(freq) {
    if (!ctx || !musicGain || musicMuted) return;
    const now = ctx.currentTime;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();

    o1.type = "sine";
    o2.type = "sine";
    o1.frequency.value = freq;
    o2.frequency.value = freq * 3; // gentle glassy bell partial

    const o2g = ctx.createGain();
    o2g.gain.value = 0.08;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

    o1.connect(g);
    o2.connect(o2g);
    o2g.connect(g);
    g.connect(musicGain);
    if (musicDelayR) g.connect(musicDelayR);

    o1.start(now);
    o2.start(now);
    o1.stop(now + 1.5);
    o2.stop(now + 1.5);
  }

  function startSynthLoop() {
    if (synthTimer) return;
    const stepMs = 420; // ~71.4 BPM dreamy ballad eighth-notes

    const tick = () => {
      if (!musicEnabled || musicMuted) return;
      if (ctx && ctx.state === "running") {
        const barIdx = Math.floor(stepIdx / 8) % PROGRESSION.length;
        const beatInBar = stepIdx % 8;
        const bar = PROGRESSION[barIdx];

        if (beatInBar === 0) {
          playWarmStringPad(bar.pad, (stepMs * 8) / 1000);
          playDeepBass(bar.bass, (stepMs * 7.5) / 1000);
        }

        // Gentle rolling felt piano arpeggio
        const pNote = bar.piano[beatInBar % bar.piano.length];
        if (pNote) {
          playFeltPiano(pNote, beatInBar === 0 ? 0.1 : 0.068);
        }

        // Singing celesta melody floating over chords
        const mNote = bar.melody[beatInBar];
        if (mNote) {
          playCelestaNote(mNote);
        }

        stepIdx = (stepIdx + 1) % (PROGRESSION.length * 8);
      }
    };

    tick();
    synthTimer = setInterval(tick, stepMs);
  }

  function stopSynthLoop() {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
  }

  function startMusic() {
    unlock();
    musicEnabled = true;

    if (ytVideoId && !usingFallback) {
      if (ytReady) {
        playYouTubeWithFade();
      }
      clearYtWatchdog();
      ytWatchdogTimer = setTimeout(() => {
        if (usingFallback || musicMuted) return;
        let playing = false;
        try {
          playing =
            ytPlayer &&
            typeof ytPlayer.getPlayerState === "function" &&
            window.YT &&
            ytPlayer.getPlayerState() === window.YT.PlayerState.PLAYING;
        } catch (_) {
          playing = false;
        }
        if (!playing) {
          triggerMusicFallback();
        }
      }, 3800);
      return;
    }

    startLocalOrSynthMusic();
  }

  function toggleMusic() {
    unlock();
    musicMuted = !musicMuted;

    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(musicMuted ? 0 : 0.3, ctx.currentTime, 0.08);
    }

    if (ytVideoId && ytActive && !usingFallback && ytReady) {
      if (musicMuted) {
        fadeYoutubeVolume(0, 260, true);
      } else if (musicEnabled) {
        playYouTubeWithFade();
      }
      return !musicMuted;
    }

    if (customAudioEl) {
      if (musicMuted) {
        fadeCustomAudio(0, 260);
      } else if (musicEnabled) {
        customAudioEl
          .play()
          .then(() => fadeCustomAudio(CUSTOM_TARGET_VOL, 650))
          .catch(() => {});
      }
    } else if (musicEnabled) {
      if (musicMuted) stopSynthLoop();
      else startSynthLoop();
    }
    return !musicMuted;
  }

  function toggleSfx() {
    unlock();
    sfxMuted = !sfxMuted;
    if (sfxGain && ctx) {
      sfxGain.gain.setTargetAtTime(sfxMuted ? 0 : 0.58, ctx.currentTime, 0.04);
    }
    if (!sfxMuted) playUiClick();
    return !sfxMuted;
  }

  function playUiClick() {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running") return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.05);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playLaunch(isMemoryRocket) {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !noiseBuffer) return;
    const now = c.currentTime;
    const dur = isMemoryRocket ? 0.72 : 0.44;

    // Fizzy rushing propellant whoosh
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = isMemoryRocket ? 2.8 : 2.0;
    filter.frequency.setValueAtTime(isMemoryRocket ? 380 : 520, now);
    filter.frequency.exponentialRampToValueAtTime(isMemoryRocket ? 2400 : 1850, now + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isMemoryRocket ? 0.25 : 0.13, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Classic bottle-rocket rising whistle
    const w = c.createOscillator();
    const wg = c.createGain();
    w.type = "sine";
    w.frequency.setValueAtTime(isMemoryRocket ? 480 : 620, now);
    w.frequency.exponentialRampToValueAtTime(isMemoryRocket ? 1680 : 1380, now + dur);
    wg.gain.setValueAtTime(0.0001, now);
    wg.gain.linearRampToValueAtTime(isMemoryRocket ? 0.065 : 0.026, now + 0.08);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    w.connect(wg);
    wg.connect(sfxGain);
    w.start(now);
    w.stop(now + dur + 0.02);
  }

  function playBurst(intensity, style) {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !noiseBuffer) return;
    const level = Math.min(1.45, Math.max(0.28, intensity || 0.78));
    const now = c.currentTime;

    // 1. Chesty low-frequency thump
    const boom = c.createOscillator();
    const bg = c.createGain();
    boom.type = "sine";
    boom.frequency.setValueAtTime(98 + Math.random() * 18, now);
    boom.frequency.exponentialRampToValueAtTime(26, now + 0.36);
    bg.gain.setValueAtTime(0.46 * level, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    boom.connect(bg);
    bg.connect(sfxGain);
    boom.start(now);
    boom.stop(now + 0.44);

    // 2. Crisp atmospheric explosion shell pop
    const pop = c.createBufferSource();
    pop.buffer = noiseBuffer;
    const pFilter = c.createBiquadFilter();
    pFilter.type = "lowpass";
    pFilter.frequency.setValueAtTime(2200 * level + 700, now);
    pFilter.frequency.exponentialRampToValueAtTime(220, now + 0.65);

    const pg = c.createGain();
    pg.gain.setValueAtTime(0.32 * level, now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    pop.connect(pFilter);
    pFilter.connect(pg);
    pg.connect(sfxGain);
    pop.start(now);
    pop.stop(now + 0.7);

    // 3. Multi-stage sizzling sparkle crackle chorus
    const crackles = Math.floor(6 + level * 6);
    for (let i = 0; i < crackles; i++) {
      const delay = 0.06 + Math.random() * 0.62;
      const cs = c.createBufferSource();
      cs.buffer = noiseBuffer;
      const cf = c.createBiquadFilter();
      cf.type = "highpass";
      cf.frequency.value = 3400 + Math.random() * 2800;
      const cg = c.createGain();
      cg.gain.setValueAtTime(0.055 * level * (0.6 + Math.random() * 0.6), now + delay);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.04 + Math.random() * 0.03);
      cs.connect(cf);
      cf.connect(cg);
      cg.connect(sfxGain);
      cs.start(now + delay);
      cs.stop(now + delay + 0.08);
    }

    // 4. Delicate crystalline chime sparkle for love hearts & 5-point stars!
    if (style === "loveHeart" || style === "starSpark") {
      const notes =
        style === "loveHeart" ? [1046.5, 1318.5, 1567.98] : [1174.66, 1567.98, 2093.0];
      notes.forEach((freq, idx) => {
        const t = now + 0.04 + idx * 0.055;
        const ch = c.createOscillator();
        const chg = c.createGain();
        ch.type = "sine";
        ch.frequency.value = freq;
        chg.gain.setValueAtTime(0.0001, t);
        chg.gain.linearRampToValueAtTime(0.06, t + 0.015);
        chg.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
        ch.connect(chg);
        chg.connect(sfxGain);
        ch.start(t);
        ch.stop(t + 0.72);
      });
    }
  }

  /**
   * Magical ascending shimmer glissando as golden stardust coalesces into the photo.
   */
  function playPhotoMaterialize() {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running") return;
    const now = c.currentTime;
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    scale.forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      o.connect(g);
      g.connect(sfxGain);
      o.start(t);
      o.stop(t + 0.8);
    });
  }

  /**
   * Soft cascading pixel-sand sparkle shimmer when clicking CONTINUE.
   */
  function playPhotoDisintegrate() {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !noiseBuffer) return;
    const now = c.currentTime;

    // Gentle airy sand whoosh
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = c.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(2800, now);
    hp.frequency.exponentialRampToValueAtTime(1100, now + 0.9);
    hp.Q.value = 1.4;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.09, now + 0.12);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(sfxGain);
    src.start(now);
    src.stop(now + 1.0);

    // Gentle descending stardust chimes
    const notes = [1567.98, 1318.51, 1046.5, 987.77, 783.99];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.048, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g);
      g.connect(sfxGain);
      o.start(t);
      o.stop(t + 0.65);
    });
  }

  function playCountdownTick(digit) {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running") return;
    const now = c.currentTime;
    const pitchBoost = digit ? Math.max(0, 10 - digit) * 35 : 0;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(780 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(620 + pitchBoost, now + 0.1);
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Grand resonant 3-strike Clock Tower bronze bell toll at midnight.
   */
  function playMidnightBell() {
    if (sfxMuted || !unlocked) return;
    const c = ensureContext();
    if (!c || c.state !== "running") return;
    const base = c.currentTime;
    [0, 1.35, 2.7].forEach((offset, idx) => {
      const now = base + offset;
      const vol = idx === 0 ? 1.0 : idx === 1 ? 0.8 : 0.65;
      const partials = [
        { f: 196.0, a: 0.24 * vol, d: 3.2 },
        { f: 392.0, a: 0.15 * vol, d: 2.5 },
        { f: 466.16, a: 0.09 * vol, d: 2.1 },
        { f: 587.33, a: 0.1 * vol, d: 1.8 },
        { f: 783.99, a: 0.06 * vol, d: 1.4 }
      ];
      for (const p of partials) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        osc.frequency.value = p.f;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.a, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(now);
        osc.stop(now + p.d + 0.06);
      }
    });
  }

  // Pre-initialize YouTube soundtrack player once DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initYouTubePlayer);
  } else {
    initYouTubePlayer();
  }

  return {
    unlock,
    startMusic,
    toggleMusic,
    toggleSfx,
    playUiClick,
    playLaunch,
    playBurst,
    playPhotoMaterialize,
    playPhotoDisintegrate,
    playCountdownTick,
    playMidnightBell,
    isMusicMuted: () => musicMuted,
    isSfxMuted: () => sfxMuted,
    getActiveMusicSource: () =>
      ytActive && !usingFallback ? "youtube" : customAudioEl ? "mp3" : "synth"
  };
})();
