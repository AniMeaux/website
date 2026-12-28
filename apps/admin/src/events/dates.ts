import type { Event } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

type EventDates = SerializeFrom<
  Pick<Event, "endDate" | "isFullDay" | "startDate">
>

/** Returns the first and last days of an event, at midnight. */
export function getEventDays(event: EventDates) {
  const start = DateTime.fromISO(event.startDate)
  const end = DateTime.fromISO(event.endDate)
  const firstDay = start.startOf("day")

  // An event ending at midnight doesn't take place on the following day.
  const lastDay = end.minus({ milliseconds: 1 }).startOf("day")

  return { firstDay, lastDay: DateTime.max(firstDay, lastDay) }
}

/**
 * @example "10 h à 18 h 30"
 */
export function formatEventTimes(event: EventDates) {
  const start = DateTime.fromISO(event.startDate)
  const end = DateTime.fromISO(event.endDate)

  return `${formatTime(start)} à ${formatTime(end)}`
}

/**
 * @example "Sam. 16 janvier 2027, 10 h à 18 h"
 * @example "Du sam. 16 janvier au dim. 17 janvier 2027"
 */
export function formatEventDates(
  event: EventDates,
  { hasYear = true }: { hasYear?: boolean } = {},
) {
  const start = DateTime.fromISO(event.startDate)
  const end = DateTime.fromISO(event.endDate)
  const { firstDay, lastDay } = getEventDays(event)

  if (firstDay.hasSame(lastDay, "day")) {
    const day = capitalizeFirst(formatDay(start, { hasYear }))
    return event.isFullDay ? day : `${day}, ${formatEventTimes(event)}`
  }

  const isSameYear = start.hasSame(end, "year")
  const startDay = formatDay(start, { hasYear: !isSameYear })
  const endDay = formatDay(end, { hasYear: hasYear || !isSameYear })

  if (event.isFullDay) {
    return `Du ${startDay} au ${endDay}`
  }

  return `Du ${startDay}, ${formatTime(start)} au ${endDay}, ${formatTime(end)}`
}

function formatDay(date: DateTime, { hasYear }: { hasYear: boolean }) {
  return date.toFormat(hasYear ? "ccc d MMMM yyyy" : "ccc d MMMM")
}

function formatTime(date: DateTime) {
  return date.toFormat(date.minute === 0 ? "H 'h'" : "H 'h' mm")
}

function capitalizeFirst(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
