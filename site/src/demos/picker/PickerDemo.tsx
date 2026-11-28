"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Geist } from "next/font/google"
import { HugeiconsIcon } from "@hugeicons/react"
import { PauseIcon, PlayIcon } from "@hugeicons/core-free-icons"
import { Button } from "@ui-sdk/react/button"

import { GlassStage, type GlassMaterial } from "@/skill/glass/glass"

import { Composer, UploadLayer } from "./parts"
import { PROMPT, buildScript, frameAt, start, type Point, type Popup, type Target, type Ui } from "./script"
import { Navbar, Thread } from "./thread"

// A minimal model picker, played like a film for recording (not a skill).
// The sky fills the window. On it, a chat window in a liquid glass frame
// (the liquid-glass-web skill's renderer draws the frame), the composer at
// the window's foot, and the app's own solid popups. The script: pick a
// model, favourite it, set an effort and a speed, look at adding files,
// pick a tool, type, check the context, send. Then the answer: the title in
// the navbar, the model thinking (the hand switches the theme meanwhile),
// reasoning, a task, a failed script's stack trace, the reply streaming in,
// and a look back that opens each part. The thread follows the answer as
// it grows, an eased glide like ZeroSight's chat, never a jump.
//
// Motion after Emil Kowalski and Apple. The glass frame materializes (its
// optics ramp up, it never fades) and the window arrives out of a light
// blur. A popup scales out of the control that opened it on a critically
// damped spring (no overshoot), closing quicker than opening. Presses scale
// to 0.97, the hand travels in a slight arc. Everything moving is a
// transform on the GPU, written straight to the DOM each frame.
//
// A phone gets a touch that shows only around each tap, and full-width
// sheets above the composer. The button under the window pauses and plays
// (Space too), R starts again, D switches the theme. Reduced motion shows
// one still: the picker open with every choice made. `?still` (the home
// page's card) shows a poster instead: the choices on the trigger, nothing
// open, no hand, no bar.

const geist = Geist({ subsets: ["latin"], display: "swap" })

const IMAGE = { src: "/glass/sky-3712.avif", fallback: "/glass/sky-3712.webp" }

// The frame's material, tuned by eye on the glass demo's panel (human,
// 2026-11-28).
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

// The pointer's outline, traced from cursor.png: its centre line, in that
// icon's 512 units.
const ARROW = "M113 13L111.5 411L208 333L276 495L342.7 467.4L275.5 307.5L401 306Z"

/** The glass frame's width around the window, CSS px. */
const BEZEL = 10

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

// The page's theme, read from <html>: the film switches it, the navbar's
// toggle shows it.
const useDark = () =>
  useSyncExternalStore(
    (on) => {
      const watch = new MutationObserver(on)
      watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
      return () => watch.disconnect()
    },
    () => document.documentElement.classList.contains("dark"),
    () => false
  )

/** What the film shows, for a screen reader: the stage's description. */
const DESCRIPTION =
  "A cursor opens the model picker, chooses Claude Fable 5.2, marks it as a favourite, sets high effort and fast speed, turns on Web Search and types a question about Q3 churn by plan. It sends it and switches the theme while the model thinks. The answer shows the reasoning, a task with three steps, a chart script that fails with a stack trace, and a reply with the churn for each plan. The film ends by opening the reasoning again."

