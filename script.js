const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============================================================
   0. Loader (original TP. fade loader) + Hero Phase Sync
   ============================================================ */
const loader = document.getElementById('loader');
const loaderFill = document.getElementById('loaderFill');
const heroPortraitImg = document.querySelector('.hero-portrait-img');

let torchSweepCancelled = false;
let belowFoldUnlocked = false;
const onBelowFoldReady = [];

function unlockBelowFold() {
  if (belowFoldUnlocked) return;
  belowFoldUnlocked = true;
  document.body.classList.add('hero-complete');
  while (onBelowFoldReady.length) {
    const fn = onBelowFoldReady.shift();
    try { fn(); } catch {}
  }
}

function triggerHeroChoreography() {
  document.body.classList.add('hero-ready');
  if (prefersReduced) {
    document.body.classList.add('hero-phase-1', 'hero-phase-2');
    unlockBelowFold();
    return;
  }
  setTimeout(() => {
    document.body.classList.add('hero-phase-1');
  }, 140);
  setTimeout(() => {
    document.body.classList.add('hero-phase-2');
    // Gentle golden torchlight sweep across Hero headline once revealed behind portrait
    setTimeout(() => {
      document.querySelectorAll('.hero-headline .headline-cream, .hero-headline .headline-ai').forEach((span) => {
        const rect = span.getBoundingClientRect();
        if (!rect.width) return;
        let sx = -120;
        const maxX = rect.width + 140;
        const sweep = () => {
          if (torchSweepCancelled) return;
          sx += (maxX - sx) * 0.065;
          span.style.setProperty('--hx', `${sx.toFixed(1)}px`);
          span.style.setProperty('--hy', `${(rect.height / 2).toFixed(1)}px`);
          if (sx < maxX - 5) requestAnimationFrame(sweep);
          else if (!torchSweepCancelled) span.style.setProperty('--hx', '-1000px');
        };
        requestAnimationFrame(sweep);
      });
    }, 680);
    // Start companion greeting halfway closer to hero text end (~1020ms into phase 2 = ~440ms before 1460ms end)
    setTimeout(() => {
      if (typeof window.__runAgentEntrance === 'function') window.__runAgentEntrance();
    }, 1020);
    // Reveal below-hero sections progressively only after Hero choreography completes (~1320ms into phase 2)
    setTimeout(unlockBelowFold, 1320);
  }, 1060);
}

// Allow instant graceful unlock if user intentionally scrolls well past Hero before intro finishes
window.addEventListener('scroll', () => {
  if (!belowFoldUnlocked && window.scrollY > 120 && document.body.classList.contains('hero-ready')) {
    unlockBelowFold();
  }
}, { passive: true });

if (prefersReduced) {
  if (loaderFill) loaderFill.style.width = '100%';
  if (loader) loader.classList.add('hide');
  triggerHeroChoreography();
} else {
  const isWarmSession = (() => {
    try { return sessionStorage.getItem('tp_visited') === '1'; } catch { return false; }
  })();
  let loadPct = isWarmSession ? 45 : 15;
  let portraitReady = Boolean(heroPortraitImg && heroPortraitImg.complete && heroPortraitImg.naturalWidth > 0);
  let elapsedLoaderMs = 0;
  let loaderFinished = false;
  if (heroPortraitImg && !portraitReady) {
    heroPortraitImg.addEventListener('load', () => { portraitReady = true; }, { once: true });
    heroPortraitImg.addEventListener('error', () => { portraitReady = true; }, { once: true });
  }
  const loadTimer = setInterval(() => {
    if (loaderFinished) return;
    elapsedLoaderMs += 60;
    const canFinish = portraitReady || elapsedLoaderMs >= 3200;
    loadPct += canFinish ? (isWarmSession ? 30 : 20) : 5.5;
    if (loadPct >= 100 && canFinish) {
      loaderFinished = true;
      loadPct = 100;
      if (loaderFill) loaderFill.style.width = '100%';
      clearInterval(loadTimer);
      try { sessionStorage.setItem('tp_visited', '1'); } catch {}
      setTimeout(() => {
        if (loader) loader.classList.add('hide');
        triggerHeroChoreography();
      }, isWarmSession ? 120 : 180);
    } else {
      const capped = canFinish ? Math.min(99, loadPct) : Math.min(88, loadPct);
      if (loaderFill) loaderFill.style.width = capped + '%';
    }
  }, 60);
}

/* ============================================================
   1. Mouse-reactive multi-tint particle network + click ripples
   ============================================================ */
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');
let W, H, particles = [], ripples = [];
const mouse = { x: -9999, y: -9999, active: false };

const PARTICLE_COLORS = [
  'rgba(235, 164, 52, 0.80)',  // Warm Amber
  'rgba(246, 182, 71, 0.72)',  // Bright Gold
  'rgba(245, 239, 224, 0.65)', // Studio Cream
  'rgba(154, 162, 177, 0.55)', // Cool Slate
  'rgba(74, 222, 128, 0.45)'   // Emerald Pass
];

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
  const density = Math.min(38, Math.floor((W * H) / 30000));
  particles = Array.from({ length: density }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    r: Math.random() * 1.5 + 0.7,
    cIdx: Math.floor(Math.random() * PARTICLE_COLORS.length)
  }));
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
window.addEventListener('mouseleave', () => { mouse.active = false; });
window.addEventListener('touchmove', e => {
  if (e.touches[0]) { mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; mouse.active = true; }
}, { passive: true });

// Interactive shockwave ripple on click
window.addEventListener('click', e => {
  if (ripples.length < 8) {
    ripples.push({ x: e.clientX, y: e.clientY, r: 2, maxR: 90, opacity: 0.55 });
  }
});

const LINK_DIST = 120, LINK_DIST_SQ = 14400, MOUSE_DIST = 175, MOUSE_DIST_SQ = 30625;

