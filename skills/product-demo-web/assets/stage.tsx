"use client"

// The stage a product demo film plays on: the clock and when it holds, the
// cursor, the hover and press marks, and the one control a reader reaches.
// React 19 and UI SDK's Button (@ui-sdk/react). The film itself is
// `film.ts`, and its look is the product's own components.

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react"
import { Button } from "@ui-sdk/react/button"

import type { Frame, Point, Target } from "./film"

// ─── The clock ──────────────────────────────────────────────────────────────

export type Scene = {
  /** Draws the frame at `t` seconds: the state, the cursor, the measured
   *  extras. Called every animation frame while the film plays. */
  draw: (t: number) => void
  /** Keys of the scene's own (a theme switch). Space and R are the clock's. */
  key?: (event: KeyboardEvent) => void
  dispose?: () => void
}

export type FilmOptions = {
  /** Seconds. */
  length: number
  /** The frame shown under reduced motion: the story's peak, settled. */
  still: number
  /** The frame a poster shows (`html.still`, for a thumbnail). */
  pose: number
  /** Sets the scene up on the stage's root and returns how to draw it. */
  setup: (root: HTMLElement) => Scene
}

/**
 * Plays a film on `root`. It holds for three reasons, and resumes where it
 * stood for each, never skipping on: the reader paused it, the tab is
 * hidden, or the stage is off screen. Reduced motion draws one still frame
 * and never plays, a poster (`html.still`) draws `pose`, and `?at=<seconds>`
 * holds any frame for review. Space pauses and plays, R starts again.
 */
export function useFilm(root: RefObject<HTMLElement | null>, options: FilmOptions) {
  const [paused, setPaused] = useState(false)
  const toggle = useRef<() => void>(() => {})
  const { length, still, pose, setup } = options

  useEffect(() => {
    const node = root.current
    if (!node) return
    const scene = setup(node)

    const poster = document.documentElement.classList.contains("still")
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // `?at=12.5` holds the film on that second: the review's lab. Any frame
    // can be named, opened and judged, since each is drawn from its time.
    const asked = Number.parseFloat(new URLSearchParams(window.location.search).get("at") ?? "")
    const frame = Number.isFinite(asked) ? Math.min(Math.max(asked, 0), length) : null
    if (poster || reduce || frame !== null) {
      node.dataset.held = "true"
      // Let React mount the frame's state, then draw it settled.
      const at = frame ?? (poster ? pose : still)
      const ids = [50, 300, 700, 1300].map((ms) => window.setTimeout(() => scene.draw(at), ms))
      return () => {
        ids.forEach((id) => window.clearTimeout(id))
        scene.dispose?.()
      }
    }

    let raf = 0
    let origin = performance.now()
    let stoppedAt: number | null = null
    const hold = { reader: false, hidden: document.hidden, away: false }
    const tick = (now: number) => {
      scene.draw(((now - origin) / 1000) % length)
      raf = requestAnimationFrame(tick)
    }
    const run = () => {
      const stop = hold.reader || hold.hidden || hold.away
      if (stop && stoppedAt === null) {
        stoppedAt = performance.now()
        cancelAnimationFrame(raf)
      } else if (!stop && stoppedAt !== null) {
        origin += performance.now() - stoppedAt
        stoppedAt = null
        raf = requestAnimationFrame(tick)
      }
    }
    if (hold.hidden) stoppedAt = origin
    else raf = requestAnimationFrame(tick)

    const pause = (next: boolean) => {
      hold.reader = next
      node.dataset.paused = String(next)
      setPaused(next)
      run()
    }
    toggle.current = () => pause(!hold.reader)

    const onVisibility = () => {
      hold.hidden = document.hidden
      run()
    }
    const onScreen = new IntersectionObserver(([entry]) => {
      hold.away = !entry?.isIntersecting
      run()
    })
    onScreen.observe(node)

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement
      if (target.closest?.("button, a, input, textarea, select, [contenteditable]")) return
      if (event.code === "Space") {
        event.preventDefault()
        pause(!hold.reader)
      } else if (event.key === "r" || event.key === "R") {
        pause(false)
        origin = performance.now()
      } else scene.key?.(event)
    }
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("keydown", onKey)

    return () => {
      cancelAnimationFrame(raf)
      onScreen.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("keydown", onKey)
      delete node.dataset.paused
      toggle.current = () => {}
      setPaused(false)
      scene.dispose?.()
    }
  }, [root, length, still, pose, setup])

  return { paused, toggle: () => toggle.current() }
}

// ─── Measuring the stage ────────────────────────────────────────────────────

/** Finds targets by `data-pk` inside the stage and measures them live. */
export function measure(root: HTMLElement) {
  const find = (pk: string) => root.querySelector(`[data-pk="${pk}"]`)
  const centre = (node: Element | null): Point | null => {
    if (!node) return null
    const r = node.getBoundingClientRect()
    return r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
  }
  const locate = (to: Target): Point => {
    const box = root.getBoundingClientRect()
    if ("pk" in to) return centre(find(to.pk)) ?? { x: box.left + box.width * 0.86, y: box.top + box.height * 0.6 }
    return { x: box.left + box.width * to.x, y: box.top + box.height * to.y }
  }
  return { find, centre, locate }
}

/**
 * Hover and press, written as `data-hover` and `data-press` on the element
 * the cursor is on, so a component styles a hand's hover the way it styles
 * a real one. Only the attribute that changed is touched.
 */
