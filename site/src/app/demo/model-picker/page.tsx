import type { Metadata } from "next"

import { PickerDemoPage } from "@/demos/picker"

// A minimal model picker, played like a film for recording. Not a skill and
// not linked from the site: noindex and left out of the sitemap.
export const metadata: Metadata = {
  title: "Minimal model picker",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <PickerDemoPage />
}
