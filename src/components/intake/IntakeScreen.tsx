"use client";

import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { useSearch } from "@/app/_search/search-provider";
import { eraseAll } from "@/app/site-header";
import { Logo, MainNav } from "@/components/site/brand";
import { arcsFor, fieldsOf, sourcesFor } from "@/lib/globe-arcs";
import { toSearch } from "@/lib/intake-search";
import { cn } from "@/lib/utils";
import {
  checkField,
  EMPTY_VALUES,
  FIELDS,
  getReadiness,
  type FieldId,
  type FieldValues,
  type Touched,
} from "@/lib/validation";
import { GlobeCanvas, type Pointer } from "./GlobeCanvas";
import { IntakeForm } from "./IntakeForm";
import { LegendPill } from "./LegendPill";
import { LifeSheetPanel } from "./LifeSheetPanel";
import { Stepper } from "./Stepper";

/** 0 input, 1 click (fields locked), 2 switch (form becomes the sheet, globe rises), 3 investigation. */
type Phase = 0 | 1 | 2 | 3;

const SWITCH_AT_MS = 350;
const INVESTIGATION_AT_MS = 1500;
const EASE_OUT_EXPO = [0.2, 0.7, 0.2, 1] as const;

/** The fields that would be sent now: only the valid ones, so a half-typed email draws no arc. */
function validFields(values: FieldValues) {
  const valid = Object.fromEntries(FIELDS.map((id) => [id, checkField(id, values).ok ? values[id] : ""])) as FieldValues;
  return fieldsOf(toSearch(valid).input);
}

/** The screen is drawn for the kiosk, 1920 x 1080, then scaled to fit any window (laptop, Windows zoom at 125 %). */
const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

