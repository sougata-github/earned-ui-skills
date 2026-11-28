// The model picker film's script, a pure function of time like the glass
// demo's: any frame is drawn from its time alone, so the loop restarts
// cleanly and a recording can start anywhere.

import { REASONING_WORDS, REPLY_WORDS, TASK } from "./copy"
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
  /** The agent is working on the sent message. */
  busy: boolean
  /** The hand switched the theme. */
  flipped: boolean
  /** The chat's title is in the navbar. */
  titled: boolean
  think: "off" | "on" | "done"
  thinkSecs: number
  /** Reasoning words streamed so far. */
  thought: number
  thinkOpen: boolean
  /** The task's steps done, -1 before it starts. */
  task: number
  taskOpen: boolean
  stack: "off" | "running" | "error"
  stackOpen: boolean
  /** Reply words streamed so far. */
  replied: number
  /** 0..1: the finished reply's share added to the context. */
  answered: number
  /** What the thread scrolls to: an element by its `data-pk`, or null to
   *  follow the end of the answer. */
  focus: string | null
}

export const start = (): Ui => ({
  shown: false,
  typed: 0,
  focused: false,
  open: { model: false, plus: false, upload: false, ring: false },
  since: { model: -9, plus: -9, upload: -9, ring: -9 },
  // The menu opens on the chosen model's provider, nothing hearted yet.
  tab: "anthropic",
  favorites: [],
  effort: "instant",
  speed: "standard",
  model: "claude-opus-5-5",
  tool: null,
  submitting: false,
  busy: false,
  flipped: false,
  titled: false,
  think: "off",
  thinkSecs: 0,
  thought: 0,
  thinkOpen: false,
  task: -1,
  taskOpen: false,
  stack: "off",
  stackOpen: false,
  replied: 0,
  answered: 0,
  focus: null,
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
  /** Runs every frame from `at`, with its progress (a stream). */
  | { at: number; dur: number; kind: "run"; act: (ui: Ui, k: number) => void }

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

  // 1. The picker, opened once on Anthropic: the model, a heart, an effort
  //    and a speed, then a click outside closes it.
  go("model-trigger", toggle("model", true), 0.55)
  go("model-claude-fable-5-2", (ui) => (ui.model = "claude-fable-5-2"), 0.45)
  go("heart-claude-fable-5-2", (ui) => ui.favorites.push("claude-fable-5-2"), 0.45)
  go("effort-high", (ui) => (ui.effort = "high"), 0.45)
  go("speed-fast", (ui) => (ui.speed = "fast"), 0.5)
  // The still for reduced motion: the menu open, every choice made.
  const still = t
  go("outside", toggle("model", false), 0.55)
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
  const sent = t
  click(
    (ui) => {
      ui.submitting = true
      ui.busy = true
      ui.typed = 0
      ui.focused = false
    },
    0.35
  )

  // 4. The answer. The title lands, the model thinks (the hand switches the
  //    theme meanwhile), the reasoning streams open and closes when done,
  //    then the task, a failed chart script, and the reply streaming in.
  //    Each part opens while it runs and closes when it is done.
  const cue = (at: number, act: (ui: Ui) => void) =>
    steps.push({ at, dur: 0, kind: "set", act })
  const run = (at: number, dur: number, act: (ui: Ui, k: number) => void) =>
    steps.push({ at, dur, kind: "run", act })

  cue(sent + 0.5, (ui) => (ui.titled = true))
  const thinkAt = sent + 0.9
  cue(thinkAt, (ui) => (ui.think = "on"))
  move({ pk: "mode" }, 0.8)
  wait(0.2)
  click((ui) => (ui.flipped = true), 0.4)
  move(REST, 1)

  const streamAt = sent + 2.4
  const streamFor = REASONING_WORDS / 26
  cue(streamAt, (ui) => (ui.thinkOpen = true))
  run(streamAt, streamFor, (ui, k) => (ui.thought = Math.ceil(k * REASONING_WORDS)))
  const thoughtAt = streamAt + streamFor + 0.3
  cue(thoughtAt, (ui) => {
    ui.think = "done"
    ui.thinkSecs = Math.round(thoughtAt - thinkAt)
    ui.thinkOpen = false
  })

  const taskAt = thoughtAt + 0.45
  const STEP = 0.95
  cue(taskAt, (ui) => {
    ui.task = 0
    ui.taskOpen = true
  })
  TASK.steps.forEach((_, i) => cue(taskAt + (i + 1) * STEP, (ui) => (ui.task = i + 1)))
  const taskDoneAt = taskAt + TASK.steps.length * STEP
  cue(taskDoneAt + 0.4, (ui) => (ui.taskOpen = false))

  const stackAt = taskDoneAt + 0.8
  cue(stackAt, (ui) => (ui.stack = "running"))
  cue(stackAt + 1.3, (ui) => (ui.stack = "error"))

  const replyAt = stackAt + 1.8
  const replyFor = REPLY_WORDS / 24
  run(replyAt, replyFor, (ui, k) => (ui.replied = Math.ceil(k * REPLY_WORDS)))
  cue(replyAt + replyFor, (ui) => (ui.busy = false))
  // The finished reply joins the context: the ring fills a little more.
  run(replyAt + replyFor + 0.15, 1.2, (ui, k) => {
    ui.answered = Math.round(k * k * (3 - 2 * k) * 100) / 100
  })

  // 5. A look back: the hand opens the reasoning (the thread scrolls only
  //    if it is out of view), a beat to read it, closes it, and the film
  //    fades out.
  t = Math.max(t, replyAt + replyFor + 1.5)
  cue(t, (ui) => (ui.focus = "think"))
  wait(0.3)
  go("think", (ui) => (ui.thinkOpen = true), 2.2)
  click((ui) => (ui.thinkOpen = false), 0.9)
  steps.push({ at: t, dur: 0, kind: "set", act: (ui) => (ui.shown = false) })
  wait(0.7)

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
    } else if (step.kind === "run") {
      step.act(ui, k)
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
