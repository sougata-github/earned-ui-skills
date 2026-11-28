# Motion

Every number here was tuned by eye on a real film. Start from them.

## The rule for smooth

**React renders state, the frame loop writes motion.** Each animation frame
`draw(t)` calls `frameAt(t)`. If the state changed (compare a cheap key,
such as the JSON of the state), set it in React. Everything that moves
continuously (the cursor, a popup's scale, the scroll, the glass) is written
straight to the element's style as a transform or opacity. Never set React
state every frame: the whole tree re-renders sixty times a second and the
motion jitters.

Only animate `transform`, `opacity` and, briefly, `filter`. Never animate
width, height, top or left on a moving part (a collapsible's height is the
one exception, owned by its primitive).

## The cursor

- **Its own layer.** A `position: fixed` element above everything on the
  stage, `pointer-events: none`, `aria-hidden`. Moved with
  `translate3d(x, y, 0)`. Inside the window's stacking context it slides
  under popups.
- **Shape.** A traced system pointer, about 24 px tall: a white outline
  stroke under a black body with round joins, a 1 px soft shadow. Its tip
  sits exactly on the point. An I-beam in the text's own colour over a text
  field. Change shape at once, as a system does. No hand cursor, even when
  dragging.
- **Travel.** Ease in and out (cubic) between measured points, along a
  slight arc: the path bows by 8% of the distance. A ruler straight line
  reads as a robot. 0.7 s for most moves.
- **Targets are measured live.** `locate({ pk })` measures the element's
  centre each frame, so a move ends on the element wherever the layout
  puts it, and follows it if it scrolls during the move.
- **Presses.** The arrow scales to 0.86 for the 0.14 s press. The control
  scales to 0.97 (0.94 for a round button, 0.9 for a small icon).
- **Hover.** `data-hover` lands at 70% of the way there, so the control
  lights up as the cursor arrives, like a real one.
- **Presence.** The cursor fades in over 0.45 s after the frame arrives and
  out before the end.
- **Touch.** On a phone the cursor is a fingertip: a 40 px translucent
  disc that shows only for 0.18 s before a tap and 0.42 s after, and jumps
  between taps (fingers do not glide over glass).

## Popups

- **Out of their control.** A menu scales from 0.9 with its transform
  origin at the centre of the control that opened it, rising 6 px. A phone
  sheet scales from 0.98 and rises 14 px. A dialog scales from 0.95 from
  its centre.
- **Springs, no overshoot.** Open on a critically damped spring of about
  420 ms, close on 220 ms. Closing quicker than opening reads as
  responsive. `openness(open, elapsed)` in `film.ts`.
- **Opacity leads.** Opacity reaches 1 at 70% of the spring, and a blur of
  up to 4 px clears with it. The content arrives out of a light blur.
- **Hidden when closed.** `visibility: hidden` below 0.2% so nothing
  invisible catches focus or a hover.
- **Solid.** A popup in a film is solid, the app's own surface. Glass or
  translucent popups over moving content read as muddy.

## Typing

- **Reserve the layout.** Render the whole text from the first key, with
  untyped characters transparent. The typed part never reflows, the line
  never jumps, the field never grows mid word.
- **Key times.** 38 to 68 ms a key with a fixed jitter, 45 ms more after a
  space. `keyTimes()` in `film.ts`. Fixed, so every pass types the same.
- **The caret** sits after the last typed character in the accent colour,
  1.5 px wide. It holds while keys arrive and blinks at about 0.9 Hz once
  the hand rests for half a second. No caret flash when focus lands.
- **Screen readers** get the typed text in a visually hidden span, and the
  drawn characters are `aria-hidden`.

## Streaming

- **Word by word.** Render the first `n` words. Each word is a span that
  fades in over 420 ms from a 3 px blur. Never character by character, and
  never a whole block at once.
- **Running states shimmer.** "Thinking", "Running a script": a shimmer
  sweeping across the text (shadcn's `shimmer` utility, CSS only, from the
  text's own colour). No animated dots.
- **Open while running, closed when done.** Reasoning opens as it streams
  and collapses when it is done, then the next part begins. A task's steps
  appear one by one, each in the present tense while it runs and the past
  once done.
- **A new row arrives** in 360 ms from 4 px below, fading in.

## The scroll

- **Glide, never jump.** Each frame, move the scroll toward its target by
  `1 - exp(-dt / 0.16)` of the distance (`glide()` in `film.ts`). It is
  frame-rate independent and snaps after a jump in time.
- **Follow the stream.** While an answer streams, the target is the end of
  the content. The sent message is first pinned to the top (the content
  below it is short), then the view follows the bottom as it grows, as a
  real chat does.
- **Bring into view only as far as needed.** When the film looks at a part
  (reopens the reasoning), the target is `nearest()`: no move at all if it
  is already in view with a 28 px margin. Lining it up "properly" makes a
  small, pointless jump.
- **Move the content, not the scroller.** A `translate3d` on the content
  inside an `overflow: hidden` view. Smooth at any rate, and nothing a
  reader's wheel fights with.
- **Fade the edges.** A 20 px mask at the top and bottom of the view, so
  text slides under the navbar and the composer instead of being cut.

## A theme switch

The hand can switch the theme mid film. Wrap the class change in
`document.startViewTransition()` and the whole frame cross-fades in about
420 ms on an ease out. Without the API, switch at once. The toggle's icons
trade places with a turn and a scale.

## A fade mask

A long block that is shown cut short (the reasoning reopened) fades out on
an eased ramp, not a linear one: full until 15%, then 90%, 68%, 42%, 20%,
6%, clear at the bottom. A linear fade ends in a visible hard band.

## Holding still

Under reduced motion nothing plays: the stage draws the still frame and the
pause button goes. A paused film also pauses its CSS animations (the
shimmer, a spinner) with `animation-play-state: paused` under the paused
stage.

## Never

- Bounce or overshoot on anything that opens.
- Blur above 4 px.
- A loop that runs for decoration.
- Anything random.
- A layout property animated on a moving part.