function subscribeToResize(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** The largest scale at which the whole screen fits in the window, without distortion. */
function stageScale(): number {
  return Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
}

/** On the server there is no window: the screen stays hidden until the browser knows the scale. */
function noScaleOnServer(): null {
  return null;
}

/**
 * The welcome and input screen, made for the kiosk (1920 x 1080). Everything typed lives in this
 * component's state only: no URL, no storage, no log. A full page load (eraseAll) forgets it.
 */
export function IntakeScreen() {
  const [values, setValues] = useState<FieldValues>(EMPTY_VALUES);
  const [touched, setTouched] = useState<Touched>({});
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<Phase>(0);
  const timers = useRef<number[]>([]);
  // Written on each mouse move and read by the globe loop: a ref, so moving the mouse re-renders nothing.
  const pointerTarget = useRef<Pointer>({ x: 0, y: 0 });
  const reduceMotion = useReducedMotion() ?? false;
  const { setScreenHasData, setDraft, start, status, events } = useSearch();
  // useSyncExternalStore reads the window size and re-renders on resize, without a state copy in an effect.
  const scale = useSyncExternalStore(subscribeToResize, stageScale, noScaleOnServer);

  const readiness = getReadiness(values, touched, consent);
  // Arcs to the real services (review of #128): those that would receive the fields, then their answers.
  // useMemo: a new list only when a value or an answer changes, so the still globe is not drawn on each render.
  const launched = phase > 0;
  const arcs = useMemo(() => arcsFor(validFields(values), launched ? events : []), [values, launched, events]);
  const sources = useMemo(() => sourcesFor(validFields(values), events), [values, events]);
  const arcsOn = arcs.filter((arc) => arc.state !== "off").length;
  // Search over: a service still without answer was not called (its key or its container is missing here).
  const ended = launched && status !== "running" && status !== "idle";

  // Tells the idle timer of the layout that there is something to erase if the visitor walks away.
  const hasData = consent || phase > 0 || FIELDS.some((id) => values[id].trim() !== "");
  useEffect(() => {
    setScreenHasData(hasData);
  }, [hasData, setScreenHasData]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function change(id: FieldId, raw: string) {
    setValues((previous) => ({ ...previous, [id]: raw }));
  }

  function blur(id: FieldId) {
    setTouched((previous) => (previous[id] ? previous : { ...previous, [id]: true }));
  }

  function submit() {
    if (phase !== 0) return;
    if (!readiness.ready) {
      // Enter on an incomplete form: every error shows, and the helper says what to fix.
      setTouched(Object.fromEntries(FIELDS.map((id) => [id, true])));
      return;
    }
    // The real search starts now, in the layout's SearchProvider: it goes on if the visitor opens a lab, and
    // the /osint page shows its trail. The draft gives that page the same values.
    const { input, draft } = toSearch(values);
    setDraft(draft);
    start(input);
    setPhase(1);
    timers.current.push(
      window.setTimeout(() => setPhase(2), SWITCH_AT_MS),
      window.setTimeout(() => setPhase(3), INVESTIGATION_AT_MS),
    );
  }

  function trackPointer(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    pointerTarget.current = {
      x: (event.clientX - box.left) / box.width - 0.5,
      y: (event.clientY - box.top) / box.height - 0.5,
    };
  }

  // prefers-reduced-motion: 200 ms fades, nothing moves.
  const fade = (duration: number, delay = 0): Transition =>
    reduceMotion ? { duration: 0.2 } : { duration: duration / 1000, delay: delay / 1000, ease: "easeOut" };
  const lift = reduceMotion ? { opacity: 0 } : { opacity: 0, y: -20 };
  const switched = phase >= 2;

  return (
    // Black around the stage when the window is not 16:9.
    <div className="fixed inset-0 overflow-hidden bg-bg">
      <div
        onMouseMove={trackPointer}
        // Scaled as a whole: the layout stays the one of the mockups, only its size changes with the window.
        style={{
          transform: `translate(-50%, -50%) scale(${scale ?? 1})`,
          visibility: scale === null ? "hidden" : undefined,
        }}
        className="absolute top-1/2 left-1/2 h-[1080px] w-[1920px] overflow-hidden bg-bg font-sans leading-[normal] text-text"
      >
        {/* Globe: decorative, the legend and the form say the same thing in words. */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-[220px] left-[-40px] size-[1200px]"
          initial={false}
          animate={switched ? { x: 60, y: -230, scale: 1.04 } : { x: 0, y: 0, scale: 1 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 1.3, ease: EASE_OUT_EXPO }}
        >
          <GlobeCanvas arcs={arcs} pointerTarget={pointerTarget} isStatic={reduceMotion} />
        </motion.div>

        <header className="absolute inset-x-24 top-[31px] flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-6">
            {/* The two parts of the site (T19), the same pill as on the other pages. */}
            <MainNav current="osint" />
            <span className="text-[16px] text-muted">CPNE · Portes ouvertes</span>
          </div>
        </header>

        <main>
          <AnimatePresence initial={false}>
            {!switched && (
              <motion.div
                key="hero"
                className="absolute top-32 left-24 flex w-[960px] flex-col gap-[22px]"
                exit={lift}
                transition={fade(400)}
              >
                <h1 className="font-display text-[88px] leading-[0.98] font-semibold tracking-[-0.035em] text-balance">
                  Qu’est-ce qu’internet sait sur <span className="text-danger">toi</span> ?
                </h1>
                <p className="text-[24px] leading-[1.4] text-text-2 [text-shadow:0_0_18px_#000]">
                  Donne quelques infos sur toi. On cherche tout ce qui est public à ton sujet.
                </p>
              </motion.div>
            )}
            {!switched && (
              <motion.div key="legend" className="absolute bottom-12 left-24" exit={{ opacity: 0 }} transition={fade(400)}>
                <LegendPill count={arcsOn} />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {phase >= 3 && (
              <motion.div
                key="sources"
                className="absolute bottom-14 left-24 flex w-[900px] flex-col gap-3.5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={fade(500, 300)}
              >
                <h2 className="font-display text-[22px] font-semibold">Recherche dans les sources publiques</h2>
                {/* The real services, lit when they answer: the same events as the arcs and the trail of /osint. */}
                <ul className="flex flex-wrap gap-x-7 gap-y-2">
                  {sources.map((source) => {
                    const skipped = ended && source.state === "on";
                    return (
                      <li
                        key={source.id}
                        className={cn("flex items-center gap-2 text-[17px]", source.state === "on" ? "text-muted" : "text-text")}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-[7px] rounded-full",
                            source.state === "done" && "bg-accent",
                            source.state === "failed" && "bg-danger",
                            source.state === "on" && "bg-line-strong",
                            source.state === "on" && !skipped && "animate-pulse motion-reduce:animate-none",
                          )}
                        />
                        {source.name}
                        {source.city && <span className="text-muted">· {source.city}</span>}
                        {source.state === "failed" && <span className="text-danger">indisponible</span>}
                        {skipped && <span className="text-muted">non interrogé</span>}
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>

          {/* The panel keeps its place: only its content changes, form first, then the life sheet. */}
          <section
            aria-label={switched ? "Ta fiche de vie" : "Tes informations"}
            className="absolute top-28 left-[1120px] h-[920px] w-[704px] rounded-panel border border-line bg-panel shadow-[var(--shadow-panel)]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-10 -top-px h-px bg-[linear-gradient(90deg,transparent,#2b6fd1,transparent)]"
            />
            <Stepper active={!switched ? 1 : status === "done" ? 3 : 2} />
            <div className="absolute inset-x-0 top-[90px] bottom-0">
              <AnimatePresence mode="wait" initial={false}>
                {!switched ? (
                  <motion.div key="form" className="h-full" exit={{ opacity: 0 }} transition={fade(300)}>
                    <IntakeForm
                      values={values}
                      touched={touched}
                      consent={consent}
                      readiness={readiness}
                      launching={phase === 1}
                      onChange={change}
                      onBlur={blur}
                      onConsent={setConsent}
                      onSubmit={submit}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="sheet"
                    className="h-full"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={fade(450)}
                  >
                    {/* "Effacer et terminer": a full page load, as the menu does everywhere else (T19). */}
                    <LifeSheetPanel values={values} onErase={eraseAll} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
