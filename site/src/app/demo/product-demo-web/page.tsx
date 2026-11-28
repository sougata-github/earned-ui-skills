import type { Metadata } from "next"

import { PickerDemoPage } from "@/demos/picker"

// The product-demo-web demo on its own: the model picker film, full window.
// The skill's page frames it. Not indexed, since the skill's page is the
// one to find. `?at=<seconds>` holds a frame, `?still` shows the poster.
export const metadata: Metadata = {
  title: "product-demo-web, live demo",
  robots: { index: false, follow: true },
}

export default function Page() {
  return <PickerDemoPage />
}