function tickCanvas() {
  if (!prefersReduced && isTabVisible && isCanvasInView) requestAnimationFrame(tickCanvas);

  ctx.clearRect(0, 0, W, H);

  // Render & update shockwave ripples
  for (let k = ripples.length - 1; k >= 0; k--) {
    const rip = ripples[k];
    rip.r += 3.2;
    rip.opacity *= 0.94;
    if (rip.r >= rip.maxR || rip.opacity < 0.02) {
      ripples.splice(k, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(235, 164, 52, ${rip.opacity})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Update particles
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0 || p.x > W) p.vx *= -1;
    if (p.y < 0 || p.y > H) p.vy *= -1;

    if (mouse.active) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < MOUSE_DIST_SQ && d2 > 0.001) {
        const dist = Math.sqrt(d2);
        const f = (MOUSE_DIST - dist) / MOUSE_DIST;
        p.x += (dx / dist) * f * 1.1;
        p.y += (dy / dist) * f * 1.1;
      }
    }
  }

  // Batched constellation lines (2 opacity bands + mouse links = ~3 strokes vs 150+ strokes/frame)
  ctx.lineWidth = 0.85;
  const nearEdges = [];
  const farEdges = [];
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < LINK_DIST_SQ) {
        if (d2 < 5200) nearEdges.push(a.x, a.y, b.x, b.y);
        else farEdges.push(a.x, a.y, b.x, b.y);
      }
    }
    if (mouse.active) {
      const dx = a.x - mouse.x, dy = a.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < MOUSE_DIST_SQ) {
        const dist = Math.sqrt(d2);
        ctx.strokeStyle = `rgba(235, 164, 52, ${0.28 * (1 - dist / MOUSE_DIST)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
  }
  if (farEdges.length) {
    ctx.strokeStyle = 'rgba(139,147,169,0.05)';
    ctx.beginPath();
    for (let i = 0; i < farEdges.length; i += 4) { ctx.moveTo(farEdges[i], farEdges[i+1]); ctx.lineTo(farEdges[i+2], farEdges[i+3]); }
    ctx.stroke();
  }
  if (nearEdges.length) {
    ctx.strokeStyle = 'rgba(139,147,169,0.11)';
    ctx.beginPath();
    for (let i = 0; i < nearEdges.length; i += 4) { ctx.moveTo(nearEdges[i], nearEdges[i+1]); ctx.lineTo(nearEdges[i+2], nearEdges[i+3]); }
    ctx.stroke();
  }

  // Batched vector dots (5 fill calls total, zero shadowBlur or bitmap resampling)
  for (let c = 0; c < PARTICLE_COLORS.length; c++) {
    ctx.fillStyle = PARTICLE_COLORS[c];
    ctx.beginPath();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.cIdx !== c) continue;
      ctx.rect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.fill();
  }
}

// Pause animation loops when tab is hidden or canvas is off-screen
let isTabVisible = !document.hidden;
let isCanvasInView = true;

document.addEventListener('visibilitychange', () => {
  const wasVisible = isTabVisible;
  isTabVisible = !document.hidden;
  if (!wasVisible && isTabVisible && !prefersReduced && isCanvasInView) {
    requestAnimationFrame(tickCanvas);
    requestAnimationFrame(blobLoop);
  }
});

if ('IntersectionObserver' in window && canvas) {
  const canvasObserver = new IntersectionObserver(([entry]) => {
    const wasInView = isCanvasInView;
    isCanvasInView = entry.isIntersecting;
    if (!wasInView && isCanvasInView && isTabVisible && !prefersReduced) {
      requestAnimationFrame(tickCanvas);
      requestAnimationFrame(blobLoop);
    }
  }, { threshold: 0.05 });
  canvasObserver.observe(canvas);
}

if (prefersReduced) { ctx.fillStyle = '#090c11'; ctx.fillRect(0, 0, W, H); }
else { requestAnimationFrame(tickCanvas); }

/* ============================================================
   2. Aurora blobs (optional — guarded if removed)
   ============================================================ */
const blobs = document.querySelectorAll('.blob');
const blobFactors = [0.018, -0.024, 0.02];
let bt = 0;
function blobLoop() {
  if (!blobs.length) return;
  bt += 0.004;
  blobs.forEach((b, i) => {
    const floatX = Math.sin(bt + i * 2) * 26;
    const floatY = Math.cos(bt * 0.8 + i * 2) * 26;
    const parX = (mouse.x - innerWidth / 2 || 0) * blobFactors[i];
    const parY = (mouse.y - innerHeight / 2 || 0) * blobFactors[i];
    b.style.transform = `translate(${floatX + parX}px, ${floatY + parY}px)`;
  });
  if (!prefersReduced && isTabVisible && isCanvasInView) requestAnimationFrame(blobLoop);
}
if (blobs.length) blobLoop();

/* ============================================================
   3. Hero 3D Studio Text & Wall Parallax (Portrait Stays Fixed)
   ============================================================ */
const heroStudioSection = document.getElementById('hero');
const heroDepthLayers = Array.from(document.querySelectorAll('.hero-studio [data-depth]'));
if (heroStudioSection && !prefersReduced) {
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let heroRafId = null;

  const animateHeroParallax = () => {
    currentX += (targetX - currentX) * 0.055;
    currentY += (targetY - currentY) * 0.055;

    if (window.innerWidth >= 1024 && document.body.classList.contains('hero-ready')) {
      heroDepthLayers.forEach((layer) => {
        const depth = parseFloat(layer.dataset.depth || '0');
        layer.style.setProperty('--px', `${(currentX * depth * 12).toFixed(2)}px`);
        layer.style.setProperty('--py', `${(currentY * depth * 7).toFixed(2)}px`);
      });
    }

    if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
      heroRafId = requestAnimationFrame(animateHeroParallax);
    } else {
      heroRafId = null;
    }
  };

  heroStudioSection.addEventListener('mousemove', (event) => {
    const rect = heroStudioSection.getBoundingClientRect();
    const normX = (event.clientX - rect.left) / rect.width;
    const normY = (event.clientY - rect.top) / rect.height;
    heroStudioSection.style.setProperty('--cursor-x', `${(normX * 100).toFixed(2)}%`);
    heroStudioSection.style.setProperty('--cursor-y', `${(normY * 100).toFixed(2)}%`);
    targetX = (normX - 0.5) * 2;
    targetY = (normY - 0.5) * 2;
    if (!heroRafId) heroRafId = requestAnimationFrame(animateHeroParallax);
  });

  heroStudioSection.addEventListener('mouseleave', () => {
    targetX = 0;
    targetY = 0;
    if (!heroRafId) heroRafId = requestAnimationFrame(animateHeroParallax);
  });
}

/* ============================================================
   SHARED EXPERIENCE / TENURE CONFIGURATION & CALCULATOR
   ============================================================ */
// Start Date: June 6, 2024 (Cognizant Technology Solutions)
const COGNIZANT_JOIN_DATE = new Date(2024, 5, 6, 0, 0, 0); // June 6, 2024

function getHeroExperienceStat(startDate = COGNIZANT_JOIN_DATE, now = new Date()) {
  let years = now.getFullYear() - startDate.getFullYear();
  let months = now.getMonth() - startDate.getMonth();
  let days = now.getDate() - startDate.getDate();

  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const fullMonthsElapsed = Math.max(0, years * 12 + months);
  const rawValue = Math.floor(fullMonthsElapsed / 6) * 0.5;
  const value = rawValue < 0.5 ? 0.5 : rawValue;
  const formatted = (value % 1 === 0) ? value.toFixed(0) : value.toFixed(1);
  const isFloat = (value % 1 !== 0);

  return {
    value,
    formatted,
    isFloat,
    fullMonthsElapsed,
    years,
    months,
    days
  };
}

/* ============================================================
   4. Hero Console removed — live experience stat retained below
   ============================================================ */
const heroExpStat = getHeroExperienceStat();

/* ============================================================
   5. Animated stat counters & Live Dynamic Tenure Engine
   ============================================================ */
function initHeroExperienceStat() {
  const heroExpEl = document.getElementById('heroExpNum');
  if (!heroExpEl) return;

  const stat = getHeroExperienceStat();
  if (stat.isFloat) {
    heroExpEl.removeAttribute('data-count');
    heroExpEl.setAttribute('data-count-float', stat.formatted);
    heroExpEl.textContent = '0.0';
  } else {
    heroExpEl.removeAttribute('data-count-float');
    heroExpEl.setAttribute('data-count', stat.formatted);
    heroExpEl.textContent = '0';
  }
}

// Dynamically configure hero experience counter on page load
initHeroExperienceStat();

function updateLiveCognizantTenure() {
  const now = new Date();
  const displayEl = document.getElementById('liveTenureDisplay');
  const clockEl = document.getElementById('liveTenureClock');
  if (!displayEl && !clockEl) return;

  let years = now.getFullYear() - COGNIZANT_JOIN_DATE.getFullYear();
  let months = now.getMonth() - COGNIZANT_JOIN_DATE.getMonth();
  let days = now.getDate() - COGNIZANT_JOIN_DATE.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const parts = [];
  if (years > 0) parts.push(years === 1 ? '1 Yr' : `${years} Yrs`);
  parts.push(months === 1 ? '1 Mo' : `${months} Mos`);
  parts.push(days === 1 ? '1 Day' : `${days} Days`);

  if (displayEl) {
    displayEl.textContent = parts.join(', ');
  }
  if (clockEl) {
    clockEl.textContent = `· ${hours}:${minutes}:${seconds}`;
  }
}

// Run immediately and update every second
updateLiveCognizantTenure();
setInterval(updateLiveCognizantTenure, 1000);

// Stat Number Counting Animations (gated until Hero choreography finishes)
const startStatCounters = () => {
  document.querySelectorAll('[data-count], [data-count-float]').forEach(el => {
    const isFloat = el.hasAttribute('data-count-float');
    const target = isFloat
      ? parseFloat(el.getAttribute('data-count-float'))
      : parseInt(el.getAttribute('data-count'), 10);

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          let start = null;
          const duration = 1200;
          function step(ts) {
            if (!start) start = ts;
            const p = Math.min((ts - start) / duration, 1);
            const easeOut = 1 - Math.pow(1 - p, 3); // Cubic ease out
            const current = easeOut * target;
            el.textContent = isFloat ? current.toFixed(1) : Math.floor(current);
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = isFloat ? target.toFixed(1) : target;
          }
          requestAnimationFrame(step);
        } else {
          el.textContent = isFloat ? '0.0' : '0';
        }
      });
    }, { threshold: 0.35 });
    io.observe(el);
  });
};
if (belowFoldUnlocked) startStatCounters();
else onBelowFoldReady.push(startStatCounters);

// Interactive Flip Card Mobile / Keyboard Toggles
const statFlippers = document.querySelectorAll('.stat-flipper');
statFlippers.forEach(card => {
  // Mobile / Touch click toggle
  card.addEventListener('click', (e) => {
    // If click is not inside a link or button, toggle
    if (window.matchMedia('(hover: none)').matches || window.innerWidth <= 1024) {
      const isCurrentlyFlipped = card.classList.contains('is-flipped');
      // Unflip other cards
      statFlippers.forEach(other => { if (other !== card) other.classList.remove('is-flipped'); });
      card.classList.toggle('is-flipped', !isCurrentlyFlipped);
    }
  });

  // Keyboard accessibility
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      card.classList.toggle('is-flipped');
    }
  });
});

/* ============================================================
   6. Scroll progress + back to top
   ============================================================ */
const progress = document.getElementById('scrollProgress');
const toTop = document.getElementById('toTop');
document.addEventListener('scroll', () => {
  const h = document.documentElement;
  progress.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
  toTop.classList.toggle('show', h.scrollTop > 600);
  document.body.classList.toggle('is-scrolled', h.scrollTop > 40);
}, { passive: true });
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ============================================================
   7. Two-way scroll reveal
   ============================================================ */
let lastY = window.scrollY, dir = 'down';
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  dir = y > lastY ? 'down' : (y < lastY ? 'up' : dir);
  lastY = y;
}, { passive: true });
const revealIO = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    const el = entry.target;
    if (entry.isIntersecting) {
      el.classList.toggle('reveal-up', dir === 'up');
      void el.offsetWidth;
      el.classList.add('in');
    } else {
      el.classList.remove('in');
    }
  });
}, { threshold: 0.15 });
const startRevealObserver = () => {
  document.querySelectorAll('.reveal').forEach(el => revealIO.observe(el));
};
if (belowFoldUnlocked) startRevealObserver();
else onBelowFoldReady.push(startRevealObserver);

/* ============================================================
   8. 60fps Spring 3D Tilt & Specular Border Tracking on Cards
   ============================================================ */
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (hasFinePointer && !prefersReduced) {
  document.querySelectorAll('.glow-card').forEach(card => {
    let targetRX = 0, targetRY = 0, targetLift = 0, targetScale = 1;
    let curRX = 0, curRY = 0, curLift = 0, curScale = 1;
    let rafId = null;

    const tickTilt = () => {
      curRX += (targetRX - curRX) * 0.16;
      curRY += (targetRY - curRY) * 0.16;
      curLift += (targetLift - curLift) * 0.16;
      curScale += (targetScale - curScale) * 0.16;

      const settled =
        Math.abs(targetRX - curRX) < 0.02 &&
        Math.abs(targetRY - curRY) < 0.02 &&
        Math.abs(targetLift - curLift) < 0.02 &&
        Math.abs(targetScale - curScale) < 0.0005;

      if (settled && targetLift === 0) {
        card.style.transform = '';
        rafId = null;
        return;
      }

      card.style.transform = `perspective(950px) rotateX(${curRX.toFixed(2)}deg) rotateY(${curRY.toFixed(2)}deg) translateY(${curLift.toFixed(2)}px) scale(${curScale.toFixed(4)})`;
      rafId = requestAnimationFrame(tickTilt);
    };

    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      card.style.setProperty('--mx', (x / r.width * 100).toFixed(2) + '%');
      card.style.setProperty('--my', (y / r.height * 100).toFixed(2) + '%');

      const maxTilt = r.width > 650 ? 3.8 : 6.8;
      targetRX = ((y - r.height / 2) / (r.height / 2)) * -maxTilt;
      targetRY = ((x - r.width / 2) / (r.width / 2)) * maxTilt;
      targetLift = -4;
      targetScale = 1.014;
      if (!rafId) rafId = requestAnimationFrame(tickTilt);
    });

    card.addEventListener('mouseleave', () => {
      targetRX = 0;
      targetRY = 0;
      targetLift = 0;
      targetScale = 1;
      if (!rafId) rafId = requestAnimationFrame(tickTilt);
    });
  });

  // Specular rim gleam tracking on 3D Statusbar flip cards
  document.querySelectorAll('.stat-flipper').forEach(flipper => {
    flipper.addEventListener('mousemove', e => {
      const r = flipper.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width * 100).toFixed(2) + '%';
      const my = ((e.clientY - r.top) / r.height * 100).toFixed(2) + '%';
      flipper.querySelectorAll('.stat-card-face').forEach(face => {
        face.style.setProperty('--mx', mx);
        face.style.setProperty('--my', my);
      });
    });
  });
}

/* ============================================================
   8b. Interactive Spotlight Torch Tracking on Hero & Section Titles
   ============================================================ */
const torchTitles = document.querySelectorAll('.hero-headline .headline-cream, .hero-headline .headline-ai, .section-head h2, .contact-card h2');

function updateTorchPositions(e) {
  torchSweepCancelled = true;
  const mouseX = e.clientX;
  const mouseY = e.clientY;

  torchTitles.forEach(title => {
    const rect = title.getBoundingClientRect();
    if (rect.bottom >= -50 && rect.top <= window.innerHeight + 50) {
      const relX = mouseX - rect.left;
      const relY = mouseY - rect.top;
      title.style.setProperty('--hx', `${relX.toFixed(1)}px`);
      title.style.setProperty('--hy', `${relY.toFixed(1)}px`);
    }
  });
}

window.addEventListener('mousemove', updateTorchPositions, { passive: true });
window.addEventListener('touchmove', e => {
  if (e.touches[0]) updateTorchPositions(e.touches[0]);
}, { passive: true });

// Initial gentle sweep animation on viewport entrance
const torchIO = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const title = entry.target;
      const rect = title.getBoundingClientRect();
      let sweepX = -120;
      const maxSweep = rect.width + 120;
      function introSweep() {
        sweepX += (maxSweep - sweepX) * 0.07;
        title.style.setProperty('--hx', `${sweepX.toFixed(1)}px`);
        title.style.setProperty('--hy', `${(rect.height / 2).toFixed(1)}px`);
        if (sweepX < maxSweep - 4) {
          requestAnimationFrame(introSweep);
        }
      }
      introSweep();
    }
  });
}, { threshold: 0.3 });

document.querySelectorAll('.section-head h2, .contact-card h2').forEach(h => torchIO.observe(h));

document.addEventListener('mouseleave', () => {
  document.querySelectorAll('.hero-headline .headline-cream, .hero-headline .headline-ai').forEach(span => {
    span.style.setProperty('--hx', '-1000px');
  });
});

/* ============================================================
   9. Proximity Magnetic Buttons, Layered Text Depth, Ripple & Nav Pill
   ============================================================ */
if (hasFinePointer && !prefersReduced) {
  const magnetStates = Array.from(document.querySelectorAll('.magnetic, .btn-primary, .btn-ghost, .navcta')).map(el => ({
    el,
    tx: 0,
    ty: 0,
    tScale: 1,
    cx: 0,
    cy: 0,
    cScale: 1
  }));

  let magRafId = null;
  const tickMagnets = () => {
    let anyActive = false;
    for (const m of magnetStates) {
      m.cx += (m.tx - m.cx) * 0.2;
      m.cy += (m.ty - m.cy) * 0.2;
      m.cScale += (m.tScale - m.cScale) * 0.2;

      const moving =
        Math.abs(m.tx - m.cx) > 0.05 ||
        Math.abs(m.ty - m.cy) > 0.05 ||
        Math.abs(m.tScale - m.cScale) > 0.001 ||
        Math.abs(m.cx) > 0.05 ||
        Math.abs(m.cy) > 0.05;

      if (moving) anyActive = true;

      if (m.tx === 0 && m.ty === 0 && !moving) {
        m.el.style.transform = '';
        m.el.style.setProperty('--bx', '0px');
        m.el.style.setProperty('--by', '0px');
      } else {
        m.el.style.transform = `translate3d(${m.cx.toFixed(2)}px, ${m.cy.toFixed(2)}px, 0) scale(${m.cScale.toFixed(4)})`;
        m.el.style.setProperty('--bx', `${(m.cx * 0.24).toFixed(2)}px`);
        m.el.style.setProperty('--by', `${(m.cy * 0.24).toFixed(2)}px`);
      }
    }
    magRafId = anyActive ? requestAnimationFrame(tickMagnets) : null;
  };

  const updateMagnetTargets = (clientX, clientY) => {
    const pullRadius = 56;
    for (const m of magnetStates) {
      const r = m.el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      // Proximity distance outside box edges (0 when inside)
      const dxEdge = Math.max(r.left - clientX, 0, clientX - r.right);
      const dyEdge = Math.max(r.top - clientY, 0, clientY - r.bottom);
      const distEdge = Math.hypot(dxEdge, dyEdge);

      if (distEdge <= pullRadius) {
        const falloff = 1 - distEdge / pullRadius;
        const relX = clientX - (r.left + r.width / 2);
        const relY = clientY - (r.top + r.height / 2);
        const clampX = Math.max(-18, Math.min(18, relX * 0.28 * falloff));
        const clampY = Math.max(-14, Math.min(14, relY * 0.32 * falloff));
        m.tx = clampX;
        m.ty = clampY;
        m.tScale = 1 + 0.035 * falloff;
        m.el.style.setProperty('--mx', (((clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        m.el.style.setProperty('--my', (((clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      } else {
        m.tx = 0;
        m.ty = 0;
        m.tScale = 1;
      }
    }
    if (!magRafId) magRafId = requestAnimationFrame(tickMagnets);
  };

  window.addEventListener('mousemove', e => updateMagnetTargets(e.clientX, e.clientY), { passive: true });
  document.addEventListener('mouseleave', () => {
    for (const m of magnetStates) { m.tx = 0; m.ty = 0; m.tScale = 1; }
    if (!magRafId) magRafId = requestAnimationFrame(tickMagnets);
  });

  // Also trigger warm tactile ripple on button click
  magnetStates.forEach(({ el }) => {
    el.addEventListener('click', e => {
      const r = el.getBoundingClientRect();
      const rip = document.createElement('span');
      rip.className = 'btn-ripple';
      rip.style.left = `${e.clientX ? e.clientX - r.left : r.width / 2}px`;
      rip.style.top = `${e.clientY ? e.clientY - r.top : r.height / 2}px`;
      el.appendChild(rip);
      setTimeout(() => rip.remove(), 620);
    });
  });

  // Sliding glass indicator pill inside desktop navigation
  const primaryNav = document.getElementById('primaryNav');
  const navPill = document.getElementById('navHoverPill');
  if (primaryNav && navPill) {
    const desktopLinks = primaryNav.querySelectorAll('a:not(.mobile-navcta)');
    desktopLinks.forEach(link => {
      link.addEventListener('mouseenter', () => {
        if (window.innerWidth <= 860) return;
        const padX = 12;
        navPill.style.left = `${link.offsetLeft - padX}px`;
        navPill.style.width = `${link.offsetWidth + padX * 2}px`;
        navPill.style.opacity = '1';
      });
    });
    primaryNav.addEventListener('mouseleave', () => {
      navPill.style.opacity = '0';
    });
  }
}

/* ============================================================
   10. Scrollspy nav
   ============================================================ */
const sections = ['current-role', 'skills', 'projects', 'experience', 'contact'].map(id => document.getElementById(id));
const navA = document.querySelectorAll('.navlinks a');
const spy = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) navA.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
  });
}, { rootMargin: '-40% 0px -50% 0px' });
sections.forEach(s => s && spy.observe(s));

/* ============================================================
   11. Dynamic Project modal
   ============================================================ */
const projectData = {
  'fb-extension': {
    file: 'ai-facebook-auto-reply.md',
    title: 'AI-Powered Facebook Auto-Reply Extension',
    body: 'An intelligent Chrome Extension with integrated backend AI APIs. When active, it scans and reads incoming comments on Facebook posts, understands the contextual intent, sentiment, and tone, and leverages backend AI API calls to generate personalized, human-like automated responses with seamless execution.',
    tags: ['Chrome Extension', 'AI API Integration', 'Contextual LLM', 'Automation', 'JavaScript']
  },
  'test-recorder': {
    file: 'ai-test-script-recorder.md',
    title: 'AI Test Script Recorder & Code Generator',
    body: 'A smart Chrome Extension that records user browser interactions in real-time. It synthesizes reliable XPaths, CSS locators, and action flows, then leverages backend AI to output production-ready test automation scripts in Playwright, Selenium, Java, Python, and JavaScript.',
    tags: ['Chrome Extension', 'Playwright', 'Selenium', 'AI CodeGen', 'XPath Synthesis']
  },
  'qa-agent': {
    file: 'autonomous-qa-agent.md',
    title: 'Autonomous Self-Healing QA Agent Pipeline',
    body: 'An advanced agentic AI system currently under active development. Designed to autonomously execute test suites, detect broken UI locators, synthesize self-healing repairs on the fly, and perform multi-modal root-cause analysis.',
    tags: ['In Progress', 'Autonomous Agent', 'Self-Healing Locators', 'AI Pipeline']
  }
};

const overlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');

document.querySelectorAll('.proj-card[data-project]').forEach(card => {
  card.addEventListener('click', () => {
    const pKey = card.getAttribute('data-project');
    const data = projectData[pKey];
    if (data && overlay) {
      const barSpan = overlay.querySelector('.modal-bar .mono');
      const bodyH3 = overlay.querySelector('.modal-body h3');
      const bodyP = overlay.querySelector('.modal-body p');
      const tagRow = overlay.querySelector('.modal-body .tag-row');

      if (barSpan) barSpan.textContent = data.file;
      if (bodyH3) bodyH3.textContent = data.title;
      if (bodyP) bodyP.textContent = data.body;
      if (tagRow) {
        tagRow.innerHTML = data.tags.map(t => `<span class="tag">${t}</span>`).join('');
      }
    }
    overlay.classList.add('show');
  });
});

function closeModal() { overlay.classList.remove('show'); }
if (modalClose) modalClose.addEventListener('click', closeModal);
if (overlay) overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay) closeModal(); });

/* ============================================================
   12. Blur-in reveal for skills big-tile lines (distinct from
       the hero terminal typing effect) — staggered, two-way
   ============================================================ */
const blurLines = document.querySelectorAll('.blur-line');
const aiTile = document.getElementById('aiTile');
if (aiTile && blurLines.length) {
  const blurIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        blurLines.forEach((line, i) => setTimeout(() => line.classList.add('in'), i * 160));
      } else {
        blurLines.forEach(line => line.classList.remove('in'));
      }
    });
  }, { threshold: 0.15 });
  blurIO.observe(aiTile);
}

/* ============================================================
   13. Interactive coder illustration
       - Single seated developer at his workstation
       - Idle State: Head facing screen (#headCoding), typing away with code streaming
       - Active Cursor: Head turns forward (#headTurned), typing pauses, both eyes track cursor in real time
       - Inactivity Timeout (~2.4s stationary cursor in card):
         Pops up "Please, let me do my work!", turns head back to screen, and resumes coding!
       - Moving Cursor Again: Resumes watching the cursor
       - Click: Angry shake & speech reaction
   ============================================================ */
const illusTile = document.getElementById('illusTile');
const headTurned = document.getElementById('headTurned');
const pupilLeft = document.getElementById('pupilLeft');
const pupilRight = document.getElementById('pupilRight');
const speechText = document.getElementById('speechText');
const statusLabel = document.getElementById('statusLabel');

const angryReactions = [
  "Please let me finish my work!",
  "Hey! Let me finish my code!",
  "404: Focus interrupted! Let me work!",
  "I'm in the zone, stop clicking!",
  "Please, let's finish my work!"
];

const idleReactions = [
  "Please, let me do my work!",
  "Are you going to let me code?",
  "Still there? Let me finish my work!",
  "Back to writing code..."
];

let angryTimer = null;
let idleTimer = null;
let bubbleHideTimer = null;
let isHovered = false;

// Real-time tracking coordinates & lerp variables
let targetPupilX = 0, targetPupilY = 0;
let currPupilX = 0, currPupilY = 0;
let targetHeadX = 0, targetHeadY = 0, targetHeadRot = 0;
let currHeadX = 0, currHeadY = 0, currHeadRot = 0;
let trackingRafId = null;

function animateTracking() {
  currPupilX += (targetPupilX - currPupilX) * 0.35;
  currPupilY += (targetPupilY - currPupilY) * 0.35;
  currHeadX += (targetHeadX - currHeadX) * 0.30;
  currHeadY += (targetHeadY - currHeadY) * 0.30;
  currHeadRot += (targetHeadRot - currHeadRot) * 0.30;

  if (pupilLeft && pupilRight) {
    const pTransform = `translate(${currPupilX.toFixed(2)}px, ${currPupilY.toFixed(2)}px)`;
    pupilLeft.style.transform = pTransform;
    pupilRight.style.transform = pTransform;
  }

  if (headTurned) {
    headTurned.style.transform = `translate(${currHeadX.toFixed(2)}px, ${currHeadY.toFixed(2)}px) rotate(${currHeadRot.toFixed(2)}deg)`;
  }

  const isStillMoving =
    Math.abs(targetPupilX - currPupilX) > 0.02 ||
    Math.abs(targetPupilY - currPupilY) > 0.02 ||
    Math.abs(targetHeadX - currHeadX) > 0.02 ||
    Math.abs(targetHeadRot - currHeadRot) > 0.02;

  if (isHovered || isStillMoving) {
    trackingRafId = requestAnimationFrame(animateTracking);
  } else {
    trackingRafId = null;
  }
}

function startTrackingLoop() {
  if (!trackingRafId) {
    trackingRafId = requestAnimationFrame(animateTracking);
  }
}

// Fired when cursor stays motionless inside the card for 2.4s
function onInactivityTimeout() {
  if (!isHovered || illusTile.classList.contains('is-angry')) return;

  const chosenLine = idleReactions[Math.floor(Math.random() * idleReactions.length)];
  speechText.textContent = chosenLine;
  illusTile.classList.add('show-bubble');

  // Turn head back to laptop and resume coding
  illusTile.classList.remove('is-watching');
  if (statusLabel) statusLabel.textContent = `// status: "${chosenLine}" — resumed coding`;

  // Hide the bubble after 2.5s while he keeps coding
  clearTimeout(bubbleHideTimer);
  bubbleHideTimer = setTimeout(() => {
    illusTile.classList.remove('show-bubble');
  }, 2500);
}

