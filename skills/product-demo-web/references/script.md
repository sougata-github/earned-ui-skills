# Writing the script

A demo is judged like a short film: does it tell one thing, in an order
that feels like a person, and does it stop at its best moment.

## The story

- **One task.** "Pick a model and ask a question" or "capture a line and
  file it as an issue". Not a tour of every feature. A second task is a
  second film.
- **A person's order.** Open a menu once and make every choice in it
  (model, favourite, effort, speed) before closing it. Close by clicking
  outside, as people do. Never visit a control twice unless a real person
  would (a menu that closes on every pick is opened again, a menu that stays
  open is not).
- **A payoff.** The task leads somewhere visible: an answer streaming in,
  a card landing in a column, a chart redrawing. The payoff is usually the
  peak.
- **Length.** 30 to 60 seconds, about 50 steps. Under 30 rushes, over 60
  loses people before the payoff.
- **The end.** Once the payoff has landed, one look back at most (open the
  reasoning, hold it, close it), then fade. Do not keep exploring.

## Three named frames

- `still`: the peak, settled. Shown alone under reduced motion, so it must
  explain the product without any motion (the menu open with every choice
  made, say).
- `pose`: the poster for a thumbnail. The choices visible on the control,
  nothing open, no cursor.
- `conversation` (or whatever the outcome is called): the hold for a phone.
  The task done and everything closed, so the outcome reads from the top
  without scrolling: the sent message, the collapsed steps, the reply.

`f.mark("still")`, `f.mark("pose")` and a mark for the hold, in the script.
All are drawn by the stage on demand.

## The copy

Write it as practical content for the task, not lorem ipsum. A question
about Q3 churn by plan gets reasoning about churn, a task that reads the
billing export, and a reply with churn per plan and a draft note. The
reader believes the product when the content is believable.

It is sample data. Keep it in one file (`copy.ts`), fixed, never presented
as the product's real metrics, and with no real people's names. Ask the
human before anything reads as a claim.

## Timings that read well

All in seconds. They are starting points, tuned by eye with `?at=`.

| Beat | Time |
| --- | --- |
| The frame arrives, before the cursor | 0.3, then 1.4 |
| A move between two controls | 0.7 (0.5 for a short hop, 1.0 back to rest) |
| A press | 0.14 |
| Settle after a click that opens something | 0.55 |
| Settle after a choice | 0.45 |
| A hover that reveals a card | 1.4 |
| Typing | 38 to 68 ms a key, 45 ms more after a space |
| Reasoning streaming | about 26 words a second |
| A reply streaming | about 24 words a second |
| A task step | 0.95 |
| Hold on the end | 2.2, then a 0.7 fade |

Read the settle times as reading time: a choice that changes something
visible needs long enough to see the change.

## The cursor's clock and the film's

`move`, `click`, `go` and `type` advance the cursor's clock. `cue` and
`run` place beats at absolute times. Mix them: after send, the answer's
beats are cued from the send time, and the cursor meanwhile does something
else (switches the theme while the model thinks), then rests. `f.at(time)`
waits for the film to catch up before the cursor acts again.

## A beat per state

The answer is a series of states, each cued: title shown, thinking, the
reasoning open and streaming, done and collapsed, a task running with its
steps done one by one, collapsed, a script running then failed, the reply
streaming, the context growing. Each part opens while it runs and closes
when it is done, so the thread stays short and the reader's eye follows
the one thing happening.
