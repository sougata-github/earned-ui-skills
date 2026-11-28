// The model picker film's script, a pure function of time like the glass
// demo's: any frame is drawn from its time alone, so the loop restarts
// cleanly and a recording can start anywhere.

import type { Provider } from "./provider-icons"

export type Tab = "favorites" | Provider
export type Effort = "instant" | "low" | "medium" | "high"
export type Speed = "standard" | "fast" | "ultra"
export type Tool = "web-search" | "image"
export type Popup = "model" | "plus" | "upload" | "ring"

export type Ui = {
  /** The frame has arrived (the composer's entrance, the glass's). */
  shown: boolean
  typed: number
  focused: boolean
  open: Record<Popup, boolean>
  /** When each popup last opened or closed, seconds: its morph runs from
   *  there, so a popup is drawn from the time alone too. */
  since: Record<Popup, number>
  tab: Tab
  favorites: string[]
  effort: Effort
  speed: Speed
  model: string
  tool: Tool | null
  submitting: boolean
}

export const start = (): Ui => ({
  shown: false,
  typed: 0,
  focused: false,
  open: { model: false, plus: false, upload: false, ring: false },
  since: { model: -9, plus: -9, upload: -9, ring: -9 },
  tab: "favorites",
  favorites: ["claude-opus-5-5", "gpt-6.2-sol"],
  effort: "instant",
  speed: "standard",
  model: "claude-opus-5-5",
  tool: null,
  submitting: false,
})

export const PROMPT = "Compare Q3 churn by plan and draft a short summary for the team"

/** A place the cursor goes: an element by its `data-pk`, or a point in the
 *  frame as fractions of its size. */
export type Target = { pk: string } | { x: number; y: number }

type Act = (ui: Ui, at: number) => void

export type Step =
  | { at: number; dur: number; kind: "move"; to: Target }
  | { at: number; dur: number; kind: "click"; act: Act; to: Target }
  | { at: number; dur: number; kind: "set"; act: Act }
  | { at: number; dur: number; kind: "type" }

// Key times: a steady hand, a little slower after a space, with a fixed
// jitter so every pass types the same way.
function keyTimes(text: string) {
  const times: number[] = []
  let t = 0
  for (let i = 0; i < text.length; i++) {
    const jitter = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1
    t += 0.038 + jitter * 0.03 + (text[i - 1] === " " ? 0.045 : 0)
    times.push(t)
  }
  return times
}
export const KEYS = keyTimes(PROMPT)

const CLICK = 0.14
/** The cursor rests here between takes, low and to the right. */
export const REST: Target = { x: 0.86, y: 0.6 }

const toggle = (popup: Popup, open: boolean): Act => (ui, at) => {
  ui.open[popup] = open
  ui.since[popup] = at
}

export function buildScript(mobile: boolean) {
  const steps: Step[] = []
  let t = 0
  let here: Target = REST
  const wait = (d: number) => {
    t += d
  }
  const move = (to: Target, dur = 0.7) => {
    steps.push({ at: t, dur, kind: "move", to })
    here = to
    t += dur + 0.1
  }
  const click = (act: Act, settle = 0.34) => {
    steps.push({ at: t, dur: CLICK, kind: "click", act, to: here })
    t += CLICK + settle
  }
  const go = (pk: string, act: Act, settle?: number) => {
    move({ pk })
    click(act, settle)
  }
  const both = (...acts: Act[]): Act => (ui, at) => acts.forEach((a) => a(ui, at))

  // The frame arrives, then the hand.
  wait(0.3)
  steps.push({ at: t, dur: 0, kind: "set", act: (ui) => (ui.shown = true) })
  wait(1.4)

  // 1. The picker, opened once: a provider, a favourite, an effort and a
  //    speed, then the model itself, whose pick closes the menu.
  go("model-trigger", toggle("model", true), 0.55)
  go("rail-anthropic", (ui) => (ui.tab = "anthropic"))
  go("heart-claude-fable-5-2", (ui) => ui.favorites.push("claude-fable-5-2"), 0.45)
  go("effort-high", (ui) => (ui.effort = "high"), 0.45)
  go("speed-fast", (ui) => (ui.speed = "fast"), 0.5)
  // The still for reduced motion: the menu open, every choice made.
  const still = t
  go(
    "model-claude-fable-5-2",
    both((ui) => (ui.model = "claude-fable-5-2"), toggle("model", false)),
    0.6
  )
  // The poster: the choices on the trigger, nothing open.
  const pose = t

  // 2. The plus. A desktop menu stays open after a tool, so one visit
  //    picks Web Search, then opens Add files (which closes the menu). A
  //    phone's sheet closes on every pick, so it is opened for each.
  if (mobile) {
    go("plus", toggle("plus", true), 0.45)
    go("tool-web-search", both((ui) => (ui.tool = "web-search"), toggle("plus", false)), 0.5)
    go("plus", toggle("plus", true), 0.45)
  } else {
    go("plus", toggle("plus", true), 0.45)
    go("tool-web-search", (ui) => (ui.tool = "web-search"), 0.45)
  }
  go("add-files", both(toggle("plus", false), toggle("upload", true)), 0.6)
  move({ pk: "upload-zone" })
  wait(0.8)
  go("upload-close", toggle("upload", false), 0.45)

  // 3. Typing, a look at the context it fills, and send.
  go("input", (ui) => (ui.focused = true), 0.2)
  steps.push({ at: t, dur: KEYS[KEYS.length - 1], kind: "type" })
  t += KEYS[KEYS.length - 1] + 0.45
  if (mobile) {
    go("ring", toggle("ring", true), 1.3)
  } else {
    move({ pk: "ring" })
    steps.push({ at: t, dur: 0, kind: "set", act: toggle("ring", true) })
    wait(1.4)
  }
  // Leaving the ring for send closes its card.
  steps.push({ at: t, dur: 0, kind: "set", act: toggle("ring", false) })
  move({ pk: "send" }, 0.5)
  click(
    (ui) => {
      ui.submitting = true
      ui.typed = 0
      ui.focused = false
    },
    2.2
  )
  move(REST, 1)
  wait(0.6)
  steps.push({ at: t, dur: 0, kind: "set", act: (ui) => (ui.shown = false) })
  wait(0.6)

  steps.sort((a, b) => a.at - b.at)
  return { steps, length: t, still, pose }
}

