"use client"

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Geist } from "next/font/google"
import { HugeiconsIcon } from "@hugeicons/react"
import { PauseIcon, PlayIcon } from "@hugeicons/core-free-icons"

import { frameAt, glide, nearest, openness, smooth, spring } from "@/skill/film/film"
import { Hand, PauseButton, drawHand, marker, measure, useFilm, useHand } from "@/skill/film/stage"
import { GlassStage, type GlassMaterial } from "@/skill/glass/glass"

import { Composer, UploadLayer } from "./parts"
import { PROMPT, buildScript, start, type Popup, type Ui } from "./script"
import { Navbar, Thread } from "./thread"

// A model picker and an agent's answer, played as a product demo film on
// product-demo-web's engine (film.ts, stage.tsx): the same file the skill
// ships. The sky fills the window. On it, a chat window in a liquid glass
// frame (the liquid-glass-web skill's renderer draws the frame), the
// composer at the window's foot, and the app's own solid popups. Every
// control is a UI SDK primitive (parts.tsx).
//
// The script: pick a model, favourite it, set an effort and a speed, look
// at adding files, pick a tool, type, check the context, send. Then the
// answer: the title in the navbar, the model thinking (the hand switches
// the theme meanwhile), reasoning, a task, a failed script's stack trace,
// the reply streaming in, and a look back at the reasoning. The thread
// follows the answer as it grows, an eased glide, never a jump.
//
// Motion after Emil Kowalski and Apple. The glass frame materializes (its
// optics ramp up, it never fades) and the window arrives out of a light
// blur. A popup scales out of the control that opened it on a critically
// damped spring (no overshoot), closing quicker than opening. Presses scale
// to 0.97, the hand travels in a slight arc. Everything moving is a
// transform on the GPU, written straight to the DOM each frame.
//
// A phone does not play the film: a cursor cannot be followed on a screen
// that small, or on a tablet. Below 1024px it holds one frame, the finished
// conversation, laid out once from the sent message, with no hand, no pause
// and nothing that scrolls (Scratchit's landing demo does the same below
// md). The button under the window pauses and plays (Space too), R starts
// again, D switches the theme site-wide. The film holds while the tab is
// hidden or the stage is off screen. Reduced motion shows one still: the
// picker open with every choice made. `?still` (the home page's card) shows
// a poster instead: the choices on the trigger, nothing open, no hand, no
// bar.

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

// Below this the film does not play and the stage holds the conversation:
// the window, its popups and the cursor need a laptop's width to read.
const PHONE = "(max-width: 1023px)"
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

/** What the stage shows, for a screen reader: its description. A phone
 *  holds the finished conversation instead of playing the film. */
const PHONE_DESCRIPTION =
  "A chat where a question about Q3 churn by plan, sent to Claude Fable 5.2 with Web Search on, has been answered. The answer shows the reasoning, a task with three steps, a chart script that failed with a stack trace, and a reply with the churn for each plan."
const DESCRIPTION =
  "A cursor opens the model picker, chooses Claude Fable 5.2, marks it as a favourite, sets high effort and fast speed, turns on Web Search and types a question about Q3 churn by plan. It sends it and switches the theme while the model thinks. The answer shows the reasoning, a task with three steps, a chart script that fails with a stack trace, and a reply with the churn for each plan. The film ends by opening the reasoning again."

