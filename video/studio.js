/**
 * ULIS VIBE - FULL-SIZE SCREEN STUDIO WEB TUTORIAL ENGINE (1920x1080 @ 60FPS)
 * Inspired by Sample.mp4: 100% edge-to-edge web canvas, spring-damped auto-zoom/pan,
 * directional motion blur, semantic macOS cursor, RGB glitch tab switches, & Chill-Pop + Vietnamese AI Voice.
 */

const canvas = document.getElementById("video-canvas");
const ctx = canvas.getContext("2d");

let FPS = 60;
let TOTAL_FRAMES = 2772;
let DURATION_SECONDS = 46.20;

const urlParams = new URLSearchParams(window.location.search);
const isEmbedded = urlParams.get("embedded") === "1";
const autoPlay = urlParams.get("autoplay") === "1";

if (isEmbedded) {
  document.documentElement.classList.add("is-embedded");
  document.body.classList.add("is-embedded");
}

// ==========================================
// 1. UI ELEMENTS & CAPTURED 1920x1080 STATES
// ==========================================
const btnPlay = document.getElementById("btn-play");
const bigPlayBtn = document.getElementById("big-play-btn");
const btnRestart = document.getElementById("btn-restart");
const scrubber = document.getElementById("time-scrubber");
const timecodeCurrent = document.getElementById("timecode-current");
const timecodeTotal = document.getElementById("timecode-total");
const currentSceneTag = document.getElementById("current-scene-tag");
const btnAudioToggle = document.getElementById("btn-audio-toggle");
const btnFullscreen = document.getElementById("btn-fullscreen");
const sceneJumpBtns = document.querySelectorAll(".scene-jump-btn");

const SVG_PLAY = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>`;
const SVG_PAUSE = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`;
const SVG_AUDIO_ON = `<svg id="audio-icon" class="w-4 h-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
const SVG_AUDIO_OFF = `<svg id="audio-icon" class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;

const STATE_NAMES = [
  "home_top",
  "home_intro",
  "events_top",
  "events_grid",
  "events_typed",
  "events_modal",
  "events_modal_qr",
  "events_saved",
  "clubs_top",
  "clubs_grid",
  "clubs_filtered",
  "clubs_modal",
  "cert_top",
  "cert_drl",
  "cert_drl_active",
];

const screenImgs = {};
STATE_NAMES.forEach((name) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = `./assets/screens_v5/${name}.webp?v=20261216_v5`;
  screenImgs[name] = img;
});

const vibeLogoImg = new Image();
vibeLogoImg.crossOrigin = "anonymous";
vibeLogoImg.src = "../assets/ulis-vibe-logo.png";

let COORDS = {
  header_search: { cx: 1259, cy: 40 },
  home_shortcut_events: { cx: 989, cy: 727 },
  events_search_input: { x: 373, y: 125, w: 285, h: 42, cx: 515, cy: 146 },
  events_hackathon_card: { cx: 497, cy: 433 },
  modal_save_btn: { cx: 696, cy: 934 },
  nav_clubs: { cx: 700, cy: 40 },
  clubs_tab_academic: { cx: 550, cy: 143 },
  clubs_ec_card: { cx: 497, cy: 415 },
  nav_cert: { cx: 855, cy: 40 },
  cert_drl_a1: { cx: 714, cy: 466 },
  cert_drl_a2: { cx: 714, cy: 572 },
};

fetch("./tutorial_states.json?v=20261216_v5")
  .then((r) => (r.ok ? r.json() : null))
  .then((data) => {
    if (data && data.coords) {
      COORDS = { ...COORDS, ...data.coords };
    }
  })
  .catch(() => {});

let SCENE_RANGES = [
  { start: 0, end: 649, name: "01. Trang chủ & Lối tắt" },
  { start: 650, end: 1446, name: "02. Sự kiện • Lọc & QR 1 chạm" },
  { start: 1447, end: 2051, name: "03. Danh bạ 23 CLB" },
  { start: 2052, end: 2771, name: "04. Cert Hub & Mô phỏng ĐRL" },
];

let WORD_EVENTS = [];

fetch("./word_events_v5.json?v=20261216_v5")
  .then((r) => (r.ok ? r.json() : null))
  .then((data) => {
    if (!data) return;
    if (data.totalFrames) TOTAL_FRAMES = data.totalFrames;
    if (data.fps) FPS = data.fps;
    if (data.durationSeconds) DURATION_SECONDS = data.durationSeconds;
    if (Array.isArray(data.scenes) && data.scenes.length === 4) {
      SCENE_RANGES = data.scenes.map((s, idx) => ({
        start: s.startFrame,
        end: idx === data.scenes.length - 1 ? TOTAL_FRAMES - 1 : s.endFrame - 1,
        name: s.title,
      }));
    }
    if (Array.isArray(data.words)) WORD_EVENTS = data.words;
    if (scrubber) scrubber.max = TOTAL_FRAMES;
    updateUI();
  })
  .catch(() => {});

