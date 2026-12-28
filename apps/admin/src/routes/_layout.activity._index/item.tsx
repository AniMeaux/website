import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { ActivityActorType } from "#i/activity/actor-type.js"
import { ActivityResource } from "#i/activity/resource.js"
import { AnimalAvatar } from "#i/animals/avatar.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { BaseLink } from "#i/core/base-link.js"
import { toRoundedRelative } from "#i/core/dates.js"
import { getShortUuid } from "#i/core/id.js"
import { Routes } from "#i/core/navigation.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"
import { Icon } from "#i/generated/icon.js"
import { UserAvatar } from "#i/users/avatar.js"

import type { loader } from "./loader.server.js"

export function ActivityItem({
  activity,
}: {
  activity: SerializeFrom<typeof loader>["activities"][number]
}) {
  return (
    <BaseLink
      to={Routes.activity.id(activity.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      {activity.user != null ? (
        <span className="grid grid-flow-col items-center justify-start gap-2">
          <UserAvatar
            size="sm"
            user={activity.user}
            className="hidden @xl/card-content:inline-flex"
          />

          {activity.user.displayName}
        </span>
      ) : activity.actorType === ActivityActorType.Enum.USER ? (
        <span>Utilisateur ({getShortUuid(activity.actorId)})</span>
      ) : (
        <span>
          <span className="hidden @xl/card-content:inline-flex">🤖</span> Cron
        </span>
      )}

      <span className="grid grid-flow-col items-center justify-start gap-2">
        <Icon
          href={ActivityAction.icon[activity.action]}
          className="icon-5 text-texte-secondaire"
        />

        <span className="hidden @lg/card-content:inline">
          {ActivityAction.translations[activity.action]}
        </span>
      </span>

      {activity.animal != null ? (
        <span className="grid grid-cols-auto-auto items-center justify-start gap-2">
          <AnimalAvatar size="sm" animal={activity.animal} />
          {getAnimalDisplayName(activity.animal)}
        </span>
      ) : activity.fosterFamily != null ? (
        <span className="grid grid-cols-auto-auto items-center justify-start gap-2">
          <FosterFamilyAvatar
            size="sm"
            availability={activity.fosterFamily.availability}
          />

          {activity.fosterFamily.displayName}
        </span>
      ) : (
        <span>
          {ActivityResource.translations[activity.resource]} (
          {getShortUuid(activity.resourceId)})
        </span>
      )}

      <span
        title={DateTime.fromISO(activity.createdAt).toLocaleString(
          DateTime.DATETIME_MED,
        )}
        className="text-right"
      >
        {toRoundedRelative(activity.createdAt)}
      </span>
    </BaseLink>
  )
}
