import React, { useEffect, useMemo, useRef } from 'react';

/**
 * LearningMap: a lightweight, dependency-free 3D star field.
 *
 * It draws the idea behind NovaLearn's recommenders: the learner sits at the
 * centre of an embedding space and the courses closest to them are the picks.
 * Points are projected with a simple perspective camera on a 2D canvas, so no
 * WebGL library is shipped.
 *
 * - Desktop: drifts slowly, tilts toward the pointer, turns a little on scroll.
 * - Mobile, reduced motion or low-power devices: renders a single still frame.
 */

export interface MapPick {
  id: string;
  title: string;
}

interface LearningMapProps {
  picks?: MapPick[];
  activeId?: string | null;
  className?: string;
  /** Force a still frame regardless of device. */
  still?: boolean;
  /** Number of background course points. */
  density?: number;
}

type Vec3 = [number, number, number];

const NOVA = '255, 181, 71';
const HAZE = '196, 203, 244';
const SIGNAL = '113, 128, 224';

// Small deterministic RNG so the map looks the same on every visit.
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const randomOnSphere = (rand: () => number): Vec3 => {
  const u = rand() * 2 - 1;
  const theta = rand() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(theta), u, s * Math.sin(theta)];
};

const prefersStill = () => {
  if (typeof window === 'undefined') return true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = window.matchMedia('(max-width: 767px)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const lowPower = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 2;
  return reduced || small || coarse || lowPower;
};

const truncate = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const LearningMap: React.FC<LearningMapProps> = ({
  picks = [],
  activeId = null,
  className = '',
  still = false,
  density = 220,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef<string | null>(activeId);
  const redrawRef = useRef<() => void>(() => {});

  // Background "courses": a few topic clusters plus loose scatter.
  const field = useMemo(() => {
    const rand = mulberry32(7);
    const clusters = Array.from({ length: 6 }, () => {
      const dir = randomOnSphere(rand);
      const r = 0.75 + rand() * 0.45;
      return [dir[0] * r, dir[1] * r * 0.7, dir[2] * r] as Vec3;
    });
    const points: Vec3[] = [];
    for (let i = 0; i < density; i++) {
      if (rand() < 0.7) {
        const c = clusters[i % clusters.length];
        const spread = 0.28;
        points.push([
          c[0] + (rand() - 0.5) * spread * 2,
          c[1] + (rand() - 0.5) * spread * 2,
          c[2] + (rand() - 0.5) * spread * 2,
        ]);
      } else {
        const d = randomOnSphere(rand);
        const r = 0.55 + rand() * 0.9;
        points.push([d[0] * r, d[1] * r * 0.75, d[2] * r]);
      }
    }
    // Faint links between near neighbours, capped so the field stays airy.
    const links: [number, number][] = [];
    for (let i = 0; i < points.length && links.length < 260; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[i][0] - points[j][0];
        const dy = points[i][1] - points[j][1];
        const dz = points[i][2] - points[j][2];
        if (dx * dx + dy * dy + dz * dz < 0.022) links.push([i, j]);
      }
    }
    const sizes = points.map(() => 0.6 + rand() * 1.1);
    return { points, links, sizes };
  }, [density]);

  // Picks orbit close to the learner, spread around them.
  const pickPoints = useMemo(() => {
    const rand = mulberry32(42);
    return picks.map((p, i) => {
      const angle = (i / Math.max(picks.length, 1)) * Math.PI * 2 + rand() * 0.5;
      const r = 0.4 + (i / Math.max(picks.length, 1)) * 0.35;
      const y = (rand() - 0.5) * 0.45;
      return { ...p, rank: i + 1, pos: [Math.cos(angle) * r, y, Math.sin(angle) * r] as Vec3 };
    });
  }, [picks]);

  useEffect(() => {
    activeRef.current = activeId;
    redrawRef.current();
  }, [activeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isStill = still || prefersStill();
    let width = 0;
    let height = 0;
    let raf = 0;
    let running = false;
    let visible = true;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let scrollTilt = 0;
    let t = 0;
    let last = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const project = (p: Vec3, cosY: number, sinY: number, cosX: number, sinX: number) => {
      // rotate around Y, then X
      const x1 = p[0] * cosY - p[2] * sinY;
      const z1 = p[0] * sinY + p[2] * cosY;
      const y1 = p[1] * cosX - z1 * sinX;
      const z2 = p[1] * sinX + z1 * cosX;
      const camera = 2.6;
      // Wide panels get a wider field rather than a tiny centred ball.
      const scale = Math.min(Math.max(width, height) * 0.42, Math.min(width, height) * 0.95);
      const persp = camera / (camera + z2);
      return { x: width / 2 + x1 * scale * persp, y: height / 2 + y1 * scale * persp, depth: z2, persp };
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const rotY = t * 0.06 + pointer.x * 0.55;
      const rotX = -0.18 + pointer.y * 0.3 + scrollTilt;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      const proj = field.points.map((p) => project(p, cosY, sinY, cosX, sinX));
      const fade = (d: number) => Math.max(0.12, Math.min(1, 0.75 - d * 0.45));

      // background links
      ctx.lineWidth = 0.6;
      for (const [a, b] of field.links) {
        const pa = proj[a], pb = proj[b];
        ctx.strokeStyle = `rgba(${HAZE}, ${0.12 * fade((pa.depth + pb.depth) / 2)})`;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // background points
      for (let i = 0; i < proj.length; i++) {
        const p = proj[i];
        ctx.fillStyle = `rgba(${HAZE}, ${0.75 * fade(p.depth)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, field.sizes[i] * p.persp, 0, Math.PI * 2);
        ctx.fill();
      }

      const you = project([0, 0, 0], cosY, sinY, cosX, sinX);
      const active = activeRef.current;
      const pp = pickPoints.map((pk) => ({ pk, p: project(pk.pos, cosY, sinY, cosX, sinX) }));

      // links from you to each pick
      for (const { pk, p } of pp) {
        const on = active === pk.id;
        ctx.strokeStyle = `rgba(${NOVA}, ${on ? 0.95 : active ? 0.18 : 0.45})`;
        ctx.lineWidth = on ? 1.6 : 1;
        ctx.setLineDash(on ? [] : [3, 4]);
        ctx.beginPath();
        ctx.moveTo(you.x, you.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // picks, back to front
      pp.sort((a, b) => b.p.depth - a.p.depth);
      for (const { pk, p } of pp) {
        const on = active === pk.id;
        const r = (on ? 9 : 6.5) * p.persp;
        if (on) {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
          g.addColorStop(0, `rgba(${NOVA}, 0.45)`);
          g.addColorStop(1, `rgba(${NOVA}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${NOVA}, ${active && !on ? 0.55 : 1})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#161A33';
        ctx.font = `700 ${Math.round(r * 1.35)}px "Bricolage Grotesque", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(pk.rank), p.x, p.y + 0.5);

        if (on) {
          const label = truncate(pk.title, 34);
          ctx.font = `600 13px "Atkinson Hyperlegible Next", system-ui, sans-serif`;
          const w = ctx.measureText(label).width + 18;
          const flip = p.x + r + w + 12 > width;
          const lx = flip ? p.x - r - 10 - w : p.x + r + 10;
          const ly = p.y - 13;
          ctx.fillStyle = 'rgba(22, 26, 51, 0.88)';
          ctx.strokeStyle = `rgba(${NOVA}, 0.6)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(lx, ly, w, 26, 13);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#F3F4F8';
          ctx.textAlign = 'left';
          ctx.fillText(label, lx + 9, ly + 13.5);
        }
      }

      // the learner
      const pulse = isStill ? 0.5 : (Math.sin(t * 2.2) + 1) / 2;
      const halo = ctx.createRadialGradient(you.x, you.y, 0, you.x, you.y, 34 + pulse * 8);
      halo.addColorStop(0, `rgba(${NOVA}, 0.55)`);
      halo.addColorStop(0.4, `rgba(${SIGNAL}, 0.18)`);
      halo.addColorStop(1, 'rgba(22, 26, 51, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(you.x, you.y, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF6E5';
      ctx.beginPath();
      ctx.arc(you.x, you.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${NOVA}, 0.9)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(you.x, you.y, 10 + pulse * 2, 0, Math.PI * 2);
      ctx.stroke();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      draw();
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || isStill || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    redrawRef.current = () => {
      if (!running) draw();
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      scrollTilt = Math.min(window.scrollY / 1600, 0.35);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    draw();

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);

    // Redraw once web fonts arrive so pick numbers use the right face.
    document.fonts?.ready.then(() => draw()).catch(() => {});

    let io: IntersectionObserver | null = null;
    if (!isStill) {
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        visible ? start() : stop();
      });
      io.observe(canvas);
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      start();
    }

    return () => {
      stop();
      ro.disconnect();
      io?.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      redrawRef.current = () => {};
    };
  }, [field, pickPoints, still]);

  return (
    <canvas
      ref={canvasRef}
      className={`block h-full w-full ${className}`}
      role="img"
      aria-label={
        picks.length
          ? `A map of courses around you. Your ${picks.length} closest matches are highlighted.`
          : 'A map of courses around you.'
      }
    />
  );
};

export default LearningMap;
