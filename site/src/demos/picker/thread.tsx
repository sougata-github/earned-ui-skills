"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkCircle02Icon,
  CommandLineIcon,
  File01Icon,
  Loading03Icon,
  Moon02Icon,
  Sun01Icon,
} from "@hugeicons/core-free-icons"

import { Toggle } from "@ui-sdk/react/toggle"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import { cn } from "@/lib/utils"

import { COMMAND, REASONING, REPLY, STACK, TASK, TITLE, words, type Block } from "./copy"
import { PROMPT, type Ui } from "./script"

// The chat around the composer: a quiet navbar (the title lands once the
// message is sent, the theme switch, the account), and the thread. The
// answer is shadcn's AI elements, all on its Trace: Reasoning (a line that
// shimmers "Thinking" and opens while it streams), a Task with its steps,
// and a Stack Trace for the failed chart script, then the reply streaming
// in word by word. Every part is drawn from the film's state alone.

// The film drives these, a click on them changes nothing.
const still = () => {}

// A hand's hover and press, from the film's `data-hover` and `data-press`.
const handTrigger =
  "transition-[color,scale] duration-150 ease-out data-[hover]:text-foreground data-[press]:scale-[0.98] [&>[data-slot=trace-icon]]:transition-[opacity,rotate]"
const handLine = "in-[[data-hover]]:text-foreground"

export function Navbar({ ui, dark }: { ui: Ui; dark: boolean }) {
  return (
    <div className="flex h-13 shrink-0 items-center gap-2 pr-3 pl-5 sm:pr-4 sm:pl-6">
      <p
        data-shown={ui.titled}
        className={cn(
          "min-w-0 flex-1 truncate text-sm font-medium text-(--pk-ink)",
          "transition-[opacity,filter,translate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
          "data-[shown=false]:translate-y-1 data-[shown=false]:opacity-0 data-[shown=false]:blur-[3px] data-[shown=false]:duration-200"
        )}
      >
        {TITLE}
      </p>
      {/* The theme switch: the sun in light, the moon in dark, turning
          through each other. */}
      <Toggle
        data-pk="mode"
        aria-label="Dark mode"
        pressed={dark}
        onPressedChange={still}
        className="relative grid size-8 place-items-center rounded-full text-(--pk-soft) transition-[background-color,color,scale] duration-150 ease-out data-[hover]:bg-(--pk-fill) data-[hover]:text-(--pk-ink) data-[press]:scale-[0.94]"
      >
        <HugeiconsIcon
          icon={Sun01Icon}
          strokeWidth={2}
          className="absolute size-4.5 transition-[opacity,scale,rotate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] dark:scale-50 dark:-rotate-90 dark:opacity-0"
        />
        <HugeiconsIcon
          icon={Moon02Icon}
          strokeWidth={2}
          className="absolute size-4.5 scale-50 rotate-90 opacity-0 transition-[opacity,scale,rotate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] dark:scale-100 dark:rotate-0 dark:opacity-100"
        />
      </Toggle>
      {/* The account: the accent blue, a gradient to the bottom right. */}
      <Avatar className="size-7">
        <AvatarFallback className="bg-(--pk-accent) bg-linear-to-br from-[oklch(0.78_0.13_225)] to-(--pk-accent)">
          <span className="sr-only">Your account</span>
        </AvatarFallback>
      </Avatar>
    </div>
  )
}

/** The first `count` words of a text, each fading in as it arrives. */
function Words({ text, count }: { text: string; count: number }) {
  return words(text)
    .slice(0, count)
    .map((word, i) => (
      <span key={i} className="pk-word">
        {i > 0 ? " " : ""}
        {word}
      </span>
    ))
}

