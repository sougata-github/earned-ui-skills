# earned-ui-skills

<img src="demo-assets/liquid-glass-cover.png" alt="Six liquid glass widgets on a sky of clouds, with a material panel beside them for tuning the glass" width="100%">

<sub>Liquid glass built with the <code>liquid-glass-web</code> skill: real WebGL2 refraction, tuned live in a lab.</sub>

<img src="demo-assets/widget-bento-wall-dark.png" alt="A dark wall of 21 live widgets telling one launch day: a calendar, a finished release pipeline, a sent invoice, a team chat, signups, revenue, notifications and a rollout at 100%" width="100%">

<sub>The launch day wall built with the <code>widget-bento-web</code> skill: 21 tiles, one story, every widget stepping through its states.</sub>

<img src="demo-assets/product-demo-picker.png" alt="A chat window in a liquid glass frame on a sky of clouds, its model picker open on Anthropic with Claude Opus 5.5 chosen, effort and speed below, a scripted cursor on the composer and a pause button under the window" width="100%">

<sub>The model picker film built with the <code>product-demo-web</code> skill: real components on UI SDK, worked by a scripted cursor. Pure code, no screen recording.</sub>

UI skills for coding agents, earned the hard way. Each one folds a real
build into a workflow an agent can follow: the order to work in, the rules,
a small reference implementation to adapt, and the mistakes worth not
repeating.

A library gives you a fixed set of components. A skill gives your agent the
workflow to build its own.

## Skills

| Skill | What it builds | Status |
| --- | --- | --- |
| [`liquid-glass-web`](skills/liquid-glass-web/SKILL.md) | Apple style Liquid Glass on the web with real refraction (WebGL2), not a backdrop blur | Ready |
| [`widget-bento-web`](skills/widget-bento-web/SKILL.md) | A bento of live widgets where every tile proves something the page says, composed on every screen | Ready |
| [`product-demo-web`](skills/product-demo-web/SKILL.md) | A product demo made of the product's real, accessible components, worked by a scripted cursor and played like a film | Ready |

## Install

With [skills](https://github.com/vercel-labs/skills), for Claude Code, Codex,
Cursor and the other agents it supports:

```bash
npx skills add sougata-github/earned-ui-skills
```

Just one skill:

```bash
npx skills add sougata-github/earned-ui-skills --skill liquid-glass-web
npx skills add sougata-github/earned-ui-skills --skill widget-bento-web
npx skills add sougata-github/earned-ui-skills --skill product-demo-web
```

Or copy a folder from `skills/` into your agent's skills directory.

## liquid-glass-web

Ask your agent for glass ("a liquid glass player widget over this image")
and the skill takes it through:

1. What sits behind the glass, and two references from you to judge against
2. The architecture (WebGL over owned media by default)
3. A tuning lab: your real background and a live control for every
   property of the glass
4. Each component shown in the lab first. You tweak and paste the values
   back as JSON, or keep the current ones. This is what gets you to the look
   you want, not better guesses in code
5. The tuned preset carried to every next component, still lab first
6. A verification checklist

Inside: a dependency free WebGL2 renderer (squircle edge profile, Snell's
law per colour channel, frost, Fresnel rim, fixed light, contact shadow,
shapes that melt together), a React tuning lab, Apple's rules distilled,
and the lessons from shipping it.

## widget-bento-web

Ask your agent for a bento ("a features section with live widgets for this
product") and the skill takes it through:

1. The page's claims, one story and one cast, so every tile belongs
2. The frame: rounded tiles on a canvas, or cells ruled by hairlines
3. A lab with the empty bento first. You approve which tiles and how big
   before any content exists
4. One widget at a time, each built at its real size and shown in the lab
   in both themes. You click through its states, then tweak and paste the
   values back as JSON, or keep the current ones
5. Alive by state: each widget steps through a few states, and one
   conductor wakes two tiles a beat in a fixed order
6. An arrangement per screen shape. Tiles are rearranged, never squeezed,
   and every column ends level
7. A verification checklist

Inside: a small React wall engine (plans, the fit to any window, the
conductor, an opening where the tiles land like a home screen on unlock), a
number that rolls and text that swaps, a lab, the forms a tile can take with
when to use each, and the lessons from building it.

Its live demo is the launch day wall on the site: 21 tiles telling one
story.

## product-demo-web

Ask your agent for a demo ("a product demo of the model picker for the
hero") and the skill takes it through:

1. One task, told in the order a person acts, with the peak and the poster
   named first
2. The components built for real, on accessible primitives (UI SDK, or
   shadcn/ui on UI SDK), each controlled by one state object
3. A script on one clock: any frame is drawn from its time alone, so the
   loop restarts cleanly, a pause resumes where it stood, and `?at=` holds
   any second for review
4. The stage: a traced cursor in its own layer, popups from their control
   on a spring, typing that never reflows, answers streaming word by word,
   a scroll that glides
5. Accessible by design: a labelled group with a description, its window
   inert, one pause button, holds off screen and in a hidden tab, a still
   frame for reduced motion
6. A phone holds one frame, the outcome, instead of playing. Then a review
   frame by frame and a checklist

Inside: a small film engine (`film.ts`, no React, no DOM), a React stage
(`stage.tsx`) with the clock, the cursor and the pause button on UI SDK, the
part to primitive mapping, every motion number, and the lessons from
building it.

Its live demo is the model picker film on the site: a composer and an
agent's answer, built on UI SDK and shadcn's AI elements.

## The site

[earned-ui-skills.vercel.app](https://earned-ui-skills.vercel.app) is the
showcase, built from `site/`: a list of the skills, a page for each with its live
demo, and the demos on their own. It is a Next.js static export, and it runs
on the skills' own assets, copied in before every dev, build and typecheck,
so what ships in a skill is what is seen there.

```bash
cd site && pnpm install && pnpm dev   # localhost:3201
```

- `/` lists the skills, `/skills/<name>/` is a skill's page
- `/demo/widget-bento-web/` is the wall (add `?lab` for the bento lab)
- `/demo/liquid-glass-web/` is the glass demo
- `/demo/product-demo-web/` is the model picker film (add `?at=<seconds>` to
  hold a frame, `?still` for its poster)
- `pnpm build` writes the static site to `site/out`. Canonical URLs, the
  sitemap, robots.txt and llms.txt are built for
  `https://earned-ui-skills.vercel.app`. Set `NEXT_PUBLIC_SITE_URL` to build
  for another origin
- Content is MDX in `site/content`, built by Velite, which also writes a
  Markdown twin of every skill page and an `llms.txt`

## Credits

- Apple: [Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/liquid-glass),
  [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials),
  [WWDC25 Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219)
- [Emil Kowalski's skills](https://github.com/emilkowalski/skills), the
  `apple-design` skill composes with this one for motion
- [UI SDK](https://ui-sdk.dev) and [shadcn/ui](https://ui.shadcn.com) for
  the primitives and AI elements the product demo is built on
- [kube.io](https://kube.io/blog/liquid-glass-css-svg/) on the physics, and
  [Liquid Glass Studio](https://github.com/iyinchao/liquid-glass-studio)

## License

The code and the skills are MIT licensed.

The images in `demo-assets/` and `site/public/posters/liquid-glass-web.webp`
are not. They show artwork that belongs to its owner, all rights reserved: do
not copy, reuse or redistribute them.
