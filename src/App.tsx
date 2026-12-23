import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  EyeOff,
  ImagePlus,
  Mail,
  Maximize2,
  Music,
  Pencil,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import ParticleTreeCanvas from './components/ParticleTreeCanvas';
import CameraPreview from './components/CameraPreview';
import type {
  CameraStatus,
  GestureState,
  GestureType,
  GreetingCardData,
  ParticleTextChar,
  PhotoItem,
  TreeMode,
} from './types';
import { HolidayAudioEngine } from './utils/audioEngine';
import {
  DEFAULT_GREETING_CARD,
  GREETING_CARD_ID,
  createDefaultPhotos,
} from './utils/proceduralArt';

const GREETING_STORAGE_KEY = 'noel_lumiere_greeting';
const GREETING_CARD_STORAGE_KEY = 'noel_lumiere_greeting_card_v1';

function loadSavedGreetingCard(): GreetingCardData {
  try {
    const raw = localStorage.getItem(GREETING_CARD_STORAGE_KEY);
    if (!raw) return DEFAULT_GREETING_CARD;
    const parsed = JSON.parse(raw) as Partial<GreetingCardData>;
    return {
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : DEFAULT_GREETING_CARD.title,
      message: typeof parsed.message === 'string' ? parsed.message : DEFAULT_GREETING_CARD.message,
      signature: typeof parsed.signature === 'string' ? parsed.signature : DEFAULT_GREETING_CARD.signature,
    };
  } catch {
    return DEFAULT_GREETING_CARD;
  }
}

