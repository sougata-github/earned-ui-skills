import Link from "next/link"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  ArrowUpRight01Icon,
  CpuIcon,
  Cursor02Icon,
  DashboardSquare01Icon,
  LayoutGridIcon,
  SlidersHorizontalIcon,
  UniversalAccessCircleIcon,
} from "@hugeicons/core-free-icons"

import { ComposerSample, GlassSample, WidgetSample } from "@/components/skill-samples"
import type { Skill } from "@/lib/skills"

// A skill on the home page: a white card, its live sample on a muted panel
// at the top, then the skill's name, its slug, two facts and See Live. The
// sample is one real component from the skill's demo, never a screenshot.
// The whole card is the link: See Live's link stretches a layer over the
// card, above everything in it, and the samples take no pointer events.
// Nothing interactive sits inside it.

/** A fact with its icon. `nudge`: an optical offset for a glyph whose weight
 *  sits off its box's centre (a cursor's is up and to the left). */
type Fact = { icon: IconSvgElement; label: string; nudge?: string }

type Card = {
  name: string
  facts: [Fact, Fact]
  Sample: () => React.ReactNode
  /** The glass bends the sky, so its panel is the sky. The others are muted. */
  sky?: boolean
}

const CARDS: Record<string, Card> = {
  "liquid-glass-web": {
    name: "Liquid glass",
    facts: [
      { icon: CpuIcon, label: "WebGL2" },
      { icon: SlidersHorizontalIcon, label: "Tuning lab" },
    ],
    Sample: GlassSample,
    sky: true,
  },
  "widget-bento-web": {
    name: "Widget bento",
    facts: [
      { icon: DashboardSquare01Icon, label: "21 widgets" },
      { icon: LayoutGridIcon, label: "Every screen" },
    ],
    Sample: WidgetSample,
  },
  "product-demo-web": {
    name: "Product demo",
    facts: [
      { icon: Cursor02Icon, label: "Scripted cursor", nudge: "translate-x-[2.5px] translate-y-[2.5px]" },
      { icon: UniversalAccessCircleIcon, label: "UI SDK" },
    ],
    Sample: ComposerSample,
  },
}

export function SkillCard({ skill }: { skill: Skill }) {
  const card = CARDS[skill.slug]
  if (!card) return null
  const { Sample } = card
  return (
    <article className="relative flex h-full flex-col rounded-[34px] bg-tile-inner p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.14)] ring-1 ring-ink/5 transition-shadow duration-200 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-blue has-[a:hover]:shadow-[0_1px_2px_rgb(0_0_0/0.05),0_18px_40px_-14px_rgb(0_0_0/0.2)]">
      <div
        className={
          card.sky
            ? "pointer-events-none relative grid aspect-[5/4] place-items-center overflow-hidden rounded-[24px]"
            : "pointer-events-none relative grid aspect-[5/4] place-items-center overflow-hidden rounded-[24px] bg-tile"
        }
      >
        <Sample />
      </div>
      <div className="flex flex-1 flex-col px-3 pt-6 pb-3">
        <h3 className="font-heading text-[28px] leading-[1.05] font-medium tracking-tighter">{card.name}</h3>
        <p className="mt-1.5 font-mono text-[13px] text-ink-soft">{skill.slug}</p>
        <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
          {card.facts.map((fact) => (
            <li key={fact.label} className="flex items-center gap-2">
              <HugeiconsIcon
                icon={fact.icon}
                strokeWidth={2}
                className={fact.nudge ? `size-4.5 text-ink-soft ${fact.nudge}` : "size-4.5 text-ink-soft"}
              />
              <span className="font-medium">{fact.label}</span>
            </li>
          ))}
        </ul>
        {/* The link itself never transforms: a scaled element becomes the
            box its stretched layer is measured against, so a press that
            scaled it would shrink the layer to the button mid click, and a
            press on the card would end off the link. The pill inside
            takes the press. */}
        <Link
          href={skill.href}
          aria-label={`See Live: ${skill.slug}`}
          className="group/see mt-7 block rounded-full outline-none after:absolute after:inset-0 after:z-20 after:rounded-[34px]"
        >
          <span className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-semibold text-canvas transition-[opacity,scale] duration-150 ease-out group-hover/see:opacity-90 group-active/see:scale-[0.98]">
            See Live
            <HugeiconsIcon icon={ArrowUpRight01Icon} strokeWidth={2.5} className="size-4.5" />
          </span>
        </Link>
      </div>
    </article>
  )
}
