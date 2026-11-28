// The film's colours, both themes, scoped to `.picker`: its own surfaces
// and ink, the shadcn names its AI elements read, and its few keyframes.
// The film and the home page's composer card both set them.
export const PICKER_CSS = `.picker{--pk-surface:oklch(1 0 0);--pk-ink:oklch(0.2 0.004 260);--pk-soft:oklch(0.2 0.004 260/0.55);--pk-line:oklch(0.2 0.004 260/0.1);--pk-line-strong:oklch(0.2 0.004 260/0.22);--pk-fill:oklch(0.2 0.004 260/0.05);--pk-fill-strong:oklch(0.2 0.004 260/0.08);--pk-track:oklch(0.2 0.004 260/0.07);--pk-thumb:oklch(1 0 0);--pk-accent:oklch(0.685 0.169 237.323)}
.dark .picker{--pk-surface:oklch(0.19 0.004 260);--pk-ink:oklch(0.97 0 0);--pk-soft:oklch(0.97 0 0/0.55);--pk-line:oklch(1 0 0/0.1);--pk-line-strong:oklch(1 0 0/0.22);--pk-fill:oklch(1 0 0/0.06);--pk-fill-strong:oklch(1 0 0/0.1);--pk-track:oklch(1 0 0/0.08);--pk-thumb:oklch(1 0 0/0.16)}
.picker{--background:var(--pk-surface);--foreground:var(--pk-ink);--muted:var(--pk-fill-strong);--muted-foreground:var(--pk-soft);--border:var(--pk-line);--ring:var(--pk-accent);--destructive:oklch(0.577 0.245 27.325)}
.dark .picker{--destructive:oklch(0.704 0.191 22.216)}
.pk-chip{animation:pk-chip 260ms cubic-bezier(0.23,1,0.32,1)}
@keyframes pk-chip{from{opacity:0;transform:scale(0.9)}}
.pk-word{animation:pk-word 420ms cubic-bezier(0.23,1,0.32,1) both}
@keyframes pk-word{from{opacity:0;filter:blur(3px)}}
.pk-row{animation:pk-row 360ms cubic-bezier(0.23,1,0.32,1) both}
@keyframes pk-row{from{opacity:0;transform:translateY(4px)}}
::view-transition-old(root),::view-transition-new(root){animation-duration:420ms;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}
@media (prefers-reduced-motion:reduce){.pk-word,.pk-row{animation:none}}
.picker[data-paused=true] [data-film] *{animation-play-state:paused!important}`
