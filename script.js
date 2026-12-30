/* =========================================================
   PulseLens — Award-Grade Interactive Analytics & Motion Engine
   Pure Vanilla JS + HTML5 Canvas + Chart.js v4
   ========================================================= */

const PLATFORMS = [
  { id: 'youtube', name: 'YouTube', color: '#f43f5e' },
  { id: 'x', name: 'X (Twitter)', color: '#38bdf8' },
  { id: 'instagram', name: 'Instagram', color: '#e879f9' },
  { id: 'news', name: 'News Media', color: '#10b981' },
  { id: 'reddit', name: 'Reddit', color: '#f59e0b' },
];

const THEMES = {
  indigo: { primary: '#6366f1', secondary: '#e879f9', tertiary: '#38bdf8', rgb: '99, 102, 241' },
  emerald: { primary: '#10b981', secondary: '#22d3ee', tertiary: '#a3e635', rgb: '16, 185, 129' },
  crimson: { primary: '#f43f5e', secondary: '#f59e0b', tertiary: '#a855f7', rgb: '244, 63, 94' },
};

const TOPICS = {
  all: { label: 'All Tracked Topics', multiplier: 1.0, baseSentiment: 18 },
  'ai-regulation': { label: 'AI Policy & Safety', multiplier: 0.78, baseSentiment: 12 },
  'ev-surge': { label: 'EV & Clean Energy', multiplier: 0.68, baseSentiment: 34 },
  'space-tech': { label: 'Orbital & Space Tech', multiplier: 0.56, baseSentiment: 46 },
  fintech: { label: 'Digital Payments & FinTech', multiplier: 0.62, baseSentiment: 22 },
};

const HEADLINES = {
  'ai-regulation': [
    'Global AI governance framework sparks cross-platform policy debate',
    'Open-source model benchmarks trigger surge in developer discussions',
    'Enterprise leaders weigh compliance timelines for generative AI audits',
    'Breakthrough safety evaluation suite gains rapid traction among researchers',
    'Privacy advocates spotlight automated content provenance standards',
  ],
  'ev-surge': [
    'Next-gen solid-state battery prototype surpasses 900km range test',
    'Urban fast-charging corridors hit record quarterly utilization rates',
    'Automakers unveil sub-$25k electric compact lineup for emerging markets',
    'Grid-scale storage partnerships reshape renewable energy sentiment',
    'Supply chain shift lowers lithium-ion pack costs by double digits',
  ],
  'space-tech': [
    'Reusable heavy-lift booster completes record-turnaround orbital mission',
    'Direct-to-cell satellite broadband expands commercial beta coverage',
    'Deep-space telescope releases high-resolution exoplanet atmospheric map',
    'Private lunar logistics consortium announces next-year payload manifest',
    'Micro-satellite Earth observation network improves storm forecasting accuracy',
  ],
  fintech: [
    'Instant cross-border settlement rails cut merchant fees across Asia-Pacific',
    'Real-time fraud detection engines reduce payment chargebacks by 41%',
    'Embedded finance adoption accelerates among mid-market SaaS platforms',
    'Digital ledger pilots publish real-time interoperability benchmarks',
    'Retail wealth apps introduce AI-assisted portfolio risk visualizers',
  ],
};

const SOURCES = {
  youtube: ['TechPulse DeepDive', 'Macro Lens TV', 'FutureStack Lab', 'Signal Breakdown'],
  x: ['@MarketPulseAI', '@GlobalTechWire', '@TrendWatchDaily', '@DataStreamHQ'],
  instagram: ['@visual.insights', '@future.digest', '@tech.chronicle', '@modern.metrics'],
  news: ['Global Business Wire', 'Tech Frontier Daily', 'The Meridian Post', 'Economic Horizon'],
  reddit: ['r/technology', 'r/futurology', 'r/dataisbeautiful', 'r/economics'],
};

const KEYWORDS = {
  'ai-regulation': ['Governance', 'SafetyAudits', 'OpenWeights', 'Benchmarks'],
  'ev-surge': ['SolidState', 'ChargingGrid', 'RangeTest', 'CleanMobility'],
  'space-tech': ['ReusableRocket', 'LEOBroadband', 'Telemetry', 'DeepSpace'],
  fintech: ['InstantRails', 'FraudAI', 'CrossBorder', 'EmbeddedFinance'],
};

/* ---------- Application State ---------- */
const state = {
  theme: 'indigo',
  topicId: 'all',
  rangeDays: 30,
  seedOffset: 1,
  visiblePlatforms: PLATFORMS.map((p) => p.id),
  horizonDays: 14,
  viralMultiplier: 1.1,
  spendBoostPct: 15,
  searchQuery: '',
  explorerPlatform: 'all',
  sentimentFilter: 'All',
  sortBy: 'reach',
  dataset: null,
  filteredStories: [],
  pulseShock: 0,
};

const charts = {
  trend: null,
  share: null,
  sentiment: null,
  forecast: null,
  radar: null,
};

const counterMemory = {};
const pointer = { x: -1000, y: -1000, active: false };

/* ---------- Core Helpers ---------- */
function createRng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 380);
  }, 2600);
}

function animateCounter(elId, target, { decimals = 0, prefix = '', suffix = '' } = {}) {
  const el = document.getElementById(elId);
  if (!el) return;
  const start = counterMemory[elId] ?? 0;
  const duration = 740;
  const startTime = performance.now();

  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    const current = start + (target - start) * eased;
    el.textContent =
      prefix +
      current.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }) +
      suffix;

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      counterMemory[elId] = target;
    }
  }

  requestAnimationFrame(step);
}