function triggerAngryReaction() {
  if (!illusTile || !speechText) return;
  clearTimeout(angryTimer);
  clearTimeout(idleTimer);
  clearTimeout(bubbleHideTimer);

  const chosenReaction = angryReactions[Math.floor(Math.random() * angryReactions.length)];
  speechText.textContent = chosenReaction;
  illusTile.classList.remove('show-bubble');
  illusTile.classList.add('is-angry', 'is-watching');
  if (statusLabel) statusLabel.textContent = "ANGRY // interrupted!";

  angryTimer = setTimeout(() => {
    illusTile.classList.remove('is-angry');
    if (isHovered) {
      if (statusLabel) statusLabel.textContent = "watching your cursor 👀";
      // Restart inactivity timer
      clearTimeout(idleTimer);
      idleTimer = setTimeout(onInactivityTimeout, 2400);
    } else {
      illusTile.classList.remove('is-watching');
      if (statusLabel) statusLabel.textContent = "focus mode — coding...";
    }
  }, 2200);
}

if (illusTile) {
  illusTile.addEventListener('mouseenter', () => {
    isHovered = true;
    if (!illusTile.classList.contains('is-angry')) {
      illusTile.classList.add('is-watching');
      illusTile.classList.remove('show-bubble');
      if (statusLabel) statusLabel.textContent = "watching your cursor 👀";
    }
    startTrackingLoop();
  });

  illusTile.addEventListener('mousemove', e => {
    isHovered = true;
    clearTimeout(bubbleHideTimer);

    // If we were in idle-resumed-coding state, dismiss bubble and turn head back to watch cursor
    if (!illusTile.classList.contains('is-angry')) {
      illusTile.classList.remove('show-bubble');
      illusTile.classList.add('is-watching');
      if (statusLabel) statusLabel.textContent = "watching your cursor 👀";
    }

    const r = illusTile.getBoundingClientRect();
    // Head center in relative coords (~30.8% X, ~31.5% Y)
    const faceX = r.left + r.width * 0.308;
    const faceY = r.top + r.height * 0.315;

    const dx = e.clientX - faceX;
    const dy = e.clientY - faceY;
    const angle = Math.atan2(dy, dx);
    const distRatio = Math.min(1, Math.hypot(dx, dy) / (r.width * 0.44));

    // Pupils offset calculation within eye whites
    targetPupilX = Math.cos(angle) * distRatio * 3.4;
    targetPupilY = Math.sin(angle) * distRatio * 2.5;

    // Head tilt & rotation
    targetHeadX = Math.cos(angle) * distRatio * 2.4;
    targetHeadY = Math.sin(angle) * distRatio * 1.8;
    targetHeadRot = Math.max(-6, Math.min(6, (dx / (r.width * 0.5)) * 5));

    startTrackingLoop();

    // Reset inactivity timer on every mouse move
    clearTimeout(idleTimer);
    if (!illusTile.classList.contains('is-angry')) {
      idleTimer = setTimeout(onInactivityTimeout, 2400);
    }
  });

  illusTile.addEventListener('mouseleave', () => {
    isHovered = false;
    clearTimeout(idleTimer);
    clearTimeout(bubbleHideTimer);

    illusTile.classList.remove('is-watching', 'show-bubble');

    // Return head and pupils to neutral
    targetPupilX = 0;
    targetPupilY = 0;
    targetHeadX = 0;
    targetHeadY = 0;
    targetHeadRot = 0;

    startTrackingLoop();

    if (!illusTile.classList.contains('is-angry') && statusLabel) {
      statusLabel.textContent = "focus mode — coding...";
    }
  });

  illusTile.addEventListener('click', triggerAngryReaction);
  illusTile.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerAngryReaction();
    }
  });
}

/* ============================================================
   Assistant Widget: Sleek AI Launcher & Fixed Chat Panel
   ============================================================ */
const fabHolder = document.getElementById('fabHolder');
const fab = document.getElementById('assistantFab');
const tooltip = document.getElementById('fabTooltip');
const panelFrame = document.getElementById('panelFrame');
const apCloseBtn = document.getElementById('apClose');
const apBody = document.getElementById('apBody');
const apInput = document.getElementById('apInput');
const apSendBtn = document.getElementById('apSend');
const apSuggestions = document.getElementById('apSuggestions');
const initialApBodyHTML = apBody ? apBody.innerHTML : '';

// ── Initialize Reusable AI Mascot Component in Corner Widget & Chat Header ──
const widgetMascotContainer = document.querySelector('#assistantFab .ai-agent-icon');
const panelMascotContainer = document.querySelector('#panelFrame .ap-avatar');
let mascotMoodResetTimer = null;
let widgetLeaveTimer = null;
let isAgentIntroActive = false;
let isCursorActive = false;
let cursorIdleTimer = null;

if (typeof window.createMascot === 'function') {
  if (widgetMascotContainer) {
    window.widgetMascot = window.createMascot(widgetMascotContainer, {
      id: 'widget-mascot',
      size: '100%',
      mood: 'idle'
    });
  }
  if (panelMascotContainer) {
    window.panelMascot = window.createMascot(panelMascotContainer, {
      id: 'panel-mascot',
      size: '100%',
      mood: 'attentive'
    });
  }
}

const assistantPanelEl = document.getElementById('assistantPanel');
const apResetBtn = document.getElementById('apReset');
const PANEL_IDLE_POSES = ['attentive', 'curious', 'idle', 'wink', 'wave', 'cheer'];
let panelPoseTimer = null;
let panelPoseIdx = 0;

function stopPanelPoseShowcase() {
  if (panelPoseTimer) {
    clearInterval(panelPoseTimer);
    panelPoseTimer = null;
  }
}

function startPanelPoseShowcase() {
  stopPanelPoseShowcase();
  if (!window.panelMascot || !assistantPanelEl || assistantPanelEl.classList.contains('is-chatting')) return;
  panelPoseIdx = 0;
  window.panelMascot.setMood('wave');
  setTimeout(() => {
    if (window.panelMascot && assistantPanelEl && !assistantPanelEl.classList.contains('is-chatting') && panelFrame && panelFrame.classList.contains('open')) {
      window.panelMascot.setMood('attentive');
    }
  }, 1450);

  panelPoseTimer = setInterval(() => {
    if (!panelFrame || !panelFrame.classList.contains('open') || !assistantPanelEl || assistantPanelEl.classList.contains('is-chatting')) {
      stopPanelPoseShowcase();
      return;
    }
    panelPoseIdx = (panelPoseIdx + 1) % PANEL_IDLE_POSES.length;
    window.panelMascot.setMood(PANEL_IDLE_POSES[panelPoseIdx]);
  }, 3400);
}

function enterChattingMode() {
  stopPanelPoseShowcase();
  if (assistantPanelEl) assistantPanelEl.classList.add('is-chatting');
  const sugEl = document.getElementById('apSuggestions');
  if (sugEl) sugEl.style.display = 'none';
}

function setActiveMascotMood(target, mood, revertAfterMs) {
  if (!target || typeof target.setMood !== 'function') return;
  target.setMood(mood);
  if (revertAfterMs) {
    clearTimeout(mascotMoodResetTimer);
    mascotMoodResetTimer = setTimeout(() => {
      if (target.getMood && target.getMood() === mood) {
        target.setMood(panelFrame && panelFrame.classList.contains('open') ? 'attentive' : 'idle');
      }
    }, revertAfterMs);
  }
}

// Hero-ending entrance greeting choreography:
// Scales slightly larger + performs warm hand-wave "hi" + displays "I am Tapendu's agent" simultaneously,
// then shrinks cleanly back down & hides the message before entering cursor-follow / calm float state.
window.__runAgentEntrance = function runAgentEntranceGreeting() {
  if (prefersReduced || !fabHolder || !window.widgetMascot) return;
  if (panelFrame && panelFrame.classList.contains('open')) return;

  isAgentIntroActive = true;
  const tooltip = document.getElementById('fabTooltip');
  fabHolder.classList.add('agent-greet-focus');
  window.widgetMascot.setMood('wave');
  if (tooltip) {
    tooltip.classList.remove('is-leaving');
    tooltip.innerHTML = '<i class="tip-pulse" aria-hidden="true"></i>I am <span>Tapendu\'s agent</span>';
    tooltip.classList.add('intro-callout');
    // Force clean frame so blur+spring enter always animates from initial hidden state
    void tooltip.offsetWidth;
    requestAnimationFrame(() => {
      if (isAgentIntroActive) tooltip.classList.add('show');
    });
  }

  setTimeout(() => {
    fabHolder.classList.remove('agent-greet-focus');
    if (tooltip) {
      // Keep 'intro-callout' anchored during fade-out so position never jumps while disappearing!
      tooltip.classList.add('is-leaving');
      tooltip.classList.remove('show');
      setTimeout(() => {
        if (!tooltip.classList.contains('show')) {
          tooltip.classList.remove('intro-callout', 'is-leaving');
          tooltip.innerHTML = '<i class="tip-pulse" aria-hidden="true"></i>Ask Tapendu\'s <span>AI Agent</span>';
        }
      }, 520);
    }
    isAgentIntroActive = false;
    if (window.widgetMascot && (!panelFrame || !panelFrame.classList.contains('open'))) {
      if (!isCursorActive) {
        window.widgetMascot.setGaze(0, 0);
        window.widgetMascot.setMood('idle');
      } else {
        window.widgetMascot.setMood('attentive');
      }
    }
  }, 1550);
};

// Continuous cursor gaze & expression tracking; returns cleanly to calm floating idle when inactive
if (window.matchMedia('(pointer: fine)').matches) {
  let gazeRaf = null;
  let lastClientX = 0;
  let lastClientY = 0;

  function scheduleCursorIdleReturn() {
    clearTimeout(cursorIdleTimer);
    cursorIdleTimer = setTimeout(() => {
      isCursorActive = false;
      const isOpen = panelFrame && panelFrame.classList.contains('open');
      if (!isOpen && window.widgetMascot && !isAgentIntroActive) {
        window.widgetMascot.setGaze(0, 0);
        if (window.widgetMascot.getMood && window.widgetMascot.getMood() !== 'wave') {
          window.widgetMascot.setMood('idle');
        }
      } else if (isOpen && window.panelMascot) {
        window.panelMascot.setGaze(0, 0);
      }
    }, 2400);
  }

  window.addEventListener('mousemove', (e) => {
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    isCursorActive = true;
    scheduleCursorIdleReturn();

    if (gazeRaf) return;
    gazeRaf = requestAnimationFrame(() => {
      gazeRaf = null;
      const isOpen = panelFrame && panelFrame.classList.contains('open');
      const activeMascot = isOpen ? window.panelMascot : window.widgetMascot;
      if (!activeMascot || !activeMascot.element) return;
      const rect = activeMascot.element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (lastClientX - cx) / Math.max(window.innerWidth * 0.35, 180);
      const dy = (lastClientY - cy) / Math.max(window.innerHeight * 0.35, 180);
      activeMascot.setGaze(Math.max(-1, Math.min(1, dx)), Math.max(-1, Math.min(1, dy)));
    });
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    isCursorActive = false;
    clearTimeout(cursorIdleTimer);
    if (window.widgetMascot && !isAgentIntroActive) {
      window.widgetMascot.setGaze(0, 0);
      window.widgetMascot.setMood('idle');
    }
    if (window.panelMascot) window.panelMascot.setGaze(0, 0);
  });
}

// ── Panel open / close helpers (outer scope so pingBtn can reach them) ─────
function openPanel() {
  if (!panelFrame) return;
  isAgentIntroActive = false;
  if (fabHolder) fabHolder.classList.remove('agent-greet-focus');
  panelFrame.classList.add('open');
  if (fab) fab.classList.add('is-open');
  document.body.classList.add('chat-is-open');
  const tooltip = document.getElementById('fabTooltip');
  if (tooltip) tooltip.classList.remove('show');
  const toTopEl = document.getElementById('toTop');
  if (toTopEl) toTopEl.classList.add('chat-left-shift');
  const apBodyEl = document.getElementById('apBody');
  if (apBodyEl) apBodyEl.scrollTop = apBodyEl.scrollHeight;
  if (assistantPanelEl && assistantPanelEl.classList.contains('is-chatting')) {
    setActiveMascotMood(window.panelMascot, 'cheer', 1350);
  } else {
    startPanelPoseShowcase();
  }
  setTimeout(() => { if (apInput) apInput.focus(); }, 280);
}

