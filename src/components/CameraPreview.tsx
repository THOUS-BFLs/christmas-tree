import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, RotateCcw, X } from 'lucide-react';
import type { CameraStatus, GestureState } from '../types';
import { HandGestureController } from '../utils/handTracker';

interface CameraPreviewProps {
  enabled: boolean;
  visible: boolean;
  status: CameraStatus;
  onStatusChange: (status: CameraStatus) => void;
  onClose: () => void;
  onGestureUpdate: (state: GestureState) => void;
  gestureLabel: string;
}

export default function CameraPreview({
  enabled,
  visible,
  status,
  onStatusChange,
  onClose,
  onGestureUpdate,
  gestureLabel,
}: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<HandGestureController | null>(null);
  const onGestureRef = useRef(onGestureUpdate);
  const onStatusRef = useRef(onStatusChange);

  const [stageText, setStageText] = useState('正在请求摄像头权限…');
  const [errorText, setErrorText] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    onGestureRef.current = onGestureUpdate;
  }, [onGestureUpdate]);

  useEffect(() => {
    onStatusRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    if (!enabled) {
      onStatusRef.current('idle');
      setErrorText('');
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let lastEmit = 0;

    const start = async () => {
      try {
        setErrorText('');
        setStageText('正在请求摄像头权限…');
        onStatusRef.current('loading');

        if (!navigator.mediaDevices?.getUserMedia) {
          setErrorText('当前环境不支持摄像头接口');
          onStatusRef.current('error');
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        setStageText('正在启动画面…');
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          try {
            await video.play();
          } catch {
            // autoPlay attribute will still start playback once allowed
          }
        }

        if (!controllerRef.current) {
          controllerRef.current = new HandGestureController();
        }
        await controllerRef.current.initialize((msg) => {
          if (!cancelled) setStageText(msg);
        });

        if (cancelled) return;
        onStatusRef.current('active');

        const loop = (ts: number) => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && controllerRef.current) {
            const state = controllerRef.current.detectAndDraw(v, c, ts);
            if (state && ts - lastEmit > 60) {
              lastEmit = ts;
              onGestureRef.current(state);
            }
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorText('未授予摄像头权限，可在浏览器地址栏开启');
          onStatusRef.current('denied');
        } else {
          setErrorText(
            err instanceof Error && err.message
              ? err.message
              : '模型加载失败，请检查网络连接'
          );
          onStatusRef.current('error');
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      onGestureRef.current({
        type: 'none',
        label: '未检测到手掌',
        handX: 0,
        handY: 0,
        hasHand: false,
      });
    };
  }, [enabled, retryCount]);

  useEffect(() => {
    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  if (!enabled || !visible) return null;

  return (
    <div className="fixed right-5 top-1/2 -translate-y-1/2 z-20 w-[196px] rounded-xl overflow-hidden hud-panel transition-opacity duration-300">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#94d0ff]/18">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#e4f3ff]/90 whitespace-nowrap">
          <Camera className="w-3.5 h-3.5 text-[#8fd1ff]" />
          <span>手势识别</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="关闭摄像头预览"
          aria-label="关闭摄像头预览"
          className="p-0.5 rounded text-[#c9e6ff]/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="relative w-full aspect-[4/3] bg-[#040a16]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1] opacity-38"
        />
        <canvas
          ref={canvasRef}
          width={240}
          height={180}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        {status !== 'active' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#040a16]/94 px-3 text-center">
            {status === 'loading' ? (
              <span className="text-[11px] leading-relaxed text-[#9ad4ff]">{stageText}</span>
            ) : status === 'denied' ? (
              <>
                <CameraOff className="w-4 h-4 text-[#8fd1ff]" />
                <span className="text-[11px] leading-snug text-[#d8ecff]/80">{errorText || '未授予摄像头权限'}</span>
              </>
            ) : (
              <>
                <CameraOff className="w-4 h-4 text-[#8fd1ff]" />
                <span className="text-[11px] leading-snug text-[#d8ecff]/85">
                  {errorText || '加载失败，可使用鼠标交互'}
                </span>
                <button
                  type="button"
                  onClick={() => setRetryCount((n) => n + 1)}
                  className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#8fd1ff]/45 text-[11px] text-[#bfe5ff] hover:bg-[#7cc8ff]/15 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重试</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="px-3 py-2 border-t border-[#94d0ff]/14 space-y-1 text-[10.5px] text-[#cfe8ff]/72">
        <div className="text-center text-[11px] text-[#a6dcff] font-medium pb-1 border-b border-[#94d0ff]/12 truncate">
          {status === 'active' ? gestureLabel : status === 'loading' ? '初始化中…' : '可使用鼠标交互'}
        </div>
        <div className="flex justify-between">
          <span className="text-[#e8f5ff]/85">握拳</span>
          <span>收拢圣诞树</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#e8f5ff]/85">张开手掌</span>
          <span>绽放星河</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#e8f5ff]/85">左右移动</span>
          <span>旋转视角</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#e8f5ff]/85">捏合 (OK)</span>
          <span>按序查看照片</span>
        </div>
        <div className="pt-1 mt-1 border-t border-[#94d0ff]/12 space-y-1">
          <div className="flex justify-between">
            <span className="text-[#a4f2ff]">1（食指）</span>
            <span className="text-[#e8f5ff]/90">小</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#70e6ff]">2（耶）</span>
            <span className="text-[#e8f5ff]/90">泽</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#ffe294]">3（三指）</span>
            <span className="text-[#e8f5ff]/90">宝</span>
          </div>
        </div>
      </div>
    </div>
  );
}