/* ---------- Cinematic Boot Preloader ---------- */
function runPreloader() {
  const preloader = document.getElementById('preloader');
  const bar = document.getElementById('preloaderBar');
  const pctEl = document.getElementById('preloaderPct');
  if (!preloader) {
    document.body.classList.add('page-ready');
    return;
  }

  let pct = 0;
  const tick = () => {
    pct = Math.min(100, pct + Math.floor(Math.random() * 14) + 12);
    if (bar) bar.style.width = `${pct}%`;
    if (pctEl) pctEl.textContent = `${pct}%`;

    if (pct < 100) {
      setTimeout(tick, 65);
    } else {
      setTimeout(() => {
        preloader.classList.add('done');
        document.body.classList.add('page-ready');
        updateSlidingIndicators();
      }, 220);
    }
  };
  tick();
}

/* ---------- Interactive Neural Constellation Background ---------- */
function initNeuralCanvas() {
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let particles = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(72, Math.max(28, Math.floor((width * height) / 22000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: Math.random() * 1.8 + 1,
    }));
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    const theme = THEMES[state.theme];
    const boost = 1 + state.pulseShock * 4;
    state.pulseShock *= 0.94;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx * boost;
      p.y += p.vy * boost;

      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      // Gentle cursor magnetic repulsion/attraction
      if (pointer.active) {
        const dx = pointer.x - p.x;
        const dy = pointer.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 170 && dist > 1) {
          p.x += (dx / dist) * 0.25;
          p.y += (dy / dist) * 0.25;
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${theme.rgb}, 0.72)`;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 135) {
          const alpha = (1 - dist / 135) * 0.22;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(${theme.rgb}, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      if (pointer.active) {
        const md = Math.hypot(p.x - pointer.x, p.y - pointer.y);
        if (md < 185) {
          const alpha = (1 - md / 185) * 0.35;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(${theme.rgb}, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(render);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(render);
}

/* ---------- Live 60FPS Hero Oscilloscope Waveform ---------- */
function initHeroWaveform() {
  const canvas = document.getElementById('heroWaveCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let phase = 0;

  function draw() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(200, rect.width);
    const h = Math.max(80, rect.height);

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const theme = THEMES[state.theme];
    const vel = state.dataset ? state.dataset.kpis.velocityIndex / 100 : 0.72;
    phase += 0.03 + vel * 0.032 + state.pulseShock * 0.14;

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let y = h * 0.25; y < h; y += h * 0.25) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const waves = [
      { color: theme.primary, amp: 20 * vel + 6, freq: 0.022, speed: 1, width: 2.4 },
      { color: theme.secondary, amp: 14 * vel + 4, freq: 0.031, speed: -1.3, width: 1.8 },
      { color: theme.tertiary, amp: 10 * vel + 3, freq: 0.017, speed: 0.75, width: 1.4 },
    ];

    waves.forEach((wave) => {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const envelope = Math.sin((x / w) * Math.PI);
        const y =
          h / 2 +
          Math.sin(x * wave.freq + phase * wave.speed) * wave.amp * envelope +
          Math.cos(x * wave.freq * 0.5 - phase * 0.7) * (wave.amp * 0.35) * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = wave.width;
      ctx.shadowColor = wave.color;
      ctx.shadowBlur = 10;
      ctx.stroke();
    });

    ctx.shadowBlur = 0;
    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

/* ---------- Pointer Effects: Cursor Aura, Spotlight Cards, 3D Tilt & Magnetics ---------- */
function initInteractivePhysics() {
  const cursorGlow = document.getElementById('cursorGlow');
  const spotlightCards = document.querySelectorAll('.spotlight-card');

  window.addEventListener(
    'mousemove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      if (cursorGlow) {
        cursorGlow.style.opacity = '1';
        cursorGlow.style.transform = `translate3d(${e.clientX - 260}px, ${e.clientY - 260}px, 0)`;
      }

      spotlightCards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    },
    { passive: true }
  );

  window.addEventListener('mouseleave', () => {
    pointer.active = false;
    if (cursorGlow) cursorGlow.style.opacity = '0';
  });

  // 3D Tilt for Hero Showcase Card
  const heroWrap = document.getElementById('heroCard3d');
  if (heroWrap) {
    const heroCard = heroWrap.querySelector('.hero-card');
    heroWrap.addEventListener('mousemove', (e) => {
      const rect = heroWrap.getBoundingClientRect();
      const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -10;
      const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
      heroCard.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;
    });
    heroWrap.addEventListener('mouseleave', () => {
      heroCard.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0)';
    });
  }

  // Subtle 3D Tilt on KPI Cards
  document.querySelectorAll('.tilt-subtle').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
      const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
      card.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  // Magnetic Buttons
  document.querySelectorAll('.magnetic').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
      btn.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

/* ---------- Sliding Spring Pill Indicators ---------- */
function moveIndicator(pillEl, activeEl) {
  if (!pillEl || !activeEl) return;
  const parentRect = pillEl.parentElement.getBoundingClientRect();
  const rect = activeEl.getBoundingClientRect();
  if (rect.width === 0) return;
  pillEl.style.width = `${rect.width}px`;
  pillEl.style.transform = `translateX(${rect.left - parentRect.left - parseFloat(getComputedStyle(pillEl).left)}px)`;
}

function updateSlidingIndicators() {
  const activeNav = document.querySelector('#navLinks .nav-link.active');
  moveIndicator(document.getElementById('navIndicator'), activeNav);

  const activeSeg = document.querySelector('#timeframeBtns .seg-btn.active');
  moveIndicator(document.getElementById('timeframePill'), activeSeg);
}

/* ---------- Analytics Data Engine ---------- */
function generateMediaDataset(topicId, rangeDays, seedOffset) {
  const topicCfg = TOPICS[topicId] || TOPICS.all;
  const seed =
    topicId.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) * 31 +
    rangeDays * 17 +
    seedOffset * 101;
  const rand = createRng(seed);

  const today = new Date();
  const rawSeries = [];
  const spikeDays = new Set([
    Math.floor(rangeDays * 0.28),
    Math.floor(rangeDays * 0.64),
    Math.max(1, rangeDays - 4),
  ]);

  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const idx = rangeDays - 1 - i;
    const isSpike = spikeDays.has(idx);
    const spikeFactor = isSpike ? 1.55 + rand() * 0.45 : 1.0;
    const trendFactor = 1 + (idx / rangeDays) * 0.24;
    const wave = 1 + Math.sin(idx * 0.9) * 0.14;
    const scale = topicCfg.multiplier * trendFactor * wave * spikeFactor;

    const youtube = Math.round((3200 + rand() * 1400) * scale);
    const x = Math.round((4600 + rand() * 2100) * scale);
    const instagram = Math.round((2700 + rand() * 1300) * scale);
    const news = Math.round((1500 + rand() * 750) * scale);
    const reddit = Math.round((1900 + rand() * 1100) * scale);
    const total = youtube + x + instagram + news + reddit;

    const sentiment = Math.max(
      -85,
      Math.min(92, Math.round(topicCfg.baseSentiment + (rand() - 0.45) * 34 + (isSpike ? 14 : 0)))
    );

    const velocity = Math.min(
      99.4,
      Number(((total / (14000 * topicCfg.multiplier)) * 58 + rand() * 14).toFixed(1))
    );

    rawSeries.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      youtube,
      x,
      instagram,
      news,
      reddit,
      total,
      sentiment,
      velocity,
    });
  }

  const mean = rawSeries.reduce((s, r) => s + r.total, 0) / rawSeries.length;
  const variance = rawSeries.reduce((s, r) => s + Math.pow(r.total - mean, 2), 0) / rawSeries.length;
  const stdDev = Math.sqrt(variance) || 1;

  const timeSeries = rawSeries.map((row) => {
    const zScore = Number(((row.total - mean) / stdDev).toFixed(2));
    return { ...row, zScore, isAnomaly: zScore >= 1.45 };
  });

  const platformTotals = PLATFORMS.map((p) => {
    const value = timeSeries.reduce((sum, r) => sum + r[p.id], 0);
    const sentiment = Math.max(
      -40,
      Math.min(88, Math.round(topicCfg.baseSentiment + (rand() - 0.35) * 42))
    );
    return { ...p, value, sentiment };
  });

  const grandTotal = platformTotals.reduce((s, p) => s + p.value, 0) || 1;
  const platformBreakdown = platformTotals
    .map((p) => ({ ...p, share: Number(((p.value / grandTotal) * 100).toFixed(1)) }))
    .sort((a, b) => b.value - a.value);

  const mid = Math.floor(timeSeries.length / 2);
  const earlyVol = timeSeries.slice(0, mid).reduce((s, r) => s + r.total, 0) || 1;
  const lateVol = timeSeries.slice(mid).reduce((s, r) => s + r.total, 0);
  const mentionsDelta = Number((((lateVol - earlyVol) / earlyVol) * 100).toFixed(1));

  const velocityIndex = Number(
    (timeSeries.reduce((s, r) => s + r.velocity, 0) / timeSeries.length).toFixed(1)
  );
  const earlyVel = timeSeries.slice(0, mid).reduce((s, r) => s + r.velocity, 0) / (mid || 1);
  const lateVel =
    timeSeries.slice(mid).reduce((s, r) => s + r.velocity, 0) / (timeSeries.length - mid || 1);
  const velocityDelta = Number((lateVel - earlyVel).toFixed(1));

  const netSentiment = Math.round(
    timeSeries.reduce((s, r) => s + r.sentiment, 0) / timeSeries.length
  );
  const earlySent = timeSeries.slice(0, mid).reduce((s, r) => s + r.sentiment, 0) / (mid || 1);
  const lateSent =
    timeSeries.slice(mid).reduce((s, r) => s + r.sentiment, 0) / (timeSeries.length - mid || 1);
  const sentimentDelta = Number((lateSent - earlySent).toFixed(1));

  const anomalies = timeSeries
    .filter((r) => r.isAnomaly)
    .sort((a, b) => b.zScore - a.zScore)
    .slice(0, 4)
    .map((r) => {
      const topPlatform = PLATFORMS.reduce((best, p) => (r[p.id] > r[best.id] ? p : best), PLATFORMS[0]);
      const spikePct = Math.round(((r.total - mean) / mean) * 100);
      return {
        date: r.label,
        platform: topPlatform.name,
        color: topPlatform.color,
        zScore: r.zScore,
        reason: `Cross-channel surge led by ${topPlatform.name} (+${spikePct}% above ${rangeDays}d rolling mean).`,
      };
    });

  const radarData = {
    labels: ['Reach', 'Velocity', 'Sentiment', 'Depth', 'Retention'],
    youtube: [88, 76, 82, 93, 91].map((v) => Math.min(100, Math.round(v + (rand() - 0.5) * 10))),
    x: [94, 96, 61, 56, 52].map((v) => Math.min(100, Math.round(v + (rand() - 0.5) * 10))),
    instagram: [83, 85, 87, 63, 76].map((v) => Math.min(100, Math.round(v + (rand() - 0.5) * 10))),
  };

  const activeKeys =
    topicId === 'all' ? ['ai-regulation', 'ev-surge', 'space-tech', 'fintech'] : [topicId];

  const stories = Array.from({ length: 24 }, (_, idx) => {
    const tKey = activeKeys[idx % activeKeys.length];
    const platform = PLATFORMS[Math.floor(rand() * PLATFORMS.length)];
    const title = HEADLINES[tKey][idx % HEADLINES[tKey].length];
    const source = SOURCES[platform.id][idx % SOURCES[platform.id].length];
    const sentimentScore = Math.max(-95, Math.min(98, Math.round((rand() - 0.32) * 160)));
    const sentimentLabel =
      sentimentScore >= 20 ? 'Positive' : sentimentScore <= -15 ? 'Negative' : 'Neutral';
    const reach = Math.round((18000 + rand() * 480000) * topicCfg.multiplier);
    const engagementRate = Number((1.8 + rand() * 9.4).toFixed(2));
    const viralityTier = reach > 260000 ? 'Viral' : reach > 120000 ? 'Trending' : 'Steady';
    const hoursAgo = Math.floor(rand() * Math.min(rangeDays * 24, 240)) + 1;
    const publishedAt = hoursAgo < 24 ? `${hoursAgo}h ago` : `${Math.floor(hoursAgo / 24)}d ago`;

    return {
      id: `story-${seedOffset}-${idx}`,
      title,
      source,
      platform: platform.id,
      platformName: platform.name,
      platformColor: platform.color,
      topicLabel: TOPICS[tKey].label,
      publishedAt,
      reach,
      engagementRate,
      sentimentLabel,
      sentimentScore,
      viralityTier,
      keywords: KEYWORDS[tKey],
      summary: `Tracked across ${platform.name} via ${source}. Engagement velocity is ${
        engagementRate > 6 ? 'accelerating rapidly' : 'holding steady'
      } with ${sentimentLabel.toLowerCase()} audience reception and ${(reach / 1000).toFixed(
        1
      )}K estimated impressions.`,
    };
  });

  return {
    timeSeries,
    platformBreakdown,
    anomalies,
    radarData,
    stories,
    kpis: {
      totalMentions: grandTotal,
      mentionsDelta,
      velocityIndex,
      velocityDelta,
      netSentiment,
      sentimentDelta,
      anomalyCount: anomalies.length,
      shareLeader: platformBreakdown[0],
      signalsPerMin: Math.round((grandTotal / (rangeDays * 24 * 60)) * 42 + 420),
    },
  };
}

function generateForecast(timeSeries, horizonDays, viralMultiplier, spendBoostPct) {
  const recent = timeSeries.slice(-14);
  const n = recent.length;
  let sumX = 0,
    sumY = 0,
    sumXY = 0,
    sumXX = 0;

  recent.forEach((pt, idx) => {
    sumX += idx;
    sumY += pt.total;
    sumXY += idx * pt.total;
    sumXX += idx * idx;
  });

  const denom = n * sumXX - sumX * sumX || 1;
  const rawSlope = (n * sumXY - sumX * sumY) / denom;
  const dampedSlope = Math.max(-650, Math.min(850, rawSlope * 0.65));

  const lastPt = recent[recent.length - 1];
  const lastDate = new Date(lastPt.date);
  const boostFactor = 1 + spendBoostPct / 100;

  const labels = [];
  const actual = [];
  const predicted = [];
  const upperBound = [];
  const lowerBound = [];

  recent.forEach((pt, idx) => {
    labels.push(pt.label);
    actual.push(pt.total);
    if (idx === recent.length - 1) {
      predicted.push(pt.total);
      upperBound.push(pt.total);
      lowerBound.push(pt.total);
    } else {
      predicted.push(null);
      upperBound.push(null);
      lowerBound.push(null);
    }
  });

  let projectedTotal = 0;
  let peakValue = 0;
  let peakDate = '';

  for (let step = 1; step <= horizonDays; step++) {
    const d = new Date(lastDate);
    d.setDate(lastDate.getDate() + step);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const wave = 1 + Math.sin(step * 0.85) * 0.08;
    const shock = 1 + (viralMultiplier - 1) * Math.exp(-step / (horizonDays * 0.65));
    const base = Math.max(1800, lastPt.total + dampedSlope * step);
    const val = Math.round(base * wave * shock * (1 + (boostFactor - 1) * 0.45));
    const margin = Math.round(val * (0.06 + step * 0.011));

    projectedTotal += val;
    if (val > peakValue) {
      peakValue = val;
      peakDate = label;
    }

    labels.push(label);
    actual.push(null);
    predicted.push(val);
    upperBound.push(val + margin);
    lowerBound.push(Math.max(500, val - margin));
  }

  const avgHist = sumY / n || 1;
  const avgFuture = projectedTotal / horizonDays;
  const growthPct = Number((((avgFuture - avgHist) / avgHist) * 100).toFixed(1));
  const confidence = Math.max(
    71,
    Math.round(94 - horizonDays * 0.45 - Math.abs(viralMultiplier - 1) * 9)
  );

  return {
    labels,
    actual,
    predicted,
    upperBound,
    lowerBound,
    summary: { projectedTotal, peakDate, peakValue, growthPct, confidence },
  };
}

/* ---------- Chart.js Global Config ---------- */
function configureChartDefaults() {
  if (typeof Chart === 'undefined') return;
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif";
  Chart.defaults.animation.duration = 820;
  Chart.defaults.animation.easing = 'easeOutQuart';
}

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(2, 6, 23, 0.94)',
  borderColor: 'rgba(148, 163, 184, 0.25)',
  borderWidth: 1,
  padding: 12,
  cornerRadius: 12,
  titleColor: '#f8fafc',
  bodyColor: '#cbd5e1',
  displayColors: true,
};

/* ---------- Charts ---------- */
function renderTrendChart() {
  if (typeof Chart === 'undefined') return;
  const canvas = document.getElementById('trendChart');
  const ctx = canvas.getContext('2d');
  const { timeSeries } = state.dataset;

  const datasets = PLATFORMS.filter((p) => state.visiblePlatforms.includes(p.id)).map((p) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 310);
    gradient.addColorStop(0, `${p.color}55`);
    gradient.addColorStop(1, `${p.color}02`);
    return {
      label: p.name,
      data: timeSeries.map((row) => row[p.id]),
      borderColor: p.color,
      backgroundColor: gradient,
      borderWidth: 2.4,
      pointRadius: 0,
      pointHoverRadius: 5,
      fill: true,
      tension: 0.4,
    };
  });

  if (charts.trend) {
    charts.trend.data.labels = timeSeries.map((r) => r.label);
    charts.trend.data.datasets = datasets;
    charts.trend.update();
    return;
  }

  charts.trend = new Chart(ctx, {
    type: 'line',
    data: { labels: timeSeries.map((r) => r.label), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: TOOLTIP_STYLE },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
        y: {
          grid: { color: 'rgba(148, 163, 184, 0.08)' },
          border: { display: false },
          ticks: { callback: (v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v) },
        },
      },
    },
  });
}

function renderShareChart() {
  if (typeof Chart === 'undefined') return;
  const ctx = document.getElementById('shareChart').getContext('2d');
  const breakdown = state.dataset.platformBreakdown;
  const totalK = `${(state.dataset.kpis.totalMentions / 1000).toFixed(0)}K`;
  document.getElementById('shareCenterTotal').textContent = totalK;

  const data = {
    labels: breakdown.map((b) => b.name),
    datasets: [
      {
        data: breakdown.map((b) => b.value),
        backgroundColor: breakdown.map((b) => b.color),
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  if (charts.share) {
    charts.share.data = data;
    charts.share.update();
  } else {
    charts.share = new Chart(ctx, {
      type: 'doughnut',
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: { legend: { display: false }, tooltip: TOOLTIP_STYLE },
      },
    });
  }

  document.getElementById('shareLegend').innerHTML = breakdown
    .map(
      (item) => `
      <div>
        <div class="share-row-head">
          <span><i class="dot" style="background:${item.color}"></i>${escapeHtml(item.name)}</span>
          <strong class="mono">${item.share}%</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${item.share}%;background:${item.color}"></div>
        </div>
      </div>`
    )
    .join('');
}

function renderSentimentChart() {
  if (typeof Chart === 'undefined') return;
  const ctx = document.getElementById('sentimentChart').getContext('2d');
  const breakdown = state.dataset.platformBreakdown;

  const data = {
    labels: breakdown.map((b) => b.name),
    datasets: [
      {
        label: 'Net Sentiment',
        data: breakdown.map((b) => b.sentiment),
        backgroundColor: breakdown.map((b) => b.color),
        borderRadius: 9,
        maxBarThickness: 44,
      },
    ],
  };

  if (charts.sentiment) {
    charts.sentiment.data = data;
    charts.sentiment.update();
    return;
  }

  charts.sentiment = new Chart(ctx, {
    type: 'bar',
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: TOOLTIP_STYLE },
      scales: {
        x: { grid: { display: false } },
        y: {
          min: -50,
          max: 100,
          grid: { color: 'rgba(148, 163, 184, 0.08)' },
          border: { display: false },
        },
      },
    },
  });
}

function renderRadarChart() {
  if (typeof Chart === 'undefined') return;
  const ctx = document.getElementById('radarChart').getContext('2d');
  const rd = state.dataset.radarData;

  const data = {
    labels: rd.labels,
    datasets: [
      {
        label: 'X (Twitter)',
        data: rd.x,
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.16)',
        borderWidth: 2,
        pointRadius: 3,
      },
      {
        label: 'YouTube',
        data: rd.youtube,
        borderColor: '#f43f5e',
        backgroundColor: 'rgba(244, 63, 94, 0.16)',
        borderWidth: 2,
        pointRadius: 3,
      },
      {
        label: 'Instagram',
        data: rd.instagram,
        borderColor: '#e879f9',
        backgroundColor: 'rgba(232, 121, 249, 0.14)',
        borderWidth: 2,
        pointRadius: 3,
      },
    ],
  };

  if (charts.radar) {
    charts.radar.data = data;
    charts.radar.update();
    return;
  }

  charts.radar = new Chart(ctx, {
    type: 'radar',
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } },
        tooltip: TOOLTIP_STYLE,
      },
      scales: {
        r: {
          min: 0,
          max: 100,
          ticks: { display: false },
          grid: { color: 'rgba(148, 163, 184, 0.14)' },
          angleLines: { color: 'rgba(148, 163, 184, 0.14)' },
          pointLabels: { color: '#cbd5e1', font: { size: 11, weight: '600' } },
        },
      },
    },
  });
}

function renderForecastSection() {
  const fc = generateForecast(
    state.dataset.timeSeries,
    state.horizonDays,
    state.viralMultiplier,
    state.spendBoostPct
  );

  animateCounter('fcProjectedTotal', fc.summary.projectedTotal);
  animateCounter('fcConfidence', fc.summary.confidence, { suffix: '%' });

  document.getElementById('fcPeakDate').textContent = fc.summary.peakDate || '—';
  document.getElementById('fcPeakVolume').textContent =
    `Peak reach: ${fc.summary.peakValue.toLocaleString()}`;

  const growthSign = fc.summary.growthPct >= 0 ? '+' : '';
  const growthEl = document.getElementById('fcGrowthText');
  growthEl.textContent = `${growthSign}${fc.summary.growthPct}% vs recent daily mean`;
  growthEl.style.color = fc.summary.growthPct >= 0 ? '#6ee7b7' : '#fda4af';

  document.getElementById('fcInsightText').innerHTML =
    `Strategic Timing: Launch flagship releases 24–48 hours before <strong>${escapeHtml(
      fc.summary.peakDate
    )}</strong> to capture peak attention velocity under a <strong>${state.viralMultiplier.toFixed(
      2
    )}x</strong> viral multiplier.`;

  if (typeof Chart === 'undefined') return;
  const ctx = document.getElementById('forecastChart').getContext('2d');
  const theme = THEMES[state.theme];

  const data = {
    labels: fc.labels,
    datasets: [
      {
        label: 'Upper 95% CI',
        data: fc.upperBound,
        borderColor: 'rgba(56, 189, 248, 0.35)',
        borderDash: [4, 4],
        borderWidth: 1.2,
        pointRadius: 0,
        fill: false,
        tension: 0.35,
      },
      {
        label: 'Lower 95% CI',
        data: fc.lowerBound,
        borderColor: 'rgba(56, 189, 248, 0.35)',
        borderDash: [4, 4],
        borderWidth: 1.2,
        backgroundColor: 'rgba(56, 189, 248, 0.14)',
        pointRadius: 0,
        fill: '-1',
        tension: 0.35,
      },
      {
        label: 'Historical Volume',
        data: fc.actual,
        borderColor: theme.secondary,
        borderWidth: 2.8,
        pointRadius: 3,
        pointBackgroundColor: theme.secondary,
        fill: false,
        tension: 0.35,
      },
      {
        label: 'Projected Attention',
        data: fc.predicted,
        borderColor: theme.tertiary,
        borderDash: [6, 4],
        borderWidth: 2.8,
        pointRadius: 3,
        pointBackgroundColor: theme.tertiary,
        fill: false,
        tension: 0.35,
      },
    ],
  };

  if (charts.forecast) {
    charts.forecast.data = data;
    charts.forecast.update();
    return;
  }

  charts.forecast = new Chart(ctx, {
    type: 'line',
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, padding: 14, boxWidth: 8 } },
        tooltip: TOOLTIP_STYLE,
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
        y: {
          grid: { color: 'rgba(148, 163, 184, 0.08)' },
          border: { display: false },
          ticks: { callback: (v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v) },
        },
      },
    },
  });
}

/* ---------- DOM Renderers ---------- */
function renderTicker() {
  const track = document.getElementById('tickerTrack');
  if (!track) return;

  const items = state.dataset.stories.slice(0, 8).map((s) => `
    <div class="ticker-item">
      <span class="dot" style="background:${s.platformColor};margin:0"></span>
      <strong>${escapeHtml(s.platformName)}</strong>
      <span style="color:#cbd5e1">${escapeHtml(s.title.slice(0, 48))}…</span>
      <span class="ticker-delta">+${s.engagementRate}% ENG</span>
    </div>`).join('');

  // Duplicate track seamlessly for infinite CSS loop
  track.innerHTML = items + items;
}

function renderKPIs() {
  const { kpis } = state.dataset;

  animateCounter('heroMentions', kpis.totalMentions);
  animateCounter('heroVelocity', kpis.velocityIndex, { decimals: 1, suffix: '/100' });
  animateCounter('heroSentiment', kpis.netSentiment, { prefix: kpis.netSentiment > 0 ? '+' : '' });
  document.getElementById('heroLiveRate').textContent = `${kpis.signalsPerMin.toLocaleString()}/min`;

  animateCounter('kpiMentions', kpis.totalMentions);
  animateCounter('kpiVelocity', kpis.velocityIndex, { decimals: 1, suffix: ' / 100' });
  animateCounter('kpiSentiment', kpis.netSentiment, { prefix: kpis.netSentiment > 0 ? '+' : '' });
  animateCounter('kpiAnomalies', kpis.anomalyCount, { suffix: ' alerts' });

  setDeltaBadge('kpiMentionsDelta', kpis.mentionsDelta, '%');
  setDeltaBadge('kpiVelocityDelta', kpis.velocityDelta, ' pts');
  setDeltaBadge('kpiSentimentDelta', kpis.sentimentDelta, ' pts');

  document.getElementById('kpiLeader').textContent =
    `${kpis.shareLeader.name} leads (${kpis.shareLeader.share}%)`;
}

function setDeltaBadge(elId, val, suffix) {
  const el = document.getElementById(elId);
  const isPos = val >= 0;
  el.textContent = `${isPos ? '+' : ''}${val}${suffix}`;
  el.className = `delta-badge ${isPos ? 'positive' : 'negative'}`;
}

function renderPlatformToggles() {
  const container = document.getElementById('platformToggles');
  container.innerHTML = PLATFORMS.map((p) => {
    const active = state.visiblePlatforms.includes(p.id);
    return `
      <button type="button" class="pill-toggle ${active ? '' : 'inactive'}" data-platform="${p.id}">
        <span class="dot" style="background:${p.color};margin:0"></span>
        ${escapeHtml(p.name)}
      </button>`;
  }).join('');

  container.querySelectorAll('.pill-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.platform;
      if (state.visiblePlatforms.includes(id)) {
        if (state.visiblePlatforms.length > 1) {
          state.visiblePlatforms = state.visiblePlatforms.filter((item) => item !== id);
        }
      } else {
        state.visiblePlatforms.push(id);
      }
      renderPlatformToggles();
      renderTrendChart();
    });
  });
}

function renderAnomalyFeed() {
  const feed = document.getElementById('anomalyFeed');
  const { anomalies } = state.dataset;

  if (!anomalies.length) {
    feed.innerHTML = `<div class="anomaly-item"><p>No extreme statistical spikes detected in this window.</p></div>`;
    return;
  }

  feed.innerHTML = anomalies
    .map(
      (a) => `
      <div class="anomaly-item">
        <div class="anomaly-top">
          <span><i class="dot" style="background:${a.color}"></i>${escapeHtml(a.date)} — ${escapeHtml(a.platform)}</span>
          <span class="z-badge">Z = ${a.zScore}</span>
        </div>
        <p>${escapeHtml(a.reason)}</p>
      </div>`
    )
    .join('');
}

function renderExplorerPills() {
  const container = document.getElementById('explorerPlatformPills');
  const items = [{ id: 'all', name: 'All Channels' }, ...PLATFORMS];

  container.innerHTML = items
    .map(
      (p) => `
      <button type="button" class="pill-toggle ${
        state.explorerPlatform === p.id ? 'active-solid' : ''
      }" data-exp-platform="${p.id}">
        ${p.color ? `<span class="dot" style="background:${p.color};margin:0"></span>` : ''}
        ${escapeHtml(p.name)}
      </button>`
    )
    .join('');

  container.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.explorerPlatform = btn.dataset.expPlatform;
      renderExplorerPills();
      renderStoriesTable();
    });
  });
}

function renderStoriesTable() {
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = state.dataset.stories
    .filter((s) => {
      const matchSearch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.source.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q));
      const matchPlatform =
        state.explorerPlatform === 'all' || s.platform === state.explorerPlatform;
      const matchSentiment =
        state.sentimentFilter === 'All' || s.sentimentLabel === state.sentimentFilter;
      return matchSearch && matchPlatform && matchSentiment;
    })
    .sort((a, b) => {
      if (state.sortBy === 'engagement') return b.engagementRate - a.engagementRate;
      if (state.sortBy === 'sentiment') return b.sentimentScore - a.sentimentScore;
      return b.reach - a.reach;
    });

  state.filteredStories = filtered;
  document.getElementById('storyCountBadge').textContent = filtered.length;

  const tbody = document.getElementById('storiesTableBody');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:32px;">No media signals match your current filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((s) => {
      const sentClass =
        s.sentimentLabel === 'Positive'
          ? 'sent-positive'
          : s.sentimentLabel === 'Negative'
          ? 'sent-negative'
          : 'sent-neutral';
      return `
        <tr data-story-id="${s.id}">
          <td>
            <div class="story-title">${escapeHtml(s.title)}</div>
            <div class="story-sub">${escapeHtml(s.source)} • ${escapeHtml(s.topicLabel)} • ${escapeHtml(s.publishedAt)}</div>
          </td>
          <td>
            <span class="platform-tag">
              <i class="dot" style="background:${s.platformColor}"></i>${escapeHtml(s.platformName)}
            </span>
          </td>
          <td class="mono">${(s.reach / 1000).toFixed(1)}K</td>
          <td class="mono text-sky">${s.engagementRate}%</td>
          <td>
            <span class="sent-pill ${sentClass}">
              ${s.sentimentLabel} (${s.sentimentScore > 0 ? '+' : ''}${s.sentimentScore})
            </span>
          </td>
          <td>${escapeHtml(s.viralityTier)}</td>
        </tr>`;
    })
    .join('');

  tbody.querySelectorAll('tr[data-story-id]').forEach((row) => {
    row.addEventListener('click', () => {
      const story = filtered.find((item) => item.id === row.dataset.storyId);
      if (story) openStoryModal(story);
    });
  });
}

/* ---------- Modal & CSV Export ---------- */
function openStoryModal(story) {
  const modal = document.getElementById('storyModal');
  document.getElementById('modalPlatformDot').style.backgroundColor = story.platformColor;
  document.getElementById('modalMeta').textContent = `${story.platformName} • ${story.source}`;
  document.getElementById('modalTitle').textContent = story.title;
  document.getElementById('modalSummary').textContent = story.summary;
  document.getElementById('modalReach').textContent = `${(story.reach / 1000).toFixed(1)}K`;
  document.getElementById('modalEngagement').textContent = `${story.engagementRate}%`;
  document.getElementById('modalSentiment').textContent =
    `${story.sentimentScore > 0 ? '+' : ''}${story.sentimentScore}`;
  document.getElementById('modalTime').textContent = `${story.publishedAt} • ${story.viralityTier}`;
  document.getElementById('modalKeywords').innerHTML = story.keywords
    .map((kw) => `<span class="kw-chip">#${escapeHtml(kw)}</span>`)
    .join('');

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeStoryModal() {
  const modal = document.getElementById('storyModal');
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

function exportFilteredCSV() {
  const headers = [
    'Title',
    'Source',
    'Platform',
    'Topic',
    'Published',
    'Reach',
    'Engagement Rate (%)',
    'Sentiment',
    'Sentiment Score',
    'Virality Tier',
  ];
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = state.filteredStories.map((s) =>
    [
      s.title,
      s.source,
      s.platformName,
      s.topicLabel,
      s.publishedAt,
      s.reach,
      s.engagementRate,
      s.sentimentLabel,
      s.sentimentScore,
      s.viralityTier,
    ]
      .map(esc)
      .join(',')
  );

  const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pulselens-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast(`Exported ${state.filteredStories.length} media signals to CSV`);
}

/* ---------- Scroll Spy & Reveal Engine ---------- */
function setupScrollEffects() {
  const progressBar = document.getElementById('scrollProgress');
  const navbar = document.getElementById('navbar');
  const navLinks = document.querySelectorAll('#navLinks .nav-link');
  const sections = ['overview', 'analytics', 'forecast', 'explorer', 'methodology']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  window.addEventListener(
    'scroll',
    () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      progressBar.style.width = `${pct}%`;
      navbar.classList.toggle('scrolled', scrollTop > 20);

      let currentId = 'overview';
      sections.forEach((sec) => {
        if (scrollTop >= sec.offsetTop - 170) currentId = sec.id;
      });

      let activeChanged = false;
      navLinks.forEach((link) => {
        const shouldBeActive = link.getAttribute('href') === `#${currentId}`;
        if (link.classList.contains('active') !== shouldBeActive) activeChanged = true;
        link.classList.toggle('active', shouldBeActive);
      });
      if (activeChanged) updateSlidingIndicators();
    },
    { passive: true }
  );

  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = Number(entry.target.dataset.delay) || 0;
            setTimeout(() => entry.target.classList.add('revealed'), delay);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('revealed'));
  }

  window.addEventListener('resize', updateSlidingIndicators);
}

