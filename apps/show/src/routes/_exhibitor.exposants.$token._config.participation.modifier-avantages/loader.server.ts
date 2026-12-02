import { ShowExhibitorStatus } from "@animeaux/prisma/server"
import { safeParseRouteParam } from "@animeaux/zod-utils"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { redirect } from "@remix-run/node"

import { Routes } from "#i/core/navigation.js"
import { services } from "#i/core/services.server.js"
import { RouteParamsSchema } from "#i/exhibitors/route-params.js"
import { SectionId } from "#i/routes/_exhibitor.exposants.$token._config.participation._index/section-id.js"

export async function loader({ params }: LoaderFunctionArgs) {
  const routeParams = safeParseRouteParam(RouteParamsSchema, params)

  const exhibitor = await services.exhibitor.getByToken(routeParams.token, {
    select: {
      appetizerPeopleCount: true,
      breakfastPeopleCountSaturday: true,
      breakfastPeopleCountSunday: true,
      category: true,
      hasCorner: true,
      hasElectricalConnection: true,
      hasTableCloths: true,
      name: true,
      peopleCount: true,
      perksStatus: true,
      size: {
        select: {
          label: true,
          maxPeopleCount: true,
          priceForAssociations: true,
          priceForServices: true,
          priceForShops: true,
        },
      },
      tableCount: true,
    },
  })

  if (exhibitor.perksStatus === ShowExhibitorStatus.VALIDATED) {
    throw redirect(
      Routes.exhibitors
        .token(routeParams.token)
        .participation.toString(SectionId.PERKS),
    )
  }

  return { exhibitor }
}
