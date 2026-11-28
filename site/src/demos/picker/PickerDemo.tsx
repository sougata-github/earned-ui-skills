"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Geist } from "next/font/google"

import { GlassStage, measureShapes, type GlassMaterial, type GlassShape } from "@/skill/glass/glass"

import { Composer } from "./parts"
import { PROMPT, buildScript, frameAt, start, type Point, type Popup, type Target, type Ui } from "./script"

// A minimal model picker, played like a film for recording (not a skill).
// A photo in a soft frame, a chat composer at its foot, and over the photo
// every popup is liquid glass, drawn by the liquid-glass-web skill's own
// renderer. The script: pick a model, favourite it, set an effort and a
// speed, look at adding files, pick a tool, type, check the context, send.
//
// Motion after Emil Kowalski and Apple. A popup's glass grows out of the
// control that opened it on a critically damped spring (no overshoot) and
// its content arrives out of a light blur once the glass has room; closing
// is quicker than opening. Presses scale to 0.97, the hand travels in a
// slight arc. Everything moving is a transform on the GPU, written straight
// to the DOM each frame, never through React.
//
// A phone gets a touch that shows only around each tap, and its popups are
// full-width sheets above the composer. Space pauses, R starts again, D
// switches the theme. Reduced motion shows one still: the picker open with
// every choice made.

const geist = Geist({ subsets: ["latin"], display: "swap" })

const IMAGE = { src: "/glass/sky-3712.avif", fallback: "/glass/sky-3712.webp" }

// The material, tuned by eye on the glass demo's panel (human, 2026-11-28).
const MATERIAL: GlassMaterial = {
  lightAngle: 140,
  thickness: 76,
  bezel: 5,
  ior: 1.04,
  dispersion: 0.016,
  frost: 6.5,
  rim: 0.55,
  specular: 0.77,
  shadow: 0.2,
  magnify: 1,
  tint: 0,
  tintColor: [1, 1, 1],
  dim: 0.06,
  blend: 0,
}

const POPUPS: Popup[] = ["model", "plus", "upload", "ring"]
const ORIGIN: Record<Popup, string | null> = {
  model: "model-trigger",
  plus: "plus",
  ring: "ring",
  upload: null,
}

const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ")
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}
/** Critically damped: 0 to 1 over `ms` with no overshoot (Apple's spring at
 *  bounce 0). */
