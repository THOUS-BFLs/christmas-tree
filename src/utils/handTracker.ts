import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { GestureState, GestureType } from '../types';

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16],// Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17],                              // Palm base
];

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getBaseHref(): string {
  const uri = document.baseURI;
  if (uri.endsWith('/')) return uri;
  const lastSegment = uri.split('/').pop() || '';
  return lastSegment.includes('.') ? uri : `${uri}/`;
}

function getLocalWasmDir(): string {
  return new URL('wasm', getBaseHref()).href;
}

function getLocalModelUrl(): string {
  return new URL('models/hand_landmarker.task', getBaseHref()).href;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function fetchModelWithProgress(
  url: string,
  timeoutMs: number,
  onProgress?: (msg: string) => void
): Promise<Uint8Array> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`未找到手势模型 (HTTP ${res.status})：${url}`);
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      throw new Error(`模型地址返回了网页而非文件：${url}`);
    }

    const total = Number(res.headers.get('content-length')) || 0;
    if (!res.body || total <= 0) {
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 100_000) {
        throw new Error('手势模型文件不完整，请重新上传 hand_landmarker.task');
      }
      return new Uint8Array(buf);
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        const pct = Math.min(99, Math.round((loaded / total) * 100));
        const loadedMb = (loaded / 1048576).toFixed(1);
        const totalMb = (total / 1048576).toFixed(1);
        onProgress?.(`正在下载手势模型 ${pct}% (${loadedMb}/${totalMb} MB)…`);
      }
    }

    const out = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    if (out.byteLength < 100_000) {
      throw new Error('手势模型文件不完整，请重新上传 hand_landmarker.task');
    }
    return out;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('手势模型下载超时，网络较慢时请点击重试');
    }
    throw err instanceof Error ? err : new Error('加载本地手势模型失败');
  } finally {
    window.clearTimeout(timer);
  }
}

export class HandGestureController {
  private landmarker: HandLandmarker | null = null;
  private cachedVision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
  private cachedModelBuffer: Uint8Array | null = null;
  private lastVideoTime = -1;
  private smoothHandX = 0;
  private smoothHandY = 0;
  private lastGesture: GestureType = 'none';
  private pinchActive = false;
  private stableCandidate: GestureType = 'none';
  private stableFrames = 0;