// ==========================================
// 2. WEB AUDIO BUFFER ENGINE (SYNCED TO 60FPS)
// ==========================================
class TutorialAudioEngine {
  constructor() {
    this.isMuted = isEmbedded;
    this.isPlaying = false;
    this.ctx = null;
    this.gainNode = null;
    this.audioBuffer = null;
    this.bufferLoading = false;
    this.bufSource = null;
    this.bufOffsetSec = 0;
    this.bufStartCtxTime = 0;
    this.audioLabelEl = document.getElementById("audio-label");
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.value = this.isMuted ? 0 : 0.94;
        this.gainNode.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.ensureBufferLoaded();
  }

  ensureBufferLoaded() {
    if (this.audioBuffer || this.bufferLoading || !this.ctx) return;
    this.bufferLoading = true;
    fetch("./assets/full_mix_v5.mp3?v=20261216_v5")
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        if (decoded) {
          this.audioBuffer = decoded;
          if (this.isPlaying && !this.isMuted) {
            this.startBufferAt(currentFrame / FPS);
          }
        }
      })
      .catch(() => {
        this.bufferLoading = false;
      });
  }

  stopBuffer() {
    if (this.bufSource) {
      try { this.bufSource.stop(); } catch (e) {}
      try { this.bufSource.disconnect(); } catch (e) {}
      this.bufSource = null;
    }
  }

  startBufferAt(offsetSec) {
    this.stopBuffer();
    if (!this.ctx || !this.audioBuffer || this.isMuted) return;
    const safeOffset = Math.max(0, Math.min(this.audioBuffer.duration - 0.05, offsetSec));
    const src = this.ctx.createBufferSource();
    src.buffer = this.audioBuffer;
    src.connect(this.gainNode);
    src.start(0, safeOffset);
    this.bufSource = src;
    this.bufOffsetSec = safeOffset;
    this.bufStartCtxTime = this.ctx.currentTime;
  }

  start(frame = 0) {
    this.isPlaying = true;
    this.ensureContext();
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(this.isMuted ? 0 : 0.94, this.ctx.currentTime);
    }
    if (!this.isMuted) this.startBufferAt(frame / FPS);
    this.updateAudioBtnUI();
  }

  stop() {
    this.isPlaying = false;
    this.stopBuffer();
  }

  syncToFrame(frame) {
    if (this.isPlaying && !this.isMuted) this.startBufferAt(frame / FPS);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (!this.isMuted) {
      this.ensureContext();
      if (this.gainNode && this.ctx) this.gainNode.gain.setValueAtTime(0.94, this.ctx.currentTime);
      if (this.isPlaying) this.startBufferAt(currentFrame / FPS);
    } else {
      this.stopBuffer();
      if (this.gainNode && this.ctx) this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    this.updateAudioBtnUI();
    return this.isMuted;
  }

  updateAudioBtnUI() {
    const icon = document.getElementById("audio-icon");
    if (icon) icon.outerHTML = this.isMuted ? SVG_AUDIO_OFF : SVG_AUDIO_ON;
    if (this.audioLabelEl) {
      this.audioLabelEl.textContent = this.isMuted ? "Đang tắt tiếng" : "Chill Pop + AI Voice";
    }
  }
}

const audio = new TutorialAudioEngine();

// ==========================================
// 3. STATE TIMELINE & EASING PRIMITIVES
// ==========================================
let currentFrame = 0;
let isPlaying = false;
let animationReqId = null;
let startWallMs = 0;
let startFrameAnchor = 0;

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeInOutQuart(t) {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}
function smoothStepRange(f, f0, f1) {
  return easeInOutQuart((f - f0) / Math.max(1, f1 - f0));
}

// Track-interpolated value over array of { f, v }
function evalTrack(tracks, f) {
  if (f <= tracks[0].f) return tracks[0].v;
  if (f >= tracks[tracks.length - 1].f) return tracks[tracks.length - 1].v;
  for (let i = 0; i < tracks.length - 1; i++) {
    const a = tracks[i];
    const b = tracks[i + 1];
    if (f >= a.f && f <= b.f) {
      const t = easeInOutQuart((f - a.f) / Math.max(1, b.f - a.f));
      return lerp(a.v, b.v, t);
    }
  }
  return tracks[tracks.length - 1].v;
}

