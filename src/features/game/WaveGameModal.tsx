import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Play, RotateCcw, Trophy, X } from 'lucide-react';
import { lockBodyScroll, unlockBodyScroll } from '../../utils/bodyScrollLock';

interface WaveGameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GamePhase = 'title' | 'playing' | 'gameover';

interface Gate {
  x: number;
  width: number;
  gapY: number;
  gapHeight: number;
  passed: boolean;
  flash: number;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingScore {
  x: number;
  y: number;
  life: number;
  text: string;
}

interface AmbientMote {
  x: number;
  y: number;
  speed: number;
  radius: number;
  alpha: number;
}

interface GameWorld {
  phase: GamePhase;
  width: number;
  height: number;
  playerX: number;
  playerY: number;
  playerVy: number;
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  speed: number;
  gapHeight: number;
  spawnTimer: number;
  elapsed: number;
  shakeTime: number;
  gates: Gate[];
  trail: TrailPoint[];
  particles: SplashParticle[];
  popups: FloatingScore[];
  motes: AmbientMote[];
}

const BEST_SCORE_STORAGE_KEY = 'volna_lounge_wave_best_v1';
const BASE_SPEED = 155;
const MAX_SPEED = 295;
const SPEED_STEP = 5.5;
const BASE_GAP = 156;
const MIN_GAP = 102;
const GAP_STEP = 2.4;
const GRAVITY = 820;
const LIFT_IMPULSE = -305;
const PLAYER_HIT_RADIUS = 9.5;
const GATE_WIDTH = 44;

function readBestScore(): number {
  if (typeof window === 'undefined') {
    return 0;
  }
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage issues in private browsing
  }
}

function createAmbientMotes(width: number, height: number): AmbientMote[] {
  const motes: AmbientMote[] = [];
  for (let i = 0; i < 24; i += 1) {
    motes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: 14 + Math.random() * 26,
      radius: 1 + Math.random() * 2,
      alpha: 0.12 + Math.random() * 0.22,
    });
  }
  return motes;
}

function createInitialWorld(
  width: number,
  height: number,
  bestScore: number,
): GameWorld {
  return {
    phase: 'title',
    width,
    height,
    playerX: Math.round(width * 0.27),
    playerY: Math.round(height * 0.5),
    playerVy: 0,
    score: 0,
    bestScore,
    isNewRecord: false,
    speed: BASE_SPEED,
    gapHeight: BASE_GAP,
    spawnTimer: 0.9,
    elapsed: 0,
    shakeTime: 0,
    gates: [],
    trail: [],
    particles: [],
    popups: [],
    motes: createAmbientMotes(width, height),
  };
}

function spawnSplash(
  world: GameWorld,
  x: number,
  y: number,
  count: number,
  spreadSpeed: number,
  palette: readonly string[],
): void {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.35 + Math.random() * 0.85) * spreadSpeed;
    const maxLife = 0.28 + Math.random() * 0.36;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed - world.speed * 0.22,
      vy: Math.sin(angle) * speed,
      radius: 1.8 + Math.random() * 2.8,
      life: maxLife,
      maxLife,
      color: palette[i % palette.length] ?? '#f3e1b9',
    });
  }
}