export function PickerDemo() {
  const mobile = usePhone()
  const script = useMemo(() => buildScript(mobile), [mobile])
  const [ui, setUi] = useState<Ui>(start)
  const [caret, setCaret] = useState(false)
  const [paused, setPaused] = useState(false)
  const dark = useDark()
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const threadRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const handRef = useRef<HTMLDivElement>(null)
  const arrowRef = useRef<SVGSVGElement>(null)
  const beamRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const chat = windowRef.current
    if (!root || !canvas || !chat) return

    let stage: GlassStage | null = null
    if (GlassStage.supported()) {
      stage = new GlassStage(canvas)
      stage.setMaterial(MATERIAL)
      stage.setMaterialize(0)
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
      if ("pk" in to) {
        return centre(q(to.pk)) ?? { x: window.innerWidth * 0.86, y: window.innerHeight * 0.6 }
      }
      return { x: window.innerWidth * to.x, y: window.innerHeight * to.y }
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

    // The theme: the page's own, switched while the hand has it switched.
    // A switch cross-fades the whole frame (a view transition).
    const html = document.documentElement
    let base = html.classList.contains("dark")
    let flipped = false
    const theme = (fade: boolean) => {
      const dark = base !== flipped
      if (html.classList.contains("dark") === dark) return
      const apply = () => html.classList.toggle("dark", dark)
      if (fade && "startViewTransition" in document) document.startViewTransition(apply)
      else apply()
    }

    // The thread's scroll: a glide toward its target each frame, the end of
    // the answer or the part the film looks at.
    let scroll = 0
    let lastT = -1
    const follow = (t: number, focus: string | null) => {
      const view = threadRef.current
      const content = contentRef.current
      if (!view || !content) return
      const max = Math.max(0, content.offsetHeight - view.clientHeight)
      let target = max
      const node = focus ? q(focus) : null
      if (node) {
        // Only as far as it takes to bring it into view, clear of the
        // faded edges: nothing moves when it is in view already.
        const box = node.getBoundingClientRect()
        const top = box.top - content.getBoundingClientRect().top
        const pad = 28
        target = scroll
        if (top - pad < scroll) target = top - pad
        else if (top + box.height + pad > scroll + view.clientHeight)
          target = top + box.height + pad - view.clientHeight
        target = Math.min(max, Math.max(0, target))
      }
      const dt = t - lastT
      lastT = t
      scroll = dt > 0 && dt < 0.25 ? scroll + (target - scroll) * (1 - Math.exp(-dt / 0.16)) : target
      content.style.transform = `translate3d(0, ${(-scroll).toFixed(2)}px, 0)`
    }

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
      if (f.ui.flipped !== flipped) {
        flipped = f.ui.flipped
        theme(true)
      }
      follow(t, f.ui.focus)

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

      // The popups scale out of their control: origin-aware, the content
      // arriving out of a light blur. A phone's sheets rise from the
      // composer instead.
      for (const id of POPUPS) {
        const panel = root.querySelector<HTMLElement>(`[data-popup="${id}"]`)
        if (!panel) continue
        const elapsed = (t - f.ui.since[id]) * 1000
        const p = f.ui.open[id] ? spring(elapsed, 420) : 1 - spring(elapsed, 220)
        const o = smooth(p / 0.7)
        const r = panel.getBoundingClientRect()
        const origin = ORIGIN[id] && !mobile ? centre(q(ORIGIN[id]!)) : null
        const ox = origin ? origin.x - r.left : r.width / 2
        panel.style.transformOrigin = id === "upload" ? "50% 50%" : `${ox.toFixed(1)}px 100%`
        panel.style.opacity = o.toFixed(3)
        const lift = id === "upload" ? 0 : (1 - p) * (mobile ? 14 : 6)
        const scale = id === "upload" ? 0.95 + 0.05 * p : mobile ? 0.98 + 0.02 * p : 0.9 + 0.1 * p
        panel.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
        panel.style.filter = o < 0.999 ? `blur(${((1 - o) * 4).toFixed(2)}px)` : "none"
        panel.style.visibility = p > 0.002 ? "visible" : "hidden"
        if (id === "upload") {
          const scrim = root.querySelector<HTMLElement>('[data-scrim="upload"]')
          if (scrim) scrim.style.opacity = smooth(p).toFixed(3)
        }
      }

      // The glass frame, around the window, materializing with it.
      if (stage) {
        const box = canvas.getBoundingClientRect()
        const w = chat.getBoundingClientRect()
        const radius = parseFloat(getComputedStyle(chat).borderTopLeftRadius) || 0
        const inn = spring((t - 0.3) * 1000, 1100)
        const out = 1 - spring((t - (script.length - 0.6)) * 1000, 380)
        stage.setMaterialize(Math.min(inn, out))
        stage.setShapes([
          {
            x: w.left - box.left - BEZEL,
            y: w.top - box.top - BEZEL,
            width: w.width + BEZEL * 2,
            height: w.height + BEZEL * 2,
            radius: radius + BEZEL,
          },
        ])
        stage.render()
      }
    }

    const resize = new ResizeObserver(() => {
      stage?.resize()
      stage?.render()
    })
    resize.observe(canvas)

    const poster = document.documentElement.classList.contains("still")
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (poster || reduce) {
      if (poster && cursorRef.current) cursorRef.current.style.display = "none"
      // Let React mount the frame's choices, then draw it settled.
      const at = poster ? script.pose : script.still
      const ids = [50, 300, 700, 1300].map((ms) => window.setTimeout(() => draw(at), ms))
      return () => {
        ids.forEach((id) => window.clearTimeout(id))
        resize.disconnect()
        stage?.dispose()
      }
    }

    // The clock. It stops for two reasons: the reader paused it, or the tab
    // is hidden. Either way it resumes where it stood, never skipping on.
    let raf = 0
    let origin = performance.now()
    let stoppedAt: number | null = null
    let reader = false
    let hidden = document.hidden
    const tick = (now: number) => {
      draw(((now - origin) / 1000) % script.length)
      raf = requestAnimationFrame(tick)
    }
    const run = () => {
      const stop = reader || hidden
      if (stop && stoppedAt === null) {
        stoppedAt = performance.now()
        cancelAnimationFrame(raf)
      } else if (!stop && stoppedAt !== null) {
        origin += performance.now() - stoppedAt
        stoppedAt = null
        raf = requestAnimationFrame(tick)
      }
    }
    if (hidden) stoppedAt = origin
    else raf = requestAnimationFrame(tick)
    const onVisibility = () => {
      hidden = document.hidden
      run()
    }
    document.addEventListener("visibilitychange", onVisibility)

    const pause = (next: boolean) => {
      reader = next
      root.dataset.paused = String(next)
      setPaused(next)
      run()
    }
    // The button, by delegation: this effect owns the clock.
    const onClick = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest("[data-action=toggle]")) pause(!reader)
    }
    root.addEventListener("click", onClick)

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === "Space") {
        // On the focused button, Space is its own click.
        if ((event.target as HTMLElement).closest?.("[data-action=toggle]")) return
        event.preventDefault()
        pause(!reader)
      } else if (event.key === "r" || event.key === "R") {
        pause(false)
        origin = performance.now()
      } else if (event.key === "d" || event.key === "D") {
        base = !base
        theme(false)
        try {
          localStorage.setItem("theme", base ? "dark" : "light")
        } catch {
          // Private mode: the switch still works for this page.
        }
      }
    }
    window.addEventListener("keydown", onKey)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("keydown", onKey)
      root.removeEventListener("click", onClick)
      document.removeEventListener("visibilitychange", onVisibility)
      delete root.dataset.paused
      setPaused(false)
      flipped = false
      theme(false)
      resize.disconnect()
      mark("hover", null)
      mark("press", null)
      stage?.dispose()
    }
  }, [mobile, script])

  return (
    <div
      ref={rootRef}
      // The film is one labelled group. Its window is inert (the film owns
      // every control in it), so the description says what plays, and the
      // pause button is the one control a reader reaches.
      role="group"
      aria-roledescription="demo"
      aria-label="Model picker demo"
      aria-describedby="picker-description"
      className={cn(
        "picker group/film fixed inset-0 overflow-hidden bg-[oklch(0.62_0.12_250)] bg-cover bg-center select-none",
        "data-[fallback=true]:bg-[url(/glass/sky-3712.webp)]"
      )}
    >
      <style>
        {`.picker{--pk-surface:oklch(1 0 0);--pk-ink:oklch(0.2 0.004 260);--pk-soft:oklch(0.2 0.004 260/0.55);--pk-line:oklch(0.2 0.004 260/0.1);--pk-line-strong:oklch(0.2 0.004 260/0.22);--pk-fill:oklch(0.2 0.004 260/0.05);--pk-fill-strong:oklch(0.2 0.004 260/0.08);--pk-track:oklch(0.2 0.004 260/0.07);--pk-thumb:oklch(1 0 0);--pk-accent:oklch(0.685 0.169 237.323)}
.dark .picker{--pk-surface:oklch(0.19 0.004 260);--pk-ink:oklch(0.97 0 0);--pk-soft:oklch(0.97 0 0/0.55);--pk-line:oklch(1 0 0/0.1);--pk-line-strong:oklch(1 0 0/0.22);--pk-fill:oklch(1 0 0/0.06);--pk-fill-strong:oklch(1 0 0/0.1);--pk-track:oklch(1 0 0/0.08);--pk-thumb:oklch(1 0 0/0.16)}
.picker{--background:var(--pk-surface);--foreground:var(--pk-ink);--muted:var(--pk-fill-strong);--muted-foreground:var(--pk-soft);--border:var(--pk-line);--ring:var(--pk-accent);--destructive:oklch(0.577 0.245 27.325)}
.dark .picker{--destructive:oklch(0.704 0.191 22.216)}
.pk-chip{animation:pk-chip 260ms cubic-bezier(0.23,1,0.32,1)}
@keyframes pk-chip{from{opacity:0;transform:scale(0.9)}}
.pk-word{animation:pk-word 420ms cubic-bezier(0.23,1,0.32,1) both}
@keyframes pk-word{from{opacity:0;filter:blur(3px)}}
.pk-row{animation:pk-row 360ms cubic-bezier(0.23,1,0.32,1) both}
@keyframes pk-row{from{opacity:0;transform:translateY(4px)}}
::view-transition-old(root),::view-transition-new(root){animation-duration:420ms;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}
@media (prefers-reduced-motion:reduce){.pk-word,.pk-row{animation:none}}
.picker[data-paused=true] [data-film] *{animation-play-state:paused!important}`}
      </style>

      <p id="picker-description" className="sr-only">
        {DESCRIPTION}
      </p>

      {/* The sky, full bleed. The glass frame is drawn on it. */}
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />

      <div className="absolute inset-0 grid place-items-center p-6 sm:p-10">
        {/* The window and the bar under it arrive and leave together. */}
        <div
          data-film
          data-shown={ui.shown}
          className={cn(
            "flex w-full flex-col gap-6 transition-[opacity,translate,scale,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-opacity",
            // The exit is quicker than the entrance.
            "data-[shown=false]:translate-y-3 data-[shown=false]:scale-[0.98] data-[shown=false]:opacity-0 data-[shown=false]:blur-sm data-[shown=false]:duration-300",
            mobile ? "h-full" : "max-w-[40rem]"
          )}
        >
          <div className={cn("w-full", mobile && "min-h-0 flex-1")}>
            {/* The chat window, the glass frame around it. */}
            <div
              ref={windowRef}
              inert
              className={cn(
                geist.className,
                "relative flex flex-col overflow-visible rounded-[24px] bg-(--pk-surface) text-(--pk-ink) shadow-[0_24px_60px_-20px_rgb(0_0_0/0.35)]",
                "group-data-[fallback=true]/film:ring-8 group-data-[fallback=true]/film:ring-white/40",
                mobile
                  ? "h-full"
                  : // The poster has no bar under it, so its window keeps the room.
                    "h-[min(40rem,calc(100dvh-10rem))] [.still_&]:h-[min(40rem,calc(100dvh-6rem))]"
              )}
            >
              <Navbar ui={ui} dark={dark} />
              {/* The thread: empty until the message is sent. The film moves
                its content, the edges fade it out under the navbar and
                above the composer. */}
              <div
                ref={threadRef}
                className="relative min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_20px,black_calc(100%-20px),transparent)]"
              >
                {/* Where the hand clicks outside a menu to close it: empty
                  thread, clear of every popup. */}
                <span data-pk="outside" aria-hidden className="absolute top-[14%] left-[16%] size-1" />
                <div ref={contentRef} className="px-5 pt-3 pb-6 will-change-transform sm:px-8">
                  <Thread ui={ui} />
                </div>
              </div>
              <div className="p-3 sm:p-4">
                <Composer ui={ui} mobile={mobile} caret={caret} text={PROMPT} />
              </div>
              <UploadLayer />
            </div>
          </div>

          {/* Under the window, clear of the glass frame: the film's name and
            its pause and play. Left out of the poster. */}
          <div
            className={cn(
              geist.className,
              "flex shrink-0 items-center justify-between gap-4 px-1 text-on-art [.still_&]:hidden"
            )}
          >
            <p className="truncate text-sm font-medium [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]">
              Model picker custom video
            </p>
            <Button
              data-action="toggle"
              aria-label={paused ? "Play demo" : "Pause demo"}
              className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-on-art-inverse shadow-[0_2px_8px_rgb(0_0_0/0.2)] ring-1 ring-on-art/10 transition-[scale] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-on-art active:scale-[0.94] motion-reduce:hidden"
            >
              {/* Pause while it plays, play while it is paused: they trade
                places with a short scale and fade. */}
              <HugeiconsIcon
                aria-hidden
                icon={PauseIcon}
                strokeWidth={2}
                className="absolute size-4 transition-[opacity,scale] duration-200 ease-out group-data-[paused=true]/film:scale-50 group-data-[paused=true]/film:opacity-0"
              />
              <HugeiconsIcon
                aria-hidden
                icon={PlayIcon}
                strokeWidth={2}
                className="absolute size-4 scale-50 opacity-0 transition-[opacity,scale] duration-200 ease-out group-data-[paused=true]/film:scale-100 group-data-[paused=true]/film:opacity-100"
              />
            </Button>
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
            {/* The arrow, traced from the human's cursor.png (an outline
                icon, 512 units): the same shape, filled black with a white
                outline. The body's own round stroke keeps the icon's soft
                corners, the wider white stroke under it is the outline.
                Drawn 24px tall; its tip sits on the point. */}
            <svg
              ref={arrowRef}
              viewBox="66 -32.5 380.5 573.5"
              className="absolute top-[-1.26px] left-[-1.97px] h-6 w-[15.9px] origin-[1.97px_1.26px] drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.3)] transition-[opacity,transform] duration-100 ease-out"
            >
              <path d={ARROW} fill="white" stroke="white" strokeWidth="91" strokeLinejoin="round" />
              <path d={ARROW} fill="black" stroke="black" strokeWidth="31" strokeLinejoin="round" />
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