export default function App() {
  const [mode, setMode] = useState<TreeMode>('tree');
  const [photos, setPhotos] = useState<PhotoItem[]>(() => createDefaultPhotos());
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [activeText, setActiveText] = useState<ParticleTextChar>(null);

  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [gestureLabel, setGestureLabel] = useState('未检测到手掌');
  const [activeGesture, setActiveGesture] = useState<GestureType>('none');

  const [musicOn, setMusicOn] = useState(false);
  const [customBgmName, setCustomBgmName] = useState<string | null>(null);
  const [uiHidden, setUiHidden] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showHiddenHint, setShowHiddenHint] = useState(false);

  const [greeting, setGreeting] = useState<string>(() => {
    try {
      return localStorage.getItem(GREETING_STORAGE_KEY) || 'Merry Christmas';
    } catch {
      return 'Merry Christmas';
    }
  });
  const [editingGreeting, setEditingGreeting] = useState(false);
  const [greetingDraft, setGreetingDraft] = useState(greeting);

  const [cardData, setCardData] = useState<GreetingCardData>(() => loadSavedGreetingCard());
  const [editingCard, setEditingCard] = useState(false);
  const [cardDraft, setCardDraft] = useState<GreetingCardData>(cardData);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const customBgmUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HolidayAudioEngine | null>(null);
  const gestureRef = useRef<GestureState>({
    type: 'none',
    label: '未检测到手掌',
    handX: 0,
    handY: 0,
    hasHand: false,
  });
  const lastGestureActionRef = useRef<GestureType>('none');
  const pinchCooldownRef = useRef(0);
  const lastPinchTimeRef = useRef(0);
  const seqIndexRef = useRef(-1);
  const modeRef = useRef<TreeMode>(mode);
  const selectedIdRef = useRef(selectedPhotoId);
  const activeTextRef = useRef<ParticleTextChar>(activeText);
  const editingCardRef = useRef(editingCard);

  // Greeting card is always appended last after all default and custom photos
  const allItems = useMemo<PhotoItem[]>(
    () => [
      ...photos,
      {
        id: GREETING_CARD_ID,
        url: '',
        caption: cardData.title.trim() || '圣诞贺卡',
        isGreetingCard: true,
        cardData,
      },
    ],
    [photos, cardData]
  );

  const allItemsRef = useRef(allItems);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    allItemsRef.current = allItems;
  }, [allItems]);

  useEffect(() => {
    selectedIdRef.current = selectedPhotoId;
  }, [selectedPhotoId]);

  useEffect(() => {
    activeTextRef.current = activeText;
  }, [activeText]);

  useEffect(() => {
    editingCardRef.current = editingCard;
  }, [editingCard]);

  useEffect(() => {
    audioRef.current = new HolidayAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  const customUrlsRef = useRef<string[]>([]);
  useEffect(() => {
    return () => {
      customUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      if (customBgmUrlRef.current) {
        URL.revokeObjectURL(customBgmUrlRef.current);
      }
    };
  }, []);

  const customPhotoCount = useMemo(() => photos.filter((p) => p.isCustom).length, [photos]);

  const selectedIndex = useMemo(
    () => allItems.findIndex((p) => p.id === selectedPhotoId),
    [allItems, selectedPhotoId]
  );
  const selectedPhoto = selectedIndex >= 0 ? allItems[selectedIndex] : null;

  const switchMode = useCallback((next: TreeMode) => {
    setMode((prev) => {
      if (prev !== next) {
        audioRef.current?.playChimeCue(next);
      }
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicOn((prev) => {
      const next = !prev;
      if (next) {
        audioRef.current?.start();
      } else {
        audioRef.current?.stop();
      }
      return next;
    });
  }, []);

  const handleUploadAudio = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customBgmUrlRef.current) {
      URL.revokeObjectURL(customBgmUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customBgmUrlRef.current = url;
    const rawName = file.name.replace(/\.[^.]+$/, '').trim() || '自定义音乐';
    setCustomBgmName(rawName);
    audioRef.current?.setCustomAudio(url, rawName);
    setMusicOn(true);
    e.target.value = '';
  }, []);

  const handleSelectPhoto = useCallback((id: string | null) => {
    if (id) {
      setActiveText(null);
      const idx = allItemsRef.current.findIndex((p) => p.id === id);
      if (idx >= 0) {
        seqIndexRef.current = idx;
      }
      audioRef.current?.playChimeCue('photo');
    }
    setSelectedPhotoId(id);
  }, []);

  const handleShowText = useCallback((ch: ParticleTextChar) => {
    setActiveText((prev) => {
      if (ch && prev !== ch) {
        audioRef.current?.playChimeCue('photo');
      }
      return ch;
    });
    if (ch) {
      setSelectedPhotoId(null);
    }
  }, []);

  const handleStepPhoto = useCallback(
    (delta: number) => {
      const list = allItemsRef.current;
      if (list.length === 0) return;
      const currentIdx = list.findIndex((p) => p.id === selectedIdRef.current);
      const baseIdx = currentIdx >= 0 ? currentIdx : seqIndexRef.current;
      const nextIdx =
        baseIdx < 0
          ? delta >= 0
            ? 0
            : list.length - 1
          : (baseIdx + delta + list.length) % list.length;
      seqIndexRef.current = nextIdx;
      handleSelectPhoto(list[nextIdx].id);
    },
    [handleSelectPhoto]
  );

  const handleZoomRandomPhoto = useCallback(() => {
    const list = allItemsRef.current;
    if (list.length === 0) return;
    if (selectedIdRef.current) {
      setSelectedPhotoId(null);
      return;
    }
    handleStepPhoto(1);
  }, [handleStepPhoto]);

  const handleGestureUpdate = useCallback(
    (state: GestureState) => {
      gestureRef.current = state;
      setGestureLabel(state.label);
      setActiveGesture(state.type);

      if (!state.hasHand) {
        lastGestureActionRef.current = 'none';
        return;
      }

      const now = performance.now();

      if (state.type === 'fist' && lastGestureActionRef.current !== 'fist') {
        lastGestureActionRef.current = 'fist';
        seqIndexRef.current = -1;
        setActiveText(null);
        setSelectedPhotoId(null);
        switchMode('tree');
      } else if (state.type === 'open_palm' && lastGestureActionRef.current !== 'open_palm') {
        const prevAction = lastGestureActionRef.current;
        lastGestureActionRef.current = 'open_palm';
        if (modeRef.current !== 'galaxy') {
          setActiveText(null);
          setSelectedPhotoId(null);
          switchMode('galaxy');
        } else if (
          prevAction !== 'pinch' &&
          prevAction !== 'one' &&
          prevAction !== 'two' &&
          prevAction !== 'three' &&
          now - lastPinchTimeRef.current > 1200
        ) {
          // Only dismiss zoomed photo on a deliberate open palm well after releasing OK/number gestures
          setSelectedPhotoId(null);
        }
      } else if (state.type === 'pinch') {
        if (lastGestureActionRef.current !== 'pinch' && now - pinchCooldownRef.current > 650) {
          pinchCooldownRef.current = now;
          lastPinchTimeRef.current = now;
          lastGestureActionRef.current = 'pinch';
          handleStepPhoto(1);
        }
      } else if (state.type === 'one' && lastGestureActionRef.current !== 'one') {
        lastGestureActionRef.current = 'one';
        lastPinchTimeRef.current = now;
        handleShowText('小');
      } else if (state.type === 'two' && lastGestureActionRef.current !== 'two') {
        lastGestureActionRef.current = 'two';
        lastPinchTimeRef.current = now;
        handleShowText('泽');
      } else if (state.type === 'three' && lastGestureActionRef.current !== 'three') {
        lastGestureActionRef.current = 'three';
        lastPinchTimeRef.current = now;
        handleShowText('宝');
      } else if (state.type === 'none') {
        lastGestureActionRef.current = 'none';
      }
    },
    [handleShowText, handleStepPhoto, switchMode]
  );

  const handleUploadPhotos = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const added: PhotoItem[] = [];
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      customUrlsRef.current.push(url);
      const rawName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      added.push({
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url,
        caption: rawName || 'Winter Memory',
        isCustom: true,
      });
    });

    if (added.length > 0) {
      const hasCustom = allItemsRef.current.some((p) => p.isCustom);
      if (!hasCustom) {
        seqIndexRef.current = -1;
        setSelectedPhotoId((curr) => (curr === GREETING_CARD_ID ? curr : null));
      }
      setPhotos((prev) => [...prev.filter((p) => p.isCustom), ...added]);
      audioRef.current?.playChimeCue('photo');
    }
    e.target.value = '';
  }, []);

  const handleSaveGreeting = useCallback(() => {
    const next = greetingDraft.trim() || 'Merry Christmas';
    setGreeting(next);
    setGreetingDraft(next);
    setEditingGreeting(false);
    try {
      localStorage.setItem(GREETING_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota issues
    }
  }, [greetingDraft]);

  const handleOpenCardEditor = useCallback(() => {
    setCardDraft(cardData);
    setEditingCard(true);
  }, [cardData]);

  const handleSaveCard = useCallback(() => {
    const next: GreetingCardData = {
      title: cardDraft.title.trim() || DEFAULT_GREETING_CARD.title,
      message: cardDraft.message.trim() || DEFAULT_GREETING_CARD.message,
      signature: cardDraft.signature.trim(),
    };
    setCardData(next);
    setCardDraft(next);
    setEditingCard(false);
    try {
      localStorage.setItem(GREETING_CARD_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    handleSelectPhoto(GREETING_CARD_ID);
  }, [cardDraft, handleSelectPhoto]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && editingCardRef.current) {
        setEditingCard(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (editingCardRef.current) return;
      if (e.key === 'h' || e.key === 'H') {
        setUiHidden((prev) => {
          const next = !prev;
          if (next) {
            setShowHiddenHint(true);
            window.setTimeout(() => setShowHiddenHint(false), 2200);
          }
          return next;
        });
      } else if (e.key === '1') {
        handleShowText(activeTextRef.current === '小' ? null : '小');
      } else if (e.key === '2') {
        handleShowText(activeTextRef.current === '泽' ? null : '泽');
      } else if (e.key === '3') {
        handleShowText(activeTextRef.current === '宝' ? null : '宝');
      } else if (e.key === 'Escape' && activeTextRef.current) {
        setActiveText(null);
      } else if (e.key === 'Escape' && selectedIdRef.current) {
        setSelectedPhotoId(null);
      } else if (e.key === 'ArrowLeft' && selectedIdRef.current) {
        handleStepPhoto(-1);
      } else if (e.key === 'ArrowRight' && selectedIdRef.current) {
        handleStepPhoto(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleShowText, handleStepPhoto]);

  const gestureSummary =
    activeGesture === 'fist'
      ? '已识别手势：握拳 · 圣诞树'
      : activeGesture === 'open_palm'
      ? '已识别手势：张开手掌 · 星河'
      : activeGesture === 'pinch'
      ? '已识别手势：捏合 · 按序查看照片'
      : activeGesture === 'one'
      ? '已识别手势：1 · 小'
      : activeGesture === 'two'
      ? '已识别手势：2 · 泽'
      : activeGesture === 'three'
      ? '已识别手势：3 · 宝'
      : activeText
      ? `粒子字展示：${activeText}`
      : cameraEnabled && cameraStatus === 'active'
      ? gestureLabel
      : '';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#071929]">
      {/* Full-viewport 3D WebGL scene */}
      <div className="absolute inset-0">
        <ParticleTreeCanvas
          mode={mode}
          photos={allItems}
          selectedPhotoId={selectedPhotoId}
          activeText={activeText}
          onSelectPhoto={handleSelectPhoto}
          onClearText={() => setActiveText(null)}
          gestureRef={gestureRef}
        />
      </div>

      {/* Hidden photo upload input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUploadPhotos}
        className="hidden"
      />

      {/* Hidden custom BGM upload input */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        onChange={handleUploadAudio}
        className="hidden"
      />

      {/* Auto-fading hint when UI is hidden via H key */}
      {uiHidden && showHiddenHint && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-30 text-xs text-[#d6f5ee]/82 tracking-wider pointer-events-none">
          按 H 键恢复界面
        </div>
      )}

      {/* Subtle brand wordmark (top-left) */}
      <header
        className={`fixed top-5 left-6 z-20 pointer-events-none transition-opacity duration-300 ${
          uiHidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <h1 className="font-display text-base sm:text-lg font-normal tracking-[0.2em] text-[#f5e7c8]/92">
          Noël Lumière
        </h1>
      </header>

      {/* Active gesture recognition readout (top-center) */}
      {!uiHidden && gestureSummary && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-xs sm:text-sm tracking-[0.06em] text-[#bce3ff] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] whitespace-nowrap">
          {gestureSummary}
        </div>
      )}

      {/* Selected photo / greeting card / particle text close button (top-right) */}
      {!uiHidden && (selectedPhoto || activeText) && (
        <button
          type="button"
          onClick={() => {
            if (activeText) setActiveText(null);
            if (selectedPhoto) setSelectedPhotoId(null);
          }}
          className="fixed top-5 right-6 z-20 hud-panel hud-button flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs text-[#e8f5ff] hover:border-[#8fd1ff]/60 cursor-pointer whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5 text-[#8fd1ff]" />
          <span>{activeText ? '收起粒子字' : selectedPhoto?.isGreetingCard ? '收起贺卡' : '收起照片'}</span>
        </button>
      )}

      {/* Left-side signature script greeting matching reference composition */}
      <div
        className={`fixed left-6 sm:left-12 bottom-[14vh] sm:bottom-[18vh] z-20 transition-opacity duration-300 max-w-[340px] ${
          selectedPhoto ? 'opacity-20 sm:opacity-85' : 'opacity-100'
        }`}
      >
        {editingGreeting && !uiHidden ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveGreeting();
            }}
            className="flex items-center gap-2 hud-panel px-3 py-1.5 rounded-lg"
          >
            <input
              type="text"
              value={greetingDraft}
              onChange={(e) => setGreetingDraft(e.target.value)}
              maxLength={40}
              autoFocus
              placeholder="输入祝福语…"
              className="w-44 sm:w-56 bg-transparent font-script text-3xl text-[#e6f5ff] placeholder:text-[#b8dcff]/35 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="保存祝福语"
              className="p-1.5 rounded-md text-[#8fd1ff] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="取消编辑"
              onClick={() => {
                setGreetingDraft(greeting);
                setEditingGreeting(false);
              }}
              className="p-1.5 rounded-md text-[#d6ecff]/60 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            disabled={uiHidden}
            onClick={() => {
              if (uiHidden) return;
              setGreetingDraft(greeting);
              setEditingGreeting(true);
            }}
            className={`group text-left inline-flex items-baseline gap-2.5 focus:outline-none ${
              uiHidden ? 'cursor-default' : 'cursor-pointer'
            }`}
            title={uiHidden ? undefined : '点击修改祝福语'}
          >
            <span className="font-script text-4xl sm:text-6xl leading-[1.06] ice-glow-text select-none whitespace-pre-line">
              {greeting}
            </span>
            {!uiHidden && (
              <Pencil className="w-3.5 h-3.5 text-[#8fd1ff]/55 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            )}
          </button>
        )}
      </div>

      {/* Polaroid / Greeting Card caption + prev/next switcher when zoomed */}
      {!uiHidden && selectedPhoto && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 hud-panel px-4 py-1.5 rounded-full">
          <button
            type="button"
            onClick={() => handleStepPhoto(-1)}
            aria-label="上一张"
            className="p-1 rounded-full text-[#d4ecff]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-editorial italic text-sm sm:text-base text-[#eaf6ff] tracking-wide whitespace-nowrap max-w-[160px] truncate">
            {selectedPhoto.isGreetingCard ? `贺卡 · ${selectedPhoto.caption}` : selectedPhoto.caption}
          </span>
          <span className="text-[11px] text-[#9ad4ff]/75 tabular-nums">
            {selectedIndex + 1}/{allItems.length}
          </span>
          {selectedPhoto.isGreetingCard && (
            <button
              type="button"
              onClick={handleOpenCardEditor}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-[#f6dfa2] bg-[#f2d38a]/15 border border-[#f2d38a]/35 hover:bg-[#f2d38a]/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3 h-3" />
              <span>编辑</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleStepPhoto(1)}
            aria-label="下一张"
            className="p-1 rounded-full text-[#d4ecff]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Collapsible unified bottom control dock */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-all duration-300 ${
          uiHidden ? 'opacity-0 translate-y-8 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-t-md text-[11px] text-[#cbe6ff]/65 hover:text-white transition-colors cursor-pointer"
          style={{ background: 'rgba(6, 12, 24, 0.72)' }}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>展开控制栏</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>收起</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="hud-panel rounded-xl px-2.5 py-2 flex items-center gap-1.5 sm:gap-2 max-w-[94vw] overflow-x-auto">
            {/* Mode switch segmented control */}
            <div className="flex items-center p-0.5 rounded-lg bg-black/35 border border-[#94d0ff]/16 shrink-0">
              <button
                type="button"
                onClick={() => switchMode('tree')}
                className={`hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                  mode === 'tree'
                    ? 'bg-[#7cc8ff]/22 text-white border border-[#9ad4ff]/45'
                    : 'text-[#d4ecff]/65 hover:text-white border border-transparent'
                }`}
              >
                <Trees className="w-3.5 h-3.5" />
                <span>圣诞树</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('galaxy')}
                className={`hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                  mode === 'galaxy'
                    ? 'bg-[#90d4ff]/26 text-white border border-[#c2e8ff]/50'
                    : 'text-[#d4ecff]/65 hover:text-white border border-transparent'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>星河</span>
              </button>
            </div>

            <div className="h-5 w-px bg-[#94d0ff]/18 shrink-0" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#e0f1ff]/88 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              title="上传多张本地照片挂到圣诞树上"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#8fd1ff]" />
              <span>上传照片</span>
              {customPhotoCount > 0 && (
                <span className="text-[11px] text-[#8fd1ff] tabular-nums">· {customPhotoCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenCardEditor}
              className={`hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                editingCard || selectedPhotoId === GREETING_CARD_ID
                  ? 'bg-[#f2d38a]/20 text-[#fff3d1] border border-[#f2d38a]/45'
                  : 'text-[#e0f1ff]/88 hover:text-white hover:bg-white/10 border border-transparent'
              }`}
              title="编辑圣诞贺卡（与照片同样挂在树上，并始终排在最后一个展示）"
            >
              <Mail className="w-3.5 h-3.5 text-[#f2d38a]" />
              <span>贺卡</span>
            </button>

            <button
              type="button"
              onClick={handleZoomRandomPhoto}
              className={`hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPhotoId
                  ? 'bg-[#7cc8ff]/22 text-white border border-[#9ad4ff]/45'
                  : 'text-[#e0f1ff]/88 hover:text-white hover:bg-white/10 border border-transparent'
              }`}
              title="按顺序放大或收起拍立得照片与贺卡"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#8fd1ff]" />
              <span>{selectedPhotoId ? '收起' : '欣赏回忆'}</span>
            </button>

            <div className="h-5 w-px bg-[#94d0ff]/18 shrink-0" />

            <button
              type="button"
              onClick={() => setCameraEnabled((v) => !v)}
              className={`hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                cameraEnabled
                  ? 'bg-[#7cc8ff]/22 text-white border border-[#9ad4ff]/45'
                  : 'text-[#e0f1ff]/88 hover:text-white hover:bg-white/10 border border-transparent'
              }`}
              title="开启或关闭摄像头手势控制"
            >
              <Camera className="w-3.5 h-3.5 text-[#8fd1ff]" />
              <span>{cameraEnabled ? '关闭手势' : '开启手势'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMusic}
              className={`hud-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                musicOn
                  ? 'bg-[#7cc8ff]/22 text-white border border-[#9ad4ff]/45'
                  : 'text-[#e0f1ff]/88 hover:text-white hover:bg-white/10 border border-transparent'
              }`}
              title={customBgmName ? `当前曲目：${customBgmName}` : '开关背景音乐'}
            >
              {musicOn ? <Volume2 className="w-3.5 h-3.5 text-[#8fd1ff]" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="max-w-[92px] truncate">
                {customBgmName ? (musicOn ? customBgmName : '音乐关') : musicOn ? '音乐开' : '音乐关'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="hud-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#e0f1ff]/85 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              title="导入本地音频文件作为背景音乐（如《在我心中你胜过所有人》.mp3）"
            >
              <Music className="w-3.5 h-3.5 text-[#f2d38a]" />
              <span>{customBgmName ? '换曲' : '导入BGM'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUiHidden(true);
                setShowHiddenHint(true);
                window.setTimeout(() => setShowHiddenHint(false), 2200);
              }}
              className="hud-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#cfe8ff]/68 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              title="隐藏全部界面（快捷键 H）"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">纯净 (H)</span>
            </button>
          </div>
        )}
      </div>

      {/* Right-side minimalist hand skeleton preview & gesture legend */}
      <CameraPreview
        enabled={cameraEnabled}
        visible={!uiHidden}
        status={cameraStatus}
        onStatusChange={setCameraStatus}
        onClose={() => setCameraEnabled(false)}
        onGestureUpdate={handleGestureUpdate}
        gestureLabel={gestureLabel}
      />

      {/* Editable Greeting Card modal */}
      {editingCard && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4"
          onClick={() => setEditingCard(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveCard();
            }}
            onClick={(e) => e.stopPropagation()}
            className="hud-panel w-full max-w-2xl rounded-2xl border border-[#f2d38a]/28 p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="flex items-center gap-2 text-base sm:text-lg font-medium text-[#fff4d6] tracking-wide">
                  <Mail className="w-4 h-4 text-[#f2d38a]" />
                  <span>编辑圣诞贺卡</span>
                </h2>
                <p className="mt-1 text-xs text-[#cbe6ff]/65">
                  贺卡会像照片一样挂在圣诞树上，并在浏览顺序中始终排在最后一位（第 {allItems.length} 张）。
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭贺卡编辑"
                onClick={() => setEditingCard(false)}
                className="p-1.5 rounded-lg text-[#cbe6ff]/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-5 items-stretch">
              {/* Compact live stationery preview */}
              <div className="hidden md:flex flex-col justify-between rounded-md p-4 text-center border-2 border-[#b68c44]/75 bg-gradient-to-br from-[#fcf8ef] via-[#f6efe0] to-[#ebe0cb] shadow-inner select-none">
                <div className="border border-[#b68c44]/35 flex-1 flex flex-col justify-between px-3 py-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] tracking-[0.28em] text-[#b98d44]">✦</div>
                    <div className="font-editorial font-bold text-lg text-[#5c3c18] leading-snug break-words">
                      {cardDraft.title.trim() || '圣诞快乐'}
                    </div>
                    <div className="mx-auto w-10 h-px bg-[#b68c44]/45" />
                  </div>
                  <p className="font-editorial text-xs leading-relaxed text-[#3b2d21] whitespace-pre-line break-words my-3 max-h-[132px] overflow-hidden">
                    {cardDraft.message.trim() || '愿你平安喜乐，岁岁常安。'}
                  </p>
                  <div className="pt-2 border-t border-[#b68c44]/35 text-right font-editorial italic text-xs text-[#6c4d28] truncate">
                    {cardDraft.signature.trim() || '—'}
                  </div>
                </div>
              </div>

              {/* Editor form fields */}
              <div className="flex flex-col gap-3.5">
                <div>
                  <label htmlFor="greeting-card-title" className="block text-xs text-[#dbeeff]/80 mb-1.5">
                    贺卡标题
                  </label>
                  <input
                    id="greeting-card-title"
                    type="text"
                    maxLength={20}
                    value={cardDraft.title}
                    onChange={(e) => setCardDraft((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="例如：圣诞快乐"
                    className="w-full rounded-lg bg-[#081524]/85 border border-[#94d0ff]/25 px-3 py-2 text-sm text-[#f4f8ff] placeholder:text-[#9fc4e8]/40 focus:outline-none focus:border-[#f2d38a]/65"
                  />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="greeting-card-message" className="text-xs text-[#dbeeff]/80">
                      祝福内容
                    </label>
                    <span className="text-[11px] text-[#9fc4e8]/55 tabular-nums">
                      {cardDraft.message.length}/200
                    </span>
                  </div>
                  <textarea
                    id="greeting-card-message"
                    rows={5}
                    maxLength={200}
                    value={cardDraft.message}
                    onChange={(e) => setCardDraft((prev) => ({ ...prev, message: e.target.value }))}
                    placeholder="写下你的圣诞祝福…"
                    className="w-full rounded-lg bg-[#081524]/85 border border-[#94d0ff]/25 px-3 py-2 text-sm leading-relaxed text-[#f4f8ff] placeholder:text-[#9fc4e8]/40 focus:outline-none focus:border-[#f2d38a]/65 resize-none"
                  />
                </div>

                <div>
                  <label htmlFor="greeting-card-signature" className="block text-xs text-[#dbeeff]/80 mb-1.5">
                    落款
                  </label>
                  <input
                    id="greeting-card-signature"
                    type="text"
                    maxLength={24}
                    value={cardDraft.signature}
                    onChange={(e) => setCardDraft((prev) => ({ ...prev, signature: e.target.value }))}
                    placeholder="例如：— 祝你冬日安好"
                    className="w-full rounded-lg bg-[#081524]/85 border border-[#94d0ff]/25 px-3 py-2 text-sm text-[#f4f8ff] placeholder:text-[#9fc4e8]/40 focus:outline-none focus:border-[#f2d38a]/65"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#94d0ff]/16 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setCardDraft(DEFAULT_GREETING_CARD)}
                className="text-xs text-[#cbe6ff]/65 hover:text-[#f2d38a] transition-colors cursor-pointer"
              >
                恢复默认祝福
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-[#dbeeff]/80 hover:text-white hover:bg-white/10 border border-[#94d0ff]/20 transition-colors cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-medium text-[#2c1c08] bg-gradient-to-r from-[#f4dc9a] to-[#e2ba64] hover:brightness-105 transition cursor-pointer"
                >
                  保存并查看
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