function closePanel() {
  if (!panelFrame) return;
  stopPanelPoseShowcase();
  panelFrame.classList.remove('open');
  if (fab) fab.classList.remove('is-open');
  document.body.classList.remove('chat-is-open');
  const toTopEl = document.getElementById('toTop');
  if (toTopEl) toTopEl.classList.remove('chat-left-shift');
  setActiveMascotMood(window.widgetMascot, 'wink', 1100);
}

if (fabHolder && fab && panelFrame) {
  // Show tooltip on hover only when closed
  fabHolder.addEventListener('mouseenter', () => {
    clearTimeout(widgetLeaveTimer);
    if (window.widgetMascot) window.widgetMascot.setMood('wave');
    const tooltip = document.getElementById('fabTooltip');
    if (!panelFrame.classList.contains('open') && tooltip) {
      if (!isAgentIntroActive) {
        tooltip.classList.remove('intro-callout', 'is-leaving');
        tooltip.innerHTML = '<i class="tip-pulse" aria-hidden="true"></i>Ask Tapendu\'s <span>AI Agent</span>';
      }
      tooltip.classList.add('show');
    }
  });

  fabHolder.addEventListener('mouseleave', () => {
    const tooltip = document.getElementById('fabTooltip');
    if (tooltip && !isAgentIntroActive) tooltip.classList.remove('show');
    if (window.widgetMascot && !panelFrame.classList.contains('open') && !isAgentIntroActive) {
      window.widgetMascot.setMood('attentive');
      widgetLeaveTimer = setTimeout(() => {
        if (!panelFrame.classList.contains('open') && window.widgetMascot && !isAgentIntroActive) {
          window.widgetMascot.setMood('idle');
        }
      }, 1800);
    }
  });

  fab.addEventListener('click', () => {
    panelFrame.classList.contains('open') ? closePanel() : openPanel();
  });

  if (apCloseBtn) {
    apCloseBtn.addEventListener('click', closePanel);
  }

  if (apResetBtn) {
    apResetBtn.addEventListener('click', () => {
      if (typeof resetToFreshChat === 'function') resetToFreshChat();
    });
  }

  // Close on Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panelFrame.classList.contains('open')) {
      closePanel();
    }
  });

const USER_AVATAR_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
const BOT_MINI_FACE_SVG = '<svg class="mini-face" viewBox="0 0 203 280" fill="none" aria-hidden="true"><ellipse cx="68.5" cy="156.5" rx="10" ry="12" fill="#FFF3CF"/><ellipse cx="138.8" cy="156.3" rx="10" ry="12" fill="#FFF3CF"/><path d="M 91 171 Q 103.6 184 116 171" stroke="#FFF3CF" stroke-width="7" stroke-linecap="round" fill="none"/></svg>';

function createSenderAvatar(who) {
  const av = document.createElement('div');
  av.className = 'msg-avatar ' + (who === 'user' ? 'user-av' : 'bot-av');
  if (who === 'user') {
    av.innerHTML = USER_AVATAR_SVG;
  } else {
    av.innerHTML = '<img src="assets/agent/agent-body.webp" alt="Tapendu\'s Agent" draggable="false" decoding="async" />' + BOT_MINI_FACE_SVG;
  }
  return av;
}

// ── Chat bubble helpers (WhatsApp-style sender attribution & avatars) ──
function addMsg(text, who) {
  enterChattingMode();
  const row = document.createElement('div');
  row.className = 'msg-row ' + who;

  const av = createSenderAvatar(who);

  const content = document.createElement('div');
  content.className = 'msg-content';

  const sender = document.createElement('span');
  sender.className = 'msg-sender';
  sender.textContent = who === 'user' ? 'You' : "Tapendu's Agent";

  const bubble = document.createElement('div');
  bubble.className = 'msg ' + who;
  bubble.textContent = text;

  content.appendChild(sender);
  content.appendChild(bubble);
  row.appendChild(av);
  row.appendChild(content);

  const apBodyEl = document.getElementById('apBody');
  if (apBodyEl) {
    apBodyEl.appendChild(row);
    apBodyEl.scrollTop = apBodyEl.scrollHeight;
  }
  if (who === 'bot' && panelFrame && panelFrame.classList.contains('open')) {
    setActiveMascotMood(window.panelMascot, 'cheer', 1350);
  }
  return row;
}

function showTyping() {
  enterChattingMode();
  const existing = document.getElementById('typingIndicator');
  if (existing) existing.remove();

  const row = document.createElement('div');
  row.className = 'msg-row bot typing-row';
  row.id = 'typingIndicator';

  const av = createSenderAvatar('bot');

  const content = document.createElement('div');
  content.className = 'msg-content';

  const sender = document.createElement('span');
  sender.className = 'msg-sender';
  sender.textContent = "Tapendu's Agent";

  const t = document.createElement('div');
  t.className = 'typing';
  t.innerHTML = '<i></i><i></i><i></i>';

  content.appendChild(sender);
  content.appendChild(t);
  row.appendChild(av);
  row.appendChild(content);

  const apBodyEl = document.getElementById('apBody');
  if (apBodyEl) {
    apBodyEl.appendChild(row);
    apBodyEl.scrollTop = apBodyEl.scrollHeight;
  }
  if (window.panelMascot) {
    clearTimeout(mascotMoodResetTimer);
    window.panelMascot.setMood('curious');
  }
}

function hideTyping() {
  const t = document.getElementById('typingIndicator');
  if (t) t.remove();
  if (window.panelMascot && window.panelMascot.getMood && window.panelMascot.getMood() === 'curious') {
    window.panelMascot.setMood('attentive');
  }
}

// ── Notify-flow state (outer scope so pingBtn and startNotifyFlow share it) ──
// chatMode controls how handleAsk() dispatches each incoming message.
// 'normal'                 → send to Groq as usual
// 'awaiting_contact'       → step 1 of notify flow (first attempt)
// 'awaiting_contact_retry' → step 1 retry (no contact detected first time)
// 'awaiting_purpose'       → step 2 of notify flow
// 'awaiting_submit'        → waiting for Part 2 submission logic
let chatMode = 'normal';

// Shown when a fetch() call throws before any HTTP response is received
// (request blocked by browser extension, firewall, or restricted network).
// Distinct from server-side errors where a response was actually received.
const MSG_BLOCKED =
  "It looks like your browser, network, or a security/ad-blocker extension might be blocking this connection " +
  "\u2014 this sometimes happens on company or restricted networks. Try a different network, briefly disable any " +
  "ad-blocker or security extension, or check back later. If it continues, feel free to reach out to Tapendu " +
  "directly through the Contact section.";

// Holds the visitor data collected during the notify flow.
// Reset at the start of every new flow invocation.
let notifyData = { name: '', contact: '', purpose: '' };

