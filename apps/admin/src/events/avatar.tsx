import { cn } from "@animeaux/core"
import type { Event } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

import { Avatar } from "#i/core/data-display/avatar.js"

export function EventAvatar({
  event,
  className,
}: {
  event: SerializeFrom<Pick<Event, "startDate">>
  className?: string
}) {
  return (
    <Avatar
      size="lg"
      className={cn(
        "relative z-0 flex-col overflow-hidden bg-fond-blanc",
        className,
      )}
    >
      {/*
        We want the red block to be above the border.
        But we can't add the border to the parent element because it mess with
        the box sizing, and we can't use a box-shadow because it can be added by
        a parent element.
      */}
      <span
        aria-hidden
        className="absolute top-0 left-0 -z-10 size-full rounded-[inherit] border border-bordure-ligne"
      />

      <span aria-hidden className="h-5 w-full flex-none bg-charte-rouge" />

      <span className="flex w-full flex-1 flex-col justify-center text-center">
        <span className="icon-10 leading-none font-semibold">
          {DateTime.fromISO(event.startDate).day}
        </span>

        <span className="icon-3 leading-none font-semibold">
          {DateTime.fromISO(event.startDate).toLocaleString({ month: "long" })}
        </span>
      </span>
    </Avatar>
  )
}
