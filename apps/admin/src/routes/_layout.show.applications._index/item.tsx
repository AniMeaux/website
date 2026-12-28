import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

import { BaseLink } from "#i/core/base-link.js"
import { toRoundedRelative } from "#i/core/dates.js"
import { Routes } from "#i/core/navigation.js"
import { ActivityFieldIcon } from "#i/show/exhibitors/activity-field/icon.js"
import { ActivityTargetIcon } from "#i/show/exhibitors/activity-target/icon.js"
import { LegalStatus } from "#i/show/exhibitors/applications/legal-status.js"
import { ApplicationStatusIcon } from "#i/show/exhibitors/applications/status.js"

import type { loader } from "./route.js"

export function ApplicationItem({
  application,
}: {
  application: SerializeFrom<typeof loader>["applications"][number]
}) {
  return (
    <BaseLink
      to={Routes.show.applications.id(application.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <ApplicationStatusIcon status={application.status} className="icon-5" />

      <span className="text-body-emphasis">{application.structureName}</span>

      <span className="hidden @lg/card-content:inline">
        {LegalStatus.getVisibleValue({
          legalStatus: application.structureLegalStatus,
          legalStatusOther: application.structureLegalStatusOther,
        })}
      </span>

      <span className="hidden grid-flow-col justify-end gap-1 @3xl/card-content:grid">
        {application.structureActivityTargets.map((activityTarget) => (
          <ActivityTargetIcon
            key={activityTarget}
            activityTarget={activityTarget}
            className="icon-5"
          />
        ))}
      </span>

      <span className="hidden grid-flow-col justify-start gap-1 @3xl/card-content:grid">
        {application.structureActivityFields.map((activityField) => (
          <ActivityFieldIcon
            key={activityField}
            activityField={activityField}
            className="icon-5"
          />
        ))}
      </span>

      <span
        title={`Candidature reçu le ${DateTime.fromISO(application.createdAt).toLocaleString(DateTime.DATETIME_MED)}`}
        className="text-right"
      >
        {toRoundedRelative(application.createdAt)}
      </span>
    </BaseLink>
  )
}