// ── startNotifyFlow() ─────────────────────────────────────────────────────
// Public entry point — call from any trigger (button, chip, or future AI
// offer). Resets state, opens the panel if needed, and asks step 1.
function startNotifyFlow() {
  notifyData = { name: '', contact: '', purpose: '' };
  chatMode = 'awaiting_contact';
  if (panelFrame && !panelFrame.classList.contains('open')) {
    openPanel();
  }
  // Hide suggestion chips immediately — the notify flow's first question
  // replaces the chip menu entirely, whether panel was already open or not.
  const chipsEl = document.getElementById('apSuggestions');
  if (chipsEl) chipsEl.style.display = 'none';
  addMsg(
    "Sure! Just need two quick things:\n\nName:\nContact (email, phone, or LinkedIn):",
    'bot'
  );
}


  // Saves the conversation with a sliding 48-hour expiry window.
  // All access is wrapped in try/catch — if storage is unavailable
  // (e.g. private/incognito mode with strict settings) the widget
  // simply behaves as it does without persistence; no errors surface.
  const STORAGE_KEY = 'tapendu_chat_history';
  const EXPIRY_MS   = 48 * 60 * 60 * 1000; // 48 hours in milliseconds

  function saveChat() {
    try {
      const safeMessages = conversationHistory.filter(
        m => m && (m.role === 'user' || m.role === 'assistant')
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        messages: safeMessages,
        lastActivity: Date.now(),
      }));
    } catch (_) { /* storage unavailable — silently ignore */ }
  }

  function loadChat() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.messages) ||
        parsed.messages.length === 0 ||
        typeof parsed.lastActivity !== 'number' ||
        Date.now() - parsed.lastActivity >= EXPIRY_MS
      ) {
        // Expired or malformed — remove and treat as fresh session
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed.messages.filter(m => m && (m.role === 'user' || m.role === 'assistant'));
    } catch (_) {
      return null; // storage unavailable or JSON corrupt — start fresh
    }
  }

  function resetToFreshChat() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) { /* storage unavailable — silently ignore */ }
    conversationHistory.length = 0;
    chatMode = 'normal';
    notifyData = { name: '', contact: '', purpose: '' };
    if (assistantPanelEl) {
      assistantPanelEl.classList.remove('is-chatting');
    }
    if (apBody) {
      apBody.innerHTML = initialApBodyHTML;
      apBody.scrollTop = 0;
    }
    if (apInput) {
      apInput.value = '';
      apInput.focus();
    }
    if (panelFrame && panelFrame.classList.contains('open')) {
      startPanelPoseShowcase();
    }
  }

  // ── Conversation history ────────────────────────────────────────────────
  // Keeps the running message log in the format Groq expects.
  // The system message is added server-side in api/chat.js — not here.
  const conversationHistory = [];

  // ── Restore saved conversation on page load ──────────────────────────────
  // Runs once, immediately. Checks localStorage for a valid session
  // (within the 48-hour window) and, if found, re-renders the saved
  // messages as plain bubbles (no typing animation — instant restore).
  // Directly beneath the restored history, appends a fixed prompt asking
  // whether to resume or start fresh with compact action buttons.
  // If no valid session exists, the default welcome message and suggestion
  // chips that are already in the HTML remain untouched.
  (function restoreSession() {
    const saved = loadChat();
    if (!saved) return; // no valid session — keep the welcome message & chips

    // A prior conversation exists — clear the default welcome content
    // (the static welcome bubble + suggestion chips baked into the HTML)
    // and re-render the saved messages in order.
    if (apBody) {
      apBody.innerHTML = '';
      saved.forEach(msg => {
        const who = msg.role === 'user' ? 'user' : 'bot';
        addMsg(msg.content, who);
      });
    }

    // Restore the in-memory history so new messages continue the thread
    conversationHistory.push(...saved);

    // Append the resume-or-fresh prompt bubble (UI bubble only — not in Groq history)
    const promptBubble = addMsg(
      "Would you like to continue our previous conversation, or start a fresh new chat?",
      'bot'
    );

    // Directly beneath this specific message, show two compact buttons
    const resumeRow = document.createElement('div');
    resumeRow.className = 'notify-offer-row chat-action-row';

    const continueBtn = document.createElement('button');
    continueBtn.textContent = 'Continue';
    continueBtn.className = 'notify-offer-btn notify-offer-yes chat-action-btn chat-action-primary chat-resume-btn';
    continueBtn.type = 'button';

    const freshBtn = document.createElement('button');
    freshBtn.textContent = 'Start Fresh';
    freshBtn.className = 'notify-offer-btn notify-offer-no chat-action-btn chat-action-secondary chat-resume-btn';
    freshBtn.type = 'button';

    function lockResumeButtons() {
      continueBtn.disabled = true;
      freshBtn.disabled = true;
      continueBtn.style.opacity = '0.38';
      freshBtn.style.opacity = '0.38';
      continueBtn.style.pointerEvents = 'none';
      freshBtn.style.pointerEvents = 'none';
    }

    continueBtn.addEventListener('click', () => {
      lockResumeButtons();
      if (apInput) apInput.focus();
    });

    freshBtn.addEventListener('click', () => {
      resetToFreshChat();
    });

    resumeRow.appendChild(continueBtn);
    resumeRow.appendChild(freshBtn);

    if (promptBubble && promptBubble.parentNode) {
      promptBubble.parentNode.insertBefore(resumeRow, promptBubble.nextSibling);
      const apBodyEl = document.getElementById('apBody');
      if (apBodyEl) apBodyEl.scrollTop = apBodyEl.scrollHeight;
    }
  })();

  // ── Live page context scraper ────────────────────────────────────────────
  // Called fresh on every send so the AI always sees the latest DOM content.
  // Never caches — if Tapendu updates his portfolio, the AI reflects it automatically.
  function gatherPageContext() {
    const sectionMap = [
      { id: 'current-role', label: 'Current Role & About' },
      { id: 'skills',       label: 'Skills' },
      { id: 'projects',     label: 'Projects' },
      { id: 'experience',   label: 'Experience' },
      { id: 'education',    label: 'Education' },
      { id: 'contact',      label: 'Contact' },
    ];

    return sectionMap
      .map(({ id, label }) => {
        const el = document.getElementById(id);
        if (!el) return null;
        // Clone element to sanitize and strip non-public / hidden nodes
        const clone = el.cloneNode(true);
        clone.querySelectorAll('script, style, noscript, template, iframe, [aria-hidden="true"], [hidden]').forEach(n => n.remove());
        const raw = (clone.innerText || '').trim();
        const cleaned = raw.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
        return `${label}:\n${cleaned}`;
      })
      .filter(Boolean)
      .join('\n\n---\n\n');
  }


  // ── checkHasContact(text) → Promise<boolean> ──────────────────────────────
  // Uses the Groq backend (a silent, invisible API call — not added to
  // conversationHistory, not shown as a bubble) to check whether the visitor's
  // reply contains any recognisable point of contact.
  async function checkHasContact(text) {
    try {
      const trimmedText = (text || '').trim().slice(0, 300);
      const resp = await fetch('https://api.tapendu.is-a.dev/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'verify_contact',
          text: trimmedText,
          messages: [
            {
              role: 'user',
              content:
                'Does the following text contain any point of contact such as an email address, ' +
                'phone number, or a social/LinkedIn profile link? ' +
                'Reply with only the single word YES or NO, nothing else. ' +
                'Text: "' + trimmedText + '"',
            },
          ],
          pageContext: '',
        }),
      });
      if (!resp.ok) return false;
      const data = await resp.json();
      const answer = (data.reply || '').trim().toUpperCase();
      return answer.startsWith('YES');
    } catch (_) {
      // If the check itself fails, treat as no-contact so we don't block the flow
      return false;
    }
  }

  // ── handleNotifyReply(trimmed) ────────────────────────────────────────────
  // Processes a visitor message when chatMode is anything other than 'normal'.
  // Called from handleAsk() BEFORE any Groq/AI call.
  async function handleNotifyReply(trimmed) {
    if (chatMode === 'awaiting_contact' || chatMode === 'awaiting_contact_retry') {
      const isRetry = (chatMode === 'awaiting_contact_retry');

      // Show typing while we do the silent contact-check
      showTyping();
      const hasContact = await checkHasContact(trimmed);
      hideTyping();

      if (hasContact) {
        // Store name + contact (full reply — fine to keep together)
        notifyData.contact = trimmed;
        // Best-effort name extraction: if text has a comma, take the part before it
        const commaSplit = trimmed.split(',');
        notifyData.name = commaSplit.length > 1 ? commaSplit[0].trim() : trimmed.trim();

        chatMode = 'awaiting_purpose';
        addMsg("Thanks! Lastly, what would you like to reach out about?", 'bot');

      } else if (!isRetry) {
        // First attempt — no contact found: store best-guess name, ask again
        notifyData.name = trimmed.trim();
        chatMode = 'awaiting_contact_retry';
        addMsg(
          "I didn't quite catch a way to reach you back — could you add an email or phone number? For example: phone 1234567890 or email abc@gmail.com.",
          'bot'
        );

      } else {
        // Second attempt (retry) — still no contact: accept whatever they have and move on
        notifyData.contact = trimmed.trim() || 'Not provided';
        chatMode = 'awaiting_purpose';
        addMsg("Thanks! Lastly, what would you like to reach out about?", 'bot');
      }

    } else if (chatMode === 'awaiting_purpose') {
      notifyData.purpose = trimmed;
      chatMode = 'awaiting_submit';

      // ── Spam protection ────────────────────────────────────────

      // 1. URL-count guard: more than 2 URLs in the message → likely spam
      const urlMatches = trimmed.match(/https?:\/\/\S+/gi) || [];
      if (urlMatches.length > 2) {
        chatMode = 'normal';
        addMsg(
          "That message looks like it might be spam (too many links). Please try again with a plain message.",
          'bot'
        );
        return;
      }

      // 2. Client-side cooldown: block re-submissions within 2 minutes
      const COOLDOWN_KEY = 'tapendu_notify_last_sent';
      const COOLDOWN_MS  = 2 * 60 * 1000; // 2 minutes
      let lastSent = 0;
      try { lastSent = parseInt(localStorage.getItem(COOLDOWN_KEY) || '0', 10); } catch (_) {}
      if (Date.now() - lastSent < COOLDOWN_MS) {
        chatMode = 'normal';
        addMsg(
          "Please wait a moment before sending another notification — you can try again in about 2 minutes.",
          'bot'
        );
        return;
      }

      // ── Submit to Web3Forms directly from the browser ────────────────────
      // Web3Forms' official approach: client-side fetch is fully supported and
      // their access key is safe to expose (submission-only, not a secret).
      // Server-to-server calls (like Vercel → W3F) are blocked by Cloudflare.
      showTyping();

      try {
        const w3fResp = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            access_key:  '0f94455f-0cd1-41c2-a14a-2003675beb72',
            // 3. Honeypot field — bots fill this; Web3Forms rejects any submission where it is truthy
            botcheck: false,
            name:    notifyData.name    || 'Unknown',
            contact: notifyData.contact || 'Not provided',
            message: notifyData.purpose,
          }),
        });

        hideTyping();
        chatMode = 'normal'; // Reset regardless of outcome

        let succeeded = false;
        if (w3fResp.ok) {
          try {
            const w3fData = await w3fResp.json();
            succeeded = w3fData.success === true;
          } catch (_) { /* treat parse failure as no success */ }
        }

        if (succeeded) {
          // Stamp cooldown timestamp so the form cannot be resubmitted within 2 minutes
          try { localStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (_) {}
          // ── Success path ───────────────────────────────────────────────────
          const confirmBubble = addMsg(
            "Done! I've sent this over to Tapendu — he'll reach out to you directly.",
            'bot'
          );

          // Append a small "How it works" button beneath this bubble only
          const howBtn = document.createElement('button');
          howBtn.textContent = 'How it works';
          howBtn.className = 'how-it-works-btn';
          howBtn.type = 'button';
          // Independent click handler: never touches chatMode or the notify flow
          howBtn.addEventListener('click', () => {
            howBtn.disabled = true;
            howBtn.style.opacity = '0.45';
            addMsg(
              "This sends a one-time notification email straight to Tapendu with your name, contact info, and message. There's no live chat here — once he sees it, he'll personally get back to you by email.",
              'bot'
            );
          });
          if (confirmBubble && confirmBubble.parentNode) {
            confirmBubble.parentNode.insertBefore(howBtn, confirmBubble.nextSibling);
            const apBodyEl = document.getElementById('apBody');
            if (apBodyEl) apBodyEl.scrollTop = apBodyEl.scrollHeight;
          }

        } else {
          // ── Failure path ───────────────────────────────────────────────────
          addMsg(
            "Hmm, something went wrong sending that. Please try again in a moment, or feel free to email Tapendu directly.",
            'bot'
          );
        }

      } catch (networkErr) {
        // fetch() threw before any HTTP response was received — likely blocked
        // by a browser extension, firewall, or restrictive network (Case A).
        hideTyping();
        chatMode = 'normal';
        addMsg(MSG_BLOCKED, 'bot');
      }

    } else {
      // Unrecognised mode — reset to normal so the widget never gets stuck
      chatMode = 'normal';
    }
  }

  // ── Real AI send handler ─────────────────────────────────────────────────
  async function handleAsk(text) {
    if (!text || !text.trim()) return;
    const trimmed = text.trim();

    // 1. Display user message and clear input
    addMsg(trimmed, 'user');
    if (apInput) apInput.value = '';

    // Lock any active resume buttons since the visitor is actively continuing
    document.querySelectorAll('.chat-resume-btn').forEach(btn => {
      btn.disabled = true;
      btn.style.opacity = '0.38';
      btn.style.pointerEvents = 'none';
    });

    // 2. DISPATCH: if a notify flow is active, intercept and handle locally.
    //    Do NOT add to conversationHistory and do NOT call Groq.
    if (chatMode !== 'normal') {
      await handleNotifyReply(trimmed);
      return;
    }

    // --- From here: normal Groq-powered AI flow ---

    // 3. Add to history BEFORE the fetch so the full history goes to the API
    conversationHistory.push({ role: 'user', content: trimmed });

    // 4. Show typing indicator while waiting
    showTyping();

    // Check if visitor is offline before initiating request
    if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
      hideTyping();
      addMsg("You appear to be offline right now. Please check your internet connection and try again.", 'bot');
      conversationHistory.pop();
      return;
    }

    // 5. Gather fresh page context right now
    const pageContext = gatherPageContext();

    // Set up request timeout (30 seconds) so typing indicator never hangs
    const chatAbortCtrl = new AbortController();
    const chatTimeoutId = setTimeout(() => chatAbortCtrl.abort(), 30000);

    // 5. Call the Vercel serverless function
    try {
      const response = await fetch('https://api.tapendu.is-a.dev/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversationHistory.filter(m => m && (m.role === 'user' || m.role === 'assistant')),
          pageContext,
        }),
        signal: chatAbortCtrl.signal,
      });

      clearTimeout(chatTimeoutId);
      hideTyping();

      if (response.status === 429) {
        addMsg("You're asking questions a bit quickly! Please pause for a moment and try again.", 'bot');
        conversationHistory.pop();
        return;
      }

      if (!response.ok) {
        // Try to read a structured error from the server
        let errMsg = 'Sorry, I\'m having trouble connecting right now — please try again in a moment.';
        try {
          const errData = await response.json();
          if (errData && errData.error) errMsg = errData.error;
        } catch (_) { /* use fallback */ }
        addMsg(errMsg, 'bot');
        // Remove the user message we just added from history so the context stays clean
        conversationHistory.pop();
        return;
      }

      const data = await response.json();
      const rawReply = data.reply || 'I received an empty response — please try again.';

      // ── [[NOTIFY_OFFER]] marker detection ─────────────────────────────────
      // The model appends this invisible token when it cannot answer from page
      // content. Strip it from the displayed text and, if present, surface a
      // Yes/No offer beneath the bubble. The visitor never sees the raw marker.
      const NOTIFY_MARKER = '[[NOTIFY_OFFER]]';
      const hasOffer = rawReply.replace(/\s+$/, '').endsWith(NOTIFY_MARKER);
      const cleanReply = hasOffer
        ? rawReply.replace(/\s*\[\[NOTIFY_OFFER\]\]\s*$/, '').trimEnd()
        : rawReply;

      // 6. Add assistant reply to history (store clean text, not the marker)
      conversationHistory.push({ role: 'assistant', content: cleanReply });
      const replyBubble = addMsg(cleanReply, 'bot');
      saveChat(); // persist user + assistant turn together after a successful round-trip

      // 7. If the model offered to notify Tapendu, render Yes/No buttons
      if (hasOffer && replyBubble) {
        const offerRow = document.createElement('div');
        offerRow.className = 'notify-offer-row chat-action-row';

        const yesBtn = document.createElement('button');
        yesBtn.textContent = 'Yes, let him know';
        yesBtn.className = 'notify-offer-btn notify-offer-yes chat-action-btn chat-action-primary';
        yesBtn.type = 'button';

        const noBtn = document.createElement('button');
        noBtn.textContent = 'No thanks';
        noBtn.className = 'notify-offer-btn notify-offer-no chat-action-btn chat-action-secondary';
        noBtn.type = 'button';

        // Shared lock: once either button is clicked, disable both permanently
        function lockOfferButtons() {
          yesBtn.disabled = true;
          noBtn.disabled = true;
          yesBtn.style.opacity = '0.38';
          noBtn.style.opacity = '0.38';
          yesBtn.style.pointerEvents = 'none';
          noBtn.style.pointerEvents = 'none';
        }

        yesBtn.addEventListener('click', () => {
          lockOfferButtons();
          startNotifyFlow(); // same function as About button and chip — zero duplication
        });

        noBtn.addEventListener('click', () => {
          lockOfferButtons();
          addMsg(
            "No problem! Thanks for stopping by — feel free to ask me anything else.",
            'bot'
          );
          // chatMode stays 'normal' — next message is a regular Groq query
        });

        offerRow.appendChild(yesBtn);
        offerRow.appendChild(noBtn);

        // Insert immediately after the reply bubble
        if (replyBubble.parentNode) {
          replyBubble.parentNode.insertBefore(offerRow, replyBubble.nextSibling);
          const apBodyEl = document.getElementById('apBody');
          if (apBodyEl) apBodyEl.scrollTop = apBodyEl.scrollHeight;
        }
      }

    } catch (networkError) {
      hideTyping();
      if (typeof chatTimeoutId !== 'undefined') clearTimeout(chatTimeoutId);

      if (networkError.name === 'AbortError') {
        addMsg("The request timed out. Please try asking again in a moment.", 'bot');
      } else if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
        addMsg("You appear to be offline right now. Please check your connection and try again.", 'bot');
      } else {
        // fetch() threw before any HTTP response was received — likely blocked
        // by a browser extension, firewall, or restrictive network (Case A).
        addMsg(MSG_BLOCKED, 'bot');
      }
      // Roll back the user message from history so next attempt is clean
      conversationHistory.pop();
    }
  }

  if (apBody) {
    apBody.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip || chip.classList.contains('chip-disabled')) return;

      // Disable all chips in current suggestions group (visual feedback)
      const suggestionsContainer = chip.closest('#apSuggestions') || apBody;
      suggestionsContainer.querySelectorAll('.chip').forEach(c => {
        c.classList.add('chip-disabled');
        if (c === chip) c.classList.add('chip-picked');
      });

      if (chip.dataset.notify === 'true') {
        // Third chip: start the notify flow instead of a normal AI query
        startNotifyFlow();
      } else {
        handleAsk(chip.dataset.q);
      }
    });
  }

  if (apSendBtn) {
    apSendBtn.addEventListener('click', e => {
      e.preventDefault();
      if (apInput) {
        handleAsk(apInput.value);
        apInput.focus();
      }
    });
  }

  if (apInput) {
    apInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAsk(apInput.value);
      }
    });
  }
}

// ── "Ping me personally" button in the About section ─────────────────────────
// startNotifyFlow() and openPanel() are in outer scope, so this works directly.
const pingBtn = document.getElementById('pingBtn');
if (pingBtn) {
  pingBtn.addEventListener('click', () => {
    startNotifyFlow();
  });
}


/* ============================================================
   10b. Mobile Navigation Drawer & Hamburger Toggle
   ============================================================ */
const navToggle = document.getElementById('navToggle');
const primaryNav = document.getElementById('primaryNav');

function closeMobileMenu() {
  if (primaryNav && primaryNav.classList.contains('is-open')) {
    primaryNav.classList.remove('is-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
    }
    document.body.style.overflow = '';
  }
}

if (navToggle && primaryNav) {
  navToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = primaryNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  // Close when tapping any link inside
  primaryNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      closeMobileMenu();
    });
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileMenu();
  });

  // Close when tapping outside the menu
  document.addEventListener('click', (e) => {
    if (primaryNav.classList.contains('is-open') && !primaryNav.contains(e.target) && e.target !== navToggle) {
      closeMobileMenu();
    }
  });
}

// Dynamic Footer Copyright Year
const currentYearEl = document.getElementById('currentYear');
if (currentYearEl) {
  currentYearEl.textContent = new Date().getFullYear();
}

/* ============================================================
   15. Interactive Particle Typography for Hero Headline
       ("I BUILD WITH AI. EVERY SINGLE DAY.")
       - Renders exact typography from DOM glyphs as dense micro-particles
       - Emerges & swirls into place behind Portrait in Phase 2
       - Scatters organically on mouse/touch approach + springs cleanly back
   ============================================================ */