// ==========================================
// 4. SCREEN STUDIO CAMERA + MOTION BLUR + GLITCH CHOREOGRAPHY
// ==========================================
function getActiveScreenComposition(f) {
  // Returns { baseImg, overlayImg, overlayAlpha, overlayScale, scrollBlend }
  if (f < 650) {
    // Beat 0: Home (home_top -> vertical scroll into home_intro)
    const scrollT = smoothStepRange(f, 225, 325);
    return { base: "home_top", next: "home_intro", scrollT };
  }
  if (f < 1447) {
    // Beat 1: Events (events_top -> scroll to events_grid -> events_typed -> events_modal -> events_modal_qr -> events_saved)
    if (f < 835) {
      return { base: "events_top", next: "events_grid", scrollT: smoothStepRange(f, 745, 835) };
    }
    if (f < 1030) {
      return { base: "events_grid" };
    }
    if (f < 1128) {
      return { base: "events_typed", fadeFrom: "events_grid", fadeAlpha: smoothStepRange(f, 1020, 1045) };
    }
    if (f < 1190) {
      const mIn = smoothStepRange(f, 1128, 1165);
      return { base: "events_typed", next: "events_modal", crossFade: mIn, zoomPop: 0.96 + 0.04 * mIn };
    }
    if (f < 1278) {
      return { base: "events_modal", next: "events_modal_qr", scrollT: smoothStepRange(f, 1190, 1255) };
    }
    return { base: "events_modal_qr", next: "events_saved", crossFade: smoothStepRange(f, 1278, 1300) };
  }
  if (f < 2052) {
    // Beat 2: Clubs (clubs_top -> clubs_grid -> clubs_filtered -> clubs_modal)
    if (f < 1630) {
      return { base: "clubs_top", next: "clubs_grid", scrollT: smoothStepRange(f, 1545, 1625) };
    }
    if (f < 1715) {
      return { base: "clubs_grid" };
    }
    if (f < 1900) {
      return { base: "clubs_grid", next: "clubs_filtered", crossFade: smoothStepRange(f, 1710, 1738) };
    }
    const cmIn = smoothStepRange(f, 1900, 1938);
    return { base: "clubs_filtered", next: "clubs_modal", crossFade: cmIn, zoomPop: 0.96 + 0.04 * cmIn };
  }
  // Beat 3: Cert Hub & DRL Simulator
  if (f < 2345) {
    return { base: "cert_top", next: "cert_drl", scrollT: smoothStepRange(f, 2245, 2340) };
  }
  if (f < 2450) {
    return { base: "cert_drl" };
  }
  return { base: "cert_drl", next: "cert_drl_active", crossFade: smoothStepRange(f, 2450, 2485) };
}

