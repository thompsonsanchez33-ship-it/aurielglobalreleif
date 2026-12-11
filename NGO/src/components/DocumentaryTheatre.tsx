import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize2,
  Subtitles,
  Film,
} from 'lucide-react';
import { DOCUMENTARY_CHAPTERS } from '../data/ngoData';

interface DocumentaryTheatreProps {
  activeChapterIndex: number;
  onChapterChange: (index: number) => void;
  onDonateForCountry: (countryName: string) => void;
}

export const DocumentaryTheatre: React.FC<DocumentaryTheatreProps> = ({
  activeChapterIndex,
  onChapterChange,
  onDonateForCountry,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});

  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const progressRef = useRef(progress);
  const chapterIndexRef = useRef(activeChapterIndex);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    chapterIndexRef.current = activeChapterIndex;
    progressRef.current = 0;
    setProgress(0);
  }, [activeChapterIndex]);

  // Preload documentary photography frames
  useEffect(() => {
    DOCUMENTARY_CHAPTERS.forEach((chap) => {
      if (!imagesRef.current[chap.id]) {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = chap.imageUrl;
        imagesRef.current[chap.id] = img;
      }
    });
  }, []);

  // Procedural Web Audio API ambient documentary cello/pad score (Zero 404 audio files)
  useEffect(() => {
    if (!audioEnabled) {
      if (masterGainRef.current && audioCtxRef.current) {
        masterGainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.25);
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        filter.connect(master);
        master.connect(ctx.destination);

        // Warm minor-9th orchestral drone (D2, A2, F3, E4)
        const freqs = [73.42, 110.0, 174.61, 329.63];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.value = f;
          oscGain.gain.value = idx === 0 ? 0.14 : idx === 1 ? 0.1 : 0.04;
          osc.connect(oscGain);
          oscGain.connect(filter);
          osc.start();
        });

        audioCtxRef.current = ctx;
        masterGainRef.current = master;
      }

      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      if (masterGainRef.current) {
        masterGainRef.current.gain.setTargetAtTime(
          isPlaying ? 0.18 : 0.03,
          audioCtxRef.current.currentTime,
          0.4
        );
      }
    } catch {
      // Ignore if blocked by autoplay policy
    }
  }, [audioEnabled, isPlaying]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Main Canvas Documentary Compositor Loop (Ken Burns motion, film grain, vignette, lower thirds)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const chap = DOCUMENTARY_CHAPTERS[chapterIndexRef.current];
      if (isPlayingRef.current) {
        const nextP = progressRef.current + dt / chap.durationSec;
        if (nextP >= 1) {
          const nextIdx = (chapterIndexRef.current + 1) % DOCUMENTARY_CHAPTERS.length;
          progressRef.current = 0;
          lastUiSync = now;
          setProgress(0);
          onChapterChange(nextIdx);
        } else {
          progressRef.current = nextP;
          if (now - lastUiSync >= 100) {
            lastUiSync = now;
            setProgress(nextP);
          }
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      const p = progressRef.current;

      ctx.fillStyle = '#06080B';
      ctx.fillRect(0, 0, w, h);

      const img = imagesRef.current[chap.id];
      if (img && img.complete && img.naturalWidth > 0) {
        // Smooth Ken Burns zoom & pan alternating per chapter
        const dir = chapterIndexRef.current % 2 === 0 ? 1 : -1;
        const zoom = 1.04 + p * 0.12;
        const panX = dir * (p - 0.5) * 44;
        const panY = (0.5 - p) * 20;

        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w * zoom;
        let drawH = h * zoom;
        if (imgAspect > canvasAspect) {
          drawW = drawH * imgAspect;
        } else {
          drawH = drawW / imgAspect;
        }

        const dx = (w - drawW) / 2 + panX;
        const dy = (h - drawH) / 2 + panY;

        ctx.save();
        // Smooth fade-in and fade-out at chapter edges
        const fadeIn = Math.min(1, p * 12);
        const fadeOut = Math.min(1, (1 - p) * 12);
        ctx.globalAlpha = Math.min(fadeIn, fadeOut);
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      } else {
        // Architectural gradient fallback while image loads
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#0D131D');
        grad.addColorStop(1, '#1A2230');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Cinematic warm-obsidian color grade & bottom scrim for subtitle legibility
      const scrim = ctx.createLinearGradient(0, h * 0.42, 0, h);
      scrim.addColorStop(0, 'rgba(6, 8, 11, 0)');
      scrim.addColorStop(0.65, 'rgba(6, 8, 11, 0.58)');
      scrim.addColorStop(1, 'rgba(6, 8, 11, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      // Top broadcast header bar
      const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.2);
      topScrim.addColorStop(0, 'rgba(6, 8, 11, 0.72)');
      topScrim.addColorStop(1, 'rgba(6, 8, 11, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, w, h * 0.2);

      // Subtle 35mm archival film grain
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      const grainSeed = Math.floor(now * 0.02);
      for (let i = 0; i < 65; i++) {
        const gx = ((grainSeed * 97 + i * 313) % w);
        const gy = ((grainSeed * 53 + i * 197) % h);
        ctx.fillRect(gx, gy, 2, 2);
      }

      // Letterbox cinema bars
      const barH = Math.round(h * 0.065);
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [onChapterChange]);

  const currentChapter = DOCUMENTARY_CHAPTERS[activeChapterIndex];
  const progressPct = progress * 100;
  const activeCaption =
    currentChapter.narrationLines.find(
      (line) => progressPct >= line.startPct && progressPct <= line.endPct
    ) || currentChapter.narrationLines[0];

  const elapsedSec = Math.floor(progress * currentChapter.durationSec);
  const formatTime = (s: number) =>
    `00:${String(Math.max(0, s)).padStart(2, '0')}`;

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    progressRef.current = ratio;
    setProgress(ratio);
  };

  const handleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <section
      id="documentary"
      className="py-20 lg:py-28 px-6 lg:px-10 bg-[#0B0E14] border-y border-white/10"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-white/10">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
              Field Documentary Archive · WHO &amp; UNO Joint Collaborations
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F4F1EA] mt-3 text-balance">
              Corridors of Resilience: Six Nations Assisted
            </h2>
          </div>
          <p className="text-sm text-[#A9B1BD] max-w-md leading-relaxed">
            Interactive 6-chapter documentary chronicling verified field operations co-executed with the World Health Organization (WHO) and United Nations agencies (WFP, UNHCR, UNICEF, UN OCHA).
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left 8 Columns: Cinema Viewport */}
          <div className="lg:col-span-8 flex flex-col">
            <div
              ref={playerContainerRef}
              className="relative aspect-video w-full bg-[#050608] rounded-xl overflow-hidden border border-white/15 shadow-2xl"
            >
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className="w-full h-full object-cover block"
              />

              {/* Top Overlay Metadata */}
              <div className="absolute top-6 left-6 right-6 flex items-center justify-between text-xs text-[#E5E7EB] pointer-events-none">
                <div className="flex items-center gap-2">
                  <Film className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="font-medium tracking-wide">
                    {currentChapter.partnerBadge}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-[#D4AF37]">
                  {currentChapter.year}
                </span>
              </div>

              {/* Lower-Third Documentary Title & Captions */}
              <div className="absolute bottom-14 left-6 right-6 pointer-events-none">
                <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
                  {currentChapter.country} · {currentChapter.region}
                </p>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#F4F1EA] mt-0.5">
                  {currentChapter.title}
                </h3>

                {showSubtitles && activeCaption && (
                  <div className="mt-3 max-w-2xl bg-[#06080B]/85 border border-white/10 rounded px-4 py-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#93C5FD] block">
                      {activeCaption.speaker}
                    </span>
                    <p className="text-xs sm:text-sm text-[#F4F1EA] leading-relaxed mt-0.5">
                      “{activeCaption.caption}”
                    </p>
                  </div>
                )}
              </div>

              {/* Transport Controls Bar */}
              <div className="absolute bottom-0 inset-x-0 bg-[#07090D]/95 border-t border-white/10 px-4 py-2.5 flex flex-col gap-2">
                {/* Timeline Scrubber */}
                <div
                  role="slider"
                  aria-label="Documentary timeline"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progressPct)}
                  tabIndex={0}
                  onClick={handleScrub}
                  className="w-full h-1.5 bg-[#1C2330] rounded-full cursor-pointer overflow-hidden"
                >
                  <div
                    className="h-full bg-[#D4AF37] transition-none"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChapterChange(
                          (activeChapterIndex - 1 + DOCUMENTARY_CHAPTERS.length) %
                            DOCUMENTARY_CHAPTERS.length
                        )
                      }
                      aria-label="Previous country chapter"
                      className="p-1.5 text-[#C4C8D0] hover:text-[#F4F1EA] transition-colors"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? 'Pause documentary' : 'Play documentary'}
                      className="px-3 py-1.5 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] rounded text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? 'Pause' : 'Play'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChapterChange((activeChapterIndex + 1) % DOCUMENTARY_CHAPTERS.length)
                      }
                      aria-label="Next country chapter"
                      className="p-1.5 text-[#C4C8D0] hover:text-[#F4F1EA] transition-colors"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <span className="ml-2 font-mono tabular-nums text-xs text-[#9CA3AF]">
                      {formatTime(elapsedSec)} / {formatTime(currentChapter.durationSec)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAudioEnabled((a) => !a)}
                      className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                        audioEnabled
                          ? 'border-[#D4AF37]/50 text-[#D4AF37] bg-[#D4AF37]/10'
                          : 'border-white/10 text-[#9CA3AF] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">{audioEnabled ? 'Score On' : 'Score Muted'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSubtitles((s) => !s)}
                      className={`p-1.5 rounded border transition-colors ${
                        showSubtitles
                          ? 'border-[#93C5FD]/40 text-[#93C5FD]'
                          : 'border-white/10 text-[#9CA3AF]'
                      }`}
                      title="Toggle documentary subtitles"
                    >
                      <Subtitles className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleFullscreen}
                      aria-label="Fullscreen player"
                      className="p-1.5 text-[#C4C8D0] hover:text-[#F4F1EA] transition-colors"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Director Field Note & Collaborators Bar */}
            <div className="mt-5 p-5 rounded-xl bg-[#10151E] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#93C5FD] font-medium">
                  Collaborators: {currentChapter.leadCollaborators}
                </p>
                <p className="text-sm text-[#C4C8D0] mt-1 leading-relaxed">
                  {currentChapter.directorNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDonateForCountry(currentChapter.country)}
                className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded whitespace-nowrap shrink-0 transition-colors"
              >
                Support {currentChapter.country === 'Palestine (Gaza)' ? 'Gaza' : currentChapter.country}
              </button>
            </div>
          </div>

          {/* Right 4 Columns: 6-Nation Documentary Chapters */}
          <div className="lg:col-span-4 flex flex-col gap-2.5">
            <div className="pb-2 border-b border-white/10 flex items-center justify-between text-xs text-[#9CA3AF]">
              <span>Documentary Chapters</span>
              <span className="font-mono tabular-nums">
                0{activeChapterIndex + 1} / 0{DOCUMENTARY_CHAPTERS.length}
              </span>
            </div>
            {DOCUMENTARY_CHAPTERS.map((chap, idx) => {
              const active = idx === activeChapterIndex;
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => {
                    onChapterChange(idx);
                    setIsPlaying(true);
                  }}
                  className={`text-left p-3.5 rounded-lg border transition-colors flex items-start gap-3.5 ${
                    active
                      ? 'bg-[#171E2B] border-[#D4AF37]/60'
                      : 'bg-[#0F141C] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="w-20 h-14 rounded overflow-hidden bg-[#161D29] shrink-0 border border-white/10">
                    <img
                      src={chap.imageUrl}
                      alt={chap.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={active ? 'text-[#D4AF37] font-semibold' : 'text-[#9CA3AF]'}>
                        {chap.country}
                      </span>
                      <span className="font-mono tabular-nums text-[#8892A0]">
                        00:{chap.durationSec}
                      </span>
                    </div>
                    <p className="font-serif text-base font-semibold text-[#F4F1EA] truncate mt-0.5">
                      {chap.title}
                    </p>
                    <p className="text-[11px] text-[#93C5FD] truncate mt-0.5">
                      {chap.verifiedImpact}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
