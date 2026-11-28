"use client"

// shadcn's avatar on UI SDK's behaviour (@ui-sdk/react): the image shows
// once it loads, the fallback until then and if it fails.

import type { ComponentProps } from "react"
import {
  Avatar as AvatarRoot,
  AvatarFallback as AvatarFallbackPart,
  AvatarImage as AvatarImagePart,
} from "@ui-sdk/react/avatar"

import { cn } from "@/lib/utils"

function Avatar({ className, ...props }: ComponentProps<typeof AvatarRoot>) {
  return (
    <AvatarRoot
      data-slot="avatar"
      className={cn(
        "relative flex size-8 shrink-0 overflow-hidden rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten",
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({ className, ...props }: ComponentProps<typeof AvatarImagePart>) {
  return (
    <AvatarImagePart
      data-slot="avatar-image"
      className={cn("aspect-square size-full rounded-full object-cover", className)}
      {...props}
    />
  )
}

function AvatarFallback({ className, ...props }: ComponentProps<typeof AvatarFallbackPart>) {
  return (
    <AvatarFallbackPart
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Avatar, AvatarImage, AvatarFallback }
