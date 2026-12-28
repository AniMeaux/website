import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

import { BaseLink } from "#i/core/base-link.js"
import { toRoundedRelative } from "#i/core/dates.js"
import { Routes } from "#i/core/navigation.js"
import { ApplicationStatusIcon } from "#i/show/exhibitors/applications/status.js"

import type { loader } from "./loader.server.js"

type Application = SerializeFrom<typeof loader>["applications"][number]

export function ApplicationItem({ application }: { application: Application }) {
  return (
    <BaseLink
      to={Routes.show.applications.id(application.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <ApplicationStatusIcon status={application.status} className="icon-5" />

      <span className="text-body-emphasis">{application.structureName}</span>

      <p
        title={`Candidature reçu le ${DateTime.fromISO(application.createdAt).toLocaleString(DateTime.DATETIME_MED)}`}
        className="justify-self-end"
      >
        {toRoundedRelative(application.createdAt)}
      </p>
    </BaseLink>
  )
}
