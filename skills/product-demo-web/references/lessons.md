# Lessons

Each one is something that looked wrong on screen, why, and what fixed it.
From the model picker film and from Scratchit's landing demo.

## Jitter and layers

1. **The cursor slid under a popup.** It lived inside the window, whose
   stacking context the popup shared. Fix: the cursor is a `position:
   fixed` layer above everything on the stage.
2. **Everything jittered while the cursor moved.** React state was set
   every frame, so the tree re-rendered sixty times a second. Fix: compare
   the frame's state to the last one and render only on a change. Write
   motion to the DOM.
3. **Popups jittered against the frame around the window.** They were
   drawn outside it and repositioned each frame. Fix: popups inside the
   window, moved only by transforms from the control's centre, opacity
   leading.
4. **A thumb measured inside a scaling popup lands off.** Measuring with
   `getBoundingClientRect` inside a scaled panel gives scaled numbers.
   UI SDK's SegmentedControl measures in layout space (`offsetLeft`), so its
   thumb holds while the popup springs open. Measure your own parts the
   same way.
5. **A dropped card twitched for three rounds of guessed fixes.** Two
   elements shared one id in a FLIP animation's memory. It was found in one
   pass by recording the animations in the browser. Fix: observe a motion
   bug (record it, or hold the frame with `?at=`) before changing code.

## Time

6. **The loop drifted and a pause skipped ahead.** The film accumulated
   state across frames and kept the wall clock running while paused. Fix:
   a pure function of time, and a clock that shifts its origin by the time
   it was held.
7. **The film ran on in a background tab and came back at a random
   moment.** Fix: hold on `visibilitychange` and when the stage is off
   screen, resume where it stood.
8. **A film that types differently every pass cannot be reviewed.** Fix:
   the typing jitter is a fixed function of the key's index, so `?at=` shows
   the same frame every time.

## Typing and streaming

9. **The line jumped as characters arrived.** Each character reflowed the
   text. Fix: render the whole text from the start, untyped characters
   transparent.
10. **The caret flashed white when the field took focus.** Fix: the caret
    is the accent, drawn only after the last typed character, holding while
    typing and blinking at rest.
11. **"Thinking..." with dots looked cheap.** Fix: a shimmer across the
    word, CSS only, from its own colour.
12. **Reasoning stayed open and pushed everything down.** Fix: each part is
    open while it runs and collapses when done. The next part starts after.

## Scroll

13. **The thread jumped a line at a time as the answer streamed.** Fix: a
    glide toward the end, `1 - exp(-dt / 0.16)` a frame.
14. **After the reply, the thread went up slightly.** The film scrolled to
    line the reasoning up at the top, though it was already in view. Fix:
    move only as far as needed to bring a part into view (`nearest`).
15. **Text was cut hard under the navbar.** Fix: a 20 px fade at the
    view's edges.

## The sequence

16. **The film felt like a robot.** It opened a menu for each choice and
    showed hearted models nobody had hearted yet. Fix: one visit per menu,
    every choice in it, close by clicking outside, state that starts empty.
17. **The film went on after its best moment.** It reopened the reasoning,
    then the task, then the stack trace. Fix: one look back, then end. The
    peak is the end.
18. **The context ring stayed put after a long reply.** Fix: the reply
    joins the context, eased over 1.2 s once it finishes. Details that
    follow from the story make it believable.

## The phone

19. **The film on a phone was broken.** A fingertip tapping around a small
    screen could not be followed, the sheets covered the thread they
    changed, and the scroll moved under the reader's thumb. Fix (as
    Scratchit's landing demo does below md): a phone holds one frame, the
    outcome, laid out once at the product's sizes. No cursor, no pause,
    nothing that plays or scrolls.
20. **The film squeezed into a narrow laptop window read as broken too.**
    The window, its popups and the cursor need room. Fix: hold below the
    stage's own width (1024px here), not the site's phone breakpoint.
21. **The glass frame stayed where the window had been after a resize.**
    A held frame was drawn a few times at load and never again. Fix: redraw
    a held frame whenever the stage changes size.
22. **The held conversation ran off the right edge of a phone.** The stage
    was centred in a grid whose one column took the width of the longest
    line it could not wrap, a truncated stack trace title. Fix: a column of
    `minmax(0, 1fr)` (`grid-cols-1`) and `min-width: 0` on the wrappers, so
    a truncated line truncates instead of widening the stage.

## Look

23. **Glass popups over the film read as muddy.** Fix: solid popups in the
    app's own surface. Glass, if any, frames the stage.
24. **A chosen tool's glyph went dark on hover.** The hover colour won over
    the selected colour. Fix: a selected state's colour on the glyph itself,
    so hover cannot take it.
25. **The avatar failed to load.** A film depends on nothing from the
    network. Fix: a drawn avatar (the accent, a gradient to the bottom
    right).
26. **A reopened block's fade ended in a hard band.** Fix: an eased mask
    with six stops, clear at the bottom.
27. **A label read half bright, half muted.** Two weights in one short
    label read as one half disabled. Fix: one style.
28. **The pause button was see-through over the sky.** Fix: solid, with a
    soft shadow, and it arrives and leaves with the stage.

## Accessibility

29. **A keyboard user tabbed into controls that did nothing.** The film
    owned them. Fix: the window is `inert`, the stage is a labelled group
    with a description, and the pause button is the one control.
30. **The pause button was named "Pause or play".** Fix: its name is the
    action it takes now.
31. **Controls built from spans had no roles or states.** Fix: UI SDK
    primitives, controlled by the film, styled as before. The look did not
    change and the page gained every role and state.