const spring = (t: number, ms: number) => {
  const w = 9 / ms
  const x = Math.max(0, t)
  return Math.min(1, 1 - (1 + w * x) * Math.exp(-w * x))
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

// The site's own breakpoint for a phone.
const PHONE = "(max-width: 767px)"
const usePhone = () =>
  useSyncExternalStore(
    (on) => {
      const mq = window.matchMedia(PHONE)
      mq.addEventListener("change", on)
      return () => mq.removeEventListener("change", on)
    },
    () => window.matchMedia(PHONE).matches,
    () => false
  )

export function PickerDemo() {
  const mobile = usePhone()
  const script = useMemo(() => buildScript(mobile), [mobile])
  const [ui, setUi] = useState<Ui>(start)
  const [caret, setCaret] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const handRef = useRef<HTMLDivElement>(null)
  const arrowRef = useRef<SVGSVGElement>(null)
  const beamRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const frame = frameRef.current
    const canvas = canvasRef.current
    if (!root || !frame || !canvas) return

    let stage: GlassStage | null = null
    if (GlassStage.supported()) {
      stage = new GlassStage(canvas)
      stage.setMaterial(MATERIAL)
      stage.setMaterialize(1)
      stage.setFocus(0.5, 0.45)
      void stage.setImage(IMAGE.src, IMAGE.fallback)
    } else {
      root.dataset.fallback = "true"
    }

    const q = (pk: string) => root.querySelector(`[data-pk="${pk}"]`)
    const centre = (node: Element | null): Point | null => {
      if (!node) return null
      const r = node.getBoundingClientRect()
      return r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
    }
    const locate = (to: Target): Point => {
      const box = frame.getBoundingClientRect()
      if ("pk" in to) {
        return centre(q(to.pk)) ?? { x: box.left + box.width * 0.86, y: box.top + box.height * 0.6 }
      }
      return { x: box.left + box.width * to.x, y: box.top + box.height * to.y }
    }

    let marked: Record<"hover" | "press", Element | null> = { hover: null, press: null }
    const mark = (kind: "hover" | "press", pk: string | null) => {
      const next = pk ? q(pk) : null
      if (marked[kind] === next) return
      marked[kind]?.removeAttribute(`data-${kind}`)
      next?.setAttribute(`data-${kind}`, "")
      marked = { ...marked, [kind]: next }
    }

    let last = ""
    let lastCaret = false

    const draw = (t: number) => {
      const f = frameAt(t, script, locate, mobile)
      const key = JSON.stringify(f.ui)
      if (key !== last) {
        last = key
        setUi(f.ui)
      }
      if (f.caret !== lastCaret) {
        lastCaret = f.caret
        setCaret(f.caret)
      }

      // The hand: one transform on the GPU, its look and presence.
      const cursor = cursorRef.current
      if (cursor) {
        cursor.style.transform = `translate3d(${f.cursor.x}px, ${f.cursor.y}px, 0)`
        cursor.style.opacity = String(f.presence)
      }
      if (arrowRef.current && beamRef.current) {
        arrowRef.current.style.opacity = f.look === "arrow" ? "1" : "0"
        beamRef.current.style.opacity = f.look === "text" ? "1" : "0"
        arrowRef.current.style.transform = f.pressed ? "scale(0.86)" : "scale(1)"
      }
      if (handRef.current) {
        handRef.current.style.opacity = String(f.touch)
        handRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${f.pressed ? 0.82 : 1})`
      }
      mark("hover", mobile ? null : f.hover)
      mark("press", f.pressed)

      // The popups: each one's glass grows from its control, its content
      // follows. Measured after this frame's writes, so glass and HTML
      // never drift apart.
      const box = canvas.getBoundingClientRect()
      const shapes: GlassShape[] = []
      for (const id of POPUPS) {
        const panel = root.querySelector<HTMLElement>(`[data-glass-panel="${id}"]`)
        const content = root.querySelector<HTMLElement>(`[data-glass-content="${id}"]`)
        if (!panel || !content) continue
        const elapsed = (t - f.ui.since[id]) * 1000
        const p = f.ui.open[id] ? spring(elapsed, 520) : 1 - spring(elapsed, 260)

        const [shape] = measureShapes(canvas, [panel])
        const origin = ORIGIN[id] && !mobile ? centre(q(ORIGIN[id]!)) : null
        // Where the glass starts: a small capsule just above its control on
        // a desktop, a low wide one at the composer's edge on a phone, the
        // panel itself drawn in on the centre for the upload sheet.
        let from: GlassShape
        if (origin) {
          const w = Math.min(46, shape.width)
          const x = Math.min(Math.max(origin.x - box.left - w / 2, shape.x), shape.x + shape.width - w)
          from = { x, y: shape.y + shape.height - 36, width: w, height: 36, radius: 18 }
        } else if (mobile) {
          from = {
            x: shape.x + shape.width * 0.08,
            y: shape.y + shape.height - 40,
            width: shape.width * 0.84,
            height: 40,
            radius: 20,
          }
        } else {
          from = {
            x: shape.x + shape.width * 0.06,
            y: shape.y + shape.height * 0.06,
            width: shape.width * 0.88,
            height: shape.height * 0.88,
            radius: shape.radius,
          }
        }
        if (p > 0.002) {
          shapes.push({
            x: lerp(from.x, shape.x, p),
            y: lerp(from.y, shape.y, p),
            width: lerp(from.width, shape.width, p),
            height: lerp(from.height, shape.height, p),
            radius: lerp(from.radius, shape.radius, p),
          })
        }

        // The content waits for the glass to have room, then lifts in out
        // of a light blur.
        const c = smooth((p - 0.35) / 0.6)
        const ox = origin ? origin.x - box.left - shape.x : shape.width / 2
        content.style.transformOrigin = `${ox}px 100%`
        content.style.opacity = c.toFixed(3)
        content.style.transform = `translate3d(0, ${((1 - p) * 10).toFixed(2)}px, 0) scale(${(0.96 + 0.04 * p).toFixed(4)})`
        content.style.filter = c < 0.999 ? `blur(${((1 - c) * 5).toFixed(2)}px)` : "none"
        panel.style.visibility = p > 0.002 ? "visible" : "hidden"
      }
      if (stage) {
        stage.setShapes(shapes)
        stage.render()
      }
    }

    const resize = new ResizeObserver(() => {
      stage?.resize()
      stage?.render()
    })
    resize.observe(canvas)

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce) {
      // Let React mount the still's choices, then draw it settled.
      const ids = [50, 300, 700].map((ms) => window.setTimeout(() => draw(script.still), ms))
      return () => {
        ids.forEach((id) => window.clearTimeout(id))
        resize.disconnect()
        stage?.dispose()
      }
    }

    let raf = 0
    let origin = performance.now()
    let pausedAt: number | null = null
    const tick = (now: number) => {
      draw(((now - origin) / 1000) % script.length)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === "Space") {
        event.preventDefault()
        if (pausedAt === null) {
          pausedAt = performance.now()
          cancelAnimationFrame(raf)
        } else {
          origin += performance.now() - pausedAt
          pausedAt = null
          raf = requestAnimationFrame(tick)
        }
      } else if (event.key === "r" || event.key === "R") {
        origin = performance.now()
        if (pausedAt !== null) {
          pausedAt = null
          raf = requestAnimationFrame(tick)
        }
      } else if (event.key === "d" || event.key === "D") {
        const dark = !document.documentElement.classList.contains("dark")
        document.documentElement.classList.toggle("dark", dark)
        try {
          localStorage.setItem("theme", dark ? "dark" : "light")
        } catch {
          // Private mode: the switch still works for this page.
        }
      }
    }
    window.addEventListener("keydown", onKey)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("keydown", onKey)
      resize.disconnect()
      mark("hover", null)
      mark("press", null)
      stage?.dispose()
    }
  }, [mobile, script])

  return (
    <div
      ref={rootRef}
      className={cn(
        "picker group/film fixed inset-0 flex flex-col items-center justify-center gap-5 overflow-hidden bg-canvas px-3 py-6 text-ink select-none sm:gap-7 sm:px-6"
      )}
    >
      <style>
        {`.picker{--pk-surface:oklch(1 0 0);--pk-ink:oklch(0.2 0.004 260);--pk-soft:oklch(0.2 0.004 260/0.55);--pk-line:oklch(0.2 0.004 260/0.1);--pk-fill:oklch(0.2 0.004 260/0.06);--pk-accent:oklch(0.685 0.169 237.323)}
.dark .picker{--pk-surface:oklch(0.2 0.004 260);--pk-ink:oklch(0.97 0 0);--pk-soft:oklch(0.97 0 0/0.55);--pk-line:oklch(1 0 0/0.1);--pk-fill:oklch(1 0 0/0.08)}
.pk-chip{animation:pk-chip 260ms cubic-bezier(0.23,1,0.32,1)}
@keyframes pk-chip{from{opacity:0;transform:scale(0.9)}}`}
      </style>

      {/* In a frame on the home page (?embed) the card carries the title. */}
      <h1 className="font-heading text-[clamp(1.75rem,4vw,2.75rem)] leading-none font-semibold tracking-[-0.035em] in-[.embed]:hidden">
        Minimal model picker
      </h1>

      {/* The photo in a soft bezel, a glass frame like a product shot's. */}
      <div
        className={cn(
          "rounded-[30px] bg-ink/5 p-2 ring-1 ring-ink/6",
          mobile
            ? "h-[min(46rem,calc(100dvh-7.5rem))] w-full max-w-md in-[.embed]:h-[calc(100dvh-3rem)]"
            : "w-[min(70rem,100%,calc((100dvh-9.5rem)*1.6))] in-[.embed]:w-[min(70rem,100%,calc((100dvh-3rem)*1.6))]"
        )}
      >
        <div
          ref={frameRef}
          className={cn(
            geist.className,
            "relative isolate overflow-hidden rounded-[22px] bg-[oklch(0.62_0.12_250)] bg-cover bg-center",
            "group-data-[fallback=true]/film:bg-[url(/glass/sky-3712.webp)]",
            mobile ? "h-full" : "aspect-[16/10]"
          )}
        >
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />

          <div className="absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-5">
            <div
              data-shown={ui.shown}
              className={cn(
                "w-full max-w-[44rem] transition-[opacity,translate,scale,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-opacity",
                // The exit is quicker than the entrance.
                "data-[shown=false]:translate-y-4 data-[shown=false]:scale-[0.97] data-[shown=false]:opacity-0 data-[shown=false]:blur-sm data-[shown=false]:duration-300"
              )}
            >
              <Composer ui={ui} mobile={mobile} caret={caret} text={PROMPT} />
            </div>
          </div>
        </div>
      </div>

      {/* The hand, above every popup. */}
      <div
        ref={cursorRef}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-50 opacity-0 will-change-transform"
      >
        {mobile ? (
          <div
            ref={handRef}
            className="size-10 rounded-full bg-white/30 opacity-0 shadow-[0_2px_10px_rgb(0_0_0/0.25)] ring-1 ring-black/15 transition-[opacity,transform] duration-150 ease-out will-change-transform"
          />
        ) : (
          <>
            <svg
              ref={arrowRef}
              viewBox="0 0 20 22"
              className="absolute -top-px -left-px h-[22px] w-5 origin-top-left drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.3)] transition-[opacity,transform] duration-100 ease-out"
            >
              <path
                d="M1.5 1.2v17.3l4.6-4.4 2.9 6.6 3-1.3-2.9-6.5 6.4-.4z"
                fill="black"
                stroke="white"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
            {/* The I-beam in the composer's own ink: no glow, no flash. */}
            <svg
              ref={beamRef}
              viewBox="0 0 10 20"
              className="absolute -top-2.5 -left-1 h-5 w-2.5 text-(--pk-ink) opacity-0 transition-opacity duration-100"
            >
              <path
                d="M2 1.5h2.2a.8.8 0 01.8.8v15.4a.8.8 0 01-.8.8H2M8 1.5H5.8a.8.8 0 00-.8.8v15.4a.8.8 0 00.8.8H8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
          </>
        )}
      </div>
    </div>
  )
}