function getCameraPose(f) {
  const hs = COORDS.header_search || { cx: 1259, cy: 40 };
  const scEv = COORDS.home_shortcut_events || { cx: 989, cy: 727 };
  const evSearch = COORDS.events_search_input || { cx: 515, cy: 146 };
  const evCard = COORDS.events_hackathon_card || { cx: 497, cy: 433 };
  const modSave = COORDS.modal_save_btn || { cx: 696, cy: 934 };
  const clTab = COORDS.clubs_tab_academic || { cx: 550, cy: 143 };
  const clCard = COORDS.clubs_ec_card || { cx: 497, cy: 415 };
  const drlA1 = COORDS.cert_drl_a1 || { cx: 714, cy: 466 };
  const drlRes = { cx: 960, cy: 500 };

  const scaleTrack = [
    { f: 0, v: 1.0 },
    { f: 65, v: 1.0 },
    { f: 125, v: 1.55 },   // Zoom in to Header Quick Search
    { f: 200, v: 1.55 },
    { f: 245, v: 1.0 },    // Zoom out as page scrolls down
    { f: 345, v: 1.0 },
    { f: 415, v: 1.78 },   // Zoom in to "Sự kiện • 220 sự kiện thật" shortcut card
    { f: 615, v: 1.78 },
    { f: 650, v: 1.0 },    // Cut to Events Tab
    { f: 845, v: 1.0 },
    { f: 895, v: 1.92 },   // Tight Screen Studio zoom onto #search-event-input
    { f: 1020, v: 1.92 },
    { f: 1065, v: 1.25 },  // Pull back slightly to show Hackathon card + badge
    { f: 1125, v: 1.25 },
    { f: 1165, v: 1.0 },   // Full modal overview
    { f: 1230, v: 1.0 },
    { f: 1265, v: 1.62 },  // Zoom onto QR Check-In + Save button
    { f: 1365, v: 1.62 },
    { f: 1410, v: 1.0 },
    { f: 1630, v: 1.0 },   // Clubs Tab
    { f: 1685, v: 1.72 },  // Zoom onto Club 3 Category Tabs
    { f: 1765, v: 1.72 },
    { f: 1835, v: 1.30 },  // Pull slightly to EC ULIS card
    { f: 1900, v: 1.0 },   // Open EC ULIS Club Modal 1.0x
    { f: 2052, v: 1.0 },   // Cert Hub Tab
    { f: 2125, v: 1.38 },  // Sweep across A1-A2-A3 Cert criteria
    { f: 2230, v: 1.0 },
    { f: 2350, v: 1.0 },
    { f: 2410, v: 1.56 },  // Zoom onto DRL Simulator sliders + 100/100 score card
    { f: 2565, v: 1.56 },
    { f: 2645, v: 1.0 },   // Wide 1.0x Finale wrap-up
    { f: 2772, v: 1.0 },
  ];

  const txTrack = [
    { f: 0, v: 960 },
    { f: 65, v: 960 },
    { f: 125, v: hs.cx },
    { f: 200, v: hs.cx },
    { f: 245, v: 960 },
    { f: 345, v: 960 },
    { f: 415, v: scEv.cx - 40 },
    { f: 615, v: scEv.cx - 40 },
    { f: 650, v: 960 },
    { f: 845, v: 960 },
    { f: 895, v: evSearch.cx + 120 },
    { f: 1020, v: evSearch.cx + 120 },
    { f: 1065, v: evCard.cx + 180 },
    { f: 1125, v: evCard.cx + 180 },
    { f: 1165, v: 960 },
    { f: 1230, v: 960 },
    { f: 1265, v: 940 },
    { f: 1365, v: 940 },
    { f: 1410, v: 960 },
    { f: 1630, v: 960 },
    { f: 1685, v: clTab.cx + 120 },
    { f: 1765, v: clTab.cx + 120 },
    { f: 1835, v: clCard.cx + 160 },
    { f: 1900, v: 960 },
    { f: 2052, v: 960 },
    { f: 2125, v: 780 },
    { f: 2230, v: 960 },
    { f: 2350, v: 960 },
    { f: 2410, v: drlRes.cx + 80 },
    { f: 2565, v: drlRes.cx + 80 },
    { f: 2645, v: 960 },
    { f: 2772, v: 960 },
  ];

  const tyTrack = [
    { f: 0, v: 540 },
    { f: 65, v: 540 },
    { f: 125, v: 80 },
    { f: 200, v: 80 },
    { f: 245, v: 540 },
    { f: 345, v: 540 },
    { f: 415, v: scEv.cy - 20 },
    { f: 615, v: scEv.cy - 20 },
    { f: 650, v: 540 },
    { f: 845, v: 540 },
    { f: 895, v: evSearch.cy + 45 },
    { f: 1020, v: evSearch.cy + 45 },
    { f: 1065, v: evCard.cy - 30 },
    { f: 1125, v: evCard.cy - 30 },
    { f: 1165, v: 540 },
    { f: 1230, v: 540 },
    { f: 1265, v: 820 },
    { f: 1365, v: 820 },
    { f: 1410, v: 540 },
    { f: 1630, v: 540 },
    { f: 1685, v: clTab.cy + 40 },
    { f: 1765, v: clTab.cy + 40 },
    { f: 1835, v: clCard.cy },
    { f: 1900, v: 540 },
    { f: 2052, v: 540 },
    { f: 2125, v: 520 },
    { f: 2230, v: 540 },
    { f: 2350, v: 540 },
    { f: 2410, v: drlA1.cy + 30 },
    { f: 2565, v: drlA1.cy + 30 },
    { f: 2645, v: 540 },
    { f: 2772, v: 540 },
  ];

  const scale = evalTrack(scaleTrack, f);
  let tx = evalTrack(txTrack, f);
  let ty = evalTrack(tyTrack, f);

  // Clamp focus origin so zoomed frame stays 100% inside 1920x1080 bounds (zero black margins!)
  const halfW = 960 / scale;
  const halfH = 540 / scale;
  tx = Math.max(halfW, Math.min(1920 - halfW, tx));
  ty = Math.max(halfH, Math.min(1080 - halfH, ty));

  return { scale, tx, ty };
}

function getCursorPose(f) {
  const hs = COORDS.header_search || { cx: 1259, cy: 40 };
  const scEv = COORDS.home_shortcut_events || { cx: 989, cy: 727 };
  const evSearch = COORDS.events_search_input || { cx: 515, cy: 146 };
  const evCard = COORDS.events_hackathon_card || { cx: 497, cy: 433 };
  const modSave = COORDS.modal_save_btn || { cx: 696, cy: 934 };
  const navClubs = COORDS.nav_clubs || { cx: 700, cy: 40 };
  const clTab = COORDS.clubs_tab_academic || { cx: 550, cy: 143 };
  const clCard = COORDS.clubs_ec_card || { cx: 497, cy: 415 };
  const navCert = COORDS.nav_cert || { cx: 855, cy: 40 };
  const drlA1 = COORDS.cert_drl_a1 || { cx: 714, cy: 466 };

  const xTrack = [
    { f: 0, v: 980 },
    { f: 115, v: hs.cx },
    { f: 245, v: 980 },
    { f: 435, v: scEv.cx },
    { f: 650, v: 640 },
    { f: 895, v: evSearch.cx - 30 },
    { f: 1015, v: evSearch.cx + 35 },
    { f: 1110, v: evCard.cx },
    { f: 1275, v: modSave.cx },
    { f: 1435, v: navClubs.cx },
    { f: 1695, v: clTab.cx },
    { f: 1885, v: clCard.cx },
    { f: 2042, v: navCert.cx },
    { f: 2425, v: drlA1.cx - 90 },
    { f: 2490, v: drlA1.cx + 120 },
    { f: 2660, v: 1320 },
    { f: 2772, v: 1320 },
  ];

  const yTrack = [
    { f: 0, v: 560 },
    { f: 115, v: hs.cy },
    { f: 245, v: 560 },
    { f: 435, v: scEv.cy },
    { f: 650, v: 460 },
    { f: 895, v: evSearch.cy },
    { f: 1015, v: evSearch.cy },
    { f: 1110, v: evCard.cy },
    { f: 1275, v: modSave.cy },
    { f: 1435, v: navClubs.cy },
    { f: 1695, v: clTab.cy },
    { f: 1885, v: clCard.cy },
    { f: 2042, v: navCert.cy },
    { f: 2425, v: drlA1.cy },
    { f: 2490, v: drlA1.cy },
    { f: 2660, v: 520 },
    { f: 2772, v: 520 },
  ];

  let type = "arrow";
  if ((f >= 85 && f <= 200) || (f >= 880 && f <= 1020)) type = "ibeam";
  else if (
    (f >= 390 && f <= 645) ||
    (f >= 1075 && f <= 1140) ||
    (f >= 1245 && f <= 1450) ||
    (f >= 1660 && f <= 1920) ||
    (f >= 2010 && f <= 2055) ||
    (f >= 2400 && f <= 2530)
  ) {
    type = "hand";
  }

  const clicks = [588, 900, 1125, 1275, 1435, 1705, 1895, 2042, 2450];
  let clickP = 0;
  for (const cf of clicks) {
    if (f >= cf && f <= cf + 26) {
      clickP = (f - cf) / 26;
      break;
    }
  }

  return { x: evalTrack(xTrack, f), y: evalTrack(yTrack, f), type, clickP };
}

