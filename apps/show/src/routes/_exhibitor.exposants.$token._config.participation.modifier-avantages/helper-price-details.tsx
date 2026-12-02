import { useLoaderData } from "@remix-run/react"

import { HelperCard } from "#i/core/layout/helper-card.js"
import { ParticipationReceipt } from "#i/exhibitors/participation-receipt.js"

import { useForm } from "./form.js"
import type { loader } from "./loader.server.js"

export function HelperPriceDetails() {
  const { exhibitor } = useLoaderData<typeof loader>()

  const { fields } = useForm()

  const breakfastPeopleCountSaturday = Number(
    fields.breakfastPeopleCountSaturday.value,
  )

  const breakfastPeopleCountSunday = Number(
    fields.breakfastPeopleCountSunday.value,
  )

  return (
    <HelperCard.Root color="alabaster">
      <HelperCard.Title>Prix estimé de la participation</HelperCard.Title>

      <ParticipationReceipt
        standSize={exhibitor.size}
        exhibitorCategory={exhibitor.category}
        hasCorner={exhibitor.hasCorner}
        hasElectricalConnection={exhibitor.hasElectricalConnection}
        tableCount={exhibitor.tableCount}
        hasTableCloths={exhibitor.hasTableCloths}
        breakfastPeopleCountSaturday={breakfastPeopleCountSaturday}
        breakfastPeopleCountSunday={breakfastPeopleCountSunday}
        peopleCount={exhibitor.peopleCount}
      />
    </HelperCard.Root>
  )
}
