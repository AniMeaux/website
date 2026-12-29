import { cn } from "@animeaux/core"
import type { AnimalWeigher } from "@animeaux/prisma"
import { DateTime } from "luxon"
import { useEffect, useRef, useState } from "react"

import { WEIGHER_AGENT_TRANSLATION } from "#i/animals/weighings/weigher.js"
import { formatWeight } from "#i/animals/weighings/weight.js"

type Point = {
  id: string
  date: string
  weighedBy: null | AnimalWeigher
  weightInGrams: number
}

const TICK_INTERVAL_COUNT = 3
const MAX_VISIBLE_DOTS = 12

/**
 * Positions are percentages, so the chart fits any width without having to
 * measure it. `points` must be sorted, oldest first.
 */
export function WeighingsChart({ points }: { points: Point[] }) {
  const [activeIndex, setActiveIndex] = useState<null | number>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const isActive = activeIndex != null

  // On touch screens the details stay visible until something else is touched.
  useEffect(() => {
    if (!isActive) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !plotRef.current?.contains(event.target)
      ) {
        setActiveIndex(null)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [isActive])

  const first = points[0]
  const last = points.at(-1)
  if (first == null || last == null) {
    return null
  }

  const ticks = getTicks(points.map((point) => point.weightInGrams))
  const minTick = ticks[0] ?? 0
  const maxTick = ticks.at(-1) ?? 1
  const startTime = toTime(first.date)
  const duration = toTime(last.date) - startTime

  function getTop(weightInGrams: number) {
    return 100 - ((weightInGrams - minTick) / (maxTick - minTick)) * 100
  }

  const marks = points.map((point, index) => ({
    ...point,
    top: getTop(point.weightInGrams),
    left:
      duration === 0
        ? (index / (points.length - 1)) * 100
        : ((toTime(point.date) - startTime) / duration) * 100,
  }))

  const activeMark = activeIndex == null ? undefined : marks[activeIndex]

  function activateClosest(event: React.PointerEvent<HTMLElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - left) / width) * 100
    const distances = marks.map((mark) => Math.abs(mark.left - position))
    setActiveIndex(distances.indexOf(Math.min(...distances)))
  }

  return (
    <figure
      role="img"
      aria-label={`Courbe du poids : ${formatWeight(first.weightInGrams)} le ${formatShortDate(first.date)}, ${formatWeight(last.weightInGrams)} le ${formatShortDate(last.date)}`}
      className="grid grid-cols-auto-fr gap-x-3 gap-y-1 px-1 pt-3 text-caption-default text-texte-secondaire"
    >
      <div className="relative h-40">
        {/* Gives its width to the column. */}
        <div className="invisible flex h-0 flex-col">
          {ticks.map((tick) => (
            <span key={tick}>{formatTick(tick)}</span>
          ))}
        </div>

        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 -translate-y-1/2 tabular-nums"
            style={{ top: `${getTop(tick)}%` }}
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>

      <div
        ref={plotRef}
        className="relative mr-2 h-40 touch-pan-y"
        onPointerDown={activateClosest}
        onPointerMove={activateClosest}
        onPointerLeave={(event) => {
          // On touch screens the finger leaves right after the tap, keep the
          // details visible.
          if (event.pointerType === "mouse") {
            setActiveIndex(null)
          }
        }}
      >
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute inset-x-0 border-t border-bordure-ligne"
            style={{ top: `${getTop(tick)}%` }}
          />
        ))}

        {activeMark != null ? (
          <span
            className="absolute inset-y-0 border-l border-bordure-champ"
            style={{ left: `${activeMark.left}%` }}
          />
        ) : null}

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible text-graphique-bleu"
        >
          <polyline
            points={marks.map(({ left, top }) => `${left},${top}`).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {marks.map((mark, index) =>
          marks.length <= MAX_VISIBLE_DOTS ||
          index === marks.length - 1 ||
          index === activeIndex ? (
            <span
              key={mark.id}
              className={cn(
                "absolute -translate-1/2 rounded-full bg-graphique-bleu ring-2 ring-fond-blanc",
                index === activeIndex ? "size-3" : "size-2",
              )}
              style={{ left: `${mark.left}%`, top: `${mark.top}%` }}
            />
          ) : null,
        )}

        {activeMark != null ? (
          <span
            className="pointer-events-none absolute z-10 flex flex-col rounded-2 bg-fond-blanc px-3 py-2 whitespace-nowrap shadow-popover-sm"
            style={{
              // Never overflows the chart, whatever the position of the point.
              transform: `translate(-${activeMark.left}%, -100%)`,
              left: `${activeMark.left}%`,
              top: `calc(${activeMark.top}% - 10px)`,
            }}
          >
            <strong className="text-body-emphasis text-charte-marine">
              {formatWeight(activeMark.weightInGrams)}
            </strong>
            {formatShortDate(activeMark.date)}
            {activeMark.weighedBy != null ? (
              <span>Par {WEIGHER_AGENT_TRANSLATION[activeMark.weighedBy]}</span>
            ) : null}
          </span>
        ) : null}
      </div>

      <figcaption className="col-start-2 mr-2 flex justify-between gap-2 pt-1">
        <span>{formatShortDate(first.date)}</span>
        <span>{formatShortDate(last.date)}</span>
      </figcaption>
    </figure>
  )
}

function toTime(date: string) {
  return DateTime.fromISO(date).toMillis()
}

function formatShortDate(date: string) {
  return DateTime.fromISO(date).toLocaleString(DateTime.DATE_MED)
}

function formatTick(tick: number) {
  return tick === 0 ? "0\u00a0kg" : formatWeight(tick)
}

/** Round values around the weights, which don't have to start from 0. */
function getTicks(weights: number[]) {
  const min = Math.min(...weights)
  const max = Math.max(...weights)

  // Small variations must not look like big ones.
  const range = Math.max(max - min, max * 0.1, 3)
  const roughStep = range / TICK_INTERVAL_COUNT
  const magnitude = 10 ** Math.floor(Math.log10(roughStep))
  const step =
    ([1, 2, 5, 10].find((factor) => factor * magnitude >= roughStep) ?? 10) *
    magnitude

  const start = Math.floor(min / step) * step
  const end = Math.max(Math.ceil(max / step) * step, start + step)
  const count = Math.round((end - start) / step) + 1

  return Array.from({ length: count }, (_, index) => start + index * step)
}
