"use client";

import { useEffect, useMemo, useRef, type PointerEvent, type RefObject } from "react";
import { buildLandDots, drawGlobe, type GlobeArc } from "@/lib/globe-renderer";

export type Pointer = { x: number; y: number };

/** Degrees of rotation per pixel dragged, and the furthest tilt: past it the globe would show only a pole. */
const DEGREES_PER_PIXEL = 0.25;
const MAX_TILT = 50;

type Props = {
  /** One arc per located service, always in the same order (arcsFor in globe-arcs.ts). */
  arcs: readonly GlobeArc[];
  /** Mouse position from -0.5 to 0.5, written by the screen on each move. Smoothed here. */
  pointerTarget: RefObject<Pointer>;
  /** prefers-reduced-motion: one still image, drawn again when an arc changes. */
  isStatic: boolean;
};

/**
 * The dotted globe. The drawing itself is in globe-renderer.ts (plain canvas 2D, no React); this component
 * only owns the canvas and the animation loop. Values that change often (arcs, mouse) go through refs so
 * the loop is started once and React does not re-render 60 times a second.
 */
export function GlobeCanvas({ arcs, pointerTarget, isStatic }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // About 5 000 land dots, computed once.
  const dots = useMemo(() => buildLandDots(), []);
  const arcsRef = useRef(arcs);
  // Birth time of each arc, kept between frames: an arc that already exists is not drawn again from zero.
  const arcBorn = useRef<number[]>([]);
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  // Rotation added by dragging, and where the last move was: refs, read by the loop without re-rendering.
  const spin = useRef({ lon: 0, lat: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  // The still globe draws only on change: dragging calls this to draw it again.
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    arcsRef.current = arcs;
  }, [arcs]);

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
      drawGlobe(ctx, { dots, arcs: arcsRef.current, pointer: pointer.current, isStatic: false, spin: spin.current }, t, arcBorn.current);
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
    const draw = () =>
      drawGlobe(ctx, { dots, arcs, pointer: { x: 0, y: 0 }, isStatic: true, spin: spin.current }, 0, arcBorn.current);
    redraw.current = draw;
    draw();
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) draw();
    });
    return () => {
      cancelled = true;
    };
  }, [dots, arcs, isStatic]);

  // Pointer events cover the mouse, the touch screen and the pen; the capture keeps the drag going outside the globe.
  function start(event: PointerEvent<HTMLCanvasElement>) {
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const from = drag.current;
    if (!from) return;
    // Dragging right turns the globe right: the longitude at the centre goes west.
    spin.current.lon -= (event.clientX - from.x) * DEGREES_PER_PIXEL;
    spin.current.lat = Math.max(-MAX_TILT, Math.min(MAX_TILT, spin.current.lat + (event.clientY - from.y) * DEGREES_PER_PIXEL));
    drag.current = { x: event.clientX, y: event.clientY };
    if (isStatic) redraw.current();
  }

  function stop() {
    drag.current = null;
  }

  // 2400 x 2400 pixels shown at 1200 x 1200: sharp on a screen with twice the pixel density.
  return (
    <canvas
      ref={canvasRef}
      width={2400}
      height={2400}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      className="block size-[1200px] cursor-grab touch-none active:cursor-grabbing"
    />
  );
}