function drawComposedScreen(targetCtx, f) {
  const comp = getActiveScreenComposition(f);
  const baseImg = screenImgs[comp.base];
  const nextImg = comp.next ? screenImgs[comp.next] : null;

  if (!baseImg || !baseImg.complete) {
    targetCtx.fillStyle = "#F4F8FF";
    targetCtx.fillRect(0, 0, 1920, 1080);
    return;
  }

  if (comp.scrollT !== undefined && nextImg && nextImg.complete) {
    // Vertical smooth scroll wipe simulating live webpage scroll
    const st = comp.scrollT;
    targetCtx.drawImage(baseImg, 0, -st * 1080, 1920, 1080);
    targetCtx.drawImage(nextImg, 0, (1 - st) * 1080, 1920, 1080);
  } else if (comp.crossFade !== undefined && nextImg && nextImg.complete) {
    targetCtx.drawImage(baseImg, 0, 0, 1920, 1080);
    targetCtx.save();
    targetCtx.globalAlpha = comp.crossFade;
    if (comp.zoomPop && comp.zoomPop !== 1) {
      targetCtx.translate(960, 540);
      targetCtx.scale(comp.zoomPop, comp.zoomPop);
      targetCtx.translate(-960, -540);
    }
    targetCtx.drawImage(nextImg, 0, 0, 1920, 1080);
    targetCtx.restore();
  } else {
    targetCtx.drawImage(baseImg, 0, 0, 1920, 1080);
  }

  // Live Keystroke Typing Simulation inside #search-event-input ("Hackathon")
  if (f >= 905 && f < 1030) {
    const word = "Hackathon";
    const typedCount = Math.min(word.length, Math.max(0, Math.floor(((f - 915) / 88) * word.length)));
    const typedStr = word.slice(0, typedCount);
    const inp = COORDS.events_search_input || { x: 373, y: 125, w: 285, h: 42 };
    targetCtx.save();
    targetCtx.fillStyle = "#F0F9FF";
    targetCtx.strokeStyle = "#0284C7";
    targetCtx.lineWidth = 2.5;
    targetCtx.beginPath();
    targetCtx.roundRect(inp.x, inp.y, inp.w, inp.h, 12);
    targetCtx.fill();
    targetCtx.stroke();
    // Search icon inside box
    targetCtx.strokeStyle = "#0284C7";
    targetCtx.lineWidth = 1.8;
    targetCtx.beginPath();
    targetCtx.arc(inp.x + 19, inp.y + inp.h / 2 - 1, 5.5, 0, Math.PI * 2);
    targetCtx.moveTo(inp.x + 23, inp.y + inp.h / 2 + 3);
    targetCtx.lineTo(inp.x + 27, inp.y + inp.h / 2 + 7);
    targetCtx.stroke();
    // Live text + blinking caret
    targetCtx.fillStyle = "#0F172A";
    targetCtx.font = "600 14px 'Be Vietnam Pro', sans-serif";
    targetCtx.textAlign = "left";
    targetCtx.textBaseline = "middle";
    const textX = inp.x + 39;
    const textY = inp.y + inp.h / 2 + 0.5;
    targetCtx.fillText(typedStr, textX, textY);
    if (Math.floor(f / 18) % 2 === 0) {
      const tw = targetCtx.measureText(typedStr).width;
      targetCtx.fillStyle = "#0038A8";
      targetCtx.fillRect(textX + tw + 1, inp.y + 11, 2, inp.h - 22);
    }
    targetCtx.restore();
  }
}

