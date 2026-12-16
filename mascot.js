/**
 * Path A Layered Hybrid Sprite-Rig AI Companion (Tapendu Pal Portfolio)
 * Uses high-resolution transparent 3D clay sprites (body + separated left/right hands)
 * paired with a live SVG cream-gold visor expression & cursor gaze layer.
 * Usage:
 *   const m = window.createMascot(containerEl, { id: 'widget-mascot', mood: 'idle', interactive: true });
 *   m.setMood('wave'); // 'idle' | 'attentive' | 'wave' | 'cheer' | 'curious' | 'thinking' | 'wink'
 *   m.setGaze(nx, ny); // normalized [-1..1]
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'tp-clay-mascot-styles';
  const MOODS = new Set(['idle', 'attentive', 'wave', 'cheer', 'curious', 'thinking', 'wink']);

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .mascot-container {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        overflow: visible;
      }

      .mascot-stage {
        position: relative;
        width: 100%;
        height: 100%;
        aspect-ratio: 1 / 1;
        overflow: visible;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        transform-style: preserve-3d;
      }

      /* Physics-accurate inverse-square grounding shadow underneath levitating character */
      .mascot-floor-shadow {
        position: absolute;
        left: 22%;
        bottom: -7%;
        width: 56%;
        height: 11%;
        border-radius: 50%;
        background: radial-gradient(ellipse at center, rgba(22, 26, 22, 0.42) 0%, rgba(22, 26, 22, 0.14) 48%, transparent 76%);
        filter: blur(4px);
        transform-origin: center center;
        animation: mascotShadowPulse 3.6s ease-in-out infinite;
        z-index: 0;
      }

      .mascot-stage[data-mood="cheer"] .mascot-floor-shadow {
        animation: mascotCheerShadow 0.72s ease-in-out infinite;
      }

      .mascot-bob-wrap {
        position: absolute;
        inset: 0;
        overflow: visible;
        animation: mascotFloatBob 3.6s ease-in-out infinite;
        transform-origin: 50% 55%;
        z-index: 1;
      }

      .mascot-tilt-wrap {
        position: absolute;
        /* Centered 203:280 clay body inside 1:1 stage with generous margin for raised hands */
        left: 16.5%;
        top: 3%;
        width: 67%;
        height: 92.4%;
        overflow: visible;
        transform-origin: 50% 55%;
        transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .mascot-body-img {
        position: relative;
        z-index: 2;
        width: 100%;
        height: 100%;
        display: block;
        object-fit: contain;
        image-rendering: high-quality;
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.42));
        pointer-events: none;
      }

      .mascot-visor-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 3;
        overflow: visible;
        pointer-events: none;
      }

      .mascot-face-gaze {
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        transform-origin: 103.6px 160px;
      }

      .mascot-stage[data-tracking="true"] .mascot-mouth-smile {
        stroke-width: 4.8;
      }

      /* Separated 3D pebble hands (exact proportional bounds relative to body) */
      .mascot-hand {
        position: absolute;
        display: block;
        object-fit: contain;
        transition: transform 0.48s cubic-bezier(0.34, 1.45, 0.64, 1), filter 0.35s ease;
        filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.45));
      }

      .mascot-hand-l {
        left: -21.93%;
        top: 63.35%;
        width: 19.04%;
        height: 23.39%;
        z-index: 4;
        transform-origin: 75% 35%;
      }

      .mascot-hand-r {
        left: 102.89%;
        top: 63.35%;
        width: 18.80%;
        height: 23.39%;
        z-index: 4;
        transform-origin: 25% 35%;
      }

      .mascot-hand-inner {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: contain;
        image-rendering: high-quality;
      }

      /* Mood: Cozy Idle (Image #1 - hands tucked gently against lower clay belly) */
      .mascot-stage[data-mood="idle"] .mascot-hand-l {
        transform: translate(118%, 2%) rotate(-54deg) scale(0.94);
        filter: drop-shadow(1px 2px 3px rgba(0, 0, 0, 0.55));
      }
      .mascot-stage[data-mood="idle"] .mascot-hand-r {
        transform: translate(-115%, 4%) rotate(54deg) scale(0.94);
        filter: drop-shadow(-1px 2px 3px rgba(0, 0, 0, 0.55));
      }
      .mascot-stage[data-mood="idle"] .mascot-hand-l .mascot-hand-inner {
        animation: mascotHandCozyL 3.8s ease-in-out infinite;
      }
      .mascot-stage[data-mood="idle"] .mascot-hand-r .mascot-hand-inner {
        animation: mascotHandCozyR 3.8s 0.4s ease-in-out infinite;
      }

      /* Mood: Attentive (Image #4 - open floating hands at sides) */
      .mascot-stage[data-mood="attentive"] .mascot-hand-l {
        transform: translate(4%, -4%) rotate(2deg);
      }
      .mascot-stage[data-mood="attentive"] .mascot-hand-r {
        transform: translate(-4%, -4%) rotate(-2deg);
      }
      .mascot-stage[data-mood="attentive"] .mascot-hand-l .mascot-hand-inner {
        animation: mascotHandFloatL 3.2s ease-in-out infinite;
      }
      .mascot-stage[data-mood="attentive"] .mascot-hand-r .mascot-hand-inner {
        animation: mascotHandFloatR 3.5s 0.35s ease-in-out infinite;
      }

      /* Mood: Wave (Image #3 - raised greeting handshake wave + right arm poised) */
      .mascot-stage[data-mood="wave"] .mascot-hand-l {
        transform: translate(-18%, -92%) rotate(-10deg);
      }
      .mascot-stage[data-mood="wave"] .mascot-hand-l .mascot-hand-inner {
        animation: mascotHandWave 0.46s ease-in-out infinite alternate;
      }
      .mascot-stage[data-mood="wave"] .mascot-hand-r {
        transform: translate(-12%, 12%) rotate(6deg);
      }

      /* Mood: Cheer (Image #2 - both hands raised high + bounce) */
      .mascot-stage[data-mood="cheer"] .mascot-hand-l {
        transform: translate(-4%, -102%) rotate(-14deg);
      }
      .mascot-stage[data-mood="cheer"] .mascot-hand-r {
        transform: translate(2%, -98%) rotate(14deg);
      }
      .mascot-stage[data-mood="cheer"] .mascot-hand-l .mascot-hand-inner,
      .mascot-stage[data-mood="cheer"] .mascot-hand-r .mascot-hand-inner {
        animation: mascotHandCheer 0.55s ease-in-out infinite alternate;
      }
      .mascot-stage[data-mood="cheer"] .mascot-bob-wrap {
        animation: mascotCheerBounce 0.72s ease-in-out infinite;
      }

      /* Mood: Curious / Thinking (Image #5 - slight tilted head, asymmetric hands) */
      .mascot-stage[data-mood="curious"] .mascot-hand-l,
      .mascot-stage[data-mood="thinking"] .mascot-hand-l {
        transform: translate(12%, -38%) rotate(10deg);
      }
      .mascot-stage[data-mood="curious"] .mascot-hand-r,
      .mascot-stage[data-mood="thinking"] .mascot-hand-r {
        transform: translate(-4%, 14%) rotate(-8deg);
      }
      .mascot-stage[data-mood="curious"] .mascot-hand-l .mascot-hand-inner,
      .mascot-stage[data-mood="thinking"] .mascot-hand-l .mascot-hand-inner {
        animation: mascotHandThink 1.8s ease-in-out infinite;
      }

      /* Mood: Wink (Image #7 - gentle greet hand) */
      .mascot-stage[data-mood="wink"] .mascot-hand-l {
        transform: translate(-14%, -72%) rotate(-10deg);
      }
      .mascot-stage[data-mood="wink"] .mascot-hand-r {
        transform: translate(-10%, 10%) rotate(4deg);
      }

      /* Sparkle particles visible during wave / cheer */
      .mascot-sparkles {
        opacity: 0;
        transition: opacity 0.35s ease;
      }
      .mascot-stage[data-mood="wave"] .mascot-sparkles-left,
      .mascot-stage[data-mood="cheer"] .mascot-sparkles-left,
      .mascot-stage[data-mood="cheer"] .mascot-sparkles-right {
        opacity: 1;
      }
      .mascot-sparkle-dot {
        animation: mascotSparkleTwinkle 1.4s ease-in-out infinite alternate;
        transform-box: fill-box;
        transform-origin: center;
      }
      .mascot-sparkle-dot.s2 { animation-delay: 0.35s; }
      .mascot-sparkle-dot.s3 { animation-delay: 0.7s; }

      /* Organic blink squish on round glowing eyes */
      .mascot-eyes-round,
      .mascot-eye-arc-l,
      .mascot-eye-arc-r,
      .mascot-eye-blink,
      .mascot-mouth-group {
        transition: opacity 0.14s ease, transform 0.14s ease;
      }

      @keyframes mascotFloatBob {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-5.5%) rotate(0.6deg); }
      }
      @keyframes mascotCheerBounce {
        0%, 100% { transform: translateY(0px) scale(1); }
        50% { transform: translateY(-7.5%) scale(1.03); }
      }
      @keyframes mascotShadowPulse {
        0%, 100% { transform: scale(1.06, 1); opacity: 0.88; filter: blur(4px); }
        50% { transform: scale(0.74, 0.78); opacity: 0.36; filter: blur(6px); }
      }
      @keyframes mascotCheerShadow {
        0%, 100% { transform: scale(1.02, 1); opacity: 0.82; filter: blur(4px); }
        50% { transform: scale(0.66, 0.72); opacity: 0.28; filter: blur(7px); }
      }
      @keyframes mascotHandCozyL {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-3px) rotate(2deg); }
      }
      @keyframes mascotHandCozyR {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-3px) rotate(-2deg); }
      }
      @keyframes mascotHandFloatL {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-6px) rotate(-3deg); }
      }
      @keyframes mascotHandFloatR {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-5px) rotate(3deg); }
      }
      @keyframes mascotHandWave {
        0% { transform: rotate(-18deg) translateY(0px); }
        100% { transform: rotate(18deg) translateY(-5px); }
      }
      @keyframes mascotHandCheer {
        0% { transform: translateY(0px) rotate(-6deg); }
        100% { transform: translateY(-6px) rotate(6deg); }
      }
      @keyframes mascotHandThink {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-4px) rotate(6deg); }
      }
      @keyframes mascotSparkleTwinkle {
        0% { opacity: 0.35; transform: scale(0.75); }
        100% { opacity: 1; transform: scale(1.18); }
      }

      @media (prefers-reduced-motion: reduce) {
        .mascot-bob-wrap,
        .mascot-floor-shadow,
        .mascot-hand-inner,
        .mascot-sparkle-dot {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildVisorSVG(id) {
    const fId = `${id}-cream-glow`;
    const gId = `${id}-warm-core`;
    return `
      <svg class="mascot-visor-svg" viewBox="0 0 203 280" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <!-- Exact warm cream-gold bloom matching 3D renders (#FFF8E4 core -> #F7BD56 halo) -->
          <filter id="${fId}" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.4" result="halo1" />
            <feColorMatrix in="halo1" type="matrix"
              values="1 0 0 0 0.08
                      0 0.85 0 0 0.04
                      0 0 0.55 0 0
                      0 0 0 0.85 0" result="warmHalo" />
            <feMerge>
              <feMergeNode in="warmHalo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="${gId}" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#FFFDF5" />
            <stop offset="65%" stop-color="#FFEEC4" />
            <stop offset="100%" stop-color="#F6C46A" />
          </radialGradient>
          <!-- Keep glowing features clipped safely inside recessed obsidian visor dome -->
          <clipPath id="${id}-visor-clip">
            <rect x="31" y="106" width="141" height="101" rx="48" />
          </clipPath>
        </defs>

        <!-- Sparkles around left/right raised pebble hands (shown on wave / cheer) -->
        <g class="mascot-sparkles mascot-sparkles-left" filter="url(#${fId})">
          <circle cx="-18" cy="112" r="2.2" fill="#FFEFC9" class="mascot-sparkle-dot" />
          <circle cx="-30" cy="96" r="1.4" fill="#FFEFC9" class="mascot-sparkle-dot s2" />
          <ellipse cx="-10" cy="84" rx="1.6" ry="3.2" transform="rotate(-18 -10 84)" fill="#FFF5D9" class="mascot-sparkle-dot s3" />
        </g>
        <g class="mascot-sparkles mascot-sparkles-right" filter="url(#${fId})">
          <circle cx="222" cy="110" r="2.2" fill="#FFEFC9" class="mascot-sparkle-dot s2" />
          <circle cx="234" cy="94" r="1.4" fill="#FFEFC9" class="mascot-sparkle-dot s3" />
          <ellipse cx="212" cy="84" rx="1.6" ry="3.2" transform="rotate(18 212 84)" fill="#FFF5D9" class="mascot-sparkle-dot" />
        </g>

        <!-- Recessed Visor Face Layers (clipped smoothly to dark visor cavity) -->
        <g clip-path="url(#${id}-visor-clip)">
          <g class="mascot-face-gaze" filter="url(#${fId})">
            <!-- ROUND EYES (idle, attentive, curious left/right, wink left) -->
            <ellipse class="mascot-eye-round-l" cx="68.5" cy="156.5" rx="7.6" ry="9.8" fill="url(#${gId})" />
            <ellipse class="mascot-eye-round-r" cx="138.8" cy="156.3" rx="7.6" ry="9.8" fill="url(#${gId})" />

            <!-- HAPPY ARCH EYES (^ ^ for wave, cheer, and right wink eye) -->
            <path class="mascot-eye-happy-l" d="M 59 158.5 C 62 146.5 75 146.5 78 158.5"
                  stroke="#FFF2CE" stroke-width="5.2" stroke-linecap="round" fill="none" opacity="0" />
            <path class="mascot-eye-happy-r" d="M 129.5 158.5 C 132.5 146.5 145.5 146.5 148.5 158.5"
                  stroke="#FFF2CE" stroke-width="5.2" stroke-linecap="round" fill="none" opacity="0" />

            <!-- BLINK CLOSED LASHES (◡ ◡ matching #6 render verbatim) -->
            <path class="mascot-eye-blink-l" d="M 59 156.5 C 62.5 164.5 74.5 164.5 78 156.5"
                  stroke="#FFF2CE" stroke-width="4.4" stroke-linecap="round" fill="none" opacity="0" />
            <path class="mascot-eye-blink-r" d="M 129.5 156.5 C 133 164.5 145 164.5 148.5 156.5"
                  stroke="#FFF2CE" stroke-width="4.4" stroke-linecap="round" fill="none" opacity="0" />

            <!-- MOUTH EXPRESSIONS -->
            <!-- Sweet gentle U smile (idle, attentive, blink, wink) -->
            <path class="mascot-mouth-smile" d="M 93.5 171.5 Q 103.6 180.8 113.8 171.5"
                  stroke="#FFF2CE" stroke-width="4.2" stroke-linecap="round" fill="none" />
            <!-- Joyful open D-smile (wave, cheer matching #2/#3) -->
            <path class="mascot-mouth-open" d="M 90.5 169.5 Q 103.6 171.5 116.8 169.5 C 116.8 183.5 90.5 183.5 90.5 169.5 Z"
                  fill="url(#${gId})" opacity="0" />
            <!-- Curious 'o' mouth (curious / thinking matching #5) -->
            <circle class="mascot-mouth-o" cx="103.6" cy="173.8" r="4.6"
                    fill="url(#${gId})" opacity="0" />
          </g>
        </g>
      </svg>
    `;
  }

  function createMascot(targetContainer, userOptions) {
    injectStyles();

    const options = Object.assign({
      id: 'tp-mascot-' + Math.random().toString(36).slice(2, 7),
      size: null,
      mood: 'idle',
      assetBase: 'assets/agent/',
      enableBlink: true,
      enableBob: true,
      className: ''
    }, userOptions);

    const container = typeof targetContainer === 'string'
      ? document.querySelector(targetContainer)
      : targetContainer;

    if (!container) {
      console.warn('createMascot: Target container not found');
      return null;
    }

    container.classList.add('mascot-container');
    if (options.className) {
      container.classList.add(...options.className.split(' ').filter(Boolean));
    }

    // Remove only previous mascot-stage if re-mounted, preserving sibling UI like .avatar-glow-ring!
    const existingStage = container.querySelector('.mascot-stage');
    if (existingStage) existingStage.remove();

    // Remove legacy static bot svg if present inside container
    container.querySelectorAll('svg.agent-bot-svg, svg.avatar-agent-svg, svg.mascot-svg').forEach(el => el.remove());

    const base = options.assetBase.endsWith('/') ? options.assetBase : `${options.assetBase}/`;

    const stage = document.createElement('div');
    stage.className = 'mascot-stage';
    stage.dataset.mood = MOODS.has(options.mood) ? options.mood : 'idle';
    if (options.size) {
      const sz = typeof options.size === 'number' ? `${options.size}px` : options.size;
      stage.style.width = sz;
      stage.style.height = sz;
    }

    stage.innerHTML = `
      <div class="mascot-floor-shadow"></div>
      <div class="mascot-bob-wrap">
        <div class="mascot-tilt-wrap">
          <div class="mascot-hand mascot-hand-l">
            <img class="mascot-hand-inner" src="${base}agent-hand-l.webp" alt="" draggable="false" decoding="async" />
          </div>
          <img class="mascot-body-img" src="${base}agent-body.webp" alt="AI Companion" draggable="false" decoding="async" />
          <div class="mascot-hand mascot-hand-r">
            <img class="mascot-hand-inner" src="${base}agent-hand-r.webp" alt="" draggable="false" decoding="async" />
          </div>
          ${buildVisorSVG(options.id)}
        </div>
      </div>
    `;

    container.appendChild(stage);

    const bobWrap = stage.querySelector('.mascot-bob-wrap');
    const tiltWrap = stage.querySelector('.mascot-tilt-wrap');
    const faceGaze = stage.querySelector('.mascot-face-gaze');
    const eyeRoundL = stage.querySelector('.mascot-eye-round-l');
    const eyeRoundR = stage.querySelector('.mascot-eye-round-r');
    const eyeHappyL = stage.querySelector('.mascot-eye-happy-l');
    const eyeHappyR = stage.querySelector('.mascot-eye-happy-r');
    const eyeBlinkL = stage.querySelector('.mascot-eye-blink-l');
    const eyeBlinkR = stage.querySelector('.mascot-eye-blink-r');
    const mouthSmile = stage.querySelector('.mascot-mouth-smile');
    const mouthOpen = stage.querySelector('.mascot-mouth-open');
    const mouthO = stage.querySelector('.mascot-mouth-o');

    if (bobWrap && !options.enableBob) {
      bobWrap.style.animation = 'none';
    }

    let currentMood = stage.dataset.mood;
    let isBlinking = false;
    let blinkTimer = null;
    let isDestroyed = false;

    function applyFaceExpression() {
      const m = currentMood;

      // Hide all layers cleanly first
      eyeRoundL.setAttribute('opacity', '0');
      eyeRoundR.setAttribute('opacity', '0');
      eyeHappyL.setAttribute('opacity', '0');
      eyeHappyR.setAttribute('opacity', '0');
      eyeBlinkL.setAttribute('opacity', '0');
      eyeBlinkR.setAttribute('opacity', '0');
      mouthSmile.setAttribute('opacity', '0');
      mouthOpen.setAttribute('opacity', '0');
      mouthO.setAttribute('opacity', '0');

      // Base round eye size reset
      eyeRoundL.setAttribute('rx', '7.6');
      eyeRoundL.setAttribute('ry', '9.8');
      eyeRoundR.setAttribute('rx', '7.6');
      eyeRoundR.setAttribute('ry', '9.8');

      if (isBlinking && m !== 'cheer' && m !== 'wave') {
        eyeBlinkL.setAttribute('opacity', '1');
        eyeBlinkR.setAttribute('opacity', '1');
        if (m === 'curious' || m === 'thinking') {
          mouthO.setAttribute('opacity', '1');
        } else {
          mouthSmile.setAttribute('opacity', '1');
        }
        return;
      }

      if (m === 'wave' || m === 'cheer') {
        eyeHappyL.setAttribute('opacity', '1');
        eyeHappyR.setAttribute('opacity', '1');
        mouthOpen.setAttribute('opacity', '1');
      } else if (m === 'wink') {
        eyeRoundL.setAttribute('rx', '9.2');
        eyeRoundL.setAttribute('ry', '10.6');
        eyeRoundL.setAttribute('opacity', '1');
        eyeHappyR.setAttribute('opacity', '1');
        mouthSmile.setAttribute('opacity', '1');
      } else if (m === 'curious' || m === 'thinking') {
        // Asymmetric curious eyes (image #5)
        eyeRoundL.setAttribute('rx', '10.4');
        eyeRoundL.setAttribute('ry', '11.4');
        eyeRoundR.setAttribute('rx', '7.2');
        eyeRoundR.setAttribute('ry', '8.2');
        eyeRoundL.setAttribute('opacity', '1');
        eyeRoundR.setAttribute('opacity', '1');
        mouthO.setAttribute('opacity', '1');
      } else {
        // idle & attentive (#1 & #4) — active cursor tracking gently perks eyes & smile
        const rx = lastGazeActive ? '8.2' : '7.6';
        const ry = lastGazeActive ? '10.4' : '9.8';
        eyeRoundL.setAttribute('rx', rx);
        eyeRoundL.setAttribute('ry', ry);
        eyeRoundR.setAttribute('rx', rx);
        eyeRoundR.setAttribute('ry', ry);
        eyeRoundL.setAttribute('opacity', '1');
        eyeRoundR.setAttribute('opacity', '1');
        mouthSmile.setAttribute('opacity', '1');
        mouthSmile.setAttribute('d', lastGazeActive
          ? 'M 92.2 170.8 Q 103.6 182.2 115.0 170.8'
          : 'M 93.5 171.5 Q 103.6 180.8 113.8 171.5');
      }
    }

    function setMood(moodName) {
      const next = MOODS.has(moodName) ? moodName : 'idle';
      currentMood = next;
      stage.dataset.mood = next;
      // Tilt slightly for curious/thinking personality
      if (next === 'curious' || next === 'thinking') {
        tiltWrap.style.transform = 'rotate(-4deg)';
      } else if (!lastGazeActive) {
        tiltWrap.style.transform = '';
      }
      applyFaceExpression();
    }

    let lastGazeActive = false;
    function setGaze(nx, ny) {
      if (isDestroyed) return;
      const cx = Math.max(-1, Math.min(1, nx || 0));
      const cy = Math.max(-1, Math.min(1, ny || 0));
      const wasActive = lastGazeActive;
      lastGazeActive = (Math.abs(cx) > 0.02 || Math.abs(cy) > 0.02);
      stage.dataset.tracking = lastGazeActive ? 'true' : 'false';
      if (wasActive !== lastGazeActive) {
        applyFaceExpression();
      }

      // Subtle visor eye+mouth shift inside obsidian screen following cursor
      const gx = (cx * 8.5).toFixed(2);
      const gy = (cy * 5.8).toFixed(2);
      faceGaze.style.transform = `translate(${gx}px, ${gy}px)`;

      // Subtle 2.5D head/body tilt toward cursor
      const baseRot = (currentMood === 'curious' || currentMood === 'thinking') ? -4 : 0;
      const rotY = (cx * 9).toFixed(2);
      const rotX = (-cy * 6.5).toFixed(2);
      tiltWrap.style.transform = `perspective(260px) rotateY(${rotY}deg) rotateX(${rotX}deg) rotate(${baseRot}deg)`;
    }

    function triggerBlink(cb) {
      if (isDestroyed) return;
      isBlinking = true;
      applyFaceExpression();
      setTimeout(() => {
        if (isDestroyed) return;
        isBlinking = false;
        applyFaceExpression();
        if (typeof cb === 'function') cb();
      }, 145);
    }

    function scheduleNextBlink() {
      if (isDestroyed || !options.enableBlink) return;
      const delay = 3100 + Math.random() * 3600;
      blinkTimer = setTimeout(() => {
        if (Math.random() < 0.22) {
          triggerBlink(() => {
            setTimeout(() => triggerBlink(scheduleNextBlink), 120);
          });
        } else {
          triggerBlink(scheduleNextBlink);
        }
      }, delay);
    }

    applyFaceExpression();
    if (options.enableBlink) {
      scheduleNextBlink();
    }

    return {
      element: stage,
      container: container,
      setMood: setMood,
      getMood: () => currentMood,
      setGaze: setGaze,
      blink: triggerBlink,
      setBobbing: (enable) => {
        if (bobWrap) bobWrap.style.animation = enable ? '' : 'none';
      },
      destroy: () => {
        isDestroyed = true;
        if (blinkTimer) clearTimeout(blinkTimer);
      }
    };
  }

  global.createMascot = createMascot;
  global.Mascot = {
    create: createMascot
  };

})(typeof window !== 'undefined' ? window : this);
