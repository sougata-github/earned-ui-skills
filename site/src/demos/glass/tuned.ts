import type { GlassMaterial } from "@/skill/glass/glass"

// The glass as the human tuned it by eye on the glass demo's panel
// (2026-11-28). The model picker film's frame and the home page's glass
// card both use it.
export const MATERIAL: GlassMaterial = {
  lightAngle: 140,
  thickness: 76,
  bezel: 5,
  ior: 1.04,
  dispersion: 0.016,
  frost: 6.5,
  rim: 0.55,
  specular: 0.77,
  shadow: 0.2,
  magnify: 1,
  tint: 0,
  tintColor: [1, 1, 1],
  dim: 0.06,
  blend: 0,
}
