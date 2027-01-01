import {type ComponentType, type PointerEvent, useEffect, useRef, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {navigate} from '../utils/router';

interface GrainParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  color: string;
}

interface SandRevealCardProps {
  roomKey: 'objects' | 'dispatches' | 'races' | 'blunders';
  href: string;
  icon: ComponentType<{className?: string}>;
  accent: string;
  label: string;
  title: string;
  desc: string;
  stat: string;
}

function buildSandTexture(width: number, height: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Warm sunlit archival travertine sand veil (~86% opacity so silhouette gently peeks through)
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, 'rgba(235, 227, 212, 0.9)');
  grad.addColorStop(0.55, 'rgba(221, 209, 188, 0.86)');
  grad.addColorStop(1, 'rgba(232, 223, 205, 0.9)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal windswept dune ripples
  ctx.strokeStyle = 'rgba(142, 97, 52, 0.16)';
  ctx.lineWidth = 1.2;
  for (let y = 14; y < height; y += 16) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const wave = Math.sin(x * 0.025 + y * 0.12) * 3.5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Deterministic matte espresso / umber / ochre mineral sand grains
  let seed = width * 79 + height * 31 + 17;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const palette = [
    'rgba(83, 58, 36, 0.28)',
    'rgba(142, 97, 52, 0.26)',
    'rgba(42, 30, 20, 0.2)',
    'rgba(184, 148, 98, 0.26)',
  ];
  const grainCount = Math.min(2200, Math.floor((width * height) / 36));
  for (let i = 0; i < grainCount; i++) {
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    const gx = rand() * width;
    const gy = rand() * height;
    const gr = 0.7 + rand() * 1.4;
    ctx.fillRect(gx, gy, gr, gr);
  }

  return off;
}