function drawMacCursorOnCanvas(c, x, y, type, clickP) {
  c.save();
  const pressScale = clickP > 0 && clickP < 0.45 ? 1 - 0.16 * Math.sin((clickP / 0.45) * Math.PI) : 1;

  if (clickP > 0 && clickP < 0.95) {
    c.save();
    c.beginPath();
    c.arc(x, y, 8 + clickP * 32, 0, Math.PI * 2);
    c.strokeStyle = `rgba(2, 132, 199, ${0.72 * (1 - clickP)})`;
    c.lineWidth = 2.8;
    c.stroke();
    c.restore();
  }

  c.translate(x, y);
  c.scale(pressScale * 1.42, pressScale * 1.42);
  c.shadowColor = "rgba(0, 0, 0, 0.36)";
  c.shadowBlur = 7;
  c.shadowOffsetY = 3;

  if (type === "ibeam") {
    c.strokeStyle = "#FFFFFF";
    c.lineWidth = 4.2;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-4, -10); c.lineTo(4, -10);
    c.moveTo(0, -10); c.lineTo(0, 10);
    c.moveTo(-4, 10); c.lineTo(4, 10);
    c.stroke();
    c.strokeStyle = "#0F172A";
    c.lineWidth = 2;
    c.stroke();
  } else if (type === "hand") {
    c.fillStyle = "#FFFFFF";
    c.strokeStyle = "#0F172A";
    c.lineWidth = 1.9;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 14);
    c.lineTo(-4, 11);
    c.lineTo(-6, 13.5);
    c.lineTo(0, 21);
    c.lineTo(11, 21);
    c.lineTo(13, 12);
    c.lineTo(10, 9);
    c.lineTo(4, 9);
    c.lineTo(4, 0);
    c.closePath();
    c.fill();
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 23);
    c.lineTo(6.2, 17.5);
    c.lineTo(10.5, 25);
    c.lineTo(13.8, 23.2);
    c.lineTo(9.5, 15.6);
    c.lineTo(17, 15.2);
    c.closePath();
    c.fillStyle = "#0F172A";
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "#FFFFFF";
    c.stroke();
  }
  c.restore();
}

function drawScreenStudioStage(f) {
  const pose = getCameraPose(f);
  const prevPose = getCameraPose(Math.max(0, f - 1));
  const speed = Math.hypot(pose.tx - prevPose.tx, pose.ty - prevPose.ty) + Math.abs(pose.scale - prevPose.scale) * 850;
  const cursor = getCursorPose(f);

  // Subtle multi-sample shutter motion blur when camera travels fast (Screen Studio effect)
  const samples = speed > 14 ? 3 : 1;
  for (let s = samples - 1; s >= 0; s--) {
    const subF = Math.max(0, f - s * 0.65);
    const sp = s === 0 ? pose : getCameraPose(subF);
    const sc = s === 0 ? cursor : getCursorPose(subF);

    ctx.save();
    ctx.globalAlpha = s === 0 ? (samples > 1 ? 0.62 : 1.0) : 0.22;
    ctx.translate(960, 540);
    ctx.scale(sp.scale, sp.scale);
    ctx.translate(-sp.tx, -sp.ty);

    drawComposedScreen(ctx, subF);
    drawMacCursorOnCanvas(ctx, sc.x, sc.y, sc.type, sc.clickP);
    ctx.restore();
  }

  // RGB Chromatic Split Glitch Transitions between Tabs (exact homage to Sample.mp4 frame_007)
  const glitchBeats = [650, 1447, 2052];
  for (const gb of glitchBeats) {
    if (f >= gb - 14 && f <= gb + 14) {
      const dist = 1 - Math.abs(f - gb) / 14;
      const shift = Math.sin(f * 1.9) * 28 * dist;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.34 * dist;
      ctx.fillStyle = "rgba(6, 182, 212, 0.5)";
      ctx.fillRect(0, 140 + (f % 5) * 180, 1920, 42);
      ctx.fillStyle = "rgba(236, 72, 153, 0.5)";
      ctx.fillRect(shift, 520 + (f % 3) * 140, 1920, 34);
      ctx.restore();
    }
  }
}

