"use client"

import type { ReactNode } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  Brain03Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  AttachmentIcon,
  Cancel01Icon,
  FlashIcon,
  Globe02Icon,
  HeartIcon,
  Image01Icon,
  PlugSocketIcon,
  PlusSignIcon,
  Rocket01Icon,
  SparklesIcon,
  Tick02Icon,
  UploadSquare01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@ui-sdk/react/button"
import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/react/meter"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle"

import { MODELS, PROVIDERS } from "./catalog"
import { ProviderIcon } from "./provider-icons"
import { PROMPT, type Effort, type Popup, type Speed, type Tab, type Tool, type Ui } from "./script"

const PROMPT_LENGTH = PROMPT.length

// The pieces of the model picker film: a chat app's composer and its popups,
// solid surfaces inside a chat window that sits in a liquid glass frame on
// the photo. Each popup (`data-popup`) is drawn closed until the film opens
// it; the film scales it out of the control that opened it.
//
// Everything the cursor visits carries `data-pk`. The film sets
// `data-hover` and `data-press` on it, so hover and press read as a hand's.
//
// Every control is a real one, on UI SDK's primitives (@ui-sdk/react): a
// button is a Button, a choice of a few is a SegmentedControl, the
// providers are a ToggleGroup, a model, a heart and a tool are Toggles, the
// context is a Meter. They bring the roles, names, pressed and checked
// states and keyboard behaviour, and are styled here exactly as before. The
// film owns their values: each is controlled, and a change it did not make
// is ignored (`still`). While it plays the window is inert, so only the
// film moves them.

/** The film decides every value: a change from anywhere else is ignored. */
const still = () => {}

const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ")

const byId = new Map(MODELS.map((m) => [m.id, m]))

const EFFORTS: { id: Effort; name: string; tab: string; note: string }[] = [
  { id: "instant", name: "Instant", tab: "Instant", note: "No thinking" },
  { id: "low", name: "Low", tab: "Low", note: "Thinks briefly" },
  { id: "medium", name: "Medium", tab: "Med", note: "Thinks it over" },
  { id: "high", name: "High", tab: "High", note: "Thinks deeply" },
]

export const SPEEDS: { id: Speed; name: string; note: string; icon: IconSvgElement }[] = [
  { id: "standard", name: "Standard", note: "Balanced", icon: SparklesIcon },
  { id: "fast", name: "Fast", note: "Quicker replies", icon: FlashIcon },
  { id: "ultra", name: "Ultra", note: "Fastest replies", icon: Rocket01Icon },
]

const TOOLS: { id: Tool; name: string; icon: IconSvgElement }[] = [
  { id: "web-search", name: "Web Search", icon: Globe02Icon },
  { id: "image", name: "Create Image", icon: Image01Icon },
]

// The context window: the prompt fills it as it is typed, to about 40K,
// the sent message keeps it there, and the finished reply adds 20K.
const CONTEXT_MAX = 412_000
const CONTEXT_FULL = 40_000
/** What the finished reply adds. */
const CONTEXT_REPLY = 20_000
const contextOf = (ui: Ui) =>
  ui.submitting
    ? CONTEXT_FULL + CONTEXT_REPLY * ui.answered
    : Math.round((CONTEXT_FULL * ui.typed) / PROMPT_LENGTH)

// The trigger drops the family word the provider's mark already says.
const FAMILY: Record<string, string> = {
  openai: "GPT-",
  anthropic: "Claude ",
  google: "Gemini ",
  meta: "Muse ",
  mistral: "Mistral ",
  alibaba: "Qwen ",
  deepseek: "DeepSeek ",
}
const shortName = (m: (typeof MODELS)[number]) => {
  const prefix = FAMILY[m.provider]
  return prefix && m.name.startsWith(prefix) ? m.name.slice(prefix.length) : m.name
}

const LoaderIcon: IconSvgElement = [
  [
    "path",
    {
      d: "M21 12a9 9 0 1 1-6.219-8.56",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "2",
      key: "0",
    },
  ],
]

