import { FosterFamilyAnswer } from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"

import { InlineHelper } from "#i/core/data-display/helper.js"
import {
  getCapacity,
  MAX_CAT_AND_DOG_COUNT,
} from "#i/foster-families/capacity.js"

import type { loader } from "./route.js"

export function CapacityHelper() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const { isExact, level, remaining, total } = getCapacity(fosterFamily)
  const { owned } = fosterFamily.catAndDogCount

  const count = [
    isExact ? null : "au moins",
    total,
    total > 1 ? "chats et chiens" : "chat ou chien",
    `sur ${MAX_CAT_AND_DOG_COUNT} au maximum`,
  ]
    .filter((part) => part != null)
    .join(" ")

  const details = [
    owned > 0 ? `, dont ${owned} à elle` : "",
    isExact
      ? ""
      : fosterFamily.hasFamilyAnimals === FosterFamilyAnswer.UNKNOWN
        ? ", sans compter les siens, encore inconnus"
        : ", sans compter ses animaux pas encore détaillés",
  ].join("")

  if (level === "available") {
    return (
      <p>
        {count.charAt(0).toUpperCase() + count.slice(1)}
        {details}.
      </p>
    )
  }

  return (
    <InlineHelper variant={level === "almost-full" ? "warning" : "error"}>
      {level === "exceeded"
        ? "Maximum dépassé"
        : level === "full"
          ? "Maximum atteint"
          : `${isExact ? "Plus que" : "Au mieux"} ${remaining} ${remaining > 1 ? "places" : "place"}`}
      {" : "}
      {count}
      {details}.
    </InlineHelper>
  )
}