(function initHeadlineParticles() {
  const headline = document.getElementById('heroHeadline');
  const pCanvas = document.getElementById('headlineParticleCanvas');
  if (!headline || !pCanvas || prefersReduced) return;

  const pCtx = pCanvas.getContext('2d');
  if (!pCtx) return;

  const PAD_X = 130;
  const PAD_Y = 110;
  const CREAM_PALETTE = ['#f6f0e2', '#fff7e6', '#eae0ca', '#f4ebd6'];
  const GOLD_PALETTE = ['#eba434', '#f9c462', '#ffd98a', '#de8d1e'];

  let particles = [];
  let cw = 0, ch = 0, dpr = 1;
  let fontSizePx = 82;
  let dotR = 1.4;
  let rafId = null;
  let isHeroVisible = true;
  let phase2Started = document.body.classList.contains('hero-phase-2');
  let phase2Time = phase2Started ? performance.now() : 0;
  let initialBuildDone = false;

  const ptr = { x: -9999, y: -9999, prevX: -9999, prevY: -9999, vx: 0, vy: 0, active: false };

  function sampleHeadlineGlyphs() {
    headline.classList.add('particles-active');
    const hRect = headline.getBoundingClientRect();
    if (!hRect.width || !hRect.height) return;

    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const boxW = Math.ceil(hRect.width);
    const boxH = Math.ceil(hRect.height);
    cw = boxW + PAD_X * 2;
    ch = boxH + PAD_Y * 2;

    pCanvas.width = Math.round(cw * dpr);
    pCanvas.height = Math.round(ch * dpr);
    pCanvas.style.width = `${cw}px`;
    pCanvas.style.height = `${ch}px`;

    const cs = getComputedStyle(headline);
    fontSizePx = parseFloat(cs.fontSize) || 82;
    const isLowCore = (navigator.hardwareConcurrency || 8) <= 4;
    const baseStep = fontSizePx < 54
      ? Math.max(1.12, Math.min(1.62, fontSizePx / 27))
      : Math.max(1.85, Math.min(2.35, fontSizePx / 37));
    const step = isLowCore ? baseStep * 1.16 : baseStep;
    dotR = Math.max(0.55, Math.min(1.08, step * 0.47));

    const off = document.createElement('canvas');
    const sScale = 2;
    off.width = Math.max(1, Math.round(boxW * sScale));
    off.height = Math.max(1, Math.round(boxH * sScale));
    const oCtx = off.getContext('2d', { willReadFrequently: true });
    oCtx.scale(sScale, sScale);
    oCtx.textBaseline = 'middle';
    oCtx.clearRect(0, 0, boxW, boxH);

    const line2El = headline.querySelector('.anim-line-2');
    const row2SplitY = line2El ? (line2El.getBoundingClientRect().top - hRect.top - 4) : boxH * 0.5;
    const spans = headline.querySelectorAll('.headline-cream, .headline-ai');

    // Render all spans in one pass (#ffffff for cream, #ff9900 for gold) so we need only ONE getImageData() readback
    spans.forEach((span) => {
      const sRect = span.getBoundingClientRect();
      if (!sRect.width || !sRect.height) return;
      const isGold = span.classList.contains('headline-ai');
      const scs = getComputedStyle(span);
      const rawText = span.textContent || '';
      const trimmedText = rawText.replace(/\s+$/, '');
      if (!trimmedText) return;

      oCtx.font = `${scs.fontWeight} ${scs.fontSize} ${scs.fontFamily}`;
      if ('letterSpacing' in oCtx) oCtx.letterSpacing = scs.letterSpacing || '0px';

      const x0 = sRect.left - hRect.left;
      const yMid = (sRect.top - hRect.top) + sRect.height * 0.52;
      const measuredW = oCtx.measureText(rawText).width || sRect.width;
      const stretchX = sRect.width / measuredW;

      oCtx.save();
      oCtx.translate(x0, yMid);
      oCtx.scale(stretchX, 1);
      oCtx.fillStyle = isGold ? '#ff9900' : '#ffffff';
      oCtx.fillText(trimmedText, 0, 0);
      oCtx.restore();
    });

    const imgData = oCtx.getImageData(0, 0, off.width, off.height).data;
    const nextParticles = [];

    for (let py = 0; py < boxH; py += step) {
      const sy = Math.min(off.height - 1, Math.round(py * sScale));
      const rowDelay = py >= row2SplitY ? 120 : 0;
      for (let px = 0; px < boxW; px += step) {
        const sx = Math.min(off.width - 1, Math.round(px * sScale));
        const pxIdx = (sy * off.width + sx) * 4;
        const alpha = imgData[pxIdx + 3];
        if (alpha > 105) {
          const isGold = imgData[pxIdx + 2] < 130;
          const palette = isGold ? GOLD_PALETTE : CREAM_PALETTE;
          const jx = (Math.random() - 0.5) * step * 0.28;
          const jy = (Math.random() - 0.5) * step * 0.28;
          const ox = PAD_X + px + jx;
          const oy = PAD_Y + py + jy;
          const spawnShiftX = !phase2Started ? (160 + Math.random() * 110) : 0;
          const spawnShiftY = !phase2Started ? ((Math.random() - 0.5) * 44) : 0;
          nextParticles.push({
            ox,
            oy,
            x: ox + spawnShiftX,
            y: oy + spawnShiftY,
            vx: 0,
            vy: 0,
            r: dotR * (0.82 + Math.random() * 0.34),
            mass: 0.55 + Math.random() * 1.15,
            spin: (Math.random() - 0.5) * 0.85,
            isGold,
            color: palette[(Math.random() * palette.length) | 0],
            heat: 0,
            delay: rowDelay + (boxW - px) * 0.38,
            seed: Math.random() * Math.PI * 2
          });
        }
      }
    }

    if (nextParticles.length > 0) {
      particles = nextParticles;
      initialBuildDone = true;
    }
  }

  function stepAndRender(now) {
    if (!isHeroVisible || document.hidden) {
      rafId = null;
      return;
    }

    if (!phase2Started && document.body.classList.contains('hero-phase-2')) {
      phase2Started = true;
      phase2Time = now;
    }

    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pCtx.clearRect(0, 0, cw, ch);

    if (!phase2Started) {
      rafId = requestAnimationFrame(stepAndRender);
      return;
    }

    const elapsedPhase2 = now - phase2Time;
    const radius = fontSizePx < 54
      ? Math.max(46, Math.min(82, fontSizePx * 1.75))
      : Math.max(62, Math.min(122, fontSizePx * 1.2));
    const r2 = radius * radius;
    const springK = 0.076;
    const damp = 0.835;
    const tSec = now * 0.0022;

    // Buckets for ultra-fast batched drawing + automatic idle sleep when text is settled
    const creamPts = [];
    const goldPts = [];
    const hotSparks = [];
    const goldSparks = [];
    const creamSparks = [];
    let allSettled = !ptr.active;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (elapsedPhase2 < p.delay) {
        allSettled = false;
        continue;
      }

      if (ptr.active) {
        const dx = p.x - ptr.x;
        const dy = p.y - ptr.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0.001) {
          const d = Math.sqrt(d2);
          const f = 1 - d / radius;
          const force = f * f * 9.5 * p.mass;
          const nx = dx / d;
          const ny = dy / d;
          const swirl = 0.48 + p.spin * 0.7;
          const drift = Math.sin(tSec * 1.8 + p.seed) * f * 0.85;
          p.vx += nx * force - ny * force * swirl + ptr.vx * f * 0.24 + nx * drift;
          p.vy += ny * force + nx * force * swirl + ptr.vy * f * 0.24 + ny * drift;
          p.heat = Math.min(1, p.heat + f * 0.82);
        }
      }

      p.vx += (p.ox - p.x) * springK;
      p.vy += (p.oy - p.y) * springK;
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx;
      p.y += p.vy;
      p.heat *= 0.92;

      const disp = Math.abs(p.x - p.ox) + Math.abs(p.y - p.oy);
      if (disp > 0.09 || Math.abs(p.vx) + Math.abs(p.vy) > 0.05 || p.heat > 0.04) {
        allSettled = false;
      }

      if (p.heat > 0.06 || disp > 2.2) {
        const hot = Math.min(1, p.heat);
        const sr = p.r * (1.05 + hot * 0.55);
        if (hot > 0.45) hotSparks.push(p.x, p.y, sr);
        else if (p.isGold) goldSparks.push(p.x, p.y, sr);
        else creamSparks.push(p.x, p.y, sr);
      } else {
        if (p.isGold) goldPts.push(p.x, p.y, p.r);
        else creamPts.push(p.x, p.y, p.r);
      }
    }

    ptr.vx *= 0.76;
    ptr.vy *= 0.76;

    const fillBatchedDots = (pts, color, grow = 0) => {
      if (!pts.length) return;
      pCtx.fillStyle = color;
      pCtx.beginPath();
      for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i], y = pts[i + 1], r = pts[i + 2] + grow;
        pCtx.rect(x - r, y - r, r * 2, r * 2);
      }
      pCtx.fill();
    };

    fillBatchedDots(creamPts, '#f5efe0');
    fillBatchedDots(goldPts, 'rgba(235, 164, 52, 0.22)', 1.1);
    fillBatchedDots(goldPts, '#f6b647');

    fillBatchedDots(creamSparks, '#f5efe0');
    fillBatchedDots(goldSparks, '#f9c462');
    if (hotSparks.length) {
      fillBatchedDots(hotSparks, 'rgba(255, 227, 156, 0.24)', 0.9);
      fillBatchedDots(hotSparks, '#ffe39c');
    }

    if (allSettled) {
      rafId = null;
      return;
    }

    rafId = requestAnimationFrame(stepAndRender);
  }

  function updatePointer(clientX, clientY) {
    const cRect = pCanvas.getBoundingClientRect();
    if (!cRect.width) return;
    const lx = clientX - cRect.left;
    const ly = clientY - cRect.top;
    if (ptr.active && ptr.prevX > -5000) {
      ptr.vx = Math.max(-28, Math.min(28, lx - ptr.prevX));
      ptr.vy = Math.max(-28, Math.min(28, ly - ptr.prevY));
    }
    ptr.x = lx;
    ptr.y = ly;
    ptr.prevX = lx;
    ptr.prevY = ly;
    ptr.active = lx >= -40 && lx <= cw + 40 && ly >= -40 && ly <= ch + 40;
    if (ptr.active && !rafId && initialBuildDone && isHeroVisible && !document.hidden) {
      rafId = requestAnimationFrame(stepAndRender);
    }
  }

  window.addEventListener('mousemove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
  document.addEventListener('mouseleave', () => {
    ptr.active = false;
    ptr.x = -9999;
    ptr.y = -9999;
    ptr.prevX = -9999;
    ptr.prevY = -9999;
  });
  window.addEventListener('touchstart', (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('touchend', () => {
    setTimeout(() => { ptr.active = false; ptr.x = -9999; ptr.y = -9999; }, 220);
  }, { passive: true });

  const heroSection = document.getElementById('hero');
  if ('IntersectionObserver' in window && heroSection) {
    new IntersectionObserver(([entry]) => {
      const was = isHeroVisible;
      isHeroVisible = entry.isIntersecting;
      if (!was && isHeroVisible && !rafId && initialBuildDone) {
        rafId = requestAnimationFrame(stepAndRender);
      }
    }, { threshold: 0.02 }).observe(heroSection);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isHeroVisible && !rafId && initialBuildDone) {
      rafId = requestAnimationFrame(stepAndRender);
    }
  });

  let rebuildTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => {
      sampleHeadlineGlyphs();
      if (!rafId && initialBuildDone && isHeroVisible && !document.hidden) {
        rafId = requestAnimationFrame(stepAndRender);
      }
    }, 120);
  });

  // Expose live diagnostic state for verification
  window.__headlineParticleState = () => {
    let displaced = 0, maxDisp = 0, sumDisp = 0;
    for (let i = 0; i < particles.length; i++) {
      const d = Math.hypot(particles[i].x - particles[i].ox, particles[i].y - particles[i].oy);
      if (d > 6) displaced++;
      if (d > maxDisp) maxDisp = d;
      sumDisp += d;
    }
    return {
      ready: initialBuildDone,
      count: particles.length,
      displaced,
      maxDisp: Math.round(maxDisp * 10) / 10,
      avgDisp: particles.length ? Math.round((sumDisp / particles.length) * 100) / 100 : 0,
      canvasW: pCanvas.width,
      canvasH: pCanvas.height
    };
  };

  const boot = () => {
    const startParticles = () => {
      sampleHeadlineGlyphs();
      if (!rafId) rafId = requestAnimationFrame(stepAndRender);
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startParticles);
    } else {
      startParticles();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

/* ============================================================
   11. Studio Orbital Halo Rings (Idle Luxury Drift + Cursor Gyro/Sheen)
   ============================================================ */
(function initStudioOrbitRings() {
  const ringsEl = document.getElementById('portraitStudioRings');
  const outerG = document.getElementById('orbitOuter');
  const innerG = document.getElementById('orbitInner');
  const sheenG = document.getElementById('orbitSpecularSheen');
  const glintA = document.getElementById('glintTopRight');
  const glintB = document.getElementById('glintBottomLeft');
  const heroEl = document.getElementById('hero');
  if (!ringsEl || !outerG || !innerG || !sheenG || !heroEl) return;

  if (prefersReduced) {
    window.__orbitRingsState = () => ({
      ready: true,
      reduced: true,
      outerAngle: 0,
      innerAngle: 0,
      rx: 0,
      ry: 0,
      proximity: 0,
      sheenAngle: -45,
      sheenOpacity: 0.28
    });
    return;
  }

  let isHeroInView = true;
  let interactiveUnlocked = false;
  let rafId = null;
  let lastTs = performance.now();

  let outerAngle = 0;
  let innerAngle = 0;
  let sheenAngle = -45;
  let sheenOpacity = 0.28;

  // Pointer normalized hero/ring target state
  let pointerInHero = false;
  let pointerX = -9999;
  let pointerY = -9999;
  let targetRx = 0, targetRy = 0, targetTx = 0, targetTy = 0;
  let curRx = 0, curRy = 0, curTx = 0, curTy = 0;
  let curScale = 0.92, curProx = 0, targetProx = 0;
  let curInnerDx = 0, curInnerDy = 0, targetInnerDx = 0, targetInnerDy = 0;
  let targetSheenAngle = -45;
  let hasCursorAngle = false;

  function shortestAngleDelta(fromDeg, toDeg) {
    return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
  }

  function stepOrbit(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (!document.body.classList.contains('hero-phase-2')) {
      rafId = isHeroInView && !document.hidden ? requestAnimationFrame(stepOrbit) : null;
      return;
    }

    if (!interactiveUnlocked) {
      interactiveUnlocked = true;
    }

    // Recompute ring-centered cursor/touch proximity & specular angle while pointer is active
    if (pointerInHero) {
      const rr = ringsEl.getBoundingClientRect();
      if (rr.width > 20) {
        const cx = rr.left + rr.width * 0.5;
        const cy = rr.top + rr.height * 0.5;
        const dx = pointerX - cx;
        const dy = pointerY - cy;
        const dist = Math.hypot(dx, dy);
        const radiusRef = rr.width * 0.96;
        const rawProx = Math.max(0, Math.min(1, 1 - dist / radiusRef));
        targetProx = rawProx * rawProx * (3 - 2 * rawProx);

        const hr = heroEl.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((pointerX - hr.left) / hr.width - 0.5) * 2));
        const ny = Math.max(-1, Math.min(1, ((pointerY - hr.top) / hr.height - 0.5) * 2));

        // Feather-light gimbal tilt + counter-depth inner/outer separation
        targetRy = nx * (2.6 + targetProx * 3.2);
        targetRx = -ny * (2.2 + targetProx * 2.8);
        targetTx = nx * (4.5 + targetProx * 5.0);
        targetTy = ny * (3.5 + targetProx * 3.8);
        targetInnerDx = nx * (3.0 + targetProx * 5.4);
        targetInnerDy = ny * (2.5 + targetProx * 4.4);

        targetSheenAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
        hasCursorAngle = true;
      }
    } else {
      targetProx = 0;
      targetRx = 0;
      targetRy = 0;
      targetTx = 0;
      targetTy = 0;
      targetInnerDx = 0;
      targetInnerDy = 0;
    }

    // Frame-rate-independent silky exponential smoothing (~60Hz/120Hz consistent)
    const k = 1 - Math.exp(-8.5 * dt);
    curProx += (targetProx - curProx) * k;
    curRx += (targetRx - curRx) * k;
    curRy += (targetRy - curRy) * k;
    curTx += (targetTx - curTx) * k;
    curTy += (targetTy - curTy) * k;
    curInnerDx += (targetInnerDx - curInnerDx) * k;
    curInnerDy += (targetInnerDy - curInnerDy) * k;

    const t = now * 0.001;
    // Calm idle hover-free luxury drift (~4.8 deg/sec outer, -3.4 deg/sec inner), subtly lively on approach
    const velBoost = 1 + curProx * 1.15;
    outerAngle = (outerAngle + dt * 4.8 * velBoost) % 360;
    innerAngle = (innerAngle - dt * 3.4 * velBoost) % 360;

    // Gentle idle breathing & micro-float
    const idleFloatY = Math.sin(t * 0.85) * 1.6;
    const idleBreathS = 1 + Math.sin(t * 0.9) * 0.006 + curProx * 0.018;
    curScale += (idleBreathS - curScale) * (1 - Math.exp(-6.5 * dt));

    // Sheen gently sweeps in idle, or glides along rim toward mouse cursor when inside Hero
    if (pointerInHero && hasCursorAngle) {
      sheenAngle += shortestAngleDelta(sheenAngle, targetSheenAngle) * (1 - Math.exp(-9.5 * dt));
    } else {
      sheenAngle = (sheenAngle + dt * 6.4) % 360;
    }
    const targetSheenOp = pointerInHero
      ? 0.34 + curProx * 0.48
      : 0.26 + Math.sin(t * 1.25) * 0.07;
    sheenOpacity += (targetSheenOp - sheenOpacity) * k;

    ringsEl.style.transform = `perspective(960px) translate3d(${curTx.toFixed(2)}px, ${(curTy + idleFloatY).toFixed(2)}px, 0) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg) scale(${curScale.toFixed(4)})`;

    outerG.setAttribute('transform', `rotate(${outerAngle.toFixed(2)} 276 282)`);
    innerG.setAttribute(
      'transform',
      `translate(${curInnerDx.toFixed(2)} ${curInnerDy.toFixed(2)}) rotate(${innerAngle.toFixed(2)} 289 269)`
    );
    sheenG.setAttribute('transform', `rotate(${sheenAngle.toFixed(2)} 276 282)`);
    sheenG.setAttribute('opacity', sheenOpacity.toFixed(2));

    if (glintA) glintA.setAttribute('opacity', (0.76 + Math.sin(t * 1.8) * 0.16 + curProx * 0.08).toFixed(2));
    if (glintB) glintB.setAttribute('opacity', (0.68 + Math.cos(t * 1.5) * 0.18 + curProx * 0.14).toFixed(2));

    if (isHeroInView && !document.hidden) {
      rafId = requestAnimationFrame(stepOrbit);
    } else {
      rafId = null;
    }
  }

  window.addEventListener('mousemove', (e) => {
    const hr = heroEl.getBoundingClientRect();
    const inside =
      e.clientX >= hr.left - 30 &&
      e.clientX <= hr.right + 30 &&
      e.clientY >= hr.top - 30 &&
      e.clientY <= hr.bottom + 40;
    pointerInHero = inside;
    if (inside) {
      pointerX = e.clientX;
      pointerY = e.clientY;
    }
  }, { passive: true });

  heroEl.addEventListener('touchstart', (e) => {
    if (e.touches[0]) {
      pointerInHero = true;
      pointerX = e.touches[0].clientX;
      pointerY = e.touches[0].clientY;
    }
  }, { passive: true });

  heroEl.addEventListener('touchmove', (e) => {
    if (e.touches[0]) {
      pointerInHero = true;
      pointerX = e.touches[0].clientX;
      pointerY = e.touches[0].clientY;
    }
  }, { passive: true });

  heroEl.addEventListener('touchend', () => {
    setTimeout(() => { pointerInHero = false; }, 350);
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointerInHero = false;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      const was = isHeroInView;
      isHeroInView = entry.isIntersecting;
      if (!was && isHeroInView && !rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(stepOrbit);
      }
    }, { threshold: 0.02 }).observe(heroEl);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isHeroInView && !rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(stepOrbit);
    }
  });

  window.__orbitRingsState = () => ({
    ready: interactiveUnlocked,
    reduced: false,
    outerAngle: Math.round(outerAngle * 100) / 100,
    innerAngle: Math.round(innerAngle * 100) / 100,
    rx: Math.round(curRx * 100) / 100,
    ry: Math.round(curRy * 100) / 100,
    proximity: Math.round(curProx * 1000) / 1000,
    sheenAngle: Math.round(sheenAngle * 100) / 100,
    sheenOpacity: Math.round(sheenOpacity * 1000) / 1000
  });

  lastTs = performance.now();
  rafId = requestAnimationFrame(stepOrbit);
})();

