import type { Prisma } from "@animeaux/prisma/server"
import { isEqual } from "es-toolkit/predicate"
import { promiseHash } from "remix-utils/promise"

import { ActivityAction } from "#i/activity/action.js"
import type {
  HistoryField,
  HistoryReference,
  HistorySide,
} from "#i/activity/history/fields.js"
import { DIET_KEY, HISTORY_FIELDS } from "#i/activity/history/fields.js"
import { HistorySearchParams } from "#i/activity/history/search-params.js"
import type { ActivityResource } from "#i/activity/resource.js"
import { prisma } from "#i/core/prisma.server.js"
import { PageSearchParams } from "#i/core/search-params.js"

const COUNT_PER_PAGE = 20

type RawChange = { field: HistoryField; before: unknown; after: unknown }

/** Everything that happened to a single resource, in simple words. */
export async function getHistory({
  resource,
  resourceId,
  searchParams,
}: {
  resource: ActivityResource.Enum
  resourceId: string
  searchParams: URLSearchParams
}) {
  const { section } = HistorySearchParams.parse(searchParams)
  const { page } = PageSearchParams.parse(searchParams)

  // Activities without visible changes can only be known once the changes are
  // compared, so the pagination can't be done by the database.
  const activities = await prisma.activity.findMany({
    where: { resource, resourceId },
    orderBy: { createdAt: "desc" },
    select: {
      action: true,
      actorType: true,
      after: true,
      before: true,
      createdAt: true,
      id: true,
      user: { select: { id: true, displayName: true, groups: true } },
    },
  })

  const entries = activities
    .map(({ before, after, ...activity }) => ({
      ...activity,
      changes:
        activity.action === ActivityAction.Enum.UPDATE
          ? getChanges(resource, before, after).filter(
              ({ field }) => section == null || field.section === section,
            )
          : [],
    }))
    .filter(
      (entry) =>
        entry.changes.length > 0 ||
        (entry.action !== ActivityAction.Enum.UPDATE && section == null),
    )

  const pageEntries = entries.slice(
    page * COUNT_PER_PAGE,
    (page + 1) * COUNT_PER_PAGE,
  )

  const names = await getReferenceNames(
    pageEntries.flatMap((entry) => entry.changes),
  )

  return {
    totalCount: entries.length,
    pageCount: Math.ceil(entries.length / COUNT_PER_PAGE),
    entries: pageEntries.map((entry) => ({
      ...entry,
      changes: entry.changes.map(({ field, before, after }) => ({
        label: field.label,
        before: formatValue(field, before, after, "before", names),
        after: formatValue(field, after, before, "after", names),
      })),
    })),
  }
}

function getChanges(
  resource: ActivityResource.Enum,
  before: null | Prisma.JsonValue,
  after: null | Prisma.JsonValue,
): RawChange[] {
  const beforeValues = flattenDiet(before)
  const afterValues = flattenDiet(after)

  // Technical fields are not defined, so they're ignored.
  return Object.entries(HISTORY_FIELDS[resource])
    .map(([key, field]) => ({
      field,
      before: beforeValues[key] ?? null,
      after: afterValues[key] ?? null,
    }))
    .filter((change) => !isEqual(change.before, change.after))
}

function flattenDiet(value: null | Prisma.JsonValue): Record<string, unknown> {
  const { [DIET_KEY]: diet, ...values } = toObject(value)

  return {
    ...values,
    ...Object.fromEntries(
      Object.entries(toObject(diet)).map(([key, value]) => [
        `${DIET_KEY}.${key}`,
        value,
      ]),
    ),
  }
}

function toObject(value: unknown): Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function formatValue(
  field: HistoryField,
  value: unknown,
  otherValue: unknown,
  side: HistorySide,
  names: Map<string, string>,
) {
  if (field.reference != null && typeof value === "string") {
    return names.get(value) ?? "Fiche supprimée"
  }

  return field.format(value, otherValue, side)
}

async function getReferenceNames(changes: RawChange[]) {
  function whereReference(reference: HistoryReference) {
    const ids = changes
      .filter(({ field }) => field.reference === reference)
      .flatMap(({ before, after }) => [before, after])
      .filter((id) => typeof id === "string")

    return { id: { in: ids } }
  }

  const { breeds, colors, fosterFamilies, users } = await promiseHash({
    breeds: prisma.breed.findMany({
      where: whereReference("breed"),
      select: { id: true, name: true },
    }),
    colors: prisma.color.findMany({
      where: whereReference("color"),
      select: { id: true, name: true },
    }),
    fosterFamilies: prisma.fosterFamily.findMany({
      where: whereReference("fosterFamily"),
      select: { id: true, displayName: true },
    }),
    users: prisma.user.findMany({
      where: whereReference("user"),
      select: { id: true, displayName: true },
    }),
  })

  return new Map([
    ...[...breeds, ...colors].map(({ id, name }) => [id, name] as const),
    ...[...fosterFamilies, ...users].map(
      ({ id, displayName }) => [id, displayName] as const,
    ),
  ])
}
