// The model picker film's script, written on product-demo-web's film
// engine (film.ts): what the hand does, in the order a person would, and
// the answer's beats on the same clock. Any frame is drawn from its time
// alone.

import { script, type Writer } from "@/skill/film/film"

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

type Act = (ui: Ui, at: number) => void

const toggle = (popup: Popup, open: boolean): Act => (ui, at) => {
  ui.open[popup] = open
  ui.since[popup] = at
}
const both = (...acts: Act[]): Act => (ui, at) => acts.forEach((a) => a(ui, at))

export function buildScript(mobile: boolean) {
  return script<Ui>((film: Writer<Ui>) => {
    const { wait, move, click, go, cue, run } = film

    // The frame arrives, then the hand.
    wait(0.3)
    cue(film.now(), (ui) => (ui.shown = true))
    wait(1.4)

    // 1. The picker, opened once on Anthropic: the model, a heart, an effort
    //    and a speed, then a click outside closes it.
    go("model-trigger", toggle("model", true), 0.55)
    go("model-claude-fable-5-2", (ui) => (ui.model = "claude-fable-5-2"), 0.45)
    go("heart-claude-fable-5-2", (ui) => ui.favorites.push("claude-fable-5-2"), 0.45)
    go("effort-high", (ui) => (ui.effort = "high"), 0.45)
    go("speed-fast", (ui) => (ui.speed = "fast"), 0.5)
    // The still for reduced motion: the menu open, every choice made.
    film.mark("still")
    go("outside", toggle("model", false), 0.55)
    // The poster: the choices on the trigger, nothing open.
    film.mark("pose")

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
    move({ pk: "input" }, 0.7, "text")
    click((ui) => (ui.focused = true), 0.2)
    film.type(PROMPT, (ui, count) => (ui.typed = count))
    if (mobile) {
      go("ring", toggle("ring", true), 1.3)
    } else {
      move({ pk: "ring" })
      cue(film.now(), toggle("ring", true))
      wait(1.4)
    }
    // Leaving the ring for send closes its card.
    cue(film.now(), toggle("ring", false))
    move({ pk: "send" }, 0.5)
    const sent = film.now()
    click(
      (ui) => {
        ui.submitting = true
        ui.busy = true
        ui.typed = 0
        ui.focused = false
      },
      0.35
    )

    // 4. The answer. The title lands, the model thinks (the hand switches
    //    the theme meanwhile), the reasoning streams open and closes when
    //    done, then the task, a failed chart script, and the reply streaming
    //    in. Each part opens while it runs and closes when it is done.
    cue(sent + 0.5, (ui) => (ui.titled = true))
    const thinkAt = sent + 0.9
    cue(thinkAt, (ui) => (ui.think = "on"))
    move({ pk: "mode" }, 0.8)
    wait(0.2)
    click((ui) => (ui.flipped = true), 0.4)
    move(film.rest, 1)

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
    film.at(replyAt + replyFor + 1.5)
    cue(film.now(), (ui) => (ui.focus = "think"))
    wait(0.3)
    go("think", (ui) => (ui.thinkOpen = true), 2.2)
    click((ui) => (ui.thinkOpen = false), 0.9)
    cue(film.now(), (ui) => (ui.shown = false))
    wait(0.7)
  })
}
