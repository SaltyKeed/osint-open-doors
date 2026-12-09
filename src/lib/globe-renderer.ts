// Rendu canvas 2D du globe en points (projection orthographique).
// Usage dans GlobeCanvas.tsx :
//   const dots = useMemo(() => buildLandDots(), []);
//   requestAnimationFrame((t) => drawGlobe(ctx, { dots, arcs, pointer, isStatic }, t, arcBorn));
// Canvas conseillé : width/height 2400, affiché en 1200x1200 CSS.

import { HOME, LAND_POLYGONS, type LonLat } from "./globe-data";

const D = Math.PI / 180;
// Distance en pixels du canvas sous laquelle deux bouts d'arc partagent le nom de ville.
const LABEL_GAP = 60;

/** Point de terre précalculé : [sin(lat), cos(lat), lon en radians]. */
export type Dot = [number, number, number];

/**
 * État d'un arc vers le siège d'un service : `off` caché, `on` le service recevra ou attend sa réponse,
 * `done` il a répondu, `failed` il n'a pas répondu (erreur, quota).
 */
export type ArcState = "off" | "on" | "done" | "failed";

export type GlobeArc = { lat: number; lon: number; city: string; state: ArcState };

export type GlobeState = {
  dots: Dot[];
  /** Un arc par service situé, toujours dans le même ordre : l'index garde l'heure de naissance de l'arc. */
  arcs: readonly GlobeArc[];
  /** Souris normalisée de -0.5 à 0.5, déjà lissée par l'appelant. */
  pointer: { x: number; y: number };
  /** true si prefers-reduced-motion : une image fixe, pas d'animation. */
  isStatic: boolean;
  /** Rotation ajoutée par le visiteur en tirant le globe, en degrés (longitude, latitude). */
  spin?: { lon: number; lat: number };
};

