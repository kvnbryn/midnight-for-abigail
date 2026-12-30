/**
 * Main interactive state machine & choreography for Midnight Capsule.
 * Stages:
 *   'fullscreen_prompt' -> 'landing' -> 'explore' -> 'countdown' -> 'finale' -> 'letter' -> 'sandbox'
 */
(function () {
  const cfg = window.MidnightConfig;
  const audio = window.MidnightAudio;
  const skyline = window.MidnightSkyline;
  const fireworks = window.MidnightFireworks;

  const canvas = document.getElementById("scene-canvas");
  const ctx = canvas.getContext("2d");

  const cornerHud = document.getElementById("corner-hud");
  const btnMusic = document.getElementById("btn-music");
  const btnSfx = document.getElementById("btn-sfx");
  const iconSfxOn = document.getElementById("icon-sfx-on");
  const iconSfxOff = document.getElementById("icon-sfx-off");
  const btnEnvelope = document.getElementById("btn-envelope");

  const modalFullscreen = document.getElementById("modal-fullscreen");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnNotNow = document.getElementById("btn-not-now");

  const heroOverlay = document.getElementById("hero-overlay");
  const btnStart = document.getElementById("btn-start");

  const parapetHud = document.getElementById("parapet-hud");
  const parapetPrompt = document.getElementById("parapet-prompt");
  const parapetActionBtn = document.getElementById("parapet-action-btn");

  const modalPhoto = document.getElementById("modal-photo");
  const photoFrame = document.querySelector(".photo-frame");
  const photoImg = document.getElementById("photo-img");
  const photoCounter = document.getElementById("photo-counter");
  const photoCaption = document.getElementById("photo-caption");
  const btnContinue = document.getElementById("btn-continue");

  const modalLetter = document.getElementById("modal-letter");
  const btnBackSky = document.getElementById("btn-back-sky");
  const rocketHitboxesWrap = document.getElementById("rocket-hitboxes");
  const rocketHitboxBtns = Array.from(document.querySelectorAll(".rocket-hitbox"));

  let stage = "fullscreen_prompt";
  let lastFrame = performance.now();
  let elapsed = 0;
  let virtualW = 384;
  let virtualH = 216;

  let parapetProgress = 0;
  let parapetTarget = 0;

  let clockTime = {
    hour: (cfg.startTime && cfg.startTime.hour) || 11,
    minute: (cfg.startTime && cfg.startTime.minute) || 55
  };

  // Preload all 3 memory images so RGB pixel sampling is instant
  const preloadedImgs = cfg.memories.map((mem) => {
    const img = new Image();
    img.src = mem.photo;
    return img;
  });

  const viewedMemories = new Set();
  let activeMemoryIdx = -1;
  let rocketFlightLocked = false;
  let letterUnlocked = false;
  let ambientTimer = 1.6;
  let idleHintTimer = null;
  let sequenceTimers = [];

  function populateCopy() {
    document.title = (cfg.ui && cfg.ui.pageTitle) || "Midnight — For You";
    document.getElementById("fs-eyebrow").textContent = cfg.ui.recommended;
    document.getElementById("fs-heading").textContent = cfg.ui.fullscreenHeading;
    document.getElementById("fs-body").textContent = cfg.ui.fullscreenBody;
    document.getElementById("fs-btn-label").textContent = cfg.ui.fullscreenBtn;
    btnNotNow.textContent = cfg.ui.notNow;

    document.getElementById("hero-eyebrow").textContent = cfg.eyebrow;
    document.getElementById("hero-title").textContent = cfg.heroTitle;
    document.getElementById("hero-title-shadow").textContent = cfg.heroTitle;
    btnStart.textContent = cfg.ui.tapToStart;

    parapetPrompt.textContent = cfg.ui.tapTheSky;
    btnContinue.textContent = cfg.ui.continueBtn;
    btnBackSky.textContent = cfg.ui.backToSky;

    document.getElementById("letter-heading").textContent = cfg.letter.heading;
    const bodyEl = document.getElementById("letter-body");
    bodyEl.innerHTML = "";
    for (const para of cfg.letter.paragraphs) {
      const p = document.createElement("p");
      p.textContent = para;
      bodyEl.appendChild(p);
    }
    document.getElementById("letter-signature").textContent = cfg.letter.signature;
  }

  function resizeCanvas() {
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    const isPortrait = cssH > cssW;

    // Iconic chunky pixel grid matching 16-bit demo aesthetic on all screens
    const pxScale = isPortrait ? 2.1 : Math.max(3, Math.round(cssH / 215));
    virtualW = Math.max(168, Math.round(cssW / pxScale));
    virtualH = Math.max(190, Math.round(cssH / pxScale));

    canvas.width = virtualW;
    canvas.height = virtualH;
    ctx.imageSmoothingEnabled = false;
    skyline.resize(virtualW, virtualH);

    // Sync exact pixel parapet height CSS var so HUD text sits dead-center in brick wall
    const m = skyline.getMetrics();
    const parapetCssPx = (m.parapetHeight / virtualH) * cssH;
    document.documentElement.style.setProperty("--parapet-px", `${Math.round(parapetCssPx)}px`);

    syncRocketHitboxes();
  }

  function syncRocketHitboxes() {
    const cRect = canvas.getBoundingClientRect();
    const sx = cRect.width / Math.max(1, virtualW);
    const sy = cRect.height / Math.max(1, virtualH);
    const boxW = Math.max(40, Math.round(24 * sx));
    const boxH = Math.max(54, Math.round(36 * sy));
    rocketHitboxBtns.forEach((btn, idx) => {
      const mem = cfg.memories[idx];
      if (mem && mem.ariaLabel) btn.setAttribute("aria-label", mem.ariaLabel);
      const pos = skyline.getRocketPosition(idx);
      btn.style.left = `${cRect.left + pos.x * sx}px`;
      btn.style.top = `${cRect.top + (pos.y + 4) * sy}px`;
      btn.style.width = `${boxW}px`;
      btn.style.height = `${boxH}px`;
    });
  }

  function updateRocketHitboxVisibility() {
    const active =
      (stage === "explore" || stage === "sandbox") &&
      !rocketFlightLocked &&
      !activeMemoryModalOpen() &&
      !letterModalOpen();
    rocketHitboxesWrap.classList.toggle("is-hidden", !active);
    if (active) syncRocketHitboxes();
  }

  function clientToVirtual(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * virtualW,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * virtualH
    };
  }

  /**
   * Measures the exact virtual-canvas rectangle of the DOM `.photo-frame`
   * so stardust coalescence and sand disintegration align pixel-for-pixel!
   */
  function getPhotoFrameVirtualRect() {
    const cRect = canvas.getBoundingClientRect();
    const prevHidden = modalPhoto.classList.contains("is-hidden");
    const prevVis = modalPhoto.style.visibility;
    if (prevHidden) {
      modalPhoto.style.visibility = "hidden";
      modalPhoto.classList.remove("is-hidden");
    }
    const fRect = photoFrame.getBoundingClientRect();
    if (prevHidden) {
      modalPhoto.classList.add("is-hidden");
      modalPhoto.style.visibility = prevVis;
    }

    const sx = virtualW / Math.max(1, cRect.width);
    const sy = virtualH / Math.max(1, cRect.height);
    if (fRect.width < 10 || fRect.height < 10) {
      // Safe fallback centered in upper sky
      const fw = Math.round(virtualW * (virtualW < 230 ? 0.62 : 0.24));
      const fh = Math.round(fw * 0.75);
      return {
        x: Math.round((virtualW - fw) / 2),
        y: Math.round(virtualH * 0.14),
        w: fw,
        h: fh
      };
    }

    return {
      x: (fRect.left - cRect.left) * sx,
      y: (fRect.top - cRect.top) * sy,
      w: fRect.width * sx,
      h: fRect.height * sy
    };
  }

  function clearIdleHint() {
    if (idleHintTimer) {
      clearTimeout(idleHintTimer);
      idleHintTimer = null;
    }
  }

  function scheduleIdleHint() {
    clearIdleHint();
    if (stage !== "explore" || viewedMemories.size > 0) return;
    idleHintTimer = setTimeout(() => {
      if (stage === "explore" && viewedMemories.size === 0 && !activeMemoryModalOpen()) {
        parapetPrompt.textContent = cfg.ui.tapGlowingRocket;
      }
    }, 4500);
  }

  function activeMemoryModalOpen() {
    return !modalPhoto.classList.contains("is-hidden");
  }

  function letterModalOpen() {
    return !modalLetter.classList.contains("is-hidden");
  }

  function updateParapetHud() {
    if (stage === "explore") {
      parapetHud.classList.remove("is-hidden");
      const remaining = cfg.memories.length - viewedMemories.size;
      if (remaining === 0) {
        parapetPrompt.classList.add("is-hidden");
        parapetActionBtn.textContent = cfg.ui.startCountdown;
        parapetActionBtn.classList.remove("is-hidden");
        parapetActionBtn.dataset.mode = "countdown";
      } else if (viewedMemories.size === 0) {
        parapetActionBtn.classList.add("is-hidden");
        parapetPrompt.classList.remove("is-hidden");
        parapetPrompt.textContent = cfg.ui.tapTheSky;
      } else {
        parapetActionBtn.classList.add("is-hidden");
        parapetPrompt.classList.remove("is-hidden");
        parapetPrompt.textContent =
          remaining === 1
            ? cfg.ui.rocketsLeftSingular
            : cfg.ui.rocketsLeftPlural.replace("{n}", String(remaining));
      }
    } else if (stage === "countdown") {
      parapetPrompt.classList.add("is-hidden");
      parapetActionBtn.classList.add("is-hidden");
    } else if (stage === "sandbox") {
      parapetPrompt.classList.remove("is-hidden");
      parapetActionBtn.classList.add("is-hidden");
      parapetPrompt.textContent = cfg.ui.tapTheSky;
    }
  }

  function enterLanding() {
    modalFullscreen.classList.add("is-hidden");
    heroOverlay.classList.remove("is-hidden");
    stage = "landing";
    ambientTimer = 1.2;
  }

  function startExperience() {
    audio.startMusic();
    audio.playUiClick();
    heroOverlay.classList.add("is-hidden");
    cornerHud.classList.remove("is-hidden");
    parapetTarget = 1;
    stage = "explore";
    updateParapetHud();
    updateRocketHitboxVisibility();
    scheduleIdleHint();
    ambientTimer = 2.4;

    const m = skyline.getMetrics();
    fireworks.launchSkyFirework(m.cx - Math.round(m.vw * 0.24), Math.round(m.vh * 0.26), {
      style: "loveHeart",
      palette: "rose",
      scale: 0.95,
      layer: "front"
    });
    setTimeout(() => {
      fireworks.launchSkyFirework(m.cx + Math.round(m.vw * 0.24), Math.round(m.vh * 0.24), {
        style: "starSpark",
        palette: "gold",
        scale: 0.95,
        layer: "front"
      });
    }, 380);
  }

  function openMemoryModal(idx) {
    const mem = cfg.memories[idx];
    if (!mem) return;
    activeMemoryIdx = idx;
    photoImg.src = mem.photo;
    photoImg.alt = mem.caption;
    photoCounter.textContent = `${idx + 1}/${cfg.memories.length}`;
    photoCaption.textContent = mem.caption;
    modalPhoto.classList.remove("is-hidden");
    updateRocketHitboxVisibility();
  }

  function closeMemoryModal() {
    if (!activeMemoryModalOpen()) return;
    audio.playUiClick();

    // Measure exact photo rect BEFORE hiding so sand dissolve peels pixel-for-pixel!
    const rect = getPhotoFrameVirtualRect();
    const imgRef = preloadedImgs[activeMemoryIdx] || photoImg;
    const finishedIdx = activeMemoryIdx;

    // Immediately hide DOM card & trigger cascading golden pixel-sand disintegration
    modalPhoto.classList.add("is-hidden");
    activeMemoryIdx = -1;

    fireworks.triggerPhotoDisintegrate(imgRef, rect, () => {
      if (finishedIdx >= 0) {
        viewedMemories.add(finishedIdx);
        skyline.setRocketState(finishedIdx, "viewed");
      }
      rocketFlightLocked = false;
      updateParapetHud();
      updateRocketHitboxVisibility();
    });
  }

  function triggerMemoryRocket(idx) {
    if (rocketFlightLocked || activeMemoryModalOpen() || letterModalOpen()) return;
    if (stage !== "explore" && stage !== "sandbox") return;

    const mem = cfg.memories[idx];
    if (!mem) return;

    clearIdleHint();
    rocketFlightLocked = true;
    skyline.setRocketState(idx, "launching");
    updateRocketHitboxVisibility();

    // Pre-assign src so DOM image matches immediately when stardust coalesces
    photoImg.src = mem.photo;
    photoImg.alt = mem.caption;
    photoCounter.textContent = `${idx + 1}/${cfg.memories.length}`;
    photoCaption.textContent = mem.caption;

    const pos = skyline.getRocketPosition(idx);
    const targetRect = getPhotoFrameVirtualRect();
    const imgRef = preloadedImgs[idx] || photoImg;

    fireworks.launchPhotoMaterialize(
      imgRef,
      targetRect,
      pos.x,
      pos.y,
      mem.rocketColor,
      () => {
        openMemoryModal(idx);
      }
    );
  }

  function clearSequenceTimers() {
    for (const id of sequenceTimers) clearTimeout(id);
    sequenceTimers = [];
  }

  function startCountdownSequence() {
    clearSequenceTimers();
    clearIdleHint();
    audio.playUiClick();
    stage = "countdown";
    updateParapetHud();
    skyline.setShowIndicators(false);
    updateRocketHitboxVisibility();

    const m = skyline.getMetrics();
    const totalSec = Math.max(3, cfg.countdownSeconds || 10);
    const stepMs = 1050;

    // Launch sequential pixel-gradient countdown rockets (10..5 gold, 4..1 pink!)
    for (let i = 0; i < totalSec; i++) {
      const digit = totalSec - i;
      const timerId = setTimeout(() => {
        // Advance clock hands smoothly from 11:55 -> 11:59 -> 12:00
        const progress = (i + 1) / totalSec;
        const totalMins = 5 * progress;
        const minNow = Math.min(59, 55 + Math.floor(totalMins));
        clockTime.hour = 11;
        clockTime.minute = minNow;

        fireworks.launchCountdownDigit(
          digit,
          m.cx,
          Math.max(38, Math.round(m.clockSpireTopY - 28)),
          null
        );
      }, i * stepMs);
      sequenceTimers.push(timerId);
    }

    // At 12:00 — Grand Midnight Finale!
    sequenceTimers.push(
      setTimeout(() => {
        startFinale();
      }, totalSec * stepMs + 280)
    );
  }

  function startFinale() {
    stage = "finale";
    clockTime.hour = 12;
    clockTime.minute = 0;
    audio.playMidnightBell();

    const m = skyline.getMetrics();
    const titleScale = m.vw < 220 ? 1.8 : m.vw > 350 ? 2.5 : 2.1;
    const yearScale = m.vw < 220 ? 2.8 : m.vw > 350 ? 3.8 : 3.2;

    // Wave 1 (0ms): Giant gold HAPPY NEW YEAR + pink 2027 staying bright for ~7 seconds!
    fireworks.launchTextBurst(
      cfg.finaleTitle,
      m.cx,
      Math.round(m.vh * 0.16),
      "gold",
      titleScale,
      6.8,
      true
    );
    fireworks.launchTextBurst(
      cfg.finaleYear,
      m.cx,
      Math.round(m.vh * 0.34),
      "pink",
      yearScale,
      7.1,
      true
    );

    // Simultaneous flanking spectacle bursts
    fireworks.launchSkyFirework(m.cx - Math.round(m.vw * 0.32), Math.round(m.vh * 0.3), {
      style: "chrysanthemum",
      palette: "cyan",
      scale: 1.1,
      layer: "front"
    });
    fireworks.launchSkyFirework(m.cx + Math.round(m.vw * 0.32), Math.round(m.vh * 0.28), {
      style: "saturnRing",
      scale: 1.1,
      layer: "front"
    });

    // Choreographed barrage while HAPPY NEW YEAR & 2027 shine above the skyline
    const waves = [
      { t: 1000, x: -0.34, y: 0.22, style: "loveHeart", pal: "rose", scale: 1.1 },
      { t: 1200, x: 0.35, y: 0.24, style: "willowCascade", pal: "gold", scale: 1.15 },
      { t: 2100, x: -0.22, y: 0.42, style: "starSpark", pal: "gold", scale: 1.0 },
      { t: 2300, x: 0.24, y: 0.42, style: "chrysanthemum", pal: "emerald", scale: 1.1 },
      { t: 3300, x: 0.36, y: 0.18, style: "loveHeart", pal: "rose", scale: 1.15 },
      { t: 3500, x: -0.36, y: 0.36, style: "willowCascade", pal: "gold", scale: 1.2 },
      { t: 4500, x: -0.28, y: 0.2, style: "saturnRing", scale: 1.1 },
      { t: 4800, x: 0.28, y: 0.32, style: "starSpark", pal: "cyan", scale: 1.1 },
      { t: 5900, x: -0.32, y: 0.28, style: "willowCascade", pal: "gold", scale: 1.2 },
      { t: 6200, x: 0.32, y: 0.22, style: "loveHeart", pal: "rose", scale: 1.2 }
    ];
    for (const w of waves) {
      sequenceTimers.push(
        setTimeout(() => {
          fireworks.launchSkyFirework(
            m.cx + Math.round(m.vw * w.x),
            Math.round(m.vh * w.y),
            {
              style: w.style,
              palette: w.pal,
              scale: w.scale,
              layer: Math.random() < 0.55 ? "front" : "behind"
            }
          );
        }, w.t)
      );
    }

    // Show READ YOUR LETTER cleanly inside brick parapet while text is shining
    sequenceTimers.push(
      setTimeout(() => {
        letterUnlocked = true;
        skyline.setShowIndicators(true);
        parapetPrompt.classList.add("is-hidden");
        parapetActionBtn.textContent = cfg.ui.readYourLetter;
        parapetActionBtn.dataset.mode = "letter";
        parapetActionBtn.classList.remove("is-hidden");
      }, 3200)
    );

    // Sweeping golden stardust curtain as HAPPY NEW YEAR & 2027 dissolve!
    sequenceTimers.push(
      setTimeout(() => {
        fireworks.spawnGlitterCurtain(150);
      }, 7000)
    );
  }

  function openLetterModal() {
    audio.playUiClick();
    stage = "letter";
    modalLetter.classList.remove("is-hidden");
    cornerHud.classList.add("letter-open");
    parapetHud.classList.add("is-hidden");
    updateRocketHitboxVisibility();
  }

  function closeLetterModal() {
    if (!letterModalOpen()) return;
    audio.playUiClick();
    modalLetter.classList.add("is-hidden");
    cornerHud.classList.remove("letter-open");
    stage = "sandbox";
    btnEnvelope.classList.remove("is-hidden");
    parapetHud.classList.remove("is-hidden");
    updateParapetHud();
    updateRocketHitboxVisibility();
  }

  function bindEvents() {
    window.addEventListener("resize", resizeCanvas);

    btnFullscreen.addEventListener("click", () => {
      audio.unlock();
      audio.playUiClick();
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      enterLanding();
    });

    btnNotNow.addEventListener("click", () => {
      audio.unlock();
      enterLanding();
    });

    btnStart.addEventListener("click", startExperience);

    btnMusic.addEventListener("click", () => {
      const playing = audio.toggleMusic();
      btnMusic.classList.toggle("is-muted", !playing);
      btnMusic.setAttribute("aria-pressed", String(!playing));
      btnMusic.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    });

    btnSfx.addEventListener("click", () => {
      const on = audio.toggleSfx();
      iconSfxOn.classList.toggle("is-hidden", !on);
      iconSfxOff.classList.toggle("is-hidden", on);
      btnSfx.classList.toggle("is-muted", !on);
      btnSfx.setAttribute("aria-pressed", String(!on));
      btnSfx.setAttribute(
        "aria-label",
        on ? "Turn the fireworks sound off" : "Turn the fireworks sound on"
      );
    });

    btnEnvelope.addEventListener("click", () => {
      if (letterUnlocked && !activeMemoryModalOpen()) openLetterModal();
    });

    parapetActionBtn.addEventListener("click", () => {
      const mode = parapetActionBtn.dataset.mode;
      if (mode === "countdown") startCountdownSequence();
      else if (mode === "letter") openLetterModal();
    });

    btnContinue.addEventListener("click", closeMemoryModal);
    btnBackSky.addEventListener("click", closeLetterModal);

    rocketHitboxBtns.forEach((btn, idx) => {
      btn.addEventListener("mouseenter", () => skyline.setHoveredRocket(idx));
      btn.addEventListener("mouseleave", () => skyline.setHoveredRocket(-1));
      btn.addEventListener("focus", () => skyline.setHoveredRocket(idx));
      btn.addEventListener("blur", () => skyline.setHoveredRocket(-1));
      btn.addEventListener("click", () => {
        audio.unlock();
        triggerMemoryRocket(idx);
      });
    });

    canvas.addEventListener("pointermove", (e) => {
      if (stage !== "explore" && stage !== "sandbox") {
        skyline.setHoveredRocket(-1);
        canvas.classList.remove("is-hover-rocket");
        return;
      }
      const pt = clientToVirtual(e.clientX, e.clientY);
      const hit = skyline.hitTestRocket(pt.x, pt.y);
      skyline.setHoveredRocket(hit);
      canvas.classList.toggle("is-hover-rocket", hit !== -1);
    });

    canvas.addEventListener("pointerdown", (e) => {
      if (activeMemoryModalOpen() || letterModalOpen()) return;
      if (stage === "fullscreen_prompt" || stage === "landing") return;

      audio.unlock();
      const pt = clientToVirtual(e.clientX, e.clientY);

      if (stage === "explore" || stage === "sandbox") {
        const hit = skyline.hitTestRocket(pt.x, pt.y);
        if (hit !== -1) {
          triggerMemoryRocket(hit);
          return;
        }
      }

      const m = skyline.getMetrics();
      if (pt.y < m.horizonY - 6) {
        // Every sky tap fires a rich, dense firework (heavy on love hearts, stars & willows!)
        fireworks.launchSkyFirework(pt.x, Math.max(16, pt.y), {
          layer: "front",
          scale: 1.0 + Math.random() * 0.2
        });
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (activeMemoryModalOpen()) closeMemoryModal();
        else if (letterModalOpen()) closeLetterModal();
      }
    });
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    elapsed += dt;

    if (parapetProgress < parapetTarget) {
      parapetProgress = Math.min(parapetTarget, parapetProgress + dt * 1.45);
    }

    ambientTimer -= dt;
    if (ambientTimer <= 0) {
      const m = skyline.getMetrics();
      if (stage === "landing" || stage === "fullscreen_prompt") {
        fireworks.launchSkyFirework(
          m.vw * (0.14 + Math.random() * 0.72),
          m.vh * (0.14 + Math.random() * 0.26),
          {
            layer: "behind",
            scale: 0.78 + Math.random() * 0.3,
            silent: true,
            flash: 0.2
          }
        );
        ambientTimer = 2.2 + Math.random() * 1.9;
      } else if (stage === "sandbox" || stage === "letter") {
        fireworks.launchSkyFirework(
          m.vw * (0.12 + Math.random() * 0.76),
          m.vh * (0.14 + Math.random() * 0.28),
          {
            layer: Math.random() < 0.4 ? "front" : "behind",
            scale: 0.85 + Math.random() * 0.35,
            soundIntensity: stage === "letter" ? 0.28 : 0.48
          }
        );
        ambientTimer = 2.0 + Math.random() * 1.6;
      } else if (stage === "explore") {
        fireworks.launchSkyFirework(
          m.vw * (0.12 + Math.random() * 0.76),
          m.vh * (0.14 + Math.random() * 0.28),
          {
            layer: "behind",
            scale: 0.75 + Math.random() * 0.25,
            soundIntensity: 0.32
          }
        );
        ambientTimer = 3.2 + Math.random() * 2.2;
      } else {
        ambientTimer = 4.5;
      }
    }

    skyline.update(dt);
    fireworks.update(dt, elapsed);

    const flash = fireworks.getSkyFlashIntensity();
    skyline.drawSkyAndBackdrop(ctx, elapsed, flash);
    fireworks.drawLayer(ctx, "behind", elapsed);
    skyline.drawCityscapeLayers(ctx, elapsed, clockTime, flash);
    skyline.drawParapetAndRockets(ctx, elapsed, 1 - Math.pow(1 - parapetProgress, 3));
    fireworks.drawLayer(ctx, "front", elapsed);

    requestAnimationFrame(frame);
  }

  populateCopy();
  resizeCanvas();
  bindEvents();
  requestAnimationFrame(frame);
})();
