import { ImageUrl } from "@animeaux/core"
import { ShowExhibitorApplicationStatus } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { toRoundedRelative } from "#i/core/dates.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { ActivityFieldIcon } from "#i/show/exhibitors/activity-field/icon.js"
import {
  ApplicationSearchParams,
  ApplicationSearchParamsN,
} from "#i/show/exhibitors/applications/search-params.js"

import type { loader } from "./loader.server.js"

export function CardUntreatedApplications() {
  const { show } = useLoaderData<typeof loader>()

  if (show == null) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {show.untreatedApplications.totalCount === 0
            ? "Candidature non traitée"
            : show.untreatedApplications.totalCount > 1
              ? `${show.untreatedApplications.totalCount} candidatures non traitée`
              : "1 candidature non traitée"}
        </Card.Title>

        {show.untreatedApplications.totalCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.show.applications.toString(),
                search: ApplicationSearchParams.format({
                  sort: ApplicationSearchParamsN.Sort.CREATED_AT,
                  statuses: new Set([ShowExhibitorApplicationStatus.UNTREATED]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems>
        {show.untreatedApplications.totalCount === 0 ? (
          <SimpleEmpty
            isCompact
            titleElementType="h3"
            title="Aucune candidature non traitée"
            message="Tout est à jour."
            action={
              <Action asChild variant="secondary">
                <BaseLink to={Routes.show.applications.toString()}>
                  Voir les candidatures
                </BaseLink>
              </Action>
            }
          />
        ) : (
          <ul className="grid grid-cols-1">
            {show.untreatedApplications.applications.map((application) => (
              <li key={application.id} className="flex flex-col">
                <ApplicationItem application={application} />
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}

function ApplicationItem({
  application,
}: {
  application: NonNullable<
    SerializeFrom<typeof loader>["show"]
  >["untreatedApplications"]["applications"][number]
}) {
  return (
    <BaseLink
      to={Routes.show.applications.id(application.id).toString()}
      className="grid grid-cols-[auto_minmax(0px,1fr)_auto] items-center gap-2 rounded-2 bg-fond-blanc px-1 py-2 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <DynamicImage
        imageId={ImageUrl.parse(application.structureLogoPath).id}
        alt={application.structureName}
        sizeMapping={{ default: "60px" }}
        fallbackSize="128"
        background="none"
        className="h-10 rounded-2 border border-bordure-ligne bg-fond-blanc"
      />

      <div className="flex flex-col">
        <p className="truncate text-body-emphasis">
          {application.structureName}
        </p>

        <p
          title={`Candidature reçu le ${DateTime.fromISO(application.createdAt).toLocaleString(DateTime.DATETIME_MED)}`}
          className="text-caption-default text-texte-secondaire"
        >
          {toRoundedRelative(application.createdAt)}
        </p>
      </div>

      <span className="grid grid-flow-col justify-start gap-1">
        {application.structureActivityFields.map((activityField) => (
          <ActivityFieldIcon
            key={activityField}
            activityField={activityField}
            className="icon-5"
          />
        ))}
      </span>
    </BaseLink>
  )
}
