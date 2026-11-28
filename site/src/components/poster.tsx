// A skill's poster on a card. Most are an image. A skill whose demo is a
// film shows the film's own poster frame instead (`/demo/<slug>/?embed&still`,
// drawn still, no cursor): lazy, so it loads only when scrolled to, and
// touches pass through to the card's link.
export function Poster({ src, alt, lazy = false }: { src: string; alt: string; lazy?: boolean }) {
  if (src.startsWith("/demo/")) {
    return (
      <iframe
        src={src}
        title={alt}
        loading="lazy"
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full border-0"
      />
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      width={1600}
      height={900}
      loading={lazy ? "lazy" : undefined}
      className="absolute inset-0 size-full object-cover"
    />
  )
}
