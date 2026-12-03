"use client";

import { useId, useMemo } from "react";

const SIZE = 400;
const CENTER = SIZE / 2;

type Point = { x: number; y: number };

/** 10-point star polygon (alternating outer / inner radius). */
function starPoints(outer: number, inner: number): Point[] {
  const points: Point[] = [];
  const start = -Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const angle = start + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    points.push({ x: CENTER + Math.cos(angle) * r, y: CENTER + Math.sin(angle) * r });
  }
  return points;
}

/** Star with softly rounded corners (quadratic curves at each vertex). */
function roundedStar(outer: number, inner: number, radius = 0.38, steps = 24): Point[] {
  const pts = starPoints(outer, inner);
  const n = pts.length;
  const out: Point[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const start = { x: cur.x + (prev.x - cur.x) * radius, y: cur.y + (prev.y - cur.y) * radius };
    const end = { x: cur.x + (next.x - cur.x) * radius, y: cur.y + (next.y - cur.y) * radius };
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      out.push({
        x: u * u * start.x + 2 * u * t * cur.x + t * t * end.x,
        y: u * u * start.y + 2 * u * t * cur.y + t * t * end.y,
      });
    }
  }
  return out;
}

/** Re-sample a closed polyline into `count` evenly spaced points. */
function resample(points: Point[], count: number): Point[] {
  const n = points.length;
  const cumulative = [0];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cumulative.push(total);
  }
  const result: Point[] = [];
  const step = total / count;
  let seg = 0;
  for (let i = 0; i < count; i++) {
    const target = i * step;
    while (seg < n - 1 && cumulative[seg + 1] < target) seg++;
    const from = cumulative[seg];
    const length = cumulative[seg + 1] - from || 1;
    const t = (target - from) / length;
    const a = points[seg];
    const b = points[(seg + 1) % n];
    result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return result;
}

/** Polygon path. When `normalized` is true coordinates are 0..1 (for objectBoundingBox masks). */
function polygonPath(points: Point[], normalized = false): string {
  if (!points.length) return "";
  const k = normalized ? 1 / SIZE : 1;
  const fmt = (v: number) => (v * k).toFixed(normalized ? 5 : 2);
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 1; i < points.length; i++) d += ` L ${fmt(points[i].x)} ${fmt(points[i].y)}`;
  return `${d} Z`;
}

/** Scalloped outline: a chain of small arcs along the star's edge. */
function scallopedPath(outer: number, inner: number, scallops = 60): string {
  const base = roundedStar(outer, inner, 0.36, 30);
  const pts = resample(base, scallops);
  const n = pts.length;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const r = (Math.hypot(b.x - a.x, b.y - a.y) / 2) * 1.04;
    d += ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

interface StarFrameProps {
  src: string;
  alt?: string;
  frameColor?: string;
  borderColor?: string;
  objectPosition?: string;
  imageScale?: number;
  className?: string;
  imageClassName?: string;
}

/** A photo clipped to a rounded star and surrounded by a pink scalloped frame. */
export default function StarFrame({
  src,
  alt = "Framed photo",
  frameColor = "#ffe2ef",
  borderColor = "#f472b6",
  objectPosition = "center center",
  imageScale = 1,
  className = "",
  imageClassName = "",
}: StarFrameProps) {
  const rawId = useId();
  const maskId = `star-mask-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const { frame, innerStar, maskPath } = useMemo(() => {
    const inner = roundedStar(166, 102, 0.38, 20);
    return {
      frame: scallopedPath(184, 118, 60),
      innerStar: polygonPath(inner, false),
      maskPath: polygonPath(inner, true),
    };
  }, []);

  return (
    <div className={`relative aspect-square select-none filter drop-shadow-2xl ${className}`}>
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <mask id={maskId} maskContentUnits="objectBoundingBox">
            <path d={maskPath} fill="white" />
          </mask>
        </defs>
      </svg>

      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <path d={frame} fill={frameColor} stroke={borderColor} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>

      <div
        className="star-frame-photo absolute inset-0 w-full h-full overflow-hidden"
        style={{
          WebkitMaskImage: `url(#${maskId})`,
          maskImage: `url(#${maskId})`,
          WebkitMaskSize: "100% 100%",
          maskSize: "100% 100%",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            objectPosition,
            transform: imageScale !== 1 ? `scale(${imageScale})` : undefined,
          }}
          className={`w-full h-full object-cover ${imageClassName}`}
        />
      </div>

      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <path d={innerStar} fill="none" stroke={borderColor} strokeOpacity="0.35" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
