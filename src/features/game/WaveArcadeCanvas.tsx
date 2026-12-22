import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';

type ArcadePhase = 'title' | 'playing' | 'gameover';
type ToneKind = 'jump' | 'pass' | 'pearl' | 'gameover';

interface Obstacle {
  x: number;
  width: number;
  gapY: number;
  gapHeight: number;
  passed: boolean;
  pearlY: number;
  pearlCollected: boolean;
}

const STORAGE_BEST_KEY = 'volna_wave_best_v1';
const STORAGE_MUTE_KEY = 'volna_wave_muted_v1';
const LOGICAL_WIDTH = 420;
const LOGICAL_HEIGHT = 270;
const PLAYER_X = 96;
const PLAYER_RADIUS = 13;
const GRAVITY = 880;
const JUMP_IMPULSE = -285;

function readBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_BEST_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function readMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function WaveArcadeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [phase, setPhase] = useState<ArcadePhase>('title');
  const [liveScore, setLiveScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [muted, setMuted] = useState<boolean>(readMuted);

  const phaseRef = useRef<ArcadePhase>('title');
  const playerYRef = useRef(LOGICAL_HEIGHT * 0.48);
  const playerVyRef = useRef(0);
  const trailRef = useRef<Array<{ x: number; y: number }>>([]);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const scoreRef = useRef(0);
  const bestScoreRef = useRef(bestScore);
  const mutedRef = useRef(muted);
  const wavePhaseRef = useRef(0);
  const spawnTimerRef = useRef(0);

  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const playTone = useCallback((kind: ToneKind) => {
    if (mutedRef.current || typeof window === 'undefined') {
      return;
    }
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      if (kind === 'jump') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(490, now + 0.08);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      } else if (kind === 'pass') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      } else if (kind === 'pearl') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_MUTE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const resetWorld = useCallback(() => {
    playerYRef.current = LOGICAL_HEIGHT * 0.46;
    playerVyRef.current = 0;
    trailRef.current = [];
    obstaclesRef.current = [];
    scoreRef.current = 0;
    spawnTimerRef.current = 0.65;
    setLiveScore(0);
    setIsNewRecord(false);
  }, []);

  const triggerGameOver = useCallback(() => {
    if (phaseRef.current !== 'playing') {
      return;
    }
    phaseRef.current = 'gameover';
    setPhase('gameover');
    const finalScore = scoreRef.current;
    if (finalScore > bestScoreRef.current) {
      bestScoreRef.current = finalScore;
      setBestScore(finalScore);
      setIsNewRecord(true);
      try {
        window.localStorage.setItem(STORAGE_BEST_KEY, String(finalScore));
      } catch {
        // Ignore storage errors
      }
    }
    playTone('gameover');
  }, [playTone]);

  const startOrJump = useCallback(() => {
    if (phaseRef.current === 'title' || phaseRef.current === 'gameover') {
      resetWorld();
      phaseRef.current = 'playing';
      setPhase('playing');
      playerVyRef.current = JUMP_IMPULSE * 0.85;
      playTone('jump');
      return;
    }
    if (phaseRef.current === 'playing') {
      playerVyRef.current = JUMP_IMPULSE;
      playTone('jump');
    }
  }, [playTone, resetWorld]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.code === 'ArrowUp') {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') {
          return;
        }
        event.preventDefault();
        startOrJump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [startOrJump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;

    let rafId = 0;
    let lastTime = performance.now();

    const spawnObstacle = () => {
      const gapHeight = Math.max(82, 104 - Math.min(22, scoreRef.current * 1.1));
      const margin = 36;
      const gapY =
        margin + Math.random() * (LOGICAL_HEIGHT - margin * 2 - gapHeight);
      obstaclesRef.current.push({
        x: LOGICAL_WIDTH + 32,
        width: 34,
        gapY,
        gapHeight,
        passed: false,
        pearlY: gapY + gapHeight * (0.35 + Math.random() * 0.3),
        pearlCollected: false,
      });
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      wavePhaseRef.current += dt * (phaseRef.current === 'playing' ? 2.6 : 1.3);

      // Update simulation
      if (phaseRef.current === 'playing') {
        const speed = 136 + Math.min(68, scoreRef.current * 2.5);
        playerVyRef.current += GRAVITY * dt;
        playerYRef.current += playerVyRef.current * dt;

        trailRef.current.push({ x: PLAYER_X, y: playerYRef.current });
        if (trailRef.current.length > 14) {
          trailRef.current.shift();
        }
        for (const pt of trailRef.current) {
          pt.x -= speed * dt * 0.55;
        }

        spawnTimerRef.current -= dt;
        if (spawnTimerRef.current <= 0) {
          spawnObstacle();
          spawnTimerRef.current = Math.max(1.22, 1.62 - scoreRef.current * 0.015);
        }

        // Ceiling / sea floor bounds
        if (
          playerYRef.current - PLAYER_RADIUS <= 4 ||
          playerYRef.current + PLAYER_RADIUS >= LOGICAL_HEIGHT - 16
        ) {
          triggerGameOver();
        }

        for (const obs of obstaclesRef.current) {
          obs.x -= speed * dt;

          // Score on passing column
          if (!obs.passed && obs.x + obs.width < PLAYER_X) {
            obs.passed = true;
            scoreRef.current += 1;
            setLiveScore(scoreRef.current);
            playTone('pass');
          }

          // Collect floating golden pearl inside gap
          if (!obs.pearlCollected) {
            const pearlX = obs.x + obs.width / 2;
            const dist = Math.hypot(
              PLAYER_X - pearlX,
              playerYRef.current - obs.pearlY,
            );
            if (dist < PLAYER_RADIUS + 9) {
              obs.pearlCollected = true;
              scoreRef.current += 2;
              setLiveScore(scoreRef.current);
              playTone('pearl');
            }
          }

          // Collision with brass reef pillars (forgiving 3px hitbox inset)
          const hitX =
            PLAYER_X + PLAYER_RADIUS - 3 > obs.x &&
            PLAYER_X - PLAYER_RADIUS + 3 < obs.x + obs.width;
          if (hitX) {
            const hitTop = playerYRef.current - PLAYER_RADIUS + 3 < obs.gapY;
            const hitBottom =
              playerYRef.current + PLAYER_RADIUS - 3 >
              obs.gapY + obs.gapHeight;
            if (hitTop || hitBottom) {
              triggerGameOver();
            }
          }
        }

        obstaclesRef.current = obstaclesRef.current.filter(
          (obs) => obs.x + obs.width > -30,
        );
      } else if (phaseRef.current === 'title') {
        playerYRef.current =
          LOGICAL_HEIGHT * 0.46 + Math.sin(wavePhaseRef.current * 2) * 8;
      }

      // Draw frame
      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep night sea gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
      bgGrad.addColorStop(0, '#0c1018');
      bgGrad.addColorStop(0.65, '#131d2d');
      bgGrad.addColorStop(1, '#19283c');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle horizon glow
      const glow = ctx.createRadialGradient(
        LOGICAL_WIDTH * 0.72,
        LOGICAL_HEIGHT * 0.28,
        8,
        LOGICAL_WIDTH * 0.72,
        LOGICAL_HEIGHT * 0.28,
        140,
      );
      glow.addColorStop(0, 'rgba(197, 160, 89, 0.18)');
      glow.addColorStop(1, 'rgba(197, 160, 89, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Parallax wave ribbons
      const drawWave = (
        yBase: number,
        amp: number,
        speedMult: number,
        color: string,
      ) => {
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_HEIGHT);
        for (let x = 0; x <= LOGICAL_WIDTH; x += 12) {
          const y =
            yBase +
            Math.sin(x * 0.025 + wavePhaseRef.current * speedMult) * amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      drawWave(LOGICAL_HEIGHT - 30, 5, 0.8, 'rgba(197, 160, 89, 0.09)');
      drawWave(LOGICAL_HEIGHT - 16, 4, 1.35, 'rgba(197, 160, 89, 0.16)');

      // Draw pillars & pearls
      for (const obs of obstaclesRef.current) {
        const pillarGrad = ctx.createLinearGradient(
          obs.x,
          0,
          obs.x + obs.width,
          0,
        );
        pillarGrad.addColorStop(0, '#2a2216');
        pillarGrad.addColorStop(0.5, '#6e5630');
        pillarGrad.addColorStop(1, '#362a18');

        // Top pillar
        ctx.fillStyle = pillarGrad;
        ctx.fillRect(obs.x, 0, obs.width, obs.gapY);
        ctx.fillStyle = '#d4b375';
        ctx.fillRect(obs.x - 2, obs.gapY - 5, obs.width + 4, 5);

        // Bottom pillar
        const bottomY = obs.gapY + obs.gapHeight;
        ctx.fillStyle = pillarGrad;
        ctx.fillRect(obs.x, bottomY, obs.width, LOGICAL_HEIGHT - bottomY);
        ctx.fillStyle = '#d4b375';
        ctx.fillRect(obs.x - 2, bottomY, obs.width + 4, 5);

        // Golden bonus pearl
        if (!obs.pearlCollected) {
          const px = obs.x + obs.width / 2;
          const py =
            obs.pearlY + Math.sin(wavePhaseRef.current * 3 + obs.x * 0.03) * 3;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#f3e1b9';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#c5a059';
          ctx.stroke();
        }
      }

      // Player glowing wave trail
      if (trailRef.current.length > 1) {
        ctx.beginPath();
        for (let i = 0; i < trailRef.current.length; i += 1) {
          const pt = trailRef.current[i];
          if (i === 0) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.strokeStyle = 'rgba(243, 225, 185, 0.35)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Player brass medallion
      const py = playerYRef.current;
      ctx.save();
      ctx.translate(PLAYER_X, py);
      const tilt = Math.max(-0.45, Math.min(0.55, playerVyRef.current / 520));
      ctx.rotate(tilt);

      const orbGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, PLAYER_RADIUS);
      orbGrad.addColorStop(0, '#fbf3e2');
      orbGrad.addColorStop(0.55, '#c5a059');
      orbGrad.addColorStop(1, '#8b682c');
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = orbGrad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.stroke();

      // Inner wave glyph
      ctx.beginPath();
      ctx.moveTo(-6, 1);
      ctx.quadraticCurveTo(-3, -4, 0, 0);
      ctx.quadraticCurveTo(3, 4, 6, -1);
      ctx.strokeStyle = '#111317';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      ctx.restore();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [playTone, triggerGameOver]);

  return (
    <div className="space-y-3.5">
      {/* Compact stats + sound toggle bar */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
          <Waves
            className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>
            Личный рекорд:{' '}
            <strong className="font-semibold text-[var(--accent-gold-strong)] tabular-nums">
              {bestScore}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
        >
          {muted ? (
            <>
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Без звука</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
              <span>Звук вкл.</span>
            </>
          )}
        </button>
      </div>

      {/* Dark-locked responsive canvas stage */}
      <div
        data-theme-lock="dark"
        className="relative overflow-hidden rounded-2xl border border-[#c5a059]/35 bg-[#0c1018] shadow-lg select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.preventDefault();
            startOrJump();
          }}
          className="block aspect-[420/270] w-full cursor-pointer touch-none"
        />

        {/* Live score pill */}
        {phase === 'playing' ? (
          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-white/15 bg-[#111317]/75 px-3 py-1 text-xs font-bold text-[#f3e1b9] tabular-nums backdrop-blur-xs">
            <span>Счёт: {liveScore}</span>
          </div>
        ) : null}

        {/* Title overlay */}
        {phase === 'title' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0c1018]/60 p-4 text-center backdrop-blur-[2px]">
            <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
              Поймай Волну
            </h3>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/80">
              Удерживайте медальон «Волны» на курсе между рифами и собирайте
              золотые капли (+2). Нажмите на экран или Пробел.
            </p>
            <button
              type="button"
              onClick={startOrJump}
              className="lounge-gold-cta mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-lg transition-opacity hover:opacity-95 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Поплыли</span>
            </button>
          </div>
        ) : null}

        {/* Game over overlay */}
        {phase === 'gameover' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0c1018]/80 p-4 text-center backdrop-blur-xs">
            <p className="text-[11px] font-semibold tracking-wider text-[#c5a059] uppercase">
              Заплыв завершён
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-[#f3e1b9] tabular-nums">
              {liveScore}{' '}
              <span className="text-base font-medium text-white/65">очков</span>
            </p>

            {isNewRecord && liveScore > 0 ? (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#c5a059]/45 bg-[#c5a059]/15 px-3 py-1 text-xs font-semibold text-[#f3e1b9]">
                <Trophy className="h-3.5 w-3.5 text-[#c5a059]" aria-hidden="true" />
                <span>Новый личный рекорд!</span>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={startOrJump}
                className="lounge-gold-cta inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-5 text-xs font-semibold transition-opacity hover:opacity-95"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ещё заплыв</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <p className="text-center text-[11px] text-[var(--ink-muted)]">
        Управление: касание экрана, клик мышью или клавиша Пробел / Стрелка вверх
      </p>
    </div>
  );
}