// ==========================================
// 5. MINIMALIST STEP PILL & FINALE OVERLAY
// ==========================================
function drawStepOverlay(f) {
  const sIdx = SCENE_RANGES.findIndex((s) => f >= s.start && f <= s.end);
  if (sIdx !== -1) {
    const label = SCENE_RANGES[sIdx].name;
    ctx.save();
    ctx.font = "800 14px 'Be Vietnam Pro', sans-serif";
    const tw = ctx.measureText(label).width;
    const pw = tw + 46;
    const px = 28;
    const py = 96;

    ctx.shadowColor = "rgba(11, 35, 65, 0.22)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "rgba(11, 35, 65, 0.88)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 36, 18);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.stroke();

    ctx.fillStyle = "#34D399";
    ctx.beginPath();
    ctx.arc(px + 18, py + 18, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, px + 30, py + 18.5);
    ctx.restore();
  }

  // Sleek Non-blocking Brand End Badge over Full Web in Finale (last 3s)
  if (f >= TOTAL_FRAMES - 170) {
    const p = smoothStepRange(f, TOTAL_FRAMES - 170, TOTAL_FRAMES - 125);
    ctx.save();
    ctx.globalAlpha = p;
    const bw = 720;
    const bh = 74;
    const bx = (1920 - bw) / 2;
    const by = 112 + (1 - p) * 14;

    ctx.shadowColor = "rgba(11, 35, 65, 0.24)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = "rgba(2, 132, 199, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 20);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.stroke();

    if (vibeLogoImg.complete) {
      ctx.drawImage(vibeLogoImg, bx + 22, by + 16, 42, 42);
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0B2341";
    ctx.font = "900 20px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("ULIS Vibe — Sống trọn nhịp ngoại khóa", bx + 78, by + 27);
    ctx.fillStyle = "#0284C7";
    ctx.font = "700 13px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("Nhóm 109 • Lớp FLF1007 • ĐH Ngoại ngữ – ĐHQGHN", bx + 78, by + 51);
    ctx.restore();
  }
}

// ==========================================
// 6. BOTTOM-CENTER GLASS CAPTION CAPSULE
// ==========================================
function drawGlassCaptions(f) {
  if (!WORD_EVENTS || WORD_EVENTS.length === 0) return;
  const chunkSize = 8;
  let activeChunk = null;
  let activeWordIdx = -1;

  for (let i = 0; i < WORD_EVENTS.length; i += chunkSize) {
    const grp = WORD_EVENTS.slice(i, i + chunkSize);
    if (f >= grp[0].startFrame - 6 && f <= grp[grp.length - 1].endFrame + 16) {
      activeChunk = grp;
      for (let j = 0; j < grp.length; j++) {
        if (f >= grp[j].startFrame) activeWordIdx = j;
      }
      break;
    }
  }
  if (!activeChunk) return;

  ctx.save();
  ctx.font = "600 22px 'Be Vietnam Pro', sans-serif";
  ctx.textBaseline = "middle";

  const spaceW = 8.5;
  const widths = activeChunk.map((w) => ctx.measureText(w.word).width);
  const textW = widths.reduce((a, b) => a + b, 0) + spaceW * (activeChunk.length - 1);
  const pillW = Math.min(1680, textW + 52);
  const pillH = 50;
  const pillX = (1920 - pillW) / 2;
  const pillY = 998;

  ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(11, 35, 65, 0.90)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 25);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.stroke();

  let cx = pillX + (pillW - textW) / 2;
  const cy = pillY + pillH / 2 + 1;

  activeChunk.forEach((wObj, idx) => {
    const ww = widths[idx];
    if (idx === activeWordIdx) {
      ctx.font = "800 22px 'Be Vietnam Pro', sans-serif";
      ctx.fillStyle = "#34D399";
    } else if (idx < activeWordIdx) {
      ctx.font = "600 22px 'Be Vietnam Pro', sans-serif";
      ctx.fillStyle = "#FFFFFF";
    } else {
      ctx.font = "500 22px 'Be Vietnam Pro', sans-serif";
      ctx.fillStyle = "#94A3B8";
    }
    ctx.textAlign = "left";
    ctx.fillText(wObj.word, cx, cy);
    cx += ww + spaceW;
  });

  ctx.restore();
}

// ==========================================
// 7. MASTER RENDER & PLAYER CONTROLS
// ==========================================
function renderFrame(frame) {
  const f = Math.max(0, Math.min(Math.floor(frame), TOTAL_FRAMES - 1));
  ctx.clearRect(0, 0, 1920, 1080);

  ctx.save();
  drawScreenStudioStage(f);
  drawStepOverlay(f);
  drawGlassCaptions(f);
  ctx.restore();
}

window.__ULIS_RENDER_FRAME__ = (f) => {
  currentFrame = Math.max(0, Math.min(Math.floor(f), TOTAL_FRAMES - 1));
  renderFrame(currentFrame);
  updateUI();
};

function updateUI() {
  if (scrubber) scrubber.value = currentFrame;
  const curSec = Math.floor(currentFrame / FPS);
  const totSec = Math.floor(TOTAL_FRAMES / FPS);
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  if (timecodeCurrent) timecodeCurrent.textContent = fmt(curSec);
  if (timecodeTotal) timecodeTotal.textContent = fmt(totSec);

  const sIdx = SCENE_RANGES.findIndex((s) => currentFrame >= s.start && currentFrame <= s.end);
  if (sIdx !== -1) {
    if (currentSceneTag) currentSceneTag.textContent = SCENE_RANGES[sIdx].name;
    sceneJumpBtns.forEach((btn, idx) => btn.classList.toggle("active", idx === sIdx));
  }
}

function play() {
  if (isPlaying) return;
  isPlaying = true;
  if (bigPlayBtn) bigPlayBtn.classList.add("hidden");
  if (btnPlay) btnPlay.innerHTML = SVG_PAUSE;

  startWallMs = performance.now();
  startFrameAnchor = currentFrame;
  audio.start(currentFrame);
  animationReqId = requestAnimationFrame(loop);
}