// A hand's look: a fill on hover, a press.
const onSolid =
  "transition-[background-color,color,transform] duration-150 ease-out data-[hover]:bg-(--pk-fill) data-[press]:scale-[0.97]"

// ─── Popups ─────────────────────────────────────────────────────────────────

/** A popup, solid like the app's: hidden until the film opens it. */
function PopupPanel({
  id,
  className,
  children,
}: {
  id: Popup
  className: string
  children: ReactNode
}) {
  return (
    <div
      data-popup={id}
      className={cn(
        "pointer-events-none invisible absolute z-10 bg-(--pk-surface) text-(--pk-ink) opacity-0 shadow-[0_10px_34px_-8px_rgb(0_0_0/0.28)] ring-1 ring-(--pk-line) will-change-[transform,opacity]",
        // The model menu has the composer's corners. Its inside inherits
        // them, so the rail's fill meets the outline in the corner.
        id === "model" ? "rounded-[22px]" : "rounded-2xl",
        className
      )}
    >
      {children}
    </div>
  )
}

function Segments<T extends string>({
  items,
  active,
  wide,
  label,
  prefix,
}: {
  items: { id: T; label: string; icon?: IconSvgElement }[]
  active: T
  wide: boolean
  label: string
  prefix: string
}) {
  return (
    <SegmentedControl
      aria-label={label}
      value={active}
      onValueChange={still}
      className={cn(
        "relative inline-grid auto-cols-fr grid-flow-col rounded-2xl bg-(--pk-track) p-1",
        wide ? "h-10 w-full" : "h-8 shrink-0"
      )}
    >
      {/* One thumb, measured by the control and gliding to the checked item
          on the house curve, as a transform. */}
      <SegmentedControlIndicator
        className={cn(
          "pointer-events-none absolute top-(--segmented-control-indicator-top) left-0 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) translate-x-(--segmented-control-indicator-left) rounded-xl bg-(--pk-thumb) shadow-[0_1px_2px_rgb(0_0_0/0.1)] will-change-transform",
          "transition-[translate,width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] data-[activation-direction=none]:transition-none"
        )}
      />
      {items.map((item) => (
        <SegmentedControlItem
          key={item.id}
          value={item.id}
          data-pk={`${prefix}-${item.id}`}
          className={cn(
            "relative z-10 flex min-w-0 items-center justify-center gap-1 rounded-xl font-medium text-(--pk-soft) transition-[color,transform] duration-150 ease-out data-[hover]:text-(--pk-ink) data-[press]:scale-[0.97]",
            wide ? "px-3 text-sm" : "px-2 text-xs",
            item.id === active && "text-(--pk-ink)"
          )}
        >
          {item.icon && (
            <HugeiconsIcon
              icon={item.icon}
              strokeWidth={2}
              className={wide ? "size-4 shrink-0" : "size-3.5 shrink-0"}
            />
          )}
          <span className="truncate">{item.label}</span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

function Band({
  title,
  note,
  wide,
  children,
}: {
  title: string
  note: string
  wide: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 border-t border-(--pk-line)",
        wide ? "flex-col gap-3 px-4 pt-3 pb-4" : "items-center justify-between gap-3 px-3.5 py-2.5"
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className={cn("text-xs text-(--pk-soft)", !wide && "truncate")}>{note}</span>
      </div>
      {children}
    </div>
  )
}

/** The end of a list that scrolls, faded over its last 28px. */
const FADE_END = "[mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]"

function ModelMenu({ ui, mobile }: { ui: Ui; mobile: boolean }) {
  const favorites = new Set(ui.favorites)
  const listed =
    ui.tab === "favorites"
      ? ui.favorites.map((id) => byId.get(id)!).filter(Boolean)
      : MODELS.filter((m) => m.provider === ui.tab)
  const effort = EFFORTS.find((e) => e.id === ui.effort)!
  const speed = SPEEDS.find((s) => s.id === ui.speed)!
  const tabs: Tab[] = ["favorites", ...PROVIDERS.map((p) => p.id)]

  const rail = (
    <div
      className={cn(
        "shrink-0 [scrollbar-width:none] bg-(--pk-fill)",
        mobile
          ? "w-full overflow-x-auto border-b border-(--pk-line)"
          : cn("flex w-14 flex-col items-center overflow-y-auto border-r border-(--pk-line) py-2", FADE_END)
      )}
    >
      <ToggleGroup
        aria-label="Providers"
        value={[ui.tab]}
        onValueChange={still}
        className={mobile ? "flex w-max gap-2 px-2 py-2" : "flex flex-col items-center gap-2"}
      >
        {tabs.map((tab) => (
          <Toggle
            key={tab}
            value={tab}
            data-pk={`rail-${tab}`}
            aria-label={tab === "favorites" ? "Favourites" : PROVIDERS.find((p) => p.id === tab)!.name}
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-xl text-(--pk-soft)",
              onSolid,
              "data-[hover]:text-(--pk-ink)",
              ui.tab === tab && "bg-(--pk-fill-strong) text-(--pk-ink)"
            )}
          >
            {tab === "favorites" ? (
              <HugeiconsIcon
                strokeWidth={2.5}
                icon={HeartIcon}
                className={cn("size-4", ui.tab === "favorites" && "fill-current text-(--pk-accent)")}
              />
            ) : (
              <ProviderIcon provider={tab} className="size-4" />
            )}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  )

  const list = (
    <div
      className={cn(
        "flex min-w-0 flex-1 [scrollbar-width:none] flex-col gap-0.5 overflow-y-auto p-1.5",
        // A row cut by the bands below fades out instead of showing a sliver.
        FADE_END,
        mobile && "max-h-56"
      )}
    >
      {listed.map((m) => {
        const selected = m.id === ui.model
        const favorite = favorites.has(m.id)
        return (
          <div
            key={m.id}
            data-pk={`model-${m.id}`}
            className={cn("flex min-w-0 items-stretch rounded-xl text-sm", onSolid, selected && "bg-(--pk-fill-strong)")}
          >
            {/* The model is a toggle (pressed when chosen), the heart a
                toggle beside it, never one inside the other. */}
            <Toggle
              pressed={selected}
              onPressedChange={still}
              className="flex min-w-0 flex-1 flex-col items-start gap-0.5 px-2 py-2 text-left"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className={cn("truncate", selected && "font-medium")}>{m.name}</span>
                {m.reasoning && (
                  <HugeiconsIcon strokeWidth={2} icon={Brain03Icon} className="size-3 shrink-0 text-(--pk-soft)" />
                )}
              </span>
              <span className="text-xs text-(--pk-soft)">{m.description}</span>
            </Toggle>
            <Toggle
              pressed={favorite}
              onPressedChange={still}
              aria-label={`Favourite ${m.name}`}
              data-pk={`heart-${m.id}`}
              className="my-auto mr-1 grid size-8 shrink-0 place-items-center rounded-lg transition-transform duration-150 ease-out data-[press]:scale-90"
            >
              {/* The heart fills with a small pop: it settles from a touch
                  past its size, on a short spring. */}
              <HugeiconsIcon
                strokeWidth={2.5}
                icon={HeartIcon}
                className={cn(
                  "size-4 transition-[color,transform] duration-300 ease-[cubic-bezier(0.34,1.36,0.64,1)]",
                  favorite ? "scale-100 fill-current text-(--pk-accent)" : "scale-90 text-(--pk-soft)"
                )}
              />
            </Toggle>
          </div>
        )
      })}
    </div>
  )

  const bands = (
    <>
      <Band title="Effort" note={effort.note} wide={mobile}>
        <Segments
          label="Effort"
          prefix="effort"
          wide={mobile}
          active={ui.effort}
          items={EFFORTS.map((e) => ({ id: e.id, label: mobile ? e.name : e.tab }))}
        />
      </Band>
      <Band title="Speed" note={speed.note} wide={mobile}>
        <Segments
          label="Speed"
          prefix="speed"
          wide={mobile}
          active={ui.speed}
          items={SPEEDS.map((s) => ({ id: s.id, label: s.name, icon: s.icon }))}
        />
      </Band>
    </>
  )

  return (
    <PopupPanel
      id="model"
      className={mobile ? "inset-x-0 bottom-full mb-2" : "right-0 bottom-full mb-2.5 w-[400px] max-w-full"}
    >
      <div className="flex flex-col overflow-hidden rounded-[inherit]">
        {mobile ? (
          <>
            {rail}
            {list}
          </>
        ) : (
          <div className="flex h-[272px] min-h-0 flex-row">
            {rail}
            {list}
          </div>
        )}
        {bands}
      </div>
    </PopupPanel>
  )
}

function Row({
  pk,
  icon,
  name,
  selected,
  roomy,
}: {
  pk: string
  icon: IconSvgElement
  name: string
  /** A tool: a toggle, pressed while it is on. Without it, an action. */
  selected?: boolean
  roomy: boolean
}) {
  const className = cn(
    "flex w-full items-center gap-3 rounded-xl text-left text-(--pk-soft)",
    onSolid,
    "data-[hover]:text-(--pk-ink)",
    roomy ? "px-3 py-2.5" : "px-2.5 py-2",
    selected && "bg-(--pk-accent)/10 text-(--pk-accent) data-[hover]:bg-(--pk-accent)/14"
  )
  const content = (
    <>
      {/* A chosen tool's glyph is the accent, hovered or not. */}
      <HugeiconsIcon
        strokeWidth={2}
        icon={icon}
        className={cn("size-4.5 shrink-0", selected && "text-(--pk-accent)")}
      />
      <span className={cn("min-w-0 flex-1 text-sm text-(--pk-ink)", selected && "font-medium")}>{name}</span>
      {selected && (
        <HugeiconsIcon strokeWidth={2.5} icon={Tick02Icon} className="size-4 shrink-0 text-(--pk-accent)" />
      )}
    </>
  )
  return selected === undefined ? (
    <Button data-pk={pk} className={className}>
      {content}
    </Button>
  ) : (
    <Toggle data-pk={pk} pressed={selected} onPressedChange={still} className={className}>
      {content}
    </Toggle>
  )
}

function PlusMenu({ ui, mobile }: { ui: Ui; mobile: boolean }) {
  return (
    <PopupPanel id="plus" className={mobile ? "inset-x-0 bottom-full mb-2" : "bottom-full left-0 mb-2.5 w-60"}>
      <div className={cn("flex flex-col", mobile ? "gap-1 p-2" : "gap-0.5 p-1.5")}>
        <Row pk="add-files" icon={AttachmentIcon} name="Upload or add files" roomy={mobile} />
        {TOOLS.map((tool) => (
          <Row
            key={tool.id}
            pk={`tool-${tool.id}`}
            icon={tool.icon}
            name={tool.name}
            selected={ui.tool === tool.id}
            roomy={mobile}
          />
        ))}
        <Row pk="integrations" icon={PlugSocketIcon} name="Integrations" roomy={mobile} />
      </div>
    </PopupPanel>
  )
}

/** A minimal Add files sheet: the glyph and the words, centred in the chat
 *  window over a light scrim (the film fades the scrim with the sheet). */
export function UploadLayer() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-[inherit] p-4">
      {/* The scrim takes the window's corners, or its square ones darken
          the glass frame outside them. */}
      <div
        data-scrim="upload"
        className="absolute inset-0 rounded-[inherit] bg-black/20 opacity-0 will-change-[opacity] dark:bg-black/40"
      />
      <PopupPanel id="upload" className="relative! w-[min(26rem,100%)]">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Add files</span>
            <Button
              data-pk="upload-close"
              aria-label="Close"
              className={cn("grid size-8 place-items-center rounded-lg text-(--pk-soft)", onSolid, "data-[hover]:text-(--pk-ink)")}
            >
              <HugeiconsIcon strokeWidth={2.5} icon={Cancel01Icon} className="size-4" />
            </Button>
          </div>
          <Button
            data-pk="upload-zone"
            className="flex h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-(--pk-line-strong) text-(--pk-soft) transition-[background-color,border-color,color] duration-200 ease-out data-[hover]:border-(--pk-soft) data-[hover]:bg-(--pk-fill) data-[hover]:text-(--pk-ink)"
          >
            <HugeiconsIcon icon={UploadSquare01Icon} strokeWidth={1.5} className="size-8" />
            <span className="text-sm font-medium">Click to upload</span>
          </Button>
        </div>
      </PopupPanel>
    </div>
  )
}

function RingCard({ ui, mobile }: { ui: Ui; mobile: boolean }) {
  const used = contextOf(ui)
  const share = used / CONTEXT_MAX
  const k = (n: number) => `${Math.round(n / 1000)}K`
  return (
    <PopupPanel id="ring" className={mobile ? "inset-x-0 bottom-full mb-2" : "right-0 bottom-full mb-2.5 w-48"}>
      {/* The context as a Meter: its role and value are the words below. */}
      <Meter
        value={used}
        max={CONTEXT_MAX}
        aria-label="Context used"
        aria-valuetext={`${k(used)} of ${k(CONTEXT_MAX)} tokens`}
        className="flex flex-col gap-2 p-3.5 font-mono"
      >
        <div aria-hidden className="flex items-center justify-between gap-3 text-xs">
          <span>{(share * 100).toFixed(1)}%</span>
          <span className="text-(--pk-soft)">
            {k(used)} / {k(CONTEXT_MAX)}
          </span>
        </div>
        <MeterTrack className="h-1 overflow-hidden rounded-full bg-(--pk-fill-strong)">
          <MeterIndicator className="h-full rounded-full bg-(--pk-accent) transition-[width] duration-500 ease-out" />
        </MeterTrack>
      </Meter>
    </PopupPanel>
  )
}

// ─── The composer ───────────────────────────────────────────────────────────

export function Composer({
  ui,
  mobile,
  caret,
  text,
  compact = false,
}: {
  ui: Ui
  mobile: boolean
  caret: boolean
  text: string
  /** A small space (the home page's card): the trigger shows the model
   *  alone, no effort word, no chevron. */
  compact?: boolean
}) {
  const model = byId.get(ui.model)!
  const effort = EFFORTS.find((e) => e.id === ui.effort)!
  const chosen = TOOLS.find((t) => t.id === ui.tool)
  const ready = ui.typed > 0
  const share = contextOf(ui) / CONTEXT_MAX
  const r = 10
  const c = 2 * Math.PI * r

  const iconButton = cn(
    "grid h-8.5 shrink-0 place-items-center rounded-lg text-(--pk-soft) data-[hover]:text-(--pk-ink) max-sm:h-8",
    onSolid
  )

  return (
    <div className="relative w-full">
      {/* The popups open above the composer. */}
      <ModelMenu ui={ui} mobile={mobile} />
      <PlusMenu ui={ui} mobile={mobile} />
      <RingCard ui={ui} mobile={mobile} />

      <div className="relative rounded-[22px] border border-(--pk-line) bg-(--pk-surface) text-(--pk-ink) shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        {/* The typing surface: the whole prompt reserves its final layout
            and characters arrive where they will live, so nothing reflows. */}
        <div
          data-pk="input"
          role="textbox"
          aria-readonly
          aria-label="Message"
          className="min-h-18 w-full overflow-hidden px-4 pt-4 pb-2 text-[15px] leading-relaxed wrap-break-word whitespace-pre-wrap"
        >
          {/* What is typed, for a screen reader. The characters below are
              drawn for the eye: the whole prompt reserves its place. */}
          <span className="sr-only">{text.slice(0, ui.typed)}</span>
          <span aria-hidden>
          {ready ? (
            Array.from(text).map((char, i) => (
              <span key={i} className={i < ui.typed ? undefined : "text-transparent"}>
                {char}
                {i === ui.typed - 1 && (
                  <span
                    className={cn(
                      "ml-px inline-block h-[1.1em] w-[1.5px] translate-y-[0.15em] bg-(--pk-accent)",
                      !caret && "opacity-0"
                    )}
                  />
                )}
              </span>
            ))
          ) : (
            <span className="text-(--pk-soft)">
              <span
                className={cn(
                  "mr-px inline-block h-[1.1em] w-[1.5px] translate-y-[0.15em] bg-(--pk-accent)",
                  !caret && "opacity-0"
                )}
              />
              Ask anything
            </span>
          )}
          </span>
        </div>

        <div className="flex items-center gap-1 px-2 pb-3 sm:px-3">
          <Button
            data-pk="plus"
            aria-label="Add files and tools"
            aria-expanded={ui.open.plus}
            className={cn(iconButton, "w-8.5 max-sm:w-8")}
          >
            <HugeiconsIcon strokeWidth={2.5} icon={PlusSignIcon} className="size-4.5" />
          </Button>
          {chosen && (
            <span
              key={chosen.id}
              role="img"
              aria-label={chosen.name}
              className="pk-chip inline-grid size-8.5 shrink-0 place-items-center rounded-lg bg-(--pk-accent)/12 text-(--pk-accent) max-sm:size-8"
            >
              <HugeiconsIcon strokeWidth={2} icon={chosen.icon} className="size-4.5" />
            </span>
          )}

          <Button
            data-pk="model-trigger"
            aria-label={`Model: ${model.name}, ${effort.name} effort`}
            aria-expanded={ui.open.model}
            className={cn(
              "ml-auto flex h-8.5 min-w-0 items-center gap-2 rounded-lg px-2.5 text-sm max-sm:h-8 max-sm:gap-1 max-sm:px-1.5",
              onSolid,
              ui.open.model && "bg-(--pk-fill)"
            )}
          >
            <ProviderIcon provider={model.provider} className="size-4 shrink-0" />
            <span className="min-w-0 truncate">{shortName(model)}</span>
            {!compact && (
              <>
                <span className="shrink-0 text-(--pk-soft) max-sm:hidden">{effort.name}</span>
                <HugeiconsIcon
                  strokeWidth={2.5}
                  icon={ArrowUp01Icon}
                  className="size-3 shrink-0 opacity-50 max-lg:hidden"
                />
              </>
            )}
          </Button>

          <Button
            data-pk="ring"
            aria-label="Context window usage"
            aria-expanded={ui.open.ring}
            className={cn(iconButton, "w-8")}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <circle cx={12} cy={12} r={r} fill="none" stroke="currentColor" strokeWidth={2} opacity={0.25} />
              <circle
                cx={12}
                cy={12}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                opacity={0.7}
                strokeLinecap="round"
                strokeDasharray={`${c.toFixed(2)} ${c.toFixed(2)}`}
                strokeDashoffset={(c * (1 - share)).toFixed(2)}
                transform="rotate(-90 12 12)"
                style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.16, 1, 0.3, 1)" }}
              />
            </svg>
          </Button>
          <Button
            data-pk="send"
            aria-label="Send"
            aria-busy={ui.busy}
            disabled={!ready}
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full bg-(--pk-accent) text-white transition-[opacity,transform] duration-150 ease-out data-[press]:scale-[0.94]",
              !ready && !ui.busy && "opacity-45"
            )}
          >
            <HugeiconsIcon
              strokeWidth={2.5}
              icon={ui.busy ? LoaderIcon : ArrowUp02Icon}
              className={ui.busy ? "size-4.5 animate-spin" : "size-4"}
            />
          </Button>
        </div>
      </div>
    </div>
  )
}
