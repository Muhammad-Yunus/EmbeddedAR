import { BoardDefinition, BoardId } from '../data/boardTypes';
import { DEFAULT_BOARD_ID, getBoardById } from '../data/boardsRegistry';

export interface NucleoDetectionResult {
  detected: boolean;
  confidence: number;
  /** Center X in container-normalized viewport space [0..1] */
  centerX: number;
  /** Center Y in container-normalized viewport space [0..1] */
  centerY: number;
  /** Apparent board length axis as fraction of container height */
  lengthFracH: number;
  /** Apparent board width axis as fraction of container height (accounts for 3D pitch tilt) */
  widthFracH: number;
  /** Rotation of the board's +Z axis in screen plane (radians) */
  angleRad: number;
}

const PROC_W = 224;

let offscreenCanvas: HTMLCanvasElement | null = null;
let offscreenCtx: CanvasRenderingContext2D | null = null;

function getProcContext(procH: number): CanvasRenderingContext2D | null {
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = PROC_W;
    offscreenCanvas.height = procH;
    offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
  } else if (offscreenCanvas.height !== procH) {
    offscreenCanvas.height = procH;
  }
  return offscreenCtx;
}

interface BlobComp {
  c: number;
  mx: number;
  my: number;
  len: number;
  wid: number;
  ux: number;
  uy: number;
}

interface Pose {
  cx: number;
  cy: number;
  L: number;
  W: number;
  ang: number;
}

interface TrackerState {
  boardId: BoardId;
  locked: boolean;
  pose: Pose | null;
  confidence: number;
  missCount: number;
  searchStreak: number;
  lastCand: Pose | null;
  prevLum: Uint8Array | null;
  prevW: number;
  prevH: number;
}

const tracker: TrackerState = {
  boardId: DEFAULT_BOARD_ID,
  locked: false,
  pose: null,
  confidence: 0,
  missCount: 0,
  searchStreak: 0,
  lastCand: null,
  prevLum: null,
  prevW: 0,
  prevH: 0,
};

export function resetNucleoTracker(): void {
  tracker.locked = false;
  tracker.pose = null;
  tracker.confidence = 0;
  tracker.missCount = 0;
  tracker.searchStreak = 0;
  tracker.lastCand = null;
  tracker.prevLum = null;
  tracker.prevW = 0;
  tracker.prevH = 0;
}

function shortestAngleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function extractComponents(mask: Uint8Array, procH: number, minPixels: number): BlobComp[] {
  const n = PROC_W * procH;
  const visited = new Uint8Array(n);
  const stack = new Int32Array(n);
  const comps: BlobComp[] = [];

  for (let start = 0; start < n; start++) {
    if (mask[start] !== 1 || visited[start] === 1) continue;
    let sp = 0;
    stack[sp++] = start;
    visited[start] = 1;
    let c = 0;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;

    while (sp > 0) {
      const idx = stack[--sp];
      const x = idx % PROC_W;
      const y = (idx - x) / PROC_W;
      c++;
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
      if (x > 0 && mask[idx - 1] && !visited[idx - 1]) {
        visited[idx - 1] = 1;
        stack[sp++] = idx - 1;
      }
      if (x < PROC_W - 1 && mask[idx + 1] && !visited[idx + 1]) {
        visited[idx + 1] = 1;
        stack[sp++] = idx + 1;
      }
      if (y > 0 && mask[idx - PROC_W] && !visited[idx - PROC_W]) {
        visited[idx - PROC_W] = 1;
        stack[sp++] = idx - PROC_W;
      }
      if (y < procH - 1 && mask[idx + PROC_W] && !visited[idx + PROC_W]) {
        visited[idx + PROC_W] = 1;
        stack[sp++] = idx + PROC_W;
      }
    }
    if (c < minPixels) continue;
    const mx = sx / c;
    const my = sy / c;
    const mu20 = sxx / c - mx * mx;
    const mu02 = syy / c - my * my;
    const mu11 = sxy / c - mx * my;
    const tr = mu20 + mu02;
    const df = mu20 - mu02;
    const dc = Math.sqrt(df * df + 4 * mu11 * mu11);
    const len = Math.sqrt(12 * (tr + dc) * 0.5);
    const wid = Math.sqrt(12 * Math.max(0.2, (tr - dc) * 0.5));
    const ang = 0.5 * Math.atan2(2 * mu11, df);
    comps.push({ c, mx, my, len, wid, ux: Math.cos(ang), uy: Math.sin(ang) });
  }
  return comps;
}

