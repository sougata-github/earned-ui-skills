"use client"

// One real component from each skill's demo, for its card on the home page.
// No screenshots: the glass is the skill's renderer bending the sky, the
// widget is the wall's own tile stepping through its states, the composer
// is the film's own, on UI SDK. Each is an illustration here, so it is
// hidden from assistive technology and takes no focus: the card's link
// says where it goes.

import { useEffect, useRef, useState } from "react"
import { Geist } from "next/font/google"

import { Weather } from "@/demos/glass/GlassDemo"
import { MATERIAL } from "@/demos/glass/tuned"
import { Composer } from "@/demos/picker/parts"
import { PROMPT, start } from "@/demos/picker/script"
import { PICKER_CSS } from "@/demos/picker/tokens"
import { Revenue } from "@/demos/widget/widgets"
import { GlassStage, measureShapes } from "@/skill/glass/glass"

const geist = Geist({ subsets: ["latin"], display: "swap" })

const SKY = { src: "/glass/sky-3712.avif", fallback: "/glass/sky-3712.webp" }

/** The glass demo's Weather widget, in glass, on the sky. Drawn once the
 *  sky has loaded, and again when the card changes size. */
export function GlassSample() {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const glassRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const glass = glassRef.current
    if (!root || !canvas || !glass) return
    if (!GlassStage.supported()) {
      root.dataset.fallback = "true"
      return
    }
    const stage = new GlassStage(canvas)
    stage.setMaterial(MATERIAL)
    stage.setMaterialize(1)
    stage.setFocus(0.5, 0.45)
    let ready = false
    let raf = 0
    const draw = () => {
      if (!ready) return
      stage.setShapes(measureShapes(canvas, [glass]))
      stage.render()
    }
    // The sky fades in over 600ms, and the renderer has to be drawn every
    // frame while it does. One draw at load would show the first, dark one.
    const fade = () => {
      draw()
      if (stage.fading) raf = requestAnimationFrame(fade)
    }
    void stage.setImage(SKY.src, SKY.fallback).then(() => {
      ready = true
      fade()
    })
    const resize = new ResizeObserver(() => {
      stage.resize()
      draw()
    })
    resize.observe(canvas)
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      stage.dispose()
    }
  }, [])

  return (
    <div
      ref={rootRef}
      aria-hidden
      className="group/glass absolute inset-0 bg-[oklch(0.62_0.12_250)] bg-cover bg-center data-[fallback=true]:bg-[url(/glass/sky-3712.webp)]"
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      <div className="relative grid size-full place-items-center">
        <div
          ref={glassRef}
          className="h-44 w-44 rounded-[34px] p-5 text-on-art group-data-[fallback=true]/glass:bg-on-art-inverse/40"
        >
          <Weather />
        </div>
      </div>
    </div>
  )
}

/** The wall's Monthly revenue tile, stepping through its states on a beat,
 *  as it does on the wall. Still under reduced motion. */
export function WidgetSample() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => setStep((n) => n + 1), 2600)
    return () => window.clearInterval(id)
  }, [])
  return (
    <section
      aria-hidden
      className="tile w-[min(17rem,calc(100%-2.5rem))] flex-none shadow-[0_1px_2px_rgb(0_0_0/0.05)]"
      style={{ height: 214, borderRadius: 28, padding: 18, background: "var(--tile-inner)" }}
    >
      <Revenue step={step} />
    </section>
  )
}

// The composer as the film leaves it before send: Fable 5.2 on high effort,
// Web Search on, the question typed.
const COMPOSED = (() => {
  const ui = start()
  ui.model = "claude-fable-5-2"
  ui.effort = "high"
  ui.speed = "fast"
  ui.tool = "web-search"
  ui.typed = PROMPT.length
  return ui
})()

/** The film's composer, every control a UI SDK primitive, inert here. */
export function ComposerSample() {
  return (
    <div
      aria-hidden
      inert
      className={`picker ${geist.className} w-[calc(100%-2rem)] max-w-[26rem] text-left`}
    >
      <style>{PICKER_CSS}</style>
      <Composer ui={COMPOSED} mobile={false} caret={false} text={PROMPT} compact />
    </div>
  )
}