/* ============================================================
   10. Interactive Hanging Cognizant ID Card Physics (Option 1)
       3-Body Articulated Chain:
       1) Polar Lanyard Strap (Tension-Straight / Slack-Bow)
       2) Metal Crimp + D-Ring + Swivel Lobster Clasp (claspAngle)
       3) Pivoting Slotted ID Card Hung on Hook Wire (cardWorldAngle,
          relative slot hinge, lateral slot slide & 3D swivel/pitch)
   ============================================================ */
(function initHangingLanyard() {
  const stage = document.getElementById('workingIdStage');
  const canvas = document.getElementById('lanyardCanvas');
  const strapImg = document.getElementById('lanyardStrapTex');
  const rig = document.getElementById('cognizantIdRig');
  const cardPivot = document.getElementById('lanyardCardPivot');
  const card3d = document.getElementById('cognizantCard3d');
  const glare = document.getElementById('cognizantCardGlare');
  if (!stage || !canvas || !rig || !cardPivot || !card3d) return;

  const ctx2d = canvas.getContext('2d');
  const NUM_NODES = 6;
  const nodes = Array.from({ length: NUM_NODES }, () => ({ x: 0, y: 0, ox: 0, oy: 0 }));

  let stageW = 260;
  let stageH = 410;
  let padX = 48;
  let padY = 0;
  let cardW = 134;
  let restLen = 92;
  let spreadHalf = 23;
  let strapWidth = 23;
  let anchorX = 130;

  let claspAngle = 0;      // Hardware Z angle aligned with strap/pendulum (rad)
  let claspOmega = 0;
  let cardWorldAngle = 0;  // Independent ID card Z angle hinging inside metal hook (rad)
  let cardWorldOmega = 0;
  let slotSlidePx = 0;     // Subtle lateral slide of card slot along metal hook wire (px)
  let velSlidePx = 0;
  let rotX = 0;            // 3D forward/back pitch around hook wire (deg)
  let velRotX = 0;
  let rotY = 0;            // 3D swivel/twist around clasp swivel rivet (deg)
  let velRotY = 0;
  let prevCrimpVx = 0;

  let isDragging = false;
  let activePointerId = null;
  let grabOffsetX = 0;
  let grabOffsetY = 0;
  let grabLocalNormX = 0;
  let grabLocalNormY = 0;
  let dragTargetX = 0;
  let dragTargetY = 92;
  let pointerSampleX = 0;
  let pointerSampleY = 0;
  let lastPtrMoveTs = 0;
  let dragVelX = 0;
  let dragVelY = 0;
  let hoverNormX = 0;
  let hoverNormY = 0;
  let isHovering = false;

  let stageInView = false;
  let scrollImpulseDone = false;
  let lastScrollY = window.scrollY;
  let settleFrames = 0;
  let rafId = null;
  let lastTs = performance.now();
  let texReady = Boolean(strapImg && strapImg.complete && strapImg.naturalWidth > 0);

  if (strapImg && !texReady) {
    strapImg.addEventListener('load', () => {
      texReady = true;
      renderFrame();
    }, { once: true });
  }

  function measureMetrics(resetPositions = false) {
    const sr = stage.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const prevAnchorX = anchorX;
    stageW = Math.max(180, sr.width || stage.offsetWidth || 260);
    stageH = Math.max(300, sr.height || stage.offsetHeight || 410);
    padX = Math.max(0, sr.left - cr.left);
    padY = Math.max(0, sr.top - cr.top);
    cardW = rig.offsetWidth || (window.innerWidth <= 820 ? 114 : 134);
    restLen = Math.round(cardW * 0.685);
    spreadHalf = Math.round(cardW * 0.178);
    strapWidth = Math.max(15, Math.round(cardW * 0.172));
    anchorX = stageW * 0.5;

    const cw = Math.max(240, Math.round(cr.width || stageW + 96));
    const ch = Math.max(340, Math.round(cr.height || stageH + 40));
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (resetPositions) {
      const seg = restLen / (NUM_NODES - 1);
      for (let i = 0; i < NUM_NODES; i++) {
        nodes[i].x = anchorX;
        nodes[i].ox = anchorX;
        nodes[i].y = i * seg;
        nodes[i].oy = i * seg;
      }
    } else if (Math.abs(anchorX - prevAnchorX) > 0.5) {
      const shift = anchorX - prevAnchorX;
      for (let i = 0; i < NUM_NODES; i++) {
        nodes[i].x += shift;
        nodes[i].ox += shift;
      }
      nodes[0].x = anchorX;
      nodes[0].ox = anchorX;
      nodes[0].y = 0;
      nodes[0].oy = 0;
    }
  }

  function applyEntranceImpulse() {
    if (scrollImpulseDone || prefersReduced) return;
    scrollImpulseDone = true;
    // Gentle double-pendulum entrance settle (~3 deg strap, ~5.5 deg card hinge at metal hook -> rests upright)
    const dxStart = Math.min(9, cardW * 0.068);
    for (let i = 1; i < NUM_NODES; i++) {
      const t = i / (NUM_NODES - 1);
      nodes[i].x = anchorX + dxStart * t;
      nodes[i].y = Math.sqrt(Math.max(400, restLen * restLen - dxStart * dxStart)) * t;
      nodes[i].ox = nodes[i].x + 0.35 * t;
      nodes[i].oy = nodes[i].y;
    }
    claspAngle = -0.045;
    claspOmega = 0.22;
    cardWorldAngle = -0.085;
    cardWorldOmega = 0.42;
    rotY = 3.5;
    velRotY = -16;
    rotX = 1.8;
    velRotX = -7;
    settleFrames = 0;
    ensureLoop();
  }

  function tryScrollEntrance() {
    if (scrollImpulseDone || prefersReduced || !stageInView) return;
    if (document.body.classList.contains('hero-complete')) {
      applyEntranceImpulse();
    } else if (typeof onBelowFoldReady !== 'undefined' && Array.isArray(onBelowFoldReady)) {
      if (!onBelowFoldReady.includes(tryScrollEntrance)) onBelowFoldReady.push(tryScrollEntrance);
    }
  }

  function drawCurvedStrapLeg(p0x, p0y, c1x, c1y, c2x, c2y, p1x, p1y, w, shadeAlpha, isStraight) {
    const steps = isStraight ? 14 : 22;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = isStraight
        ? p0x + (p1x - p0x) * t
        : mt * mt * mt * p0x + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * p1x;
      const y = isStraight
        ? p0y + (p1y - p0y) * t
        : mt * mt * mt * p0y + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * p1y;
      pts.push({ x, y });
    }

    const totalLen = pts.reduce((acc, p, idx) => {
      if (idx === 0) return 0;
      return acc + Math.hypot(p.x - pts[idx - 1].x, p.y - pts[idx - 1].y);
    }, 0);

    const imgW = texReady ? strapImg.naturalWidth : 66;
    const imgH = texReady ? strapImg.naturalHeight : 260;

    for (let i = 0; i < steps; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segDx = b.x - a.x;
      const segDy = b.y - a.y;
      const segLen = Math.hypot(segDx, segDy);
      if (segLen < 0.05) continue;
      const ang = Math.atan2(segDy, segDx) - Math.PI / 2;

      ctx2d.save();
      ctx2d.translate(padX + (a.x + b.x) * 0.5, padY + (a.y + b.y) * 0.5);
      ctx2d.rotate(ang);

      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const stretchScale = Math.min(1, 145 / Math.max(80, totalLen));
      const vEnd = imgH;
      const vStart = Math.max(0, imgH * (1 - Math.min(1, (totalLen / 115) * 0.85 + 0.15)));
      const sy = vStart + t0 * (vEnd - vStart) * (0.94 + 0.06 * stretchScale);
      const syNext = vStart + t1 * (vEnd - vStart) * (0.94 + 0.06 * stretchScale);
      const sh = Math.max(1, syNext - sy);
      const drawH = segLen + 1.25;

      if (texReady) {
        ctx2d.drawImage(strapImg, 0, Math.min(imgH - 1.5, sy), imgW, sh, -w * 0.5, -drawH * 0.5, w, drawH);
      } else {
        ctx2d.fillStyle = '#182150';
        ctx2d.fillRect(-w * 0.5, -drawH * 0.5, w, drawH);
      }

      if (shadeAlpha > 0) {
        ctx2d.fillStyle = `rgba(6, 9, 18, ${shadeAlpha})`;
        ctx2d.fillRect(-w * 0.5, -drawH * 0.5, w, drawH);
      }
      ctx2d.restore();
    }
  }

  function renderFrame() {
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    // Clip cleanly below ceiling rule so tilted strap corners never peek above y=0 anchor
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(0, padY + 1, canvas.width, canvas.height);
    ctx2d.clip();

    const crimp = nodes[NUM_NODES - 1];
    const dxRig = crimp.x - anchorX;
    const dyRig = crimp.y;

    // Joint A: Metal crimp + D-ring + lobster clasp align with strap tension vector
    const claspDeg = (claspAngle * 180) / Math.PI;
    rig.style.transform = `translate3d(calc(-50% + ${dxRig.toFixed(2)}px), ${dyRig.toFixed(2)}px, 0) rotateZ(${claspDeg.toFixed(2)}deg)`;

    // Joint B: Rigid ID Card pivots independently around metal hook inside card slot + subtle 3D depth
    const relRad = Math.max(-0.22, Math.min(0.22, cardWorldAngle - claspAngle));
    const relDeg = (relRad * 180) / Math.PI;
    cardPivot.style.transform = `translate3d(${slotSlidePx.toFixed(2)}px, 0, 0) rotateZ(${relDeg.toFixed(2)}deg) perspective(880px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;

    // Unified dynamic drop-shadow responding to overhead light & combined tilt
    const totalAngleDeg = claspDeg + relDeg;
    const shadowX = (-rotY * 0.4 - totalAngleDeg * 0.3).toFixed(1);
    const shadowY = (24 + (isDragging ? 3 : 0)).toFixed(1);
    const shadowBlur = (32 + (isDragging ? 4 : 0)).toFixed(1);
    rig.style.filter = `drop-shadow(${shadowX}px ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.78)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.5))`;

    if (glare) {
      const gx = Math.max(18, Math.min(82, 50 + rotY * 1.15 - totalAngleDeg * 0.45));
      const gy = Math.max(6, Math.min(58, 16 - rotX * 1.35));
      const tiltMag = Math.min(1, (Math.abs(rotX) + Math.abs(rotY) + Math.abs(totalAngleDeg) * 0.25) / 22);
      glare.style.setProperty('--glare-x', `${gx.toFixed(1)}%`);
      glare.style.setProperty('--glare-y', `${gy.toFixed(1)}%`);
      glare.style.opacity = (0.22 + tiltMag * (isDragging ? 0.42 : 0.26)).toFixed(2);
    }

    // 2. Tuck both V-strap legs smoothly into the top center of the silver crimp
    const sinA = Math.sin(-claspAngle);
    const cosA = Math.cos(claspAngle);
    const joinOffsetIntoCrimp = 7;
    const crimpCenterX = crimp.x + sinA * joinOffsetIntoCrimp;
    const crimpCenterY = crimp.y + cosA * joinOffsetIntoCrimp;

    const tanX = cosA;
    const tanY = -sinA;
    const crimpSpread = Math.max(3, cardW * 0.032);
    const leftJoinX = crimpCenterX - tanX * crimpSpread;
    const leftJoinY = crimpCenterY - tanY * crimpSpread;
    const rightJoinX = crimpCenterX + tanX * crimpSpread;
    const rightJoinY = crimpCenterY + tanY * crimpSpread;

    const dist = Math.hypot(crimp.x - anchorX, crimp.y);
    const slack = Math.max(0, restLen - 2 - dist);
    const isTaut = slack < 1.5;

    // Strap curves ONLY when physically slack (pushed upward toward ceiling); pulls dead straight under tension
    const bowFactor = Math.min(1, slack / Math.max(18, restLen * 0.45));
    const bowOutX = bowFactor * 26;
    const bowDropY = bowFactor * 20;

    const L0x = anchorX - spreadHalf;
    const R0x = anchorX + spreadHalf;

    // Left strap passes physically behind right strap
    drawCurvedStrapLeg(
      L0x, 0,
      L0x + (leftJoinX - L0x) * 0.34 - bowOutX, (leftJoinY) * 0.34 + bowDropY,
      L0x + (leftJoinX - L0x) * 0.68 - bowOutX * 0.65, (leftJoinY) * 0.72 + bowDropY * 0.8,
      leftJoinX, leftJoinY,
      strapWidth,
      0.28,
      isTaut
    );

    // Right strap crosses cleanly over front into crimp
    drawCurvedStrapLeg(
      R0x, 0,
      R0x + (rightJoinX - R0x) * 0.34 + bowOutX * 0.85, (rightJoinY) * 0.34 + bowDropY,
      R0x + (rightJoinX - R0x) * 0.68 + bowOutX * 0.55, (rightJoinY) * 0.72 + bowDropY * 0.8,
      rightJoinX, rightJoinY,
      strapWidth,
      0.04,
      isTaut
    );
    ctx2d.restore();
  }

  function stepPhysics(now) {
    rafId = null;
    if (!stageInView || document.hidden || prefersReduced) {
      renderFrame();
      return;
    }

    const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;
    const segRest = restLen / (NUM_NODES - 1);
    const subRatio = dt / (1 / 60);

    // Verlet integration with realistic air damping (zero artificial permanent wind -> rests dead still!)
    const damping = isDragging ? 0.86 : 0.942;
    for (let i = 1; i < NUM_NODES; i++) {
      const n = nodes[i];
      const vx = (n.x - n.ox) * damping;
      const vy = (n.y - n.oy) * damping;
      n.ox = n.x;
      n.oy = n.y;
      n.x += vx;
      n.y += vy + 1850 * dt * dt;
    }

    const crimp = nodes[NUM_NODES - 1];
    if (isDragging) {
      // Polar arc + firm radial elastic stretch (swinging sideways follows circular arc rather than fake rubber stretch!)
      const rawDx = dragTargetX - anchorX;
      const rawDy = dragTargetY;
      const rawR = Math.hypot(rawDx, Math.max(12, rawDy));
      const maxSwingRad = 0.72; // ~41 deg natural max swing
      const rawTheta = Math.atan2(rawDx, Math.max(18, rawDy));
      const clampedTheta = Math.max(-maxSwingRad, Math.min(maxSwingRad, rawTheta));

      // Gentle magnetic hover feel when barely moving, firm progressive radial elasticity when pulled down
      const maxStretch = 28;
      const clampedR = rawR <= restLen
        ? Math.max(24, rawR)
        : restLen + maxStretch * (1 - Math.exp(-(rawR - restLen) / 48));

      const destX = anchorX + Math.sin(clampedTheta) * clampedR;
      const destY = Math.cos(clampedTheta) * clampedR;

      const prevCx = crimp.x;
      const prevCy = crimp.y;
      crimp.x += (destX - crimp.x) * Math.min(1, 0.52 * subRatio);
      crimp.y += (destY - crimp.y) * Math.min(1, 0.52 * subRatio);
      dragVelX = (crimp.x - prevCx) / dt;
      dragVelY = (crimp.y - prevCy) / dt;
      crimp.ox = crimp.x - dragVelX * dt * 0.75;
      crimp.oy = crimp.y - dragVelY * dt * 0.75;

      const dist = Math.hypot(crimp.x - anchorX, crimp.y);
      const isSlack = dist < restLen - 2;
      for (let iter = 0; iter < 10; iter++) {
        nodes[0].x = anchorX;
        nodes[0].y = 0;
        for (let i = 0; i < NUM_NODES - 1; i++) {
          const a = nodes[i];
          const b = nodes[i + 1];
          const ddx = b.x - a.x;
          const ddy = b.y - a.y;
          const d = Math.hypot(ddx, ddy) || 0.0001;
          const targetSeg = isSlack ? segRest : Math.max(segRest, dist / (NUM_NODES - 1));
          const diff = (d - targetSeg) / d;
          if (i === 0) {
            b.x -= ddx * diff;
            b.y -= ddy * diff;
          } else if (i + 1 === NUM_NODES - 1) {
            a.x += ddx * diff;
            a.y += ddy * diff;
          } else {
            a.x += ddx * diff * 0.5;
            a.y += ddy * diff * 0.5;
            b.x -= ddx * diff * 0.5;
            b.y -= ddy * diff * 0.5;
          }
        }
      }
    } else {
      // Subtle hover nudge if cursor rests/moves over the badge; otherwise returns cleanly to rest
      if (isHovering) {
        crimp.x += (hoverNormX * 4.5 - (crimp.x - anchorX)) * 0.06 * subRatio;
      }

      const dxA = crimp.x - anchorX;
      const dyA = crimp.y;
      const distA = Math.hypot(dxA, dyA) || 0.001;
      if (distA > restLen) {
        const stretch = distA - restLen;
        const pull = stretch * 260 * dt * dt;
        crimp.x -= (dxA / distA) * pull;
        crimp.y -= (dyA / distA) * pull;
      }

      for (let iter = 0; iter < 10; iter++) {
        nodes[0].x = anchorX;
        nodes[0].y = 0;
        for (let i = 0; i < NUM_NODES - 1; i++) {
          const a = nodes[i];
          const b = nodes[i + 1];
          const ddx = b.x - a.x;
          const ddy = b.y - a.y;
          const d = Math.hypot(ddx, ddy) || 0.0001;
          const diff = (d - segRest) / d;
          const stiff = distA > restLen ? 0.72 : 0.96;
          if (i === 0) {
            b.x -= ddx * diff * stiff;
            b.y -= ddy * diff * stiff;
          } else {
            a.x += ddx * diff * 0.5 * stiff;
            a.y += ddy * diff * 0.5 * stiff;
            b.x -= ddx * diff * 0.5 * stiff;
            b.y -= ddy * diff * 0.5 * stiff;
          }
        }
      }
    }

    // 2. Hardware Clasp Angle (Joint A): aligns cleanly with taut lanyard line
    const tautDx = crimp.x - anchorX;
    const tautDy = Math.max(16, crimp.y);
    const tautAngle = Math.atan2(-tautDx, tautDy);
    const crimpVx = (crimp.x - crimp.ox) / dt;
    const crimpVy = (crimp.y - crimp.oy) / dt;
    const hookAccelX = Math.max(-3200, Math.min(3200, (crimpVx - prevCrimpVx) / dt));
    prevCrimpVx = crimpVx;

    claspOmega += ((tautAngle - claspAngle) * 190 - claspOmega * 18) * dt;
    claspAngle += claspOmega * dt;

    // 3. Independent Pivoting Card Physics Inside Metal Hook Slot (Joint B)
    const gravTorque = (0 - cardWorldAngle) * 34;
    const slotCoupling = (claspAngle - cardWorldAngle) * 28;
    const dragTorque = isDragging
      ? (grabLocalNormX * 0.8 + (dragVelX * 0.0014) * Math.max(0.15, grabLocalNormY)) * 8.5
      : (isHovering ? -hoverNormX * 2.4 : 0);
    const inertiaTorque = hookAccelX * 0.00135;

    const cardDamp = isDragging ? 9.5 : 5.4;
    cardWorldOmega += (gravTorque + slotCoupling + dragTorque + inertiaTorque - cardWorldOmega * cardDamp) * dt;
    cardWorldAngle += cardWorldOmega * dt;

    const relRaw = cardWorldAngle - claspAngle;
    if (relRaw > 0.22) {
      cardWorldAngle = claspAngle + 0.22;
      if (cardWorldOmega > claspOmega) cardWorldOmega = claspOmega - (cardWorldOmega - claspOmega) * 0.25;
    } else if (relRaw < -0.22) {
      cardWorldAngle = claspAngle - 0.22;
      if (cardWorldOmega < claspOmega) cardWorldOmega = claspOmega - (cardWorldOmega - claspOmega) * 0.25;
    }

    const targetSlide = Math.max(-2.8, Math.min(2.8,
      (cardWorldAngle - claspAngle) * -10.5 + (isDragging ? grabLocalNormX * 1.4 : (isHovering ? hoverNormX * 0.9 : 0))
    ));
    velSlidePx += ((targetSlide - slotSlidePx) * 140 - velSlidePx * 14) * dt;
    slotSlidePx += velSlidePx * dt;

    // 4. 3D Hook Pitch (rotateX around slot wire) & Swivel Twist (rotateY at swivel rivet)
    const stretchPx = Math.max(0, Math.hypot(tautDx, crimp.y) - restLen);
    const targetRotY = isDragging
      ? Math.max(-18, Math.min(18, crimpVx * 0.02 + grabLocalNormX * 10 + tautDx * 0.05))
      : Math.max(-14, Math.min(14, crimpVx * 0.022 + (cardWorldAngle - claspAngle) * 28 + (isHovering ? hoverNormX * 7.5 : 0)));
    const targetRotX = isDragging
      ? Math.max(-10, Math.min(14, stretchPx * 0.35 - crimpVy * 0.01))
      : Math.max(-10, Math.min(10, stretchPx * 0.2 - crimpVy * 0.012 + (isHovering ? -hoverNormY * 6.5 : 0)));

    velRotY += ((targetRotY - rotY) * 120 - velRotY * 13) * dt;
    rotY += velRotY * dt;
    velRotX += ((targetRotX - rotX) * 120 - velRotX * 13) * dt;
    rotX += velRotX * dt;

    renderFrame();

    // Auto-sleep physics loop cleanly once settled to exact calm rest
    const motionMag =
      Math.abs(crimp.x - anchorX) + Math.max(0, Math.abs(crimp.y - restLen) - 1.8) +
      Math.abs(crimpVx) * 0.35 + Math.abs(crimpVy) * 0.35 +
      Math.abs(claspAngle) * 25 + Math.abs(cardWorldAngle) * 25 +
      Math.abs(cardWorldOmega) * 20 + Math.abs(slotSlidePx) +
      Math.abs(rotX) + Math.abs(rotY) + Math.abs(velRotX) + Math.abs(velRotY);

    if (!isDragging && !isHovering && motionMag < 0.9) {
      settleFrames++;
      if (settleFrames > 8) {
        const seg = restLen / (NUM_NODES - 1);
        for (let i = 0; i < NUM_NODES; i++) {
          nodes[i].x = anchorX;
          nodes[i].ox = anchorX;
          nodes[i].y = i * seg;
          nodes[i].oy = i * seg;
        }
        claspAngle = 0;
        claspOmega = 0;
        cardWorldAngle = 0;
        cardWorldOmega = 0;
        slotSlidePx = 0;
        velSlidePx = 0;
        rotX = 0;
        velRotX = 0;
        rotY = 0;
        velRotY = 0;
        prevCrimpVx = 0;
        renderFrame();
        return;
      }
    } else {
      settleFrames = 0;
    }

    if (stageInView && !document.hidden && !prefersReduced) {
      rafId = requestAnimationFrame(stepPhysics);
    }
  }

  function ensureLoop() {
    settleFrames = 0;
    if (!rafId && stageInView && !document.hidden && !prefersReduced) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(stepPhysics);
    }
  }

  function getBadgeBounds() {
    const rr = rig.getBoundingClientRect();
    const cr = card3d.getBoundingClientRect();
    const left = Math.min(rr.left, cr.left);
    const right = Math.max(rr.right, cr.right);
    const top = Math.min(rr.top, cr.top);
    const bottom = Math.max(rr.bottom, cr.bottom);
    return { left, top, right, bottom, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
  }

  rig.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    isDragging = true;
    activePointerId = e.pointerId;
    rig.classList.add('is-dragging');
    try { rig.setPointerCapture(e.pointerId); } catch {}

    const sr = stage.getBoundingClientRect();
    const bb = getBadgeBounds();
    const crimp = nodes[NUM_NODES - 1];
    const ptrStageX = e.clientX - sr.left;
    const ptrStageY = e.clientY - sr.top;

    grabOffsetX = ptrStageX - crimp.x;
    grabOffsetY = ptrStageY - crimp.y;
    grabLocalNormX = Math.max(-1, Math.min(1, ((e.clientX - bb.left) / bb.width - 0.5) * 2));
    grabLocalNormY = Math.max(0, Math.min(1, (e.clientY - bb.top) / bb.height));
    dragTargetX = ptrStageX - grabOffsetX;
    dragTargetY = ptrStageY - grabOffsetY;
    pointerSampleX = e.clientX;
    pointerSampleY = e.clientY;
    lastPtrMoveTs = performance.now();
    dragVelX = 0;
    dragVelY = 0;
    ensureLoop();
  });

  window.addEventListener('pointermove', (e) => {
    if (isDragging && e.pointerId === activePointerId) {
      const sr = stage.getBoundingClientRect();
      const now = performance.now();
      const elapsed = Math.max(8, now - lastPtrMoveTs) / 1000;
      dragVelX = (e.clientX - pointerSampleX) / elapsed;
      dragVelY = (e.clientY - pointerSampleY) / elapsed;
      pointerSampleX = e.clientX;
      pointerSampleY = e.clientY;
      lastPtrMoveTs = now;
      dragTargetX = (e.clientX - sr.left) - grabOffsetX;
      dragTargetY = (e.clientY - sr.top) - grabOffsetY;
      return;
    }

    if (e.pointerType === 'mouse' && stageInView && !prefersReduced) {
      const bb = getBadgeBounds();
      const near =
        e.clientX >= bb.left - 24 && e.clientX <= bb.right + 24 &&
        e.clientY >= bb.top - 10 && e.clientY <= bb.bottom + 24;
      const wasHovering = isHovering;
      isHovering = near;
      if (near) {
        hoverNormX = Math.max(-1, Math.min(1, ((e.clientX - bb.left) / bb.width - 0.5) * 2));
        hoverNormY = Math.max(-1, Math.min(1, ((e.clientY - bb.top) / bb.height - 0.5) * 2));
        ensureLoop();
      } else if (wasHovering) {
        ensureLoop();
      }
    }
  }, { passive: true });

  function endDrag(e) {
    if (!isDragging || (e && e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
    isDragging = false;
    rig.classList.remove('is-dragging');
    try { if (activePointerId !== null) rig.releasePointerCapture(activePointerId); } catch {}
    activePointerId = null;

    // Restraint release velocity transfer for realistic 2-3 damped swings
    const crimp = nodes[NUM_NODES - 1];
    const cappedVx = Math.max(-680, Math.min(680, dragVelX));
    const cappedVy = Math.max(-520, Math.min(520, dragVelY));
    crimp.ox = crimp.x - cappedVx * (1 / 60) * 0.5;
    crimp.oy = crimp.y - cappedVy * (1 / 60) * 0.5;
    velRotY += Math.max(-85, Math.min(85, cappedVx * 0.045));
    cardWorldOmega += Math.max(-1.8, Math.min(1.8, -cappedVx * 0.0018));
    grabLocalNormX = 0;
    grabLocalNormY = 0;
    ensureLoop();
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // Subtle inertial nudge during active scroll past the card (decays right back to rest)
  window.addEventListener('scroll', () => {
    const curY = window.scrollY;
    const dy = curY - lastScrollY;
    lastScrollY = curY;
    if (!stageInView || isDragging || prefersReduced || !scrollImpulseDone) return;
    if (Math.abs(dy) > 1.5 && document.body.classList.contains('hero-complete')) {
      const nudge = Math.max(-1.1, Math.min(1.1, dy * 0.016));
      const crimp = nodes[NUM_NODES - 1];
      crimp.ox += nudge * 0.5;
      cardWorldOmega += nudge * 0.16;
      velRotX += nudge * 5.2;
      ensureLoop();
    }
  }, { passive: true });

  // Subtle physical impulse on keyboard activation (accessibility)
  rig.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const crimp = nodes[NUM_NODES - 1];
      crimp.ox -= 4.5;
      cardWorldOmega += 1.25;
      velRotY -= 55;
      ensureLoop();
    }
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      const was = stageInView;
      stageInView = entry.isIntersecting;
      if (stageInView && !was) {
        measureMetrics(false);
        tryScrollEntrance();
        ensureLoop();
      }
    }, { threshold: 0.12 }).observe(stage);
  } else {
    stageInView = true;
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && stageInView) ensureLoop();
  });

  window.addEventListener('resize', () => {
    measureMetrics(false);
    renderFrame();
  }, { passive: true });

  window.__lanyardState = () => {
    const crimp = nodes[NUM_NODES - 1];
    const relRad = Math.max(-0.22, Math.min(0.22, cardWorldAngle - claspAngle));
    return {
      initialized: true,
      dragging: isDragging,
      hovering: isHovering,
      scrollTriggered: scrollImpulseDone,
      stageInView,
      sleeping: !rafId,
      stretchPx: Number(Math.max(0, Math.hypot(crimp.x - anchorX, crimp.y) - restLen).toFixed(2)),
      crimpX: Number(crimp.x.toFixed(2)),
      crimpY: Number(crimp.y.toFixed(2)),
      anchorX: Number(anchorX.toFixed(2)),
      restLen,
      claspAngleDeg: Number(((claspAngle * 180) / Math.PI).toFixed(2)),
      cardAngleDeg: Number(((cardWorldAngle * 180) / Math.PI).toFixed(2)),
      hingeRelDeg: Number(((relRad * 180) / Math.PI).toFixed(2)),
      slotSlidePx: Number(slotSlidePx.toFixed(2)),
      pitchDeg: Number(rotX.toFixed(2)),
      yawDeg: Number(rotY.toFixed(2)),
      texReady
    };
  };

  measureMetrics(true);
  renderFrame();
})();