export function marker(find: (pk: string) => Element | null) {
  const marked: Record<"hover" | "press", Element | null> = { hover: null, press: null }
  const mark = (kind: "hover" | "press", pk: string | null) => {
    const next = pk ? find(pk) : null
    if (marked[kind] === next) return
    marked[kind]?.removeAttribute(`data-${kind}`)
    next?.setAttribute(`data-${kind}`, "")
    marked[kind] = next
  }
  return {
    mark,
    clear: () => {
      mark("hover", null)
      mark("press", null)
    },
  }
}

// ─── The cursor ─────────────────────────────────────────────────────────────

// The arrow's outline, traced from a macOS style pointer: its centre line in
// 512 units. Drawn twice: a wide white stroke for the outline, a black body
// on top whose round joins keep the soft corners.
const ARROW = "M113 13L111.5 411L208 333L276 495L342.7 467.4L275.5 307.5L401 306Z"

export type HandRefs = {
  root: RefObject<HTMLDivElement | null>
  arrow: RefObject<SVGSVGElement | null>
  beam: RefObject<SVGSVGElement | null>
  finger: RefObject<HTMLDivElement | null>
}

/** The cursor's elements, one stable object for the life of the stage. */
export function useHand(): HandRefs {
  const root = useRef<HTMLDivElement>(null)
  const arrow = useRef<SVGSVGElement>(null)
  const beam = useRef<SVGSVGElement>(null)
  const finger = useRef<HTMLDivElement>(null)
  return useMemo(() => ({ root, arrow, beam, finger }), [])
}

/**
 * The scripted cursor, above everything on the stage. A pointer (an arrow,
 * an I-beam over text) on a desktop, a fingertip that shows only around a
 * tap on a touch screen. Hidden from assistive technology: it is the film's,
 * not the reader's. Left out of a poster (`html.still`).
 */
export function Hand({ refs, touch }: { refs: HandRefs; touch: boolean }) {
  return (
    <div
      ref={refs.root}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-50 opacity-0 will-change-transform [.still_&]:hidden"
    >
      {touch ? (
        <div
          ref={refs.finger}
          className="size-10 rounded-full bg-white/30 opacity-0 shadow-[0_2px_10px_rgb(0_0_0/0.25)] ring-1 ring-black/15 transition-[opacity,transform] duration-150 ease-out will-change-transform"
        />
      ) : (
        <>
          {/* 24px tall, its tip on the point. */}
          <svg
            ref={refs.arrow}
            viewBox="66 -32.5 380.5 573.5"
            className="absolute top-[-1.26px] left-[-1.97px] h-6 w-[15.9px] origin-[1.97px_1.26px] drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.3)] transition-[opacity,transform] duration-100 ease-out"
          >
            <path d={ARROW} fill="white" stroke="white" strokeWidth="91" strokeLinejoin="round" />
            <path d={ARROW} fill="black" stroke="black" strokeWidth="31" strokeLinejoin="round" />
          </svg>
          {/* The I-beam in the text's own ink: no glow, no flash. */}
          <svg
            ref={refs.beam}
            viewBox="0 0 10 20"
            className="absolute -top-2.5 -left-1 h-5 w-2.5 text-current opacity-0 transition-opacity duration-100"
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
  )
}

/** Writes the cursor for a frame: one transform on the GPU, its shape, its
 *  press and its presence. No React render. */
export function drawHand<S>(refs: HandRefs, frame: Frame<S>) {
  const root = refs.root.current
  if (root) {
    root.style.transform = `translate3d(${frame.cursor.x}px, ${frame.cursor.y}px, 0)`
    root.style.opacity = String(frame.presence)
  }
  const arrow = refs.arrow.current
  const beam = refs.beam.current
  if (arrow && beam) {
    arrow.style.opacity = frame.look === "arrow" ? "1" : "0"
    beam.style.opacity = frame.look === "text" ? "1" : "0"
    arrow.style.transform = frame.pressed ? "scale(0.86)" : "scale(1)"
  }
  const finger = refs.finger.current
  if (finger) {
    finger.style.opacity = String(frame.touch)
    finger.style.transform = `translate3d(-50%, -50%, 0) scale(${frame.pressed ? 0.82 : 1})`
  }
}

// ─── The reader's control ───────────────────────────────────────────────────

/**
 * Pause and play: the one control a reader reaches while the film owns the
 * stage (WCAG 2.2.2 asks for one on anything that moves for over five
 * seconds). Its name is the action it takes now, and the icons trade places
 * with a short scale and fade. Hidden under reduced motion, where nothing
 * plays. Style it in the page's own tokens.
 */
export function PauseButton({
  paused,
  onToggle,
  pauseIcon,
  playIcon,
  className,
}: {
  paused: boolean
  onToggle: () => void
  pauseIcon: ReactNode
  playIcon: ReactNode
  className?: string
}) {
  return (
    <Button
      aria-label={paused ? "Play demo" : "Pause demo"}
      onClick={onToggle}
      className={["group/pause relative grid size-9 shrink-0 place-items-center motion-reduce:hidden", className]
        .filter(Boolean)
        .join(" ")}
      data-paused={paused}
    >
      <span
        aria-hidden
        className="absolute grid place-items-center transition-[opacity,scale] duration-200 ease-out group-data-[paused=true]/pause:scale-50 group-data-[paused=true]/pause:opacity-0"
      >
        {pauseIcon}
      </span>
      <span
        aria-hidden
        className="absolute grid scale-50 place-items-center opacity-0 transition-[opacity,scale] duration-200 ease-out group-data-[paused=true]/pause:scale-100 group-data-[paused=true]/pause:opacity-100"
      >
        {playIcon}
      </span>
    </Button>
  )
}
