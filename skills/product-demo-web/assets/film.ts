// A product demo film: real components, worked by a scripted cursor, drawn
// from the time alone. No React, no DOM: the stage (stage.tsx) measures the
// page and writes each frame.
//
// The script is a list of steps on one clock. `frameAt(t)` replays them from
// a fresh state up to `t`, so any frame is drawn from its time alone: the
// loop restarts cleanly, a pause resumes where it stood, a recording can
// start anywhere, and a frame can be checked by asking for it. Nothing is
// random and nothing reads the wall clock.

export type Point = { x: number; y: number }

/** Where the cursor goes: an element by its `data-pk`, or a point in the
 *  stage as fractions of its size. */
export type Target = { pk: string } | { x: number; y: number }

export type Look = "arrow" | "text"

type Act<S> = (state: S, at: number) => void

export type Step<S> =
  | { at: number; dur: number; kind: "move"; to: Target; look?: Look }
  | { at: number; dur: number; kind: "click"; to: Target; act: Act<S> }
  /** Lands once, at `at`. */
  | { at: number; dur: number; kind: "set"; act: Act<S> }
  /** Runs every frame from `at` with its progress `k`, 0 to 1 (a stream). */
  | { at: number; dur: number; kind: "run"; act: (state: S, k: number) => void }
  /** Types: `count` is how many keys are down by now. */
  | { at: number; dur: number; kind: "type"; keys: number[]; act: (state: S, count: number) => void }

export type Script<S> = {
  steps: Step<S>[]
  /** Seconds. The film loops at this length. */
  length: number
  /** Named times (a poster's frame, a still for reduced motion). */
  marks: Record<string, number>
}

/** How long a press lasts, seconds. */
export const CLICK = 0.14

// ─── Timing ─────────────────────────────────────────────────────────────────

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
/** Ease in and out (cubic): a hand starts and stops softly. */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}
/** Critically damped: 0 to 1 over about `ms` with no overshoot (Apple's
 *  spring at bounce 0). `t` in ms since the change. */
export const spring = (t: number, ms: number) => {
  const w = 9 / ms
  const x = Math.max(0, t)
  return Math.min(1, 1 - (1 + w * x) * Math.exp(-w * x))
}
/** A popup's progress from its last change: opens on a slower spring than
 *  it closes. `elapsed` in ms. */
export const openness = (open: boolean, elapsed: number, inMs = 420, outMs = 220) =>
  open ? spring(elapsed, inMs) : 1 - spring(elapsed, outMs)

/** Key times for typing `text`: a steady hand, a little slower after a
 *  space, with a fixed jitter so every pass types the same way. Seconds from
 *  the first key. */
export function keyTimes(text: string) {
  const times: number[] = []
  let t = 0
  for (let i = 0; i < text.length; i++) {
    const jitter = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1
    t += 0.038 + jitter * 0.03 + (text[i - 1] === " " ? 0.045 : 0)
    times.push(t)
  }
  return times
}

// ─── Writing a script ───────────────────────────────────────────────────────

/** Writes a script in the order a person would act. The cursor's moves and
 *  clicks advance its clock, `cue` and `run` place beats at any time (an
 *  answer streaming while the hand rests elsewhere). */
export function script<S>(write: (film: Writer<S>) => void, rest: Target = { x: 0.86, y: 0.6 }): Script<S> {
  const steps: Step<S>[] = []
  const marks: Record<string, number> = {}
  let t = 0
  let here: Target = rest

  const film: Writer<S> = {
    rest,
    now: () => t,
    at: (time) => {
      t = Math.max(t, time)
    },
    wait: (d) => {
      t += d
    },
    move: (to, dur = 0.7, look) => {
      steps.push({ at: t, dur, kind: "move", to, look })
      here = to
      t += dur + 0.1
    },
    click: (act, settle = 0.34) => {
      steps.push({ at: t, dur: CLICK, kind: "click", act, to: here })
      t += CLICK + settle
    },
    go: (pk, act, settle) => {
      film.move({ pk })
      film.click(act, settle)
    },
    cue: (at, act) => {
      steps.push({ at, dur: 0, kind: "set", act })
    },
    run: (at, dur, act) => {
      steps.push({ at, dur, kind: "run", act })
    },
    type: (text, act, after = 0.45) => {
      const keys = keyTimes(text)
      const dur = keys[keys.length - 1] ?? 0
      steps.push({ at: t, dur, kind: "type", keys, act })
      t += dur + after
    },
    mark: (name) => {
      marks[name] = t
    },
  }

  write(film)
  steps.sort((a, b) => a.at - b.at)
  return { steps, length: t, marks }
}

