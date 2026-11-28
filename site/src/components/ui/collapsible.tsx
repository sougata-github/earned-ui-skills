"use client"

// shadcn's collapsible on UI SDK's behaviour (@ui-sdk/react) in place of
// Base UI: the same three parts and the same names, so the trace built on
// it is unchanged. The panel animates `--collapsible-panel-height` and marks
// its opening and closing frames with `data-starting-style` and
// `data-ending-style`, as Base UI's did.

import type { ComponentProps } from "react"
import {
  Collapsible as CollapsibleRoot,
  CollapsiblePanel,
  CollapsibleTrigger as CollapsibleButton,
} from "@ui-sdk/react/collapsible"

function Collapsible(props: ComponentProps<typeof CollapsibleRoot>) {
  return <CollapsibleRoot data-slot="collapsible" {...props} />
}

function CollapsibleTrigger(props: ComponentProps<typeof CollapsibleButton>) {
  return <CollapsibleButton data-slot="collapsible-trigger" {...props} />
}

function CollapsibleContent(props: ComponentProps<typeof CollapsiblePanel>) {
  return <CollapsiblePanel data-slot="collapsible-content" {...props} />
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
