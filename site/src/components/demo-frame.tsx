import type { ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons"

import { WidgetSample } from "@/components/skill-samples"

// A skill's live demo, in a frame on its page. The demo is its own page, so
// inside the frame it fits the frame the way it fits any window.
//
// The frame's shape is set per demo. The glass bento and the film's chat
// window need height on a phone. The wall is one screen at 16:9 from md
// up. Below md a wall does not fit, so a phone gets one of its tiles live
// instead (the home page card's), and Open shows the whole wall.
const FRAME: Record<string, { box: string; frame: string; phone?: ReactNode }> = {
  "liquid-glass-web": {
    box: "h-[41rem] lg:h-auto lg:aspect-[16/10]",
    frame: "",
  },
  "widget-bento-web": {
    box: "aspect-video",
    frame: "",
    phone: <WidgetSample />,
  },
  // A chat window and the bar under it need height on a phone.
  "product-demo-web": {
    box: "h-[42rem] md:h-auto md:aspect-[16/11]",
    frame: "",
  },
}

export function DemoFrame({ slug, href, title }: { slug: string; href: string; title: string }) {
  const shape = FRAME[slug] ?? { box: "aspect-video", frame: "" }
  return (
    <figure className="flex flex-col gap-4">
      {/* A muted panel, the demo inset in it with concentric corners, so a
          demo that opens on white (the wall's opening) still has an edge. */}
      <div className="rounded-[34px] bg-tile p-2.5 sm:p-3">
        {shape.phone && <div className="grid place-items-center py-10 md:hidden">{shape.phone}</div>}
        <div
          className={`relative overflow-hidden rounded-[24px] bg-canvas ${shape.box} ${shape.phone ? "max-md:hidden" : ""}`}
        >
          <iframe
            src={`${href}?embed`}
            title={title}
            loading="lazy"
            className={`absolute inset-0 size-full border-0 ${shape.frame}`}
          />
        </div>
      </div>
      <figcaption className="flex items-center justify-between gap-4 px-1 text-[14px] text-ink-soft">
        <span>Live, running the skill&apos;s own code.</span>
        <a
          href={href}
          aria-label={`Open the ${title} full screen`}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-canvas transition-[opacity,scale] duration-150 ease-out hover:opacity-90 active:scale-[0.97]"
        >
          Open
          <HugeiconsIcon icon={ArrowUpRight01Icon} strokeWidth={2.5} className="size-4" />
        </a>
      </figcaption>
    </figure>
  )
}