export type Writer<S> = {
  /** Where the cursor rests between takes. */
  rest: Target
  /** The cursor's clock, seconds. */
  now: () => number
  /** Moves the clock on to `time` if it is behind. */
  at: (time: number) => void
  wait: (seconds: number) => void
  /** Travels to a target. `look` is the cursor's shape once it arrives. */
  move: (to: Target, dur?: number, look?: Look) => void
  /** Presses where the cursor is. The change lands on the press. */
  click: (act: Act<S>, settle?: number) => void
  /** `move` to an element, then `click` it. */
  go: (pk: string, act: Act<S>, settle?: number) => void
  /** A beat at any time, not the cursor's. `act` gets the time it lands. */
  cue: (at: number, act: Act<S>) => void
  /** A stream at any time: `act` gets the progress every frame. */
  run: (at: number, dur: number, act: (state: S, k: number) => void) => void
  /** Types `text` where the cursor is, a key at a time. */
  type: (text: string, act: (state: S, count: number) => void, after?: number) => void
  /** Names the current time (a still, a poster). */
  mark: (name: string) => void
}

// ─── Reading a frame ────────────────────────────────────────────────────────

export type Frame<S> = {
  state: S
  cursor: Point
  /** The element being pressed, for its press look. */
  pressed: string | null
  /** The element the cursor rests on, for its hover look. */
  hover: string | null
  look: Look
  /** 0 to 1: the cursor fades in as the film starts and out as it ends. */
  presence: number
  /** Touch screens: 1 around a tap, else 0 (a finger, not a pointer). */
  touch: number
  /** Seconds since the last key, for a caret that holds while typing. */
  sinceKey: number
}

/**
 * The frame at `t`: every step up to `t` replayed onto a fresh state.
 * `locate` turns a target into a point on screen, measured live, so the
 * cursor lands on an element wherever the layout put it.
 */
export function frameAt<S>(
  t: number,
  film: Script<S>,
  start: () => S,
  locate: (to: Target) => Point,
  options: { touch?: boolean; enter?: number } = {}
): Frame<S> {
  const { touch: isTouch = false, enter = 1.2 } = options
  const state = start()
  let cursor = locate({ x: 0.86, y: 0.6 })
  let pressed: string | null = null
  let hover: string | null = null
  let look: Look = "arrow"
  let touch = 0
  let lastKey = -Infinity

  for (const step of film.steps) {
    if (t < step.at) break
    const k = step.dur > 0 ? clamp01((t - step.at) / step.dur) : 1

    if (step.kind === "move") {
      const to = locate(step.to)
      const e = ease(k)
      // A hand travels in a slight arc, never a ruler line.
      const arc = Math.sin(Math.PI * e) * Math.hypot(to.x - cursor.x, to.y - cursor.y) * 0.08
      cursor = isTouch ? to : { x: cursor.x + (to.x - cursor.x) * e, y: cursor.y + (to.y - cursor.y) * e - arc }
      pressed = null
      hover = k > 0.7 && "pk" in step.to ? step.to.pk : null
      look = k === 1 && step.look ? step.look : "arrow"
    } else if (step.kind === "click") {
      cursor = locate(step.to)
      pressed = k < 1 && "pk" in step.to ? step.to.pk : null
      // The change lands on the press, as a real click's would.
      step.act(state, step.at)
      touch = t - step.at < 0.42 ? 1 : 0
    } else if (step.kind === "set") {
      step.act(state, step.at)
    } else if (step.kind === "run") {
      step.act(state, k)
    } else {
      const elapsed = t - step.at
      const count = step.keys.filter((key) => key <= elapsed).length
      step.act(state, count)
      lastKey = step.at + (step.keys[count - 1] ?? 0)
      look = "text"
    }
  }

  if (isTouch) {
    // A finger shows for the beat before its tap too.
    const next = film.steps.find((s) => s.kind === "click" && s.at > t)
    if (next && next.kind === "click" && next.at - t < 0.18) {
      touch = 1
      cursor = locate(next.to)
    }
  }

  const presence = clamp01((t - enter) / 0.45) * clamp01((film.length - 0.9 - t) / 0.4)
  return { state, cursor, pressed, hover, look, presence, touch, sinceKey: t - lastKey }
}

// ─── Following the content ──────────────────────────────────────────────────

/**
 * A scroll that glides to its target each frame instead of jumping: the end
 * of what is streaming in, or an element brought into view. Frame-rate
 * independent, and it snaps after a jump in time (a restart, a pause).
 */
export function glide(timeConstant = 0.16) {
  let value = 0
  let last = -1
  return (t: number, target: number) => {
    const dt = t - last
    last = t
    value = dt > 0 && dt < 0.25 ? value + (target - value) * (1 - Math.exp(-dt / timeConstant)) : target
    return value
  }
}

/** The scroll that brings a span `[top, top + height]` into a view of
 *  `view` px, moving only as far as needed: none if it is in view already. */
export function nearest(scroll: number, top: number, height: number, view: number, max: number, pad = 28) {
  let target = scroll
  if (top - pad < scroll) target = top - pad
  else if (top + height + pad > scroll + view) target = top + height + pad - view
  return Math.min(max, Math.max(0, target))
}