/* ---------- Master Refresh & Event Binding ---------- */
function refreshAll() {
  state.dataset = generateMediaDataset(state.topicId, state.rangeDays, state.seedOffset);
  renderKPIs();
  renderTicker();
  renderPlatformToggles();
  renderTrendChart();
  renderShareChart();
  renderSentimentChart();
  renderAnomalyFeed();
  renderForecastSection();
  renderRadarChart();
  renderExplorerPills();
  renderStoriesTable();
}

function bindEvents() {
  // Theme Aura Switcher
  document.querySelectorAll('#themeSwitcher .theme-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const nextTheme = dot.dataset.setTheme;
      state.theme = nextTheme;
      document.documentElement.setAttribute('data-theme', nextTheme);
      document.querySelectorAll('#themeSwitcher .theme-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      state.pulseShock = 0.7;
      renderForecastSection();
      showToast(`Visual aura switched to ${nextTheme.charAt(0).toUpperCase() + nextTheme.slice(1)}`);
    });
  });

  // Mobile Menu
  const drawer = document.getElementById('mobileMenu');
  document.getElementById('mobileMenuBtn').addEventListener('click', () => drawer.classList.add('open'));
  document.getElementById('closeMobileMenu').addEventListener('click', () => drawer.classList.remove('open'));
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) drawer.classList.remove('open');
  });
  drawer.querySelectorAll('.mobile-link').forEach((link) => {
    link.addEventListener('click', () => drawer.classList.remove('open'));
  });

  // Global Controls
  document.getElementById('topicSelect').addEventListener('change', (e) => {
    state.topicId = e.target.value;
    state.pulseShock = 0.65;
    refreshAll();
    showToast(`Topic stream synced: ${TOPICS[state.topicId].label}`);
  });

  document.querySelectorAll('#timeframeBtns .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#timeframeBtns .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.rangeDays = Number(btn.dataset.days);
      updateSlidingIndicators();
      refreshAll();
    });
  });

  document.getElementById('refreshPulseBtn').addEventListener('click', () => {
    const icon = document.getElementById('refreshIcon');
    icon.classList.remove('spin');
    void icon.offsetWidth;
    icon.classList.add('spin');
    state.seedOffset += 1;
    state.pulseShock = 1.0;
    refreshAll();
    showToast('Live telemetry pulse synchronized across 5 platforms');
  });

  // Forecast Sliders & Presets
  const horizonSlider = document.getElementById('horizonSlider');
  const viralSlider = document.getElementById('viralSlider');
  const boostSlider = document.getElementById('boostSlider');

  const syncSliders = () => {
    document.getElementById('horizonValue').textContent = `${state.horizonDays} Days`;
    document.getElementById('viralValue').textContent = `${state.viralMultiplier.toFixed(2)}x`;
    document.getElementById('boostValue').textContent = `+${state.spendBoostPct}%`;
    horizonSlider.value = state.horizonDays;
    viralSlider.value = state.viralMultiplier;
    boostSlider.value = state.spendBoostPct;
    renderForecastSection();
  };

  horizonSlider.addEventListener('input', (e) => {
    state.horizonDays = Number(e.target.value);
    syncSliders();
  });
  viralSlider.addEventListener('input', (e) => {
    state.viralMultiplier = Number(e.target.value);
    syncSliders();
  });
  boostSlider.addEventListener('input', (e) => {
    state.spendBoostPct = Number(e.target.value);
    syncSliders();
  });

  document.querySelectorAll('#presetBtns .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#presetBtns .preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.horizonDays = Number(btn.dataset.horizon);
      state.viralMultiplier = Number(btn.dataset.viral);
      state.spendBoostPct = Number(btn.dataset.boost);
      syncSliders();
      showToast(`Applied "${btn.textContent}" forecast scenario`);
    });
  });

  // Explorer Filters & Export
  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderStoriesTable();
  });
  document.getElementById('sentimentFilter').addEventListener('change', (e) => {
    state.sentimentFilter = e.target.value;
    renderStoriesTable();
  });
  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderStoriesTable();
  });
  document.getElementById('exportCsvBtn').addEventListener('click', exportFilteredCSV);

  // Story Modal
  const modal = document.getElementById('storyModal');
  document.getElementById('modalCloseBtn').addEventListener('click', closeStoryModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeStoryModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeStoryModal();
  });

  // Methodology Accordion
  document.querySelectorAll('#accordionContainer .accordion-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.accordion-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('#accordionContainer .accordion-item').forEach((i) => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
}

/* ---------- Initialize ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }
  configureChartDefaults();
  initNeuralCanvas();
  initHeroWaveform();
  initInteractivePhysics();
  setupScrollEffects();
  bindEvents();
  refreshAll();
  runPreloader();
});
