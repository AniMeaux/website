import { cn } from "@animeaux/core"
import type { Event } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import type { DateTime } from "luxon"

import { BaseLink } from "#i/core/base-link.js"
import { Routes } from "#i/core/navigation.js"
import {
  formatEventDates,
  formatEventTimes,
  getEventDays,
} from "#i/events/dates.js"
import {
  EventMonthSearchParams,
  NewEventSearchParams,
} from "#i/events/search-params.js"
import { Icon } from "#i/generated/icon.js"

type CalendarEvent = SerializeFrom<
  Pick<
    Event,
    "endDate" | "id" | "isFullDay" | "isVisible" | "startDate" | "title"
  >
>

type ColoredEvent = CalendarEvent & {
  colorClassName: string
  firstDay: DateTime
  lastDay: DateTime
}

const EVENT_COLOR_CLASS_NAMES = [
  cn("bg-illustration-jaune"),
  cn("bg-illustration-vert"),
  cn("bg-illustration-bleu"),
]

const MAX_DOT_COUNT = 3

export function EventCalendar({
  events: eventsProp,
  month,
}: {
  events: CalendarEvent[]
  month: DateTime
}) {
  const events = eventsProp.map<ColoredEvent>((event, index) => ({
    ...event,
    ...getEventDays(event),
    colorClassName:
      EVENT_COLOR_CLASS_NAMES[index % EVENT_COLOR_CLASS_NAMES.length]!,
  }))

  const firstDay = month.startOf("month")
  const days = Array.from({ length: month.daysInMonth ?? 0 }, (_, index) =>
    firstDay.plus({ days: index }),
  )

  return (
    <>
      <div className="flex flex-col gap-1 md:gap-2">
        <div aria-hidden className="grid grid-cols-7 gap-1 md:gap-2">
          {Array.from({ length: 7 }, (_, index) => (
            <span
              key={index}
              className="text-center text-caption-emphasis text-texte-secondaire"
            >
              {firstDay.set({ weekday: (index + 1) as 1 }).toFormat("ccc")}
            </span>
          ))}
        </div>

        <ol className="grid grid-cols-7 gap-1 md:gap-2">
          {days.map((day, index) => (
            <li
              key={day.day}
              className="flex min-w-0"
              style={index === 0 ? { gridColumnStart: day.weekday } : undefined}
            >
              <CalendarDay
                day={day}
                events={events.filter(
                  (event) => event.firstDay <= day && day <= event.lastDay,
                )}
              />
            </li>
          ))}
        </ol>
      </div>

      <EventList events={events} />
    </>
  )
}

function CalendarDay({
  day,
  events,
}: {
  day: DateTime
  events: ColoredEvent[]
}) {
  const [firstEvent, ...otherEvents] = events

  if (firstEvent == null) {
    const label = `Ajouter un événement le ${day.toFormat("d MMMM yyyy")}`

    return (
      <BaseLink
        to={{
          pathname: Routes.events.new.toString(),
          search: NewEventSearchParams.format({ date: day }),
        }}
        // There is one link per day.
        prefetch="none"
        title={label}
        className={cn(
          DAY_CLASS_NAME,
          LINK_CLASS_NAME,
          "bg-charte-creme hover:bg-doux-gris",
        )}
      >
        <span className="sr-only">{label}</span>
        <DayNumber day={day} />

        <Icon
          href="icon-plus-solid"
          className="mt-auto hidden self-end icon-3.5 text-bordure-champ md:block"
        />
      </BaseLink>
    )
  }

  const hasOneEvent = otherEvents.length === 0

  return (
    <>
      {/* There is not enough space for titles on mobile. */}
      <BaseLink
        to={
          hasOneEvent
            ? Routes.events.id(firstEvent.id).toString()
            : {
                search: EventMonthSearchParams.format({ month: day }),
                hash: getListItemId(firstEvent),
              }
        }
        replace={!hasOneEvent}
        className={cn(
          DAY_CLASS_NAME,
          LINK_CLASS_NAME,
          "md:hidden",
          firstEvent.colorClassName,
        )}
      >
        <span className="sr-only">
          {events.map((event) => event.title).join(", ")}, le
        </span>

        <DayNumber day={day} />

        <span aria-hidden className="flex justify-center gap-0.5">
          {events.slice(0, MAX_DOT_COUNT).map((event) => (
            <span
              key={event.id}
              className="size-2 rounded-full bg-charte-marine"
            />
          ))}
        </span>
      </BaseLink>

      {hasOneEvent ? (
        <BaseLink
          to={Routes.events.id(firstEvent.id).toString()}
          title={firstEvent.title}
          className={cn(
            DAY_CLASS_NAME,
            LINK_CLASS_NAME,
            "hidden md:flex",
            firstEvent.colorClassName,
          )}
        >
          <DayNumber day={day} />
          <DayEventContent event={firstEvent} />
        </BaseLink>
      ) : (
        <div
          className={cn(DAY_CLASS_NAME, "hidden gap-1 bg-charte-creme md:flex")}
        >
          <DayNumber day={day} />

          {events.map((event) => (
            <BaseLink
              key={event.id}
              to={Routes.events.id(event.id).toString()}
              title={event.title}
              className={cn(
                "flex flex-col rounded-1 px-1",
                LINK_CLASS_NAME,
                event.colorClassName,
              )}
            >
              <DayEventContent event={event} />
            </BaseLink>
          ))}
        </div>
      )}
    </>
  )
}