export type Point = { x: number; y: number }

export type Frame = {
  ui: Ui
  cursor: Point
  pressed: string | null
  /** The element the cursor rests on, for its hover look. */
  hover: string | null
  look: "arrow" | "text"
  /** 0..1: the pointer fades in as the film starts and out as it ends. */
  presence: number
  /** A phone shows a touch only around a tap. */
  touch: number
  caret: boolean
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

export function frameAt(
  t: number,
  script: { steps: Step[]; length: number },
  locate: (to: Target) => Point,
  mobile: boolean
): Frame {
  const ui = start()
  let cursor = locate(REST)
  let pressed: string | null = null
  let hover: string | null = null
  let look: Frame["look"] = "arrow"
  let touch = 0
  let lastKey = -9

  for (const step of script.steps) {
    if (t < step.at) break
    const k = step.dur > 0 ? clamp01((t - step.at) / step.dur) : 1

    if (step.kind === "move") {
      const to = locate(step.to)
      const e = ease(k)
      // A hand travels in a slight arc, never a ruler line.
      const arc = Math.sin(Math.PI * e) * Math.hypot(to.x - cursor.x, to.y - cursor.y) * 0.08
      cursor = mobile
        ? to
        : { x: cursor.x + (to.x - cursor.x) * e, y: cursor.y + (to.y - cursor.y) * e - arc }
      pressed = null
      hover = k > 0.7 && "pk" in step.to ? step.to.pk : null
      look = "pk" in step.to && step.to.pk === "input" && k === 1 ? "text" : "arrow"
    } else if (step.kind === "click") {
      cursor = locate(step.to)
      pressed = k < 1 && "pk" in step.to ? step.to.pk : null
      // The choice lands on the press, as a real click's would.
      step.act(ui, step.at)
      touch = t - step.at < 0.42 ? 1 : 0
    } else if (step.kind === "set") {
      step.act(ui, step.at)
    } else {
      const elapsed = t - step.at
      ui.typed = KEYS.filter((key) => key <= elapsed).length
      lastKey = step.at + (KEYS[ui.typed - 1] ?? 0)
      look = "text"
    }
  }

  if (mobile) {
    // A touch shows for the beat before its tap too.
    const next = script.steps.find((s) => s.kind === "click" && s.at > t)
    if (next && next.kind === "click" && next.at - t < 0.18) {
      touch = 1
      cursor = locate(next.to)
    }
  }

  const presence = clamp01((t - 1.2) / 0.45) * clamp01((script.length - 0.9 - t) / 0.4)
  // The caret holds while typing and blinks once the hand rests.
  const caret = ui.focused && (t - lastKey < 0.5 || Math.floor(t * 1.8) % 2 === 0)
  return { ui, cursor, pressed, hover, look, presence, touch, caret }
}
