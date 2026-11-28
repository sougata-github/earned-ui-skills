# Accessibility

A product demo is usually the least accessible thing on a page: a video
with no captions, or a GIF that moves forever. A demo made of real
components can be the opposite, because the components already carry their
meaning. This is how to keep it that way.

## Primitives, not just the UI

A component is its look and its behaviour. The look is the easy half. The
behaviour is the role a screen reader announces, the name, the pressed or
checked state, focus, and the keys that work. Getting those right by hand
in every component is where custom UI fails.

So build on primitives that bring the behaviour and leave the look to you:

- **[UI SDK](https://ui-sdk.dev)** (`@ui-sdk/react` over `@ui-sdk/core`):
  unstyled components built from tested behaviours for focus, keyboard,
  selection, popups and ARIA. Import each part from its own entry
  (`@ui-sdk/react/toggle`), style it with your own classes.
- **shadcn/ui on top**, when it fits: its components can sit on UI SDK's
  parts, keeping shadcn's API and look. Its Trace (Reasoning, Task, Stack
  Trace) only needs a collapsible underneath.

| What it is | Primitive | What the reader gets |
| --- | --- | --- |
| An action | `Button` | A button, its name, pending and disabled states |
| One of a few | `SegmentedControl` | A radio group, one tab stop, arrow keys |
| One of many in a row | `ToggleGroup` | Pressed states, arrow keys between them |
| On or off | `Toggle` | `aria-pressed`, a name that stays the same |
| Show and hide | `Collapsible` | `aria-expanded`, the panel tied to its trigger |
| A reading | `Meter` | `role="meter"` with its value and a value text |
| A person | `Avatar` | The image, or a fallback with a name |

Rules that held:

- An icon-only control needs an `aria-label` that does not change with its
  state. A toggle's state is announced as pressed or not.
- Never nest one control in another. A model row with a heart: two toggles
  side by side in a row, not a heart inside the row's button.
- Decorative icons are hidden. A glyph that is the only content gets its
  name from the control.
- The text field: a `role="textbox"` with a name, the typed text in a
  visually hidden span, the drawn characters `aria-hidden`.

## Controlled by the film

Every primitive is controlled: its value comes from the film's state, and
its change handler ignores changes it did not make. The film is then the
only thing that moves the controls, and a frame is still a function of
time. The primitives still render their real roles and states for every
frame.

## The stage

```tsx
<div
  role="group"
  aria-roledescription="demo"
  aria-label="Model picker demo"
  aria-describedby="demo-description"
>
  <p id="demo-description" className="sr-only">
    A cursor opens the model picker, chooses a model, marks it as a
    favourite, sets the effort and speed, types a question and sends it.
    The answer shows the reasoning, a task and a reply.
  </p>
  <div inert>{/* the window the film drives */}</div>
  <PauseButton … />
</div>
```

- **One labelled group** with a description that says what plays. That is
  the text alternative for the motion.
- **`inert` on the window.** While the film owns the controls, a keyboard
  user must not land on a button that does nothing when pressed. `inert`
  takes the window out of the tab order and the pointer, and the group's
  description stands for it.
- **One control: pause and play.** A UI SDK `Button` whose `aria-label` is
  the action it takes now. Space does the same, unless focus is on a
  control. R restarts.
- **The cursor is `aria-hidden`.** It is the film's, not the reader's.

## Motion and WCAG

| Criterion | What answers it |
| --- | --- |
| 1.1.1 Non-text content | The stage's label and description |
| 2.2.2 Pause, Stop, Hide | The pause button, and the holds below |
| 2.3.3 Animation from interactions | Reduced motion draws one still frame |
| 2.1.1 Keyboard | The pause button, and nothing unreachable left focusable |
| 4.1.2 Name, Role, Value | The primitives, controlled with their real states |
| 1.4.3 Contrast | Both themes checked, text on the stage's surface |

**Holds.** The film stops when the tab is hidden and when the stage is off
screen (an `IntersectionObserver`), and resumes exactly where it stood. A
reader's pause stays until they play it again.

**Reduced motion.** Never play. Draw the still frame, hide the pause
button, keep the description.

**A phone.** Never play either: one held frame, the outcome. The
description says what that frame shows, not what the film would have done.

**Verify.** Run Lighthouse's accessibility audit and axe on the page with
the film. Aim for a score of 100 and no violations, and say which was run.
Then read the page with a screen reader once: the group, its description,
the pause button, nothing else from the film.

## The take over (optional)

A film can hand its components to the reader when paused: the first press
inside a paused stage ends the script, drops `inert`, and the controls work
for real, starting from the frame on screen. Scratchit's landing demo does
this. It needs the components to accept the film's state as a starting
value, not only as a controlled value, and a Replay to return to the film.

## Agents

UI SDK's agent bridge (`createAgent` from `@ui-sdk/react/agent`) lets an
agent read every component's state with `snapshot()` and change it with
`act()`, through the component's own API, with an `allow` callback to
approve each action. Built on the same primitives, the demo's components
are ready for it as they are in the product: an agent can operate the real
UI with a few calls instead of clicking through an accessibility tree.