const DAY_CLASS_NAME = cn(
  "flex min-h-12 w-full min-w-0 flex-col rounded-2 p-1 md:min-h-23 md:p-2",
)

const LINK_CLASS_NAME = cn(
  "transition-[background-color,scale] ease-in-out focus-visible:z-10 focus-visible:focus-ring active:scale-95",
)

function DayNumber({ day }: { day: DateTime }) {
  return (
    <span className="text-center text-caption-emphasis md:text-left">
      {day.day}
    </span>
  )
}

function DayEventContent({ event }: { event: ColoredEvent }) {
  const isMultiDay = !event.firstDay.hasSame(event.lastDay, "day")

  return (
    <>
      <span className="flex min-w-0 items-center gap-1">
        {!event.isVisible ? <DraftIcon /> : null}
        <span className="truncate text-caption-emphasis">{event.title}</span>
      </span>

      {!event.isFullDay && !isMultiDay ? (
        <span className="truncate text-caption-default">
          {formatEventTimes(event)}
        </span>
      ) : null}
    </>
  )
}

function DraftIcon() {
  return (
    <span title="Brouillon" className="flex flex-none icon-3.5">
      <Icon href="icon-eye-slash-solid" />
      <span className="sr-only">Brouillon</span>
    </span>
  )
}

/** Events of the month, only on mobile. */
function EventList({ events }: { events: ColoredEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="border-t border-bordure-ligne pt-3 text-caption-default text-texte-secondaire md:hidden">
        Aucun événement ce mois-ci.
      </p>
    )
  }

  return (
    <ul className="flex flex-col md:hidden">
      {events.map((event) => (
        <li
          key={event.id}
          id={getListItemId(event)}
          className="flex scroll-mt-20 border-t border-bordure-ligne py-1"
        >
          <BaseLink
            to={Routes.events.id(event.id).toString()}
            className={cn(
              "grid w-full grid-cols-auto-fr items-center gap-3 rounded-2 py-1",
              LINK_CLASS_NAME,
            )}
          >
            <span
              aria-hidden
              className={cn("h-9 w-3.5 rounded-1", event.colorClassName)}
            />

            <span className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1">
                {!event.isVisible ? <DraftIcon /> : null}
                <span className="text-body-emphasis">{event.title}</span>
              </span>

              <span className="text-caption-default text-texte-secondaire">
                {formatEventDates(event, { hasYear: false })}
              </span>
            </span>
          </BaseLink>
        </li>
      ))}
    </ul>
  )
}

function getListItemId(event: Pick<CalendarEvent, "id">) {
  return `event-${event.id}`
}