function inPolygon(x: number, y: number, poly: LonLat[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Grille de points tous les 1,4° environ, gardés s'ils tombent sur terre. */
export function buildLandDots(step = 1.4): Dot[] {
  const polys = LAND_POLYGONS.map((p) => {
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    const b: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return { p, b };
  });
  const dots: Dot[] = [];
  for (let lat = -58; lat <= 83; lat += step) {
    const n = Math.max(1, Math.round((360 * Math.cos(lat * D)) / step));
    for (let i = 0; i < n; i++) {
      const lon = -180 + ((i + 0.5) * 360) / n;
      for (const { p, b } of polys) {
        if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
        if (inPolygon(lon, lat, p)) {
          dots.push([Math.sin(lat * D), Math.cos(lat * D), lon * D]);
          break;
        }
      }
    }
  }
  return dots;
}

const vec = (lat: number, lon: number): [number, number, number] => [
  Math.cos(lat * D) * Math.cos(lon * D),
  Math.cos(lat * D) * Math.sin(lon * D),
  Math.sin(lat * D),
];

/**
 * Dessine une image. `arcBorn` garde l'heure de naissance de chaque arc
 * (tableau conservé entre les images, par exemple dans un useRef).
 */
export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  s: GlobeState,
  t: number,
  arcBorn: number[],
): void {
  const { width: W, height: H } = ctx.canvas;
  const cx = W / 2, cy = H / 2, R = W * 0.375;
  const lon0 = (s.isStatic ? 10 : 10 + 24 * Math.sin(t * 0.00008)) + s.pointer.x * 16 + (s.spin?.lon ?? 0);
  const lat0 = 26 - s.pointer.y * 10 + (s.spin?.lat ?? 0);
  const sl0 = Math.sin(lat0 * D), cl0 = Math.cos(lat0 * D), L0 = lon0 * D;

  ctx.clearRect(0, 0, W, H);

  // Halo
  const halo = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.25);
  halo.addColorStop(0, "rgba(0,123,255,0.30)");
  halo.addColorStop(0.3, "rgba(0,123,255,0.09)");
  halo.addColorStop(1, "rgba(0,123,255,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2); ctx.fill();

  // Sphère
  const sphere = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
  sphere.addColorStop(0, "#0A1630");
  sphere.addColorStop(1, "#010205");
  ctx.fillStyle = sphere;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  // Continents en points
  ctx.fillStyle = "#3D8BFF";
  for (const [sl, cl, lon] of s.dots) {
    const dl = lon - L0, cdl = Math.cos(dl);
    const z = sl0 * sl + cl0 * cl * cdl;
    if (z <= 0.02) continue;
    const x = cx + R * cl * Math.sin(dl);
    const y = cy - R * (cl0 * sl - sl0 * cl * cdl);
    ctx.globalAlpha = 0.12 + 0.88 * z * z;
    const size = 2.4 + 1.6 * z;
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(0,123,255,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

  const project = (lat: number, lon: number, alt: number) => {
    const sl = Math.sin(lat), cl = Math.cos(lat), dl = lon - L0, cd = Math.cos(dl);
    const X = cl * Math.sin(dl), Y = cl0 * sl - sl0 * cl * cd, Z = sl0 * sl + cl0 * cl * cd;
    return { x: cx + R * alt * X, y: cy - R * alt * Y, vis: Z > 0 || (X * X + Y * Y) * alt * alt > 1 };
  };

  // Arcs depuis Neuchâtel
  const hv = vec(HOME.lat, HOME.lon);
  for (let i = 0; i < s.arcs.length; i++) {
    if (s.arcs[i]!.state !== "off") { if (!arcBorn[i]) arcBorn[i] = s.isStatic ? -1e9 : t || 1; }
    else arcBorn[i] = 0;
  }
  // Deux sièges au même endroit ou tout proches (San Francisco, Menlo Park, San Bruno) : seule la première ville
  // est écrite, les autres noms se superposeraient.
  const labelled: { x: number; y: number }[] = [];
  // Une ville tout près de Neuchâtel (Zurich) écrit son nom au-dessus du point, pas sur « Neuchâtel ».
  const home = project(HOME.lat * D, HOME.lon * D, 1);
  for (let i = 0; i < s.arcs.length; i++) {
    const target = s.arcs[i]!;
    if (target.state === "off") continue;
    const prog = s.isStatic ? 1 : Math.max(0, Math.min(1, (t - arcBorn[i]!) / 1100));
    const failed = target.state === "failed";
    const done = target.state === "done";
    const bv = vec(target.lat, target.lon);
    const dot = hv[0] * bv[0] + hv[1] * bv[1] + hv[2] * bv[2];
    const w = Math.acos(Math.max(-1, Math.min(1, dot)));
    const sw = Math.sin(w) || 1e-6;
    const N = 72, last = Math.floor(N * prog);
    const pts: { x: number; y: number; vis: boolean }[] = [];
    for (let j = 0; j <= last; j++) {
      const u = j / N, a = Math.sin((1 - u) * w) / sw, b = Math.sin(u * w) / sw;
      const vx = a * hv[0] + b * bv[0], vy = a * hv[1] + b * bv[1], vz = a * hv[2] + b * bv[2];
      const alt = 1 + 0.32 * (w / Math.PI) * Math.sin(Math.PI * u);
      pts.push(project(Math.asin(Math.max(-1, Math.min(1, vz))), Math.atan2(vy, vx), alt));
    }
    // En attente : plus discret ; a répondu : plein ; en erreur : rouge.
    ctx.strokeStyle = failed ? "rgba(255,7,58,0.75)" : done ? "rgba(110,175,255,0.95)" : "rgba(90,160,255,0.6)";
    ctx.lineWidth = done || failed ? 3.5 : 2.5;
    ctx.beginPath();
    let pen = false;
    for (const p of pts) {
      if (!p.vis) { pen = false; continue; }
      if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Tête lumineuse : au bout pendant le tracé, puis elle circule sur l'arc
    const head = prog < 1
      ? pts[pts.length - 1]
      : s.isStatic || failed ? undefined : pts[Math.floor(((t / 2400 + i * 0.29) % 1) * N)];
    if (head?.vis) {
      ctx.fillStyle = "#D6E8FF";
      ctx.beginPath(); ctx.arc(head.x, head.y, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (prog >= 1) {
      const end = pts[pts.length - 1]!;
      if (end.vis) {
        ctx.fillStyle = failed ? "#FF073A" : "#4D9DFF";
        ctx.beginPath(); ctx.arc(end.x, end.y, done || failed ? 9 : 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = failed ? "rgba(255,7,58,0.4)" : "rgba(77,157,255,0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(end.x, end.y, 16, 0, Math.PI * 2); ctx.stroke();
        if (!labelled.some((p) => Math.hypot(p.x - end.x, p.y - end.y) < LABEL_GAP)) {
          labelled.push(end);
          ctx.font = "500 26px Inter, system-ui, sans-serif";
          ctx.fillStyle = "rgba(214,232,255,0.9)";
          const nearHome = Math.hypot(end.x - home.x, end.y - home.y) < 120;
          ctx.fillText(target.city, nearHome ? end.x - 12 : end.x + 22, nearHome ? end.y - 26 : end.y + 9);
        }
      }
    }
  }

  // Neuchâtel
  const h = project(HOME.lat * D, HOME.lon * D, 1);
  if (h.vis) {
    const f = s.isStatic ? 0.4 : (t % 1800) / 1800;
    ctx.strokeStyle = `rgba(255,7,58,${0.9 * (1 - f)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h.x, h.y, 12 + 44 * f, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#FF073A";
    ctx.beginPath(); ctx.arc(h.x, h.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.font = "600 30px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(243,245,248,0.92)";
    ctx.fillText(HOME.label, h.x + 24, h.y + 10);
  }
}