function spawnGate(world: GameWorld): void {
  const margin = 52;
  const halfGap = world.gapHeight * 0.5;
  const minCenter = margin + halfGap;
  const maxCenter = Math.max(minCenter + 12, world.height - margin - halfGap);

  const prevGate = world.gates[world.gates.length - 1];
  let gapY = minCenter + Math.random() * (maxCenter - minCenter);

  // Keep consecutive vertical delta reachable and smooth
  if (prevGate) {
    const maxDelta = world.height * 0.36;
    const clampedLow = Math.max(minCenter, prevGate.gapY - maxDelta);
    const clampedHigh = Math.min(maxCenter, prevGate.gapY + maxDelta);
    gapY = clampedLow + Math.random() * Math.max(10, clampedHigh - clampedLow);
  }

  world.gates.push({
    x: world.width + GATE_WIDTH,
    width: GATE_WIDTH,
    gapY,
    gapHeight: world.gapHeight,
    passed: false,
    flash: 0,
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderWorld(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const { width, height } = world;
  ctx.save();

  if (world.shakeTime > 0) {
    const intensity = (world.shakeTime / 0.16) * 5;
    ctx.translate(
      (Math.random() - 0.5) * intensity * 2,
      (Math.random() - 0.5) * intensity * 2,
    );
  }

  // 1. Midnight lounge navy gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0f1624');
  bg.addColorStop(0.52, '#16243b');
  bg.addColorStop(1, '#10141c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative background wave silhouettes
  ctx.save();
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.beginPath();
    const baseY = height * (0.64 + layer * 0.16);
    const amp = 10 + layer * 6;
    const freq = 0.015 - layer * 0.003;
    const phaseShift = world.elapsed * (1.2 + layer * 0.6);
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 12) {
      const y = baseY + Math.sin(x * freq + phaseShift) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle =
      layer === 0 ? 'rgba(52, 211, 153, 0.04)' : 'rgba(197, 160, 89, 0.045)';
    ctx.fill();
  }
  ctx.restore();

  // Ambient drifting motes
  for (const mote of world.motes) {
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(243, 225, 185, ${mote.alpha.toFixed(2)})`;
    ctx.fill();
  }

  // 2. Golden Gates
  for (const gate of world.gates) {
    const halfGap = gate.gapHeight * 0.5;
    const topHeight = Math.max(0, gate.gapY - halfGap);
    const bottomY = gate.gapY + halfGap;
    const bottomHeight = Math.max(0, height - bottomY);

    const pillarGrad = ctx.createLinearGradient(
      gate.x,
      0,
      gate.x + gate.width,
      0,
    );
    pillarGrad.addColorStop(0, '#7c5d26');
    pillarGrad.addColorStop(0.45, '#c5a059');
    pillarGrad.addColorStop(0.7, '#f3e1b9');
    pillarGrad.addColorStop(1, '#8d692c');

    // Subtle golden beam inside the pass-through opening
    const beamAlpha = gate.flash > 0 ? 0.24 * gate.flash : 0.06;
    ctx.fillStyle = `rgba(243, 225, 185, ${beamAlpha.toFixed(3)})`;
    ctx.fillRect(gate.x + 8, topHeight, gate.width - 16, gate.gapHeight);

    ctx.fillStyle = pillarGrad;
    ctx.strokeStyle = 'rgba(243, 225, 185, 0.42)';
    ctx.lineWidth = 1;

    if (topHeight > 4) {
      drawRoundedRectPath(ctx, gate.x + 4, -8, gate.width - 8, topHeight + 8, 8);
      ctx.fill();
      ctx.stroke();

      // Golden cap at top lip
      drawRoundedRectPath(
        ctx,
        gate.x,
        Math.max(0, topHeight - 13),
        gate.width,
        13,
        6,
      );
      ctx.fill();
      ctx.stroke();
    }

    if (bottomHeight > 4) {
      drawRoundedRectPath(
        ctx,
        gate.x + 4,
        bottomY,
        gate.width - 8,
        bottomHeight + 8,
        8,
      );
      ctx.fill();
      ctx.stroke();

      // Golden cap at bottom lip
      drawRoundedRectPath(ctx, gate.x, bottomY, gate.width, 13, 6);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Wave ribbon trail (turquoise -> warm gold)
  if (world.trail.length > 2) {
    const first = world.trail[0]!;
    const last = world.trail[world.trail.length - 1]!;

    // Outer turquoise/gold glow
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const glowGrad = ctx.createLinearGradient(
      first.x,
      first.y,
      last.x,
      last.y,
    );
    glowGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
    glowGrad.addColorStop(0.55, 'rgba(52, 211, 153, 0.32)');
    glowGrad.addColorStop(1, 'rgba(243, 225, 185, 0.55)');

    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < world.trail.length - 1; i += 1) {
      const curr = world.trail[i]!;
      const next = world.trail[i + 1]!;
      ctx.quadraticCurveTo(
        curr.x,
        curr.y,
        (curr.x + next.x) * 0.5,
        (curr.y + next.y) * 0.5,
      );
    }
    ctx.lineTo(last.x, last.y);
    ctx.strokeStyle = glowGrad;
    ctx.lineWidth = 16;
    ctx.stroke();

    // Inner bright wave ribbon
    const ribbonGrad = ctx.createLinearGradient(
      first.x,
      first.y,
      last.x,
      last.y,
    );
    ribbonGrad.addColorStop(0, 'rgba(45, 212, 191, 0.05)');
    ribbonGrad.addColorStop(0.45, '#2dd4bf');
    ribbonGrad.addColorStop(0.8, '#c5a059');
    ribbonGrad.addColorStop(1, '#fff6df');

    ctx.strokeStyle = ribbonGrad;
    ctx.lineWidth = 5.5;
    ctx.stroke();

    // Secondary delicate crest harmonic
    ctx.beginPath();
    ctx.moveTo(first.x, first.y - 3);
    for (let i = 1; i < world.trail.length; i += 1) {
      const pt = world.trail[i]!;
      const waveOffset = Math.sin(world.elapsed * 14 + i * 0.55) * 3.5;
      ctx.lineTo(pt.x, pt.y + waveOffset);
    }
    ctx.strokeStyle = 'rgba(243, 225, 185, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Splash particles
  for (const particle of world.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = particle.color;
    ctx.fill();
    ctx.restore();
  }

  // 5. Sculpted breaking ocean wave crest sprite
  ctx.save();
  const tilt = Math.max(-0.42, Math.min(0.48, world.playerVy / 540));
  ctx.translate(world.playerX, world.playerY);
  ctx.rotate(tilt);

  // Soft aquatic-champagne glow behind the wave
  const halo = ctx.createRadialGradient(-2, 0, 3, -2, 0, 28);
  halo.addColorStop(0, 'rgba(243, 225, 185, 0.55)');
  halo.addColorStop(0.42, 'rgba(45, 212, 191, 0.34)');
  halo.addColorStop(0.75, 'rgba(14, 165, 233, 0.14)');
  halo.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(-2, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  // Main curling wave silhouette (rising from left trough -> tall arching crest -> curling spiral lip -> concave barrel)
  ctx.beginPath();
  ctx.moveTo(-21, 9.5);
  ctx.bezierCurveTo(-12, 8.5, -5.5, -13.5, 8.5, -12.5);
  ctx.bezierCurveTo(17.5, -11.8, 21.5, -3, 14.2, 1.4);
  ctx.bezierCurveTo(10.2, 3.6, 6.2, 0.6, 8.8, -2.8);
  ctx.bezierCurveTo(10.6, -5.1, 8.2, -7.2, 5.2, -6.2);
  ctx.bezierCurveTo(-1.2, -4, -3.2, 5.8, 7.6, 9.2);
  ctx.bezierCurveTo(0.2, 11.8, -11.5, 11.8, -21, 9.5);
  ctx.closePath();

  const waveBodyGrad = ctx.createLinearGradient(-18, 10, 16, -12);
  waveBodyGrad.addColorStop(0, '#0f766e');
  waveBodyGrad.addColorStop(0.35, '#14b8a6');
  waveBodyGrad.addColorStop(0.7, '#5eead4');
  waveBodyGrad.addColorStop(1, '#f3e1b9');
  ctx.fillStyle = waveBodyGrad;
  ctx.fill();

  // Crisp subtle golden-aqua outline for unmistakable wave contour
  ctx.strokeStyle = 'rgba(255, 248, 231, 0.72)';
  ctx.lineWidth = 1.15;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Inner water flow ribs following the sweeping wave curvature
  ctx.beginPath();
  ctx.moveTo(-14.5, 8.2);
  ctx.bezierCurveTo(-7.5, 5.8, -2.2, -8.5, 8.2, -9.2);
  ctx.bezierCurveTo(12.8, -9.5, 15.2, -5.8, 13.4, -2.5);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-9.5, 8.6);
  ctx.bezierCurveTo(-5, 6.2, -2.5, -1.5, 3.8, -4.4);
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.5)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Bright frothy foam crest highlight along the upper lip & curl
  ctx.beginPath();
  ctx.moveTo(-6.5, -2.5);
  ctx.bezierCurveTo(-1.5, -10.2, 5.5, -12.6, 11.5, -11.6);
  ctx.bezierCurveTo(16.8, -10.6, 18.8, -4.6, 15.2, -0.5);
  ctx.strokeStyle = '#fff8e7';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Animated sea-spray foam droplets breaking off the curling crest
  const bob = Math.sin(world.elapsed * 11) * 1.4;
  const sprayDots = [
    { x: 18.5, y: -9.5 + bob * 0.7, r: 2.1, alpha: 0.92 },
    { x: 22.2, y: -4.8 - bob * 0.6, r: 1.5, alpha: 0.8 },
    { x: 13.5, y: -14.8 - bob * 0.5, r: 1.35, alpha: 0.75 },
  ];
  for (const dot of sprayDots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 248, 231, ${dot.alpha})`;
    ctx.fill();
  }

  ctx.restore();

  // 6. Floating "+1" popups
  for (const popup of world.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, popup.life);
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#f3e1b9';
    ctx.textAlign = 'center';
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  }

  ctx.restore();
}

export function WaveGameModal({ isOpen, onClose }: WaveGameModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<GameWorld | null>(null);
  const rafRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  const applyWaveLift = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.phase !== 'playing') {
      return;
    }
    world.playerVy = LIFT_IMPULSE;
    spawnSplash(world, world.playerX - 6, world.playerY + 4, 8, 110, [
      '#34d399',
      '#2dd4bf',
      '#f3e1b9',
      '#c5a059',
    ]);
  }, []);

  const startGame = useCallback(() => {
    const world = worldRef.current;
    if (!world) {
      return;
    }
    world.phase = 'playing';
    world.playerY = world.height * 0.48;
    world.playerVy = LIFT_IMPULSE * 0.85;
    world.score = 0;
    world.isNewRecord = false;
    world.speed = BASE_SPEED;
    world.gapHeight = BASE_GAP;
    world.gates = [];
    world.particles = [];
    world.popups = [];
    world.trail = [];
    world.spawnTimer = 0.85;
    world.shakeTime = 0;

    for (let i = 0; i < 16; i += 1) {
      world.trail.push({
        x: world.playerX - 10 - (15 - i) * 7,
        y: world.playerY + 7,
      });
    }

    spawnSplash(world, world.playerX, world.playerY, 12, 130, [
      '#34d399',
      '#f3e1b9',
      '#c5a059',
    ]);

    setScore(0);
    setIsNewRecord(false);
    setPhase('playing');
  }, []);

  // Body scroll lock & keyboard listeners (Escape closes, Space lifts wave)
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    lockBodyScroll();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.code === 'Space' || event.key === ' ' || event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        const world = worldRef.current;
        if (!world) {
          return;
        }
        if (world.phase === 'playing') {
          applyWaveLift();
        } else {
          startGame();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });

    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, applyWaveLift, startGame]);

  // Canvas resize + requestAnimationFrame deltaTime loop
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const initialBest = readBestScore();
    setBestScore(initialBest);

    const setupSize = () => {
      const rect = container.getBoundingClientRect();
      const logicalW = Math.max(280, Math.round(rect.width));
      const logicalH = Math.max(360, Math.min(440, Math.round(rect.height)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
      canvas.style.width = `${logicalW}px`;
      canvas.style.height = `${logicalH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!worldRef.current) {
        worldRef.current = createInitialWorld(logicalW, logicalH, initialBest);
      } else {
        worldRef.current.width = logicalW;
        worldRef.current.height = logicalH;
        worldRef.current.playerX = Math.round(logicalW * 0.27);
        worldRef.current.playerY = Math.min(
          logicalH - 24,
          Math.max(24, worldRef.current.playerY),
        );
      }
    };

    setupSize();
    const resizeObserver = new ResizeObserver(() => setupSize());
    resizeObserver.observe(container);

    let lastTimestamp = performance.now();

    const triggerGameOver = (world: GameWorld) => {
      world.phase = 'gameover';
      world.shakeTime = 0.16;
      spawnSplash(world, world.playerX, world.playerY, 22, 190, [
        '#f3e1b9',
        '#c5a059',
        '#f87171',
        '#34d399',
      ]);
      if (world.score > world.bestScore) {
        world.bestScore = world.score;
        world.isNewRecord = true;
        writeBestScore(world.bestScore);
        setBestScore(world.bestScore);
        setIsNewRecord(true);
      }
      setPhase('gameover');
    };

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTimestamp) / 1000, 0), 0.05);
      lastTimestamp = now;

      const world = worldRef.current;
      if (world) {
        world.elapsed += dt;

        if (world.shakeTime > 0) {
          world.shakeTime = Math.max(0, world.shakeTime - dt);
        }

        // Ambient motes
        for (const mote of world.motes) {
          mote.x -= mote.speed * dt;
          if (mote.x < -6) {
            mote.x = world.width + 6;
            mote.y = Math.random() * world.height;
          }
        }

        if (world.phase === 'title') {
          // Smooth idle floating wave preview
          world.playerY =
            world.height * 0.48 + Math.sin(world.elapsed * 2.8) * 16;
          for (const pt of world.trail) {
            pt.x -= 115 * dt;
          }
          world.trail.push({ x: world.playerX - 10, y: world.playerY + 7 });
          while (world.trail.length > 34) {
            world.trail.shift();
          }
        } else if (world.phase === 'playing') {
          // Physics integration (deltaTime normalized for 60Hz & 120Hz)
          world.playerVy += GRAVITY * dt;
          world.playerY += world.playerVy * dt;

          // Update trail
          for (const pt of world.trail) {
            pt.x -= world.speed * dt;
          }
          world.trail.push({ x: world.playerX - 10, y: world.playerY + 7 });
          while (world.trail.length > 32) {
            world.trail.shift();
          }

          // Spawn gates with spacing scaling slightly with speed
          world.spawnTimer -= dt;
          if (world.spawnTimer <= 0) {
            spawnGate(world);
            const targetSpacing = Math.max(210, 260 - world.score * 1.4);
            world.spawnTimer = targetSpacing / world.speed;
          }

          // Move gates, score & collision check
          for (const gate of world.gates) {
            gate.x -= world.speed * dt;
            if (gate.flash > 0) {
              gate.flash = Math.max(0, gate.flash - dt * 2.4);
            }

            // Scored when wave passes center of gate
            if (!gate.passed && gate.x + gate.width * 0.5 < world.playerX) {
              gate.passed = true;
              gate.flash = 1;
              world.score += 1;
              world.speed = Math.min(
                MAX_SPEED,
                BASE_SPEED + world.score * SPEED_STEP,
              );
              world.gapHeight = Math.max(
                MIN_GAP,
                BASE_GAP - world.score * GAP_STEP,
              );

              if (world.score > world.bestScore) {
                world.bestScore = world.score;
                world.isNewRecord = true;
                writeBestScore(world.bestScore);
                setBestScore(world.bestScore);
                setIsNewRecord(true);
              }
              setScore(world.score);

              world.popups.push({
                x: world.playerX + 12,
                y: world.playerY - 18,
                life: 1,
                text: '+1',
              });
              spawnSplash(world, world.playerX, world.playerY, 10, 140, [
                '#f3e1b9',
                '#c5a059',
                '#34d399',
              ]);
            }

            // Collision with top or bottom golden pillar
            const halfGap = gate.gapHeight * 0.5;
            const gapTop = gate.gapY - halfGap;
            const gapBottom = gate.gapY + halfGap;

            const withinX =
              world.playerX + PLAYER_HIT_RADIUS > gate.x + 3 &&
              world.playerX - PLAYER_HIT_RADIUS < gate.x + gate.width - 3;

            if (
              withinX &&
              (world.playerY - PLAYER_HIT_RADIUS < gapTop ||
                world.playerY + PLAYER_HIT_RADIUS > gapBottom)
            ) {
              triggerGameOver(world);
              break;
            }
          }

          // Remove off-screen gates
          world.gates = world.gates.filter((gate) => gate.x + gate.width > -20);

          // Top / bottom boundary collision
          if (
            world.phase === 'playing' &&
            (world.playerY - PLAYER_HIT_RADIUS < 4 ||
              world.playerY + PLAYER_HIT_RADIUS > world.height - 4)
          ) {
            triggerGameOver(world);
          }
        }

        // Update particles
        for (const p of world.particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 180 * dt;
          p.life -= dt;
        }
        world.particles = world.particles.filter((p) => p.life > 0);

        // Update floating popups
        for (const popup of world.popups) {
          popup.y -= 42 * dt;
          popup.life -= dt * 1.4;
        }
        world.popups = world.popups.filter((popup) => popup.life > 0);

        renderWorld(ctx, world);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      resizeObserver.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      worldRef.current = null;
      setPhase('title');
      setScore(0);
      setIsNewRecord(false);
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleCanvasPointerDown = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    const world = worldRef.current;
    if (!world) {
      return;
    }
    if (world.phase === 'playing') {
      applyWaveLift();
    }
  };

  const handleStartButtonClick = (
    event: ReactMouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();
    startGame();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wave-game-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Закрыть мини-игру"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
      />

      {/* Modal card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.12] bg-[#171b22] shadow-2xl shadow-black/70 pb-safe md:max-w-lg md:rounded-2xl md:border md:pb-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
          <div className="min-w-0">
            <h2
              id="wave-game-title"
              className="font-display text-2xl font-bold leading-tight text-[#f3e1b9]"
            >
              Мини-игра «Волна»
            </h2>
            <p className="text-xs text-white/55">
              Проведите волну сквозь золотые ворота
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#c5a059]/30 bg-[#1c212b] px-2.5 py-1.5 text-xs">
              <Trophy
                className="h-3.5 w-3.5 text-[#c5a059]"
                aria-hidden="true"
              />
              <span className="font-semibold text-[#f3e1b9] tabular-nums">
                {bestScore}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть игру"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Game Canvas viewport (always midnight ocean theme) */}
        <div
          ref={containerRef}
          data-theme-lock="dark"
          className="relative h-[390px] w-full select-none overflow-hidden bg-[#10141c] sm:h-[420px]"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            className="block h-full w-full touch-none cursor-pointer"
          />

          {/* Live score HUD */}
          {phase === 'playing' ? (
            <div className="pointer-events-none absolute top-3.5 inset-x-0 flex justify-center">
              <div className="rounded-xl border border-white/[0.12] bg-[#111317]/65 px-4 py-1 backdrop-blur-xs">
                <span className="font-display text-3xl font-bold text-[#f3e1b9] tabular-nums">
                  {score}
                </span>
              </div>
            </div>
          ) : null}

          {/* Title overlay */}
          {phase === 'title' ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#0f1520]/55 px-6 text-center backdrop-blur-[2px]"
            >
              <p className="font-display text-3xl font-bold text-[#f3e1b9]">
                Поймайте ритм волны
              </p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-white/75">
                Нажимайте на экран или клавишу «Пробел», чтобы поднимать волну и
                проходить сквозь золотые ворота. Постепенно скорость растёт, а
                проём сужается.
              </p>

              <button
                type="button"
                onClick={handleStartButtonClick}
                className="mt-5 flex min-h-[48px] min-w-[190px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-6 text-sm font-semibold text-[#111317] shadow-lg shadow-black/40 transition-opacity hover:opacity-95 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Старт</span>
              </button>
            </div>
          ) : null}

          {/* Game over overlay */}
          {phase === 'gameover' ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#0f1520]/70 px-6 text-center backdrop-blur-xs"
            >
              {isNewRecord ? (
                <span className="mb-2 rounded-lg border border-[#34d399]/40 bg-[#34d399]/15 px-3 py-1 text-xs font-semibold text-[#34d399]">
                  Новый рекорд!
                </span>
              ) : null}

              <p className="font-display text-3xl font-bold text-[#f3e1b9]">
                Волна остановлена
              </p>

              <div className="mt-3 flex items-center gap-4 rounded-xl border border-white/[0.1] bg-[#171b22]/90 px-5 py-3">
                <div>
                  <p className="text-[11px] text-white/50">Счёт</p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums">
                    {score}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/[0.1]" aria-hidden="true" />
                <div>
                  <p className="text-[11px] text-white/50">Рекорд</p>
                  <p className="font-display text-3xl font-bold text-[#f3e1b9] tabular-nums">
                    {bestScore}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartButtonClick}
                className="mt-5 flex min-h-[48px] min-w-[190px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-6 text-sm font-semibold text-[#111317] shadow-lg shadow-black/40 transition-opacity hover:opacity-95 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Ещё раз</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Footer hint */}
        <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#141820] px-4 py-2.5 text-[11px] text-white/50">
          <span>Управление: тап по экрану или Пробел</span>
          <span className="tabular-nums">Рекорд сохраняется локально</span>
        </div>
      </div>
    </div>
  );
}

export default WaveGameModal;