  public async initialize(onProgress?: (msg: string) => void): Promise<void> {
    if (this.landmarker) return;

    // 1. Resolve local wasm URL against document.baseURI (works on both root and subpath hosts)
    if (!this.cachedVision) {
      onProgress?.('正在准备本地识别引擎…');
      this.cachedVision = await withTimeout(
        FilesetResolver.forVisionTasks(getLocalWasmDir()),
        15000,
        '本地识别引擎路径初始化超时'
      );
    }

    // 2. Fetch local hand_landmarker.task once against document.baseURI with live progress
    if (!this.cachedModelBuffer) {
      onProgress?.('正在下载手势模型 (约 7.5 MB)…');
      this.cachedModelBuffer = await fetchModelWithProgress(getLocalModelUrl(), 60000, onProgress);
    }

    // 3. Create HandLandmarker (first call also loads ~14 MB vision_wasm_internal.wasm)
    onProgress?.('正在加载识别引擎 (首次约 14 MB，请稍候)…');
    let lastError: unknown = null;
    try {
      this.landmarker = await withTimeout(
        HandLandmarker.createFromOptions(this.cachedVision, {
          baseOptions: {
            modelAssetBuffer: this.cachedModelBuffer.slice(),
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        }),
        45000,
        '识别引擎加载超时（GPU）'
      );
      return;
    } catch (err) {
      lastError = err;
    }

    // Fallback to CPU delegate reusing the already-downloaded model buffer
    onProgress?.('切换至兼容模式启动…');
    try {
      this.landmarker = await withTimeout(
        HandLandmarker.createFromOptions(this.cachedVision, {
          baseOptions: {
            modelAssetBuffer: this.cachedModelBuffer.slice(),
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        }),
        45000,
        '识别引擎加载超时，网络较慢时请稍后重试'
      );
    } catch (cpuErr) {
      const detail =
        cpuErr instanceof Error && cpuErr.message
          ? cpuErr.message
          : lastError instanceof Error && lastError.message
          ? lastError.message
          : '未知错误';
      throw new Error(`手势模型启动失败：${detail}`);
    }
  }

  private classifyGesture(lm: NormalizedLandmark[]): GestureType {
    const wrist = lm[0];
    const indexMcp = lm[5];
    const pinkyMcp = lm[17];
    const palmSize = Math.max(0.08, dist2D(wrist, lm[9]), dist2D(indexMcp, pinkyMcp) * 1.1);

    // Thumb tip to index tip distance normalized by palm scale
    const pinchDist = dist2D(lm[4], lm[8]) / palmSize;

    // Tilt-invariant per-finger extension & curl checks using MCP, PIP, and TIP relative to wrist
    const fingerTips = [8, 12, 16, 20];
    const fingerPips = [6, 10, 14, 18];
    const fingerMcps = [5, 9, 13, 17];
    const isExt: boolean[] = [false, false, false, false];
    let extendedCount = 0;
    let curledCount = 0;

    for (let i = 0; i < 4; i++) {
      const tipToWrist = dist2D(lm[fingerTips[i]], wrist);
      const pipToWrist = dist2D(lm[fingerPips[i]], wrist);
      const mcpToWrist = dist2D(lm[fingerMcps[i]], wrist);
      const tipToMcp = dist2D(lm[fingerTips[i]], lm[fingerMcps[i]]);
      const pipToMcp = Math.max(0.01, dist2D(lm[fingerPips[i]], lm[fingerMcps[i]]));

      if (tipToWrist > pipToWrist * 1.07 && tipToWrist > mcpToWrist * 1.2 && tipToMcp > pipToMcp * 1.18) {
        isExt[i] = true;
        extendedCount++;
      } else if (tipToWrist < pipToWrist * 1.06 || tipToMcp < pipToMcp * 1.08) {
        curledCount++;
      }
    }

    const [indexExt, middleExt, ringExt, pinkyExt] = isExt;
    const thumbSpread = dist2D(lm[4], lm[5]) / palmSize;
    const thumbToMiddleMcp = dist2D(lm[4], lm[9]) / palmSize;
    const thumbToRingMcp = dist2D(lm[4], lm[13]) / palmSize;
    const thumbFarOut = thumbSpread > 0.72 && thumbToMiddleMcp > 0.78 && thumbToRingMcp > 0.92;

    // 1. Pinch (OK sign): thumb tip touches index tip while other fingers are open/relaxed
    const pinchEnter = 0.34;
    const pinchExit = 0.46;
    const thumbIndexClose = this.pinchActive ? pinchDist < pinchExit : pinchDist < pinchEnter;
    if (thumbIndexClose && curledCount < 3 && (middleExt || ringExt || pinkyExt)) {
      this.pinchActive = true;
      return 'pinch';
    }
    this.pinchActive = false;

    // 2. Gesture 1 (小): only index finger extended
    if (indexExt && !middleExt && !ringExt && !pinkyExt) {
      return 'one';
    }

    // 3. Gesture 3 (宝):
    //    - Classic 3: index + middle + ring up, pinky down
    //    - Western 3: thumb flared far out + index + middle up, ring + pinky down
    if (
      (indexExt && middleExt && ringExt && !pinkyExt) ||
      (thumbFarOut && indexExt && middleExt && !ringExt && !pinkyExt)
    ) {
      return 'three';
    }

    // 4. Gesture 2 (泽): index + middle up (peace / victory sign), ring + pinky down
    if (indexExt && middleExt && !ringExt && !pinkyExt) {
      return 'two';
    }

    // 5. Fist: at least 3 fingers curled strongly and none extended
    if (curledCount >= 3 && extendedCount === 0) {
      return 'fist';
    }

    // 6. Open palm: all 4 fingers extended, or 3+ including pinky with thumb out
    if (extendedCount >= 4 || (extendedCount >= 3 && pinkyExt && thumbSpread > 0.55)) {
      return 'open_palm';
    }

    return this.lastGesture === 'fist' && curledCount >= 2 ? 'fist' : 'none';
  }

  public detectAndDraw(
    video: HTMLVideoElement,
    overlayCanvas: HTMLCanvasElement,
    timestampMs: number
  ): GestureState | null {
    if (!this.landmarker || video.readyState < 2) return null;
    if (video.currentTime === this.lastVideoTime) return null;
    this.lastVideoTime = video.currentTime;

    const results = this.landmarker.detectForVideo(video, timestampMs);
    const ctx = overlayCanvas.getContext('2d');
    const w = overlayCanvas.width;
    const h = overlayCanvas.height;

    if (ctx) {
      ctx.clearRect(0, 0, w, h);
    }

    const hand = results.landmarks?.[0];
    if (!hand || hand.length < 21) {
      this.pinchActive = false;
      this.stableCandidate = 'none';
      this.stableFrames = 0;
      this.lastGesture = 'none';
      return {
        type: 'none',
        label: '未检测到手掌',
        handX: this.smoothHandX,
        handY: this.smoothHandY,
        hasHand: false,
      };
    }

    // Draw mirrored skeleton overlay
    if (ctx) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Bone connections in crisp glacial silver-blue
      ctx.strokeStyle = 'rgba(182, 228, 255, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (const [a, b] of HAND_CONNECTIONS) {
        const ax = (1 - hand[a].x) * w;
        const ay = hand[a].y * h;
        const bx = (1 - hand[b].x) * w;
        const by = hand[b].y * h;
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();

      // Pinch indicator bridge when thumb & index are close
      const pinchPx = Math.hypot((hand[4].x - hand[8].x) * w, (hand[4].y - hand[8].y) * h);
      if (pinchPx < 36) {
        ctx.strokeStyle = 'rgba(124, 210, 255, 1.0)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo((1 - hand[4].x) * w, hand[4].y * h);
        ctx.lineTo((1 - hand[8].x) * w, hand[8].y * h);
        ctx.stroke();
      }

      // Joints
      for (let i = 0; i < hand.length; i++) {
        const x = (1 - hand[i].x) * w;
        const y = hand[i].y * h;
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
        ctx.fillStyle = isTip ? '#7cc8ff' : '#eef8ff';
        ctx.beginPath();
        ctx.arc(x, y, isTip ? 3.8 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Smooth palm X (mirrored so moving hand right rotates right naturally)
    const rawX = (1 - hand[9].x) * 2 - 1;
    const rawY = hand[9].y * 2 - 1;
    this.smoothHandX += (rawX - this.smoothHandX) * 0.25;
    this.smoothHandY += (rawY - this.smoothHandY) * 0.25;

    const rawGesture = this.classifyGesture(hand);
    if (rawGesture === this.stableCandidate) {
      this.stableFrames = Math.min(this.stableFrames + 1, 10);
    } else {
      this.stableCandidate = rawGesture;
      this.stableFrames = 1;
    }

    // Require brief 3-frame stability to avoid jitter
    if (this.stableFrames >= 3) {
      this.lastGesture = this.stableCandidate;
    }

    const labelMap: Record<GestureType, string> = {
      none: '移动手掌 · 旋转视角',
      fist: '握拳 · 聚拢圣诞树',
      open_palm: '张开手掌 · 绽放星河',
      pinch: '捏合 · 放大回忆照片',
      one: '手势 1 · 小',
      two: '手势 2 · 泽',
      three: '手势 3 · 宝',
    };

    return {
      type: this.lastGesture,
      label: labelMap[this.lastGesture],
      handX: this.smoothHandX,
      handY: this.smoothHandY,
      hasHand: true,
    };
  }

  public dispose() {
    this.landmarker?.close();
    this.landmarker = null;
  }
}