function Reasoning({ ui }: { ui: Ui }) {
  const running = ui.think !== "done"
  const streaming = ui.thought > 0
  return (
    <TraceCollapsible className="pk-row" open={ui.thinkOpen} onOpenChange={still}>
      <TraceCollapsibleTrigger
        data-pk="think"
        className={cn(handTrigger, !streaming && "[&>[data-slot=trace-icon]]:opacity-0")}
      >
        <TraceLine status={running ? "running" : undefined} className={handLine}>
          <TraceTitle>{running ? "Thinking" : `Thought for ${ui.thinkSecs}s`}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent
        className={cn(
          "whitespace-pre-wrap",
          // Opened again once it is done: a few lines, fading out at the end
          // on an eased ramp, so no line is cut.
          !running &&
            ui.thinkOpen &&
            "max-h-[9rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_15%,rgb(0_0_0/0.9)_35%,rgb(0_0_0/0.68)_52%,rgb(0_0_0/0.42)_68%,rgb(0_0_0/0.2)_82%,rgb(0_0_0/0.06)_93%,transparent)]"
        )}
      >
        <Words text={REASONING} count={ui.thought} />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}

function Task({ ui }: { ui: Ui }) {
  const done = ui.task >= TASK.steps.length
  const steps = TASK.steps.slice(0, Math.min(ui.task + 1, TASK.steps.length))
  return (
    <TraceCollapsible className="pk-row" open={ui.taskOpen} onOpenChange={still}>
      <TraceCollapsibleTrigger data-pk="task" className={handTrigger}>
        <TraceLine status={done ? undefined : "running"} className={handLine}>
          <TraceIcon>
            <HugeiconsIcon
              icon={done ? CheckmarkCircle02Icon : Loading03Icon}
              strokeWidth={2}
              className={cn(!done && "animate-spin")}
            />
          </TraceIcon>
          <TraceTitle>{done ? TASK.done : TASK.running}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent keepMounted>
        <Trace>
          {steps.map(([running, finished], i) => (
            <TraceLine key={i} status={i < ui.task ? undefined : "running"} className="pk-row">
              <TraceTitle>{i < ui.task ? finished : running}</TraceTitle>
            </TraceLine>
          ))}
        </Trace>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}

const [ERROR, ...LINES] = STACK.split("\n").map((line) => line.trim())
const FRAMES = LINES.map((line) => {
  const match = line.match(/^at (.+) \((.+):(\d+):\d+\)$/)
  return {
    line,
    name: match?.[1],
    file: match?.[2],
    at: match?.[3],
    internal: !match || line.includes("node:") || line.includes("node_modules"),
  }
})

function StackTrace({ ui }: { ui: Ui }) {
  if (ui.stack === "running") {
    return (
      <TraceLine status="running" className="pk-row">
        <TraceIcon>
          <HugeiconsIcon icon={CommandLineIcon} strokeWidth={2} />
        </TraceIcon>
        <TraceTitle>Running {COMMAND}</TraceTitle>
      </TraceLine>
    )
  }
  const internal = FRAMES.filter((frame) => frame.internal)
  return (
    <TraceCollapsible open={ui.stackOpen} onOpenChange={still}>
      <TraceCollapsibleTrigger data-pk="stack" className={handTrigger}>
        <TraceLine status="error">
          <TraceIcon>
            <HugeiconsIcon icon={CommandLineIcon} strokeWidth={2} />
          </TraceIcon>
          <TraceTitle>Failed: {ERROR}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="flex flex-col gap-2">
        <p className="font-mono text-xs text-destructive">{ERROR}</p>
        <Trace>
          {FRAMES.filter((frame) => !frame.internal).map((frame) => (
            <TraceLine key={frame.line}>
              <TraceIcon>
                <HugeiconsIcon icon={File01Icon} strokeWidth={2} />
              </TraceIcon>
              <TraceTitle>
                {frame.name} in {frame.file}:{frame.at}
              </TraceTitle>
            </TraceLine>
          ))}
          <ol className="flex flex-col gap-1 overflow-x-auto py-1 pl-6 font-mono text-xs">
            {internal.map((frame) => (
              <li key={frame.line} className="whitespace-nowrap">
                {frame.line}
              </li>
            ))}
          </ol>
        </Trace>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}

/** The reply, streamed word by word across its blocks. */
function Reply({ count, compact }: { count: number; compact: boolean }) {
  let left = count
  const shown: (Block & { count: number })[] = []
  for (const block of REPLY) {
    if (left <= 0) break
    const n = Math.min(left, words(block.text).length)
    shown.push({ ...block, count: n })
    left -= n
  }
  // Runs of list items share one list.
  const groups: (typeof shown)[] = []
  for (const block of shown) {
    const last = groups.at(-1)
    if (block.kind === "li" && last?.[0].kind === "li") last.push(block)
    else groups.push([block])
  }
  return (
    <div
      className={cn(
        "flex flex-col gap-3 text-(--pk-ink)",
        compact ? "text-sm leading-6" : "text-[15px] leading-relaxed"
      )}
    >
      {groups.map((group, i) =>
        group[0].kind === "li" ? (
          <ul key={i} className="flex list-disc flex-col gap-1 pl-5 marker:text-(--pk-soft)">
            {group.map((block, j) => (
              <li key={j}>
                <Words text={block.text} count={block.count} />
              </li>
            ))}
          </ul>
        ) : group[0].kind === "quote" ? (
          <blockquote key={i} className="border-l-2 border-(--pk-line-strong) pl-3.5">
            <Words text={group[0].text} count={group[0].count} />
          </blockquote>
        ) : (
          <p key={i}>
            <Words text={group[0].text} count={group[0].count} />
          </p>
        )
      )}
    </div>
  )
}

/** `compact`: a phone's held frame, in the smaller type a phone's chat uses. */
export function Thread({ ui, compact = false }: { ui: Ui; compact?: boolean }) {
  if (!ui.submitting) return null
  return (
    <div className="flex flex-col gap-6">
      <div
        className={cn(
          "pk-chip ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-(--pk-fill-strong)",
          compact ? "px-3.5 py-2 text-sm leading-6" : "px-4 py-2.5 text-[15px] leading-relaxed"
        )}
      >
        {PROMPT}
      </div>
      {ui.think !== "off" && (
        <div className="flex flex-col gap-4">
          <Trace>
            <Reasoning ui={ui} />
            {ui.task >= 0 && <Task ui={ui} />}
            {ui.stack !== "off" && <StackTrace ui={ui} />}
          </Trace>
          {ui.replied > 0 && <Reply count={ui.replied} compact={compact} />}
        </div>
      )}
    </div>
  )
}