function pause() {
  if (!isPlaying) return;
  isPlaying = false;
  if (bigPlayBtn) bigPlayBtn.classList.remove("hidden");
  if (btnPlay) btnPlay.innerHTML = SVG_PLAY;
  audio.stop();
  if (animationReqId) cancelAnimationFrame(animationReqId);
}

let lastSceneIdx = -1;
function loop(timestamp = performance.now()) {
  if (!isPlaying) return;

  let nextFrame;
  if (!audio.isMuted && audio.bufSource && audio.ctx && audio.ctx.state === "running") {
    const audioPos = audio.bufOffsetSec + (audio.ctx.currentTime - audio.bufStartCtxTime);
    nextFrame = Math.floor(audioPos * FPS);
  } else {
    nextFrame = startFrameAnchor + Math.floor(((timestamp - startWallMs) / 1000) * FPS);
  }

  if (nextFrame >= TOTAL_FRAMES) {
    currentFrame = 0;
    startFrameAnchor = 0;
    startWallMs = timestamp;
    if (isEmbedded || autoPlay) {
      audio.syncToFrame(0);
    } else {
      pause();
      renderFrame(0);
      updateUI();
      return;
    }
  } else {
    currentFrame = nextFrame;
  }

  const sIdx = SCENE_RANGES.findIndex((s) => currentFrame >= s.start && currentFrame <= s.end);
  if (sIdx !== -1 && sIdx !== lastSceneIdx) {
    lastSceneIdx = sIdx;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "SCENE_CHANGE", scene: sIdx, frame: currentFrame }, "*");
    }
  }

  renderFrame(currentFrame);
  updateUI();
  animationReqId = requestAnimationFrame(loop);
}

function jumpToFrame(f) {
  currentFrame = Math.max(0, Math.min(Math.floor(f), TOTAL_FRAMES - 1));
  startFrameAnchor = currentFrame;
  startWallMs = performance.now();
  audio.syncToFrame(currentFrame);
  renderFrame(currentFrame);
  updateUI();
}

canvas.style.cursor = "pointer";
canvas.addEventListener("click", () => {
  if (isEmbedded) {
    const isMuted = audio.toggleMute();
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "AUDIO_STATE", isMuted }, "*");
    }
  } else {
    if (!isPlaying) {
      if (audio.isMuted) audio.toggleMute();
      play();
    } else {
      pause();
    }
  }
});

if (bigPlayBtn) bigPlayBtn.addEventListener("click", () => {
  if (audio.isMuted && !isEmbedded) audio.toggleMute();
  play();
});
if (btnPlay) btnPlay.addEventListener("click", () => {
  if (!isPlaying && audio.isMuted && !isEmbedded) audio.toggleMute();
  isPlaying ? pause() : play();
});
if (btnRestart) btnRestart.addEventListener("click", () => {
  pause();
  jumpToFrame(0);
  if (audio.isMuted && !isEmbedded) audio.toggleMute();
  play();
});
if (scrubber) scrubber.addEventListener("input", (e) => jumpToFrame(parseInt(e.target.value, 10)));
if (btnFullscreen) btnFullscreen.addEventListener("click", () => {
  const container = document.getElementById("video-container");
  if (!document.fullscreenElement) container.requestFullscreen().catch(() => {});
  else document.exitFullscreen();
});
if (btnAudioToggle) btnAudioToggle.addEventListener("click", () => audio.toggleMute());

sceneJumpBtns.forEach((btn, idx) => {
  btn.addEventListener("click", () => {
    const targetFrame = SCENE_RANGES[idx] ? SCENE_RANGES[idx].start : parseInt(btn.dataset.frame || "0", 10);
    jumpToFrame(targetFrame);
    if (!isPlaying) {
      if (audio.isMuted && !isEmbedded) audio.toggleMute();
      play();
    }
  });
});

window.addEventListener("keydown", (e) => {
  if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
  if (e.code === "Space") { e.preventDefault(); isPlaying ? pause() : play(); }
  else if (e.code === "ArrowLeft") { e.preventDefault(); jumpToFrame(currentFrame - 5 * FPS); }
  else if (e.code === "ArrowRight") { e.preventDefault(); jumpToFrame(currentFrame + 5 * FPS); }
  else if (e.code === "KeyM") { e.preventDefault(); audio.toggleMute(); }
  else if (e.code === "Home") { e.preventDefault(); jumpToFrame(0); }
});

renderFrame(0);
updateUI();

if (autoPlay) {
  audio.isMuted = true;
  play();
}

window.addEventListener("message", (e) => {
  if (!e.data) return;
  if (e.data.type === "JUMP_FRAME") {
    jumpToFrame(e.data.frame);
    if (!isPlaying) play();
  } else if (e.data.type === "TOGGLE_AUDIO") {
    const isMuted = audio.toggleMute();
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "AUDIO_STATE", isMuted }, "*");
    }
  }
});
