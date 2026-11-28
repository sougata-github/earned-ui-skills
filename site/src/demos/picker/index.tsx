"use client"

import dynamic from "next/dynamic"

// WebGL and measured layout: drawn in the browser only.
const Demo = dynamic(() => import("./PickerDemo").then((m) => m.PickerDemo), { ssr: false })

export function PickerDemoPage() {
  return <Demo />
}
