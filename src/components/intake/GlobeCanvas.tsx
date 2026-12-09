"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { buildLandDots, drawGlobe } from "@/lib/globe-renderer";

export type Pointer = { x: number; y: number };

type Props = {
  /** Number of arcs: valid fields (0 to 6), or 10 once the investigation runs. */
  arcCount: number;
  /** Mouse position from -0.5 to 0.5, written by the screen on each move. Smoothed here. */
  pointerTarget: RefObject<Pointer>;
  /** prefers-reduced-motion: one still image, drawn again when arcCount changes. */
  isStatic: boolean;
};

/**
 * The dotted globe. The drawing itself is in globe-renderer.ts (plain canvas 2D, no React); this component
 * only owns the canvas and the animation loop. Values that change often (arcs, mouse) go through refs so
 * the loop is started once and React does not re-render 60 times a second.
 */
export function GlobeCanvas({ arcCount, pointerTarget, isStatic }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // About 5 000 land dots, computed once.
  const dots = useMemo(() => buildLandDots(), []);
  const arcCountRef = useRef(arcCount);
  // Birth time of each arc, kept between frames: an arc that already exists is not drawn again from zero.
  const arcBorn = useRef<number[]>([]);
  const pointer = useRef<Pointer>({ x: 0, y: 0 });

  useEffect(() => {
    arcCountRef.current = arcCount;
  }, [arcCount]);

  // Animated globe.
  useEffect(() => {
    if (isStatic) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const loop = (t: number) => {
      const target = pointerTarget.current;
      pointer.current.x += (target.x - pointer.current.x) * 0.05;
      pointer.current.y += (target.y - pointer.current.y) * 0.05;
      drawGlobe(ctx, { dots, arcCount: arcCountRef.current, pointer: pointer.current, isStatic: false }, t, arcBorn.current);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [dots, isStatic, pointerTarget]);

  // Still globe: one image now, one more once the fonts are there (the "Neuchâtel" label uses Inter).
  useEffect(() => {
    if (!isStatic) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = () => drawGlobe(ctx, { dots, arcCount, pointer: { x: 0, y: 0 }, isStatic: true }, 0, arcBorn.current);
    draw();
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) draw();
    });
    return () => {
      cancelled = true;
    };
  }, [dots, arcCount, isStatic]);

  // 2400 x 2400 pixels shown at 1200 x 1200: sharp on a screen with twice the pixel density.
  return <canvas ref={canvasRef} width={2400} height={2400} className="block size-[1200px]" />;
}