export function SandRevealCard({
  roomKey,
  href,
  icon: Icon,
  accent,
  label,
  title,
  desc,
  stat,
}: SandRevealCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sandPatternRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<GrainParticle[]>([]);
  const rafRef = useRef<number>(0);
  const refillFramesRef = useRef<number>(0);
  const isHoveredRef = useRef<boolean>(false);
  const lastBrushRef = useRef<{x: number; y: number} | null>(null);

  const [tilt, setTilt] = useState({rx: 0, ry: 0, gx: 50, gy: 50, hovering: false});
  const [disableSandCanvas, setDisableSandCanvas] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const coarse =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
    if (reduced || coarse) {
      setDisableSandCanvas(true);
    }
  }, []);

  useEffect(() => {
    if (disableSandCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const initBuffer = () => {
      const w = Math.max(parent.clientWidth, 1);
      const h = Math.max(parent.clientHeight, 1);
      if (canvas.width === w && canvas.height === h && sandPatternRef.current) return;
      canvas.width = w;
      canvas.height = h;
      const pattern = buildSandTexture(w, h);
      sandPatternRef.current = pattern;
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, w, h);
      ctx?.drawImage(pattern, 0, 0);
    };

    initBuffer();
    const ro = new ResizeObserver(initBuffer);
    ro.observe(parent);

    return () => {
      ro.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [disableSandCanvas]);

  const startLoop = () => {
    if (rafRef.current) return;

    const tick = () => {
      const canvas = canvasRef.current;
      const pattern = sandPatternRef.current;
      if (!canvas || !pattern) {
        rafRef.current = 0;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = 0;
        return;
      }

      // Gently restore sand over ~1.8s when idle or trailing behind cursor
      if (refillFramesRef.current > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = isHoveredRef.current ? 0.022 : 0.048;
        ctx.drawImage(pattern, 0, 0);
        ctx.restore();
        if (!isHoveredRef.current) {
          refillFramesRef.current -= 1;
        }
      }

      // Update tiny flying sand particles knocked loose by the cursor
      const parts = particlesRef.current;
      if (parts.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.94;
          p.vy = p.vy * 0.94 + 0.06;
          p.life -= 0.032;
          if (p.life <= 0) {
            parts.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.life * 0.85;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (refillFramesRef.current <= 0 && !isHoveredRef.current && parts.length === 0) {
        // Snap cleanly back to pristine sand texture for 0% idle CPU
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(pattern, 0, 0);
        rafRef.current = 0;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const brushAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || disableSandCanvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(rect.width, 1)) * canvas.width;
    const y = ((clientY - rect.top) / Math.max(rect.height, 1)) * canvas.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prev = lastBrushRef.current;
    const dx = prev ? x - prev.x : 0;
    const dy = prev ? y - prev.y : 0;
    lastBrushRef.current = {x, y};

    // Multi-lobed organic feathered eraser mask revealing artwork beneath sand
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 3; k++) {
      const ox = (Math.random() - 0.5) * 26;
      const oy = (Math.random() - 0.5) * 22;
      const r = 34 + Math.random() * 20;
      const g = ctx.createRadialGradient(x + ox, y + oy, r * 0.12, x + ox, y + oy, r);
      g.addColorStop(0, 'rgba(0,0,0,0.92)');
      g.addColorStop(0.58, 'rgba(0,0,0,0.45)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Spawn 3 subtle flying mineral sand grains
    const colors = ['#8e6134', '#533a24', '#bb582a'];
    for (let s = 0; s < 3; s++) {
      if (particlesRef.current.length > 48) break;
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: dx * 0.12 + (Math.random() - 0.5) * 2.2,
        vy: dy * 0.12 + (Math.random() - 0.5) * 2.2 - 0.4,
        r: 0.9 + Math.random() * 1.4,
        life: 0.9,
        color: colors[s % colors.length],
      });
    }

    refillFramesRef.current = 110;
    startLoop();
  };

  const handlePointerEnter = (e: PointerEvent<HTMLButtonElement>) => {
    isHoveredRef.current = true;
    lastBrushRef.current = null;
    if (!disableSandCanvas) {
      brushAt(e.clientX, e.clientY);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1);

    if (!disableSandCanvas) {
      setTilt({
        rx: (0.5 - ny) * 6,
        ry: (nx - 0.5) * 6,
        gx: nx * 100,
        gy: ny * 100,
        hovering: true,
      });
      brushAt(e.clientX, e.clientY);
    }
  };

  const handlePointerLeave = () => {
    isHoveredRef.current = false;
    lastBrushRef.current = null;
    setTilt({rx: 0, ry: 0, gx: 50, gy: 50, hovering: false});
    if (!disableSandCanvas && refillFramesRef.current > 0) {
      startLoop();
    }
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => navigate(href)}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: tilt.hovering
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)',
      }}
      className="group relative text-left bg-white border border-[#e6e3dd] rounded-2xl overflow-hidden hover:border-[#8e6134] hover:shadow-[0_22px_40px_-24px_rgba(28,25,23,0.26)] transition-[transform,box-shadow,border-color] duration-200 ease-out cursor-pointer flex flex-col h-full will-change-transform"
    >
      {/* Top interactive sand-reveal museum artwork frame */}
      <div className="relative h-44 w-full overflow-hidden bg-[#ede6d8]">
        {!imgFailed && (
          <img
            src={`/museum/${roomKey}.jpg`}
            alt={`${title} archival museum artwork`}
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        )}

        {disableSandCanvas ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#f2ede3]/45 via-transparent to-transparent"
          />
        ) : (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
        )}

        {/* Glass sheen highlight following cursor */}
        {tilt.hovering && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 250, 240, 0.34), transparent 70%)`,
            }}
          />
        )}

        <div className={`absolute top-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center backdrop-blur-md bg-[#faf9f7]/92 border border-white/70 shadow-sm ${accent}`}>
          <Icon className="w-4 h-4" />
        </div>

        {!disableSandCanvas && (
          <span className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-[10px] tracking-wider uppercase text-[#44372a] bg-[#faf8f4]/92 px-2 py-0.5 rounded-md border border-[#d6cbb8] shadow-xs transition-opacity duration-300 group-hover:opacity-0">
            Brush sand
          </span>
        )}
      </div>

      {/* Crisp museum card copy */}
      <div className="p-5 flex flex-col flex-1">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#78716c]">
          {label}
        </p>
        <h3 className="mt-1 font-serif text-xl font-medium text-[#141413] group-hover:text-[#1e3a8a] transition-colors">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#57534e] flex-1">
          {desc}
        </p>
        <div className="mt-5 pt-3.5 border-t border-[#efece6] flex items-center justify-between text-xs">
          <span className="font-mono text-[#78716c]">{stat}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#1e3a8a] transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </button>
  );
}