/**
 * Multi-board two-stage AR board detector with temporal stillness freeze.
 * Supports: STM32 Nucleo-144 H753ZI, ESP32-S3-DevKitC-1, Raspberry Pi Pico, and Arduino Uno R3.
 */
export function detectBoardInVideoFrame(
  board: BoardDefinition,
  video: HTMLVideoElement,
  containerWidth: number,
  containerHeight: number
): NucleoDetectionResult {
  if (tracker.boardId !== board.id) {
    resetNucleoTracker();
    tracker.boardId = board.id;
  }

  const nominalAspect = board.lengthMm / board.widthMm;
  const empty: NucleoDetectionResult = {
    detected: false,
    confidence: 0,
    centerX: 0.5,
    centerY: 0.5,
    lengthFracH: 0.62,
    widthFracH: 0.62 / nominalAspect,
    angleRad: 0,
  };

  if (
    video.readyState < 2 ||
    video.videoWidth === 0 ||
    video.videoHeight === 0 ||
    containerWidth <= 0 ||
    containerHeight <= 0
  ) {
    return empty;
  }

  const PROC_H = Math.max(
    84,
    Math.min(240, Math.round((PROC_W * video.videoHeight) / video.videoWidth))
  );
  const ctx = getProcContext(PROC_H);
  if (!ctx) return empty;

  ctx.drawImage(video, 0, 0, PROC_W, PROC_H);
  const { data } = ctx.getImageData(0, 0, PROC_W, PROC_H);

  const n = PROC_W * PROC_H;
  const lum = new Uint8Array(n);
  const sat = new Uint8Array(n);
  const bmR = new Int16Array(n);
  const gmR = new Int16Array(n);
  const gmB = new Int16Array(n);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    lum[i] = (r * 77 + g * 150 + b * 29) >> 8;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    sat[i] = maxC - minC;
    bmR[i] = b - r;
    gmR[i] = g - r;
    gmB[i] = g - b;
  }

  const samp = (arr: Uint8Array | Int16Array, x: number, y: number): number => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= PROC_W || iy < 0 || iy >= PROC_H) return -999;
    return arr[iy * PROC_W + ix];
  };

  const scoreNucleoPose = (p: Pose): number => {
    const aspect = p.L / p.W;
    if (aspect < 1.2 || aspect > 2.45) return 0;
    const dx = Math.sin(p.ang);
    const dy = Math.cos(p.ang);
    const rx = Math.cos(p.ang);
    const ry = -Math.sin(p.ang);

    const sL = (u: number, v: number) =>
      samp(lum, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);
    const sS = (u: number, v: number) =>
      samp(sat, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);
    const sB = (u: number, v: number) =>
      samp(bmR, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);

    const coreWhitePts: [number, number][] = [
      [-0.21, -0.09],
      [-0.21, -0.03],
      [-0.21, 0.03],
      [0.21, -0.09],
      [0.21, -0.03],
      [0.21, 0.03],
      [-0.1, -0.2],
      [0.0, -0.19],
      [0.1, -0.2],
      [-0.12, 0.13],
      [0.0, 0.13],
      [0.12, 0.13],
      [-0.16, 0.23],
      [0.16, 0.23],
    ];
    const wl: number[] = [];
    let satSum = 0;
    for (const [u, v] of coreWhitePts) {
      const l = sL(u, v);
      const s = sS(u, v);
      if (l >= 0) {
        wl.push(l);
        satSum += s;
      }
    }
    if (wl.length < 11) return 0;

    const sortedW = [...wl].sort((a, b) => a - b);
    const medW = sortedW[Math.floor(sortedW.length * 0.5)];
    const avgSat = satSum / wl.length;
    if (medW < 95 || avgSat > 32) return 0;

    let wClean = 0;
    for (const l of wl) {
      if (l >= medW * 0.76) wClean++;
    }
    if (wClean < wl.length * 0.8) return 0;

    const checkRail = (uBase: number) => {
      const vals: number[] = [];
      let hits = 0;
      for (const v of [-0.18, -0.09, 0.0, 0.09, 0.18, 0.26]) {
        let vMin = 999;
        for (const du of [-0.015, 0, 0.015]) {
          const val = sL(uBase + du, v);
          if (val >= 0 && val < vMin) vMin = val;
        }
        if (vMin < 999) {
          vals.push(vMin);
          if (medW - vMin > 34) hits++;
        }
      }
      if (vals.length < 5) return { hits: 0, drop: 0 };
      vals.sort((a, b) => a - b);
      if (vals[Math.floor(vals.length * 0.7)] >= medW - 22) return { hits: 0, drop: 0 };
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      return { hits, drop: Math.max(0, medW - mean) };
    };

    const leftR = checkRail(-0.33);
    const rightR = checkRail(0.33);
    if (leftR.hits < 4 || rightR.hits < 4) return 0;

    const uVals: number[] = [];
    let uHits = 0;
    for (const u of [-0.06, 0, 0.06]) {
      for (const v of [-0.08, -0.04, 0.0]) {
        const lu = sL(u, v);
        if (lu >= 0) {
          uVals.push(lu);
          if (medW - lu > 32) uHits++;
        }
      }
    }
    if (uVals.length < 7 || uHits < 6) return 0;
    uVals.sort((a, b) => a - b);
    if (uVals[Math.floor(uVals.length * 0.75)] > medW - 28) return 0;

    let endPcb = 0;
    let endDark = 0;
    const endPts: [number, number][] = [
      [-0.22, -0.38],
      [0.18, -0.38],
      [-0.2, 0.38],
      [0.2, 0.38],
    ];
    for (const [u, v] of endPts) {
      const le = sL(u, v);
      if (le >= 0) {
        if (le > 65) endPcb++;
        else endDark++;
      }
    }
    if (endDark >= 2) return 0;

    let ob = 0;
    const lBelow = sL(0, 0.14);
    const lTopU14 = sL(0, -0.08);
    if (lBelow >= 0 && lTopU14 >= 0 && lBelow > lTopU14 + 25) ob += 0.14;
    const lU7 = sL(-0.09, -0.35);
    const lJp2 = sL(0.31, -0.38);
    if (lU7 >= 0 && medW - lU7 > 28) ob += 0.1;
    if (lJp2 >= 0 && medW - lJp2 > 28) ob += 0.07;
    const lU17 = sL(0.06, 0.33);
    const lOpenBot = sL(-0.18, 0.4);
    if (lU17 >= 0 && medW - lU17 > 22) ob += 0.05;
    if (lOpenBot >= 0 && lOpenBot > medW * 0.74) ob += 0.05;
    if (sB(-0.39, 0.45) > 8) ob += 0.04;

    const zioScore = (Math.min(1, leftR.hits / 5) * 0.5 + Math.min(1, rightR.hits / 5) * 0.5) * 0.3;
    const mcuScore = (uHits / uVals.length) * 0.22;
    const whiteScore = (wClean / wl.length) * 0.18;
    const satScore = Math.min(1, (34 - avgSat) / 24) * 0.1;
    const contrast = Math.min(1, ((leftR.drop + rightR.drop) * 0.5) / 80) * 0.1;
    return zioScore + mcuScore + whiteScore + satScore + contrast + ob + endPcb * 0.02;
  };

  const scoreGenericPose = (p: Pose): number => {
    const aspect = p.L / p.W;
    const dx = Math.sin(p.ang);
    const dy = Math.cos(p.ang);
    const rx = Math.cos(p.ang);
    const ry = -Math.sin(p.ang);

    const sL = (u: number, v: number) =>
      samp(lum, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);
    const sS = (u: number, v: number) =>
      samp(sat, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);
    const sBmR = (u: number, v: number) =>
      samp(bmR, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);
    const sGmR = (u: number, v: number) =>
      samp(gmR, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);
    const sGmB = (u: number, v: number) =>
      samp(gmB, p.cx + u * p.W * rx + v * p.L * dx, p.cy + u * p.W * ry + v * p.L * dy);

    const aspectDiff = Math.abs(aspect - nominalAspect) / nominalAspect;
    if (aspectDiff > 0.45) return 0;
    const aspectScore = Math.max(0, 1 - aspectDiff * 1.6) * 0.18;

    if (board.id === 'esp32-s3-devkitc-1') {
      if (aspect < 1.65 || aspect > 3.6) return 0;
      const bodyPts: [number, number][] = [
        [-0.25, 0.05],
        [0, 0.08],
        [0.25, 0.05],
        [-0.25, 0.22],
        [0, 0.22],
        [0.25, 0.22],
        [-0.22, 0.34],
        [0.22, 0.34],
        [-0.36, -0.05],
        [0.36, -0.05],
      ];
      let darkHits = 0;
      let darkCount = 0;
      let pcbLumSum = 0;
      for (const [u, v] of bodyPts) {
        const l = sL(u, v);
        const s = sS(u, v);
        if (l >= 0) {
          darkCount++;
          pcbLumSum += l;
          if (l < 98 && s < 48) darkHits++;
        }
      }
      if (darkCount < 7 || darkHits < 6) return 0;
      const meanPcbLum = pcbLumSum / darkCount;

      // Silver aluminum RF shield near -Z (v = -0.25)
      let shieldHits = 0;
      let shieldTotal = 0;
      for (const u of [-0.15, 0, 0.15]) {
        for (const v of [-0.34, -0.25, -0.17]) {
          const l = sL(u, v);
          const s = sS(u, v);
          if (l >= 0) {
            shieldTotal++;
            if (l > meanPcbLum + 24 && s < 38) shieldHits++;
          }
        }
      }
      if (shieldTotal < 6 || shieldHits < 4) return 0;

      // Orientation bonus: shield at -Z, dark PCB + USB-C rims at +Z
      let ob = 0;
      const shieldCenter = sL(0, -0.25);
      const lowerCenter = sL(0, 0.22);
      if (shieldCenter >= 0 && lowerCenter >= 0 && shieldCenter > lowerCenter + 22) ob += 0.16;
      const outLeft = sL(-0.68, 0);
      const outRight = sL(0.68, 0);
      if (outLeft >= 0 && Math.abs(outLeft - meanPcbLum) > 20) ob += 0.05;
      if (outRight >= 0 && Math.abs(outRight - meanPcbLum) > 20) ob += 0.05;

      return (
        aspectScore +
        (darkHits / darkCount) * 0.36 +
        (shieldHits / shieldTotal) * 0.34 +
        ob
      );
    }

    if (board.id === 'rpi-pico') {
      if (aspect < 1.55 || aspect > 3.35) return 0;
      const bodyPts: [number, number][] = [
        [-0.24, -0.25],
        [0.24, -0.25],
        [-0.24, 0.0],
        [0.24, 0.0],
        [-0.24, 0.22],
        [0.24, 0.22],
        [0.0, 0.25],
        [0.0, 0.38],
        [-0.2, 0.38],
        [0.2, 0.38],
      ];
      let greenHits = 0;
      let total = 0;
      for (const [u, v] of bodyPts) {
        const gmr = sGmR(u, v);
        const gmb = sGmB(u, v);
        const l = sL(u, v);
        if (l >= 0) {
          total++;
          if (gmr > 10 && gmb > 8 && l > 30) greenHits++;
        }
      }
      if (total < 7 || greenHits < 6) return 0;

      // Micro-USB silver connector at -Z (v = -0.43), RP2040 dark square near center
      let ob = 0;
      const usbL = sL(0, -0.42);
      const usbS = sS(0, -0.42);
      const swdGmr = sGmR(0, 0.4);
      if (usbL > 95 && usbS < 36) ob += 0.16;
      if (swdGmr > 8) ob += 0.06;
      const rpL = sL(0, -0.01);
      const bodyL = sL(0, 0.25);
      if (rpL >= 0 && bodyL >= 0 && bodyL - rpL > 16) ob += 0.08;

      // Outer border shouldn't all be identical green
      let bgDiff = 0;
      for (const [u, v] of [
        [-0.7, 0],
        [0.7, 0],
      ] as [number, number][]) {
        const gmr = sGmR(u, v);
        if (gmr !== -999 && gmr < 6) bgDiff++;
      }

      return aspectScore + (greenHits / total) * 0.52 + ob + bgDiff * 0.04;
    }

    // arduino-uno-r3
    if (aspect < 0.95 || aspect > 1.85) return 0;
    const tealPts: [number, number][] = [
      [-0.25, -0.2],
      [0.25, -0.2],
      [-0.2, 0.0],
      [-0.1, 0.2],
      [0.22, 0.22],
      [-0.25, 0.35],
      [0.25, 0.35],
      [0.0, -0.35],
    ];
    let tealHits = 0;
    let total = 0;
    for (const [u, v] of tealPts) {
      const bmr = sBmR(u, v);
      const gmr = sGmR(u, v);
      const l = sL(u, v);
      if (l >= 0) {
        total++;
        if (bmr > 10 && gmr > 4 && l > 30) tealHits++;
      }
    }
    if (total < 6 || tealHits < 5) return 0;

    let ob = 0;
    // Metallic USB-B at (-0.22, -0.40) and dark barrel jack at (+0.27, -0.40)
    const usbbL = sL(-0.22, -0.4);
    const usbbS = sS(-0.22, -0.4);
    const barrelL = sL(0.27, -0.4);
    const botL = sL(0.0, 0.4);
    if (usbbL > 95 && usbbS < 36) ob += 0.14;
    if (barrelL >= 0 && barrelL < 72) ob += 0.08;
    if (botL >= 0 && sBmR(0, 0.38) > 8) ob += 0.06;

    // Dark DIP-28 ATmega328P at (+0.08, +0.09)
    const mcuL = sL(0.08, 0.09);
    const leftPcbL = sL(-0.22, 0.09);
    if (mcuL >= 0 && leftPcbL >= 0 && leftPcbL - mcuL > 15) ob += 0.08;

    return aspectScore + (tealHits / total) * 0.5 + ob;
  };

  const activeScorePose = board.id === 'stm32-nucleo-h753zi' ? scoreNucleoPose : scoreGenericPose;
  const lockMinScore = board.id === 'stm32-nucleo-h753zi' ? 0.72 : 0.58;
  const acqMinScore = board.id === 'stm32-nucleo-h753zi' ? 0.85 : 0.68;
  const confDiv = board.id === 'stm32-nucleo-h753zi' ? 1.32 : 1.06;

  const refinePose = (
    start: Pose,
    startScore: number,
    steps: number[]
  ): { pose: Pose; score: number } => {
    let bestPose: Pose = { ...start };
    let bestScore = startScore;
    for (const step of steps) {
      let improved = true;
      let iter = 0;
      while (improved && iter++ < 10) {
        improved = false;
        const trials: Pose[] = [
          { ...bestPose, cx: bestPose.cx + step },
          { ...bestPose, cx: bestPose.cx - step },
          { ...bestPose, cy: bestPose.cy + step },
          { ...bestPose, cy: bestPose.cy - step },
          { ...bestPose, L: bestPose.L * (1 + step * 0.02), W: bestPose.W * (1 + step * 0.02) },
          { ...bestPose, L: bestPose.L * (1 - step * 0.02), W: bestPose.W * (1 - step * 0.02) },
          { ...bestPose, L: bestPose.L * (1 + step * 0.02) },
          { ...bestPose, L: bestPose.L * (1 - step * 0.02) },
          { ...bestPose, W: bestPose.W * (1 + step * 0.02) },
          { ...bestPose, W: bestPose.W * (1 - step * 0.02) },
          { ...bestPose, ang: bestPose.ang + step * 0.02 },
          { ...bestPose, ang: bestPose.ang - step * 0.02 },
        ];
        for (const t of trials) {
          if (t.L < PROC_H * 0.2 || t.L > PROC_H * 1.25) continue;
          const s = activeScorePose(t);
          if (s > bestScore) {
            bestScore = s;
            bestPose = t;
            improved = true;
          }
        }
      }
    }
    return { pose: bestPose, score: bestScore };
  };

  const formatResult = (pose: Pose, confidence: number): NucleoDetectionResult => {
    const coverScale = Math.max(
      containerWidth / video.videoWidth,
      containerHeight / video.videoHeight
    );
    const dispW = video.videoWidth * coverScale;
    const dispH = video.videoHeight * coverScale;
    const cropOffsetX = (dispW - containerWidth) * 0.5;
    const cropOffsetY = (dispH - containerHeight) * 0.5;

    const vxNorm = pose.cx / PROC_W;
    const vyNorm = pose.cy / PROC_H;
    const screenX = (vxNorm * dispW - cropOffsetX) / containerWidth;
    const screenY = (vyNorm * dispH - cropOffsetY) / containerHeight;
    const lengthFracH = ((pose.L / PROC_H) * dispH) / containerHeight;
    const widthFracH = ((pose.W / PROC_H) * dispH) / containerHeight;

    return {
      detected: true,
      confidence: Number(Math.min(0.99, Math.max(0.6, confidence)).toFixed(2)),
      centerX: Math.min(0.94, Math.max(0.06, screenX)),
      centerY: Math.min(0.94, Math.max(0.06, screenY)),
      lengthFracH: Math.min(1.2, Math.max(0.18, lengthFracH)),
      widthFracH: Math.min(0.9, Math.max(0.1, widthFracH)),
      angleRad: pose.ang,
    };
  };

  // --- STAGE 2: TEMPORAL LOCKED TRACKING (eliminates random jumping when device is still) ---
  if (
    tracker.locked &&
    tracker.pose &&
    tracker.prevLum &&
    tracker.prevW === PROC_W &&
    tracker.prevH === PROC_H
  ) {
    const lp = tracker.pose;
    let diffSum = 0;
    let diffCount = 0;
    const dx = Math.sin(lp.ang);
    const dy = Math.cos(lp.ang);
    const rx = Math.cos(lp.ang);
    const ry = -Math.sin(lp.ang);
    for (let v = -0.35; v <= 0.35; v += 0.14) {
      for (let u = -0.35; u <= 0.35; u += 0.14) {
        const ix = Math.round(lp.cx + u * lp.W * rx + v * lp.L * dx);
        const iy = Math.round(lp.cy + u * lp.W * ry + v * lp.L * dy);
        if (ix >= 0 && ix < PROC_W && iy >= 0 && iy < PROC_H) {
          const idx = iy * PROC_W + ix;
          diffSum += Math.abs(lum[idx] - tracker.prevLum[idx]);
          diffCount++;
        }
      }
    }
    const roiMad = diffCount > 0 ? diffSum / diffCount : 99;
    tracker.prevLum.set(lum);

    if (roiMad < 3.6) {
      return formatResult(lp, tracker.confidence);
    }

    const baseScore = activeScorePose(lp);
    let seedPose = lp;
    let seedScore = baseScore;
    for (const dxOff of [-5, 0, 5]) {
      for (const dyOff of [-5, 0, 5]) {
        for (const dAng of [-0.1, 0, 0.1]) {
          const trial: Pose = {
            ...lp,
            cx: lp.cx + dxOff,
            cy: lp.cy + dyOff,
            ang: lp.ang + dAng,
          };
          const s = activeScorePose(trial);
          if (s > seedScore) {
            seedScore = s;
            seedPose = trial;
          }
        }
      }
    }

    if (seedScore >= lockMinScore) {
      const ref = refinePose(seedPose, seedScore, [3, 1.5]);
      tracker.missCount = 0;
      tracker.confidence = ref.score / confDiv;

      const dCx = Math.abs(ref.pose.cx - lp.cx);
      const dCy = Math.abs(ref.pose.cy - lp.cy);
      const dL = Math.abs(ref.pose.L - lp.L);
      const dW = Math.abs(ref.pose.W - lp.W);
      const dAng = Math.abs(shortestAngleDiff(ref.pose.ang, lp.ang));
      if (dCx > 1.8 || dCy > 1.8 || dL > 2.5 || dW > 2.0 || dAng > 0.035) {
        tracker.pose = ref.pose;
      }
      return formatResult(tracker.pose, tracker.confidence);
    }

    tracker.missCount++;
    if (tracker.missCount < 6) {
      return formatResult(lp, tracker.confidence * 0.9);
    }

    tracker.locked = false;
    tracker.pose = null;
    tracker.missCount = 0;
    tracker.searchStreak = 0;
    tracker.lastCand = null;
    return empty;
  }

  // --- STAGE 1: GLOBAL STRUCTURAL ACQUISITION ---
  if (!tracker.prevLum || tracker.prevW !== PROC_W || tracker.prevH !== PROC_H) {
    tracker.prevLum = new Uint8Array(lum);
    tracker.prevW = PROC_W;
    tracker.prevH = PROC_H;
  } else {
    tracker.prevLum.set(lum);
  }

  const cands: Pose[] = [];

  if (board.id === 'stm32-nucleo-h753zi') {
    const iw = PROC_W + 1;
    const intLum = new Int32Array(iw * (PROC_H + 1));
    for (let y = 0; y < PROC_H; y++) {
      let rowSum = 0;
      const rowOff = y * PROC_W;
      const intRow = (y + 1) * iw;
      const prevRow = y * iw;
      for (let x = 0; x < PROC_W; x++) {
        rowSum += lum[rowOff + x];
        intLum[intRow + x + 1] = intLum[prevRow + x + 1] + rowSum;
      }
    }

    const boxMean = (cx: number, cy: number, rad: number): number => {
      const x0 = cx - rad < 0 ? 0 : cx - rad;
      const x1 = cx + rad >= PROC_W ? PROC_W - 1 : cx + rad;
      const y0 = cy - rad < 0 ? 0 : cy - rad;
      const y1 = cy + rad >= PROC_H ? PROC_H - 1 : cy + rad;
      const sum =
        intLum[(y1 + 1) * iw + (x1 + 1)] -
        intLum[y0 * iw + (x1 + 1)] -
        intLum[(y1 + 1) * iw + x0] +
        intLum[y0 * iw + x0];
      return sum / ((x1 - x0 + 1) * (y1 - y0 + 1));
    };

    const darkMask = new Uint8Array(n);
    for (let y = 1; y < PROC_H - 1; y++) {
      const row = y * PROC_W;
      for (let x = 1; x < PROC_W - 1; x++) {
        const idx = row + x;
        const lm = boxMean(x, y, 11);
        if (lum[idx] < lm - 18 && lum[idx] < 125 && sat[idx] < 68) {
          darkMask[idx] = 1;
        }
      }
    }

    const comps = extractComponents(darkMask, PROC_H, 14);
    const bars = comps.filter(
      (b) => b.len >= PROC_H * 0.11 && b.len / b.wid >= 1.8 && b.wid < PROC_W * 0.14
    );
    const squares = comps.filter(
      (b) =>
        b.len >= PROC_H * 0.06 &&
        b.len <= PROC_H * 0.24 &&
        b.len / b.wid < 1.85 &&
        b.c / (b.len * b.wid) > 0.45
    );

    for (let i = 0; i < bars.length; i++) {
      for (let j = i + 1; j < bars.length; j++) {
        const a = bars[i];
        const b = bars[j];
        if (Math.abs(a.ux * b.ux + a.uy * b.uy) < 0.85) continue;
        const dcx = b.mx - a.mx;
        const dcy = b.my - a.my;
        const sep = Math.abs(-dcx * a.uy + dcy * a.ux);
        if (
          sep < PROC_H * 0.07 ||
          sep > PROC_H * 0.55 ||
          Math.abs(dcx * a.ux + dcy * a.uy) > sep * 1.5
        ) {
          continue;
        }
        const cx = (a.mx + b.mx) * 0.5;
        const cy = (a.my + b.my) * 0.5;
        const W = sep / 0.666;
        const ang = Math.atan2(a.ux, a.uy);
        for (const aspect of [1.35, 1.62, 1.9, 2.2]) {
          const L = W * aspect;
          if (L < PROC_H * 0.24 || L > PROC_H * 1.25) continue;
          cands.push({ cx, cy, L, W, ang }, { cx, cy, L, W, ang: ang + Math.PI });
        }
      }
    }

    for (const sq of squares) {
      for (const bar of bars) {
        const dcx = bar.mx - sq.mx;
        const dcy = bar.my - sq.my;
        const dist = Math.hypot(dcx, dcy);
        if (dist < sq.len * 1.0 || dist > sq.len * 4.8) continue;
        const perp = Math.abs(-dcx * bar.uy + dcy * bar.ux);
        if (perp < sq.len * 0.9 || perp > sq.len * 3.5) continue;
        const ang = Math.atan2(bar.ux, bar.uy);
        for (const wMult of [0.85, 1.0, 1.15]) {
          const W = (perp / 0.333) * wMult;
          for (const aspect of [1.35, 1.65, 1.92, 2.2]) {
            const L = W * aspect;
            if (L < PROC_H * 0.24 || L > PROC_H * 1.25) continue;
            for (const ca of [ang, ang + Math.PI]) {
              const dx = Math.sin(ca);
              const dy = Math.cos(ca);
              cands.push({
                cx: sq.mx + 0.045 * L * dx,
                cy: sq.my + 0.045 * L * dy,
                L,
                W,
                ang: ca,
              });
            }
          }
        }
      }
    }
  } else {
    // Color/finish PCB silhouette extraction for ESP32-S3, RPi Pico, and Arduino Uno R3
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (board.id === 'esp32-s3-devkitc-1') {
        if (lum[i] < 95 && sat[i] < 45) mask[i] = 1;
      } else if (board.id === 'rpi-pico') {
        if (gmR[i] > 12 && gmB[i] > 10 && lum[i] > 32) mask[i] = 1;
      } else if (board.id === 'arduino-uno-r3') {
        if (bmR[i] > 12 && gmR[i] > 6 && lum[i] > 32) mask[i] = 1;
      }
    }

    const minPixels =
      board.id === 'arduino-uno-r3'
        ? Math.round(n * 0.022)
        : Math.round(n * 0.012);
    const comps = extractComponents(mask, PROC_H, minPixels);

    for (const comp of comps) {
      const ratio = comp.len / comp.wid;
      const minR = board.id === 'arduino-uno-r3' ? 1.02 : 1.6;
      const maxR = board.id === 'arduino-uno-r3' ? 1.78 : 3.5;
      if (ratio < minR || ratio > maxR) continue;
      if (comp.len < PROC_H * 0.22 || comp.len > PROC_H * 1.15) continue;

      const ang = Math.atan2(comp.ux, comp.uy);
      for (const lMult of [0.95, 1.06, 1.18]) {
        const L = comp.len * lMult;
        const W = Math.max(comp.wid * 1.02, L / nominalAspect);
        cands.push(
          { cx: comp.mx, cy: comp.my, L, W, ang },
          { cx: comp.mx, cy: comp.my, L, W, ang: ang + Math.PI }
        );
      }
    }
  }

  let bestScore = 0;
  let bestPose: Pose | null = null;
  for (const c of cands) {
    const s = activeScorePose(c);
    if (s > bestScore) {
      bestScore = s;
      bestPose = c;
    }
  }

  if (!bestPose || bestScore < acqMinScore) {
    tracker.searchStreak = 0;
    tracker.lastCand = null;
    return empty;
  }

  const ref = refinePose(bestPose, bestScore, [3, 1.5]);

  if (
    tracker.lastCand &&
    Math.abs(ref.pose.cx - tracker.lastCand.cx) < PROC_W * 0.05 &&
    Math.abs(ref.pose.cy - tracker.lastCand.cy) < PROC_H * 0.05 &&
    Math.abs(shortestAngleDiff(ref.pose.ang, tracker.lastCand.ang)) < 0.28
  ) {
    tracker.searchStreak++;
  } else {
    tracker.searchStreak = 1;
  }
  tracker.lastCand = ref.pose;

  if (tracker.searchStreak >= 3) {
    tracker.locked = true;
    tracker.pose = ref.pose;
    tracker.confidence = ref.score / confDiv;
    tracker.missCount = 0;
    return formatResult(ref.pose, tracker.confidence);
  }

  return empty;
}

export function detectNucleoInVideoFrame(
  video: HTMLVideoElement,
  containerWidth: number,
  containerHeight: number
): NucleoDetectionResult {
  return detectBoardInVideoFrame(getBoardById(DEFAULT_BOARD_ID), video, containerWidth, containerHeight);
}