export function PickerDemo() {
  const mobile = usePhone()
  const film = useMemo(() => buildScript(), [])
  const [ui, setUi] = useState<Ui>(start)
  const [caret, setCaret] = useState(false)
  const dark = useDark()
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const threadRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const hand = useHand()

  // The scene: the glass, the theme, the thread's glide, the popups' morph,
  // drawn for any time. The film's clock (useFilm) calls `draw`.
  const setup = useCallback(
    (root: HTMLElement) => {
      const canvas = canvasRef.current!
      const chat = windowRef.current!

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

      const { find, centre, locate } = measure(root)
      const marks = marker(find)

      // The theme: the page's own, switched while the hand has it switched.
      // A switch cross-fades the whole frame (a view transition). A switch
      // from outside the film (D anywhere on the site, the page around a
      // frame) becomes the page's own theme, so the hand's switch stays on
      // top of it.
      const html = document.documentElement
      let base = html.classList.contains("dark")
      let flipped = false
      let own = false
      const theme = (fade: boolean) => {
        const next = base !== flipped
        if (html.classList.contains("dark") === next) return
        const apply = () => {
          own = true
          html.classList.toggle("dark", next)
        }
        if (fade && "startViewTransition" in document) document.startViewTransition(apply)
        else apply()
      }
      const outside = new MutationObserver(() => {
        if (own) own = false
        else base = html.classList.contains("dark") !== flipped
      })
      outside.observe(html, { attributes: true, attributeFilter: ["class"] })

      // The thread's scroll: a glide toward the end of the answer, or only
      // as far as it takes to bring the part the film looks at into view.
      const scroll = glide()
      let offset = 0
      const follow = (t: number, focus: string | null) => {
        const view = threadRef.current
        const content = contentRef.current
        if (!view || !content) return
        const max = Math.max(0, content.offsetHeight - view.clientHeight)
        const node = focus ? find(focus) : null
        let target = max
        if (node) {
          const box = node.getBoundingClientRect()
          const top = box.top - content.getBoundingClientRect().top
          target = nearest(offset, top, box.height, view.clientHeight, max)
        }
        offset = scroll(t, target)
        content.style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`
      }

      let last = ""
      let lastCaret = false

      const draw = (t: number) => {
        const f = frameAt(t, film, start, locate)
        const key = JSON.stringify(f.state)
        if (key !== last) {
          last = key
          setUi(f.state)
        }
        // The caret holds while typing and blinks once the hand rests.
        const caretOn = f.state.focused && (f.sinceKey < 0.5 || Math.floor(t * 1.8) % 2 === 0)
        if (caretOn !== lastCaret) {
          lastCaret = caretOn
          setCaret(caretOn)
        }
        // A phone's held frame keeps the page's theme and the thread's top.
        if (!mobile) {
          if (f.state.flipped !== flipped) {
            flipped = f.state.flipped
            theme(true)
          }
          follow(t, f.state.focus)
        }
        drawHand(hand, f)
        marks.mark("hover", mobile ? null : f.hover)
        marks.mark("press", f.pressed)

        // The popups scale out of their control: origin-aware, the content
        // arriving out of a light blur. A phone's sheets rise from the
        // composer instead.
        for (const id of POPUPS) {
          const panel = root.querySelector<HTMLElement>(`[data-popup="${id}"]`)
          if (!panel) continue
          const p = openness(f.state.open[id], (t - f.state.since[id]) * 1000)
          const o = smooth(p / 0.7)
          const r = panel.getBoundingClientRect()
          const origin = ORIGIN[id] && !mobile ? centre(find(ORIGIN[id]!)) : null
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
          const out = 1 - spring((t - (film.length - 0.6)) * 1000, 380)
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

      return {
        draw,
        dispose: () => {
          outside.disconnect()
          flipped = false
          theme(false)
          resize.disconnect()
          marks.clear()
          stage?.dispose()
        },
      }
    },
    [film, mobile, hand]
  )

  const { paused, toggle } = useFilm(rootRef, {
    length: film.length,
    still: film.marks.still,
    pose: film.marks.pose,
    hold: mobile ? film.marks.conversation : undefined,
    setup,
  })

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
        {mobile ? PHONE_DESCRIPTION : DESCRIPTION}
      </p>

      {/* The sky, full bleed. The glass frame is drawn on it. */}
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />

      {/* One column as wide as the screen (minmax(0, 1fr)), never as wide as
          the longest line in the thread: a truncated line must not widen
          the window. */}
      <div className="absolute inset-0 grid grid-cols-1 place-items-center p-6 sm:p-10">
        {/* The window and the bar under it arrive and leave together. */}
        <div
          data-film
          data-shown={ui.shown}
          className={cn(
            "flex w-full min-w-0 flex-col gap-6 transition-[opacity,translate,scale,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-opacity",
            // The exit is quicker than the entrance.
            "data-[shown=false]:translate-y-3 data-[shown=false]:scale-[0.98] data-[shown=false]:opacity-0 data-[shown=false]:blur-sm data-[shown=false]:duration-300",
            // A phone's held conversation is composed like Scratchit's phone
            // panel: a card of the app's width, 380, centred, never the
            // whole screen.
            mobile ? "max-w-95" : "max-w-[40rem]"
          )}
        >
          <div className="w-full min-w-0">
            {/* The chat window, the glass frame around it. */}
            <div
              ref={windowRef}
              inert
              className={cn(
                geist.className,
                "relative flex flex-col overflow-visible rounded-[24px] bg-(--pk-surface) text-(--pk-ink) shadow-[0_24px_60px_-20px_rgb(0_0_0/0.35)]",
                "group-data-[fallback=true]/film:ring-8 group-data-[fallback=true]/film:ring-white/40",
                mobile
                  ? // A fixed height, as pii-ai's homepage chat has on a phone:
                    // the reply fades out above the composer.
                    "h-[min(33rem,calc(100dvh-8rem))]"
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
                <div
                  ref={contentRef}
                  className={cn("px-5 pt-3 pb-6 will-change-transform", !mobile && "sm:px-8")}
                >
                  <Thread ui={ui} compact={mobile} />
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
            {!mobile && (
              <PauseButton
                paused={paused}
                onToggle={toggle}
                className="cursor-pointer rounded-full bg-on-art-inverse shadow-[0_2px_8px_rgb(0_0_0/0.2)] ring-1 ring-on-art/10 transition-[scale] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-on-art active:scale-[0.94]"
                pauseIcon={<HugeiconsIcon icon={PauseIcon} strokeWidth={2} className="size-4" />}
                playIcon={<HugeiconsIcon icon={PlayIcon} strokeWidth={2} className="size-4" />}
              />
            )}
          </div>
        </div>
      </div>

      {/* The hand, above every popup. */}
      {!mobile && <Hand refs={hand} />}
    </div>
  )
}
