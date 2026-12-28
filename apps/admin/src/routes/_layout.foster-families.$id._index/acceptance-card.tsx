import { useLoaderData } from "@remix-run/react"

import { GENDER_TRANSLATION, SORTED_GENDERS } from "#i/animals/gender.js"
import { SORTED_SPECIES, SPECIES_TRANSLATION } from "#i/animals/species.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import {
  AGE_TO_HOST_TRANSLATION,
  CARE_TO_PROVIDE_TRANSLATION,
  DURATION_TO_HOST_TRANSLATION,
  SORTED_AGES_TO_HOST,
  SORTED_CARE_TO_PROVIDE,
  SORTED_DURATIONS_TO_HOST,
  SORTED_TEMPERAMENTS_TO_HOST,
  TEMPERAMENT_TO_HOST_TRANSLATION,
} from "#i/foster-families/acceptance.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

import { FactCard, StrongList } from "./fact-list.js"
import type { loader } from "./route.js"

export function AcceptanceCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()

  const facts: { icon: IconName; label: string; values: string[] }[] = [
    {
      icon: "icon-hand-holding-heart-solid",
      label: "Espèces",
      values: translate(
        SORTED_SPECIES,
        fosterFamily.speciesToHost,
        SPECIES_TRANSLATION,
      ),
    },
    {
      icon: "icon-cake-candles-solid",
      label: "Âges",
      values: translate(
        SORTED_AGES_TO_HOST,
        fosterFamily.agesToHost,
        AGE_TO_HOST_TRANSLATION,
      ),
    },
    {
      icon: "icon-venus-solid",
      label: "Genres",
      values: translate(
        SORTED_GENDERS,
        fosterFamily.gendersToHost,
        GENDER_TRANSLATION,
      ),
    },
    {
      icon: "icon-paw-solid",
      label: "Caractères",
      values: translate(
        SORTED_TEMPERAMENTS_TO_HOST,
        fosterFamily.temperamentsToHost,
        TEMPERAMENT_TO_HOST_TRANSLATION,
      ),
    },
    {
      icon: "icon-stethoscope-solid",
      label: "Soins",
      values: translate(
        SORTED_CARE_TO_PROVIDE,
        fosterFamily.careToProvide,
        CARE_TO_PROVIDE_TRANSLATION,
      ),
    },
    {
      icon: "icon-clock-solid",
      label: "Durée",
      values: translate(
        SORTED_DURATIONS_TO_HOST,
        fosterFamily.durationsToHost,
        DURATION_TO_HOST_TRANSLATION,
      ),
    },
  ]

  return (
    <FactCard
      title="Ce qu’elle accepte"
      unknownLabels={facts
        .filter((fact) => fact.values.length === 0)
        .map((fact) => fact.label.toLowerCase())}
    >
      <ItemList>
        {facts
          .filter((fact) => fact.values.length > 0)
          .map((fact) => (
            <SimpleItem key={fact.label} icon={<Icon href={fact.icon} />}>
              {fact.label} : <StrongList values={fact.values} />
            </SimpleItem>
          ))}

        <SimpleItem
          icon={
            <Icon
              href={
                fosterFamily.emergencies
                  ? "icon-siren-on-solid"
                  : "icon-siren-on-slash-solid"
              }
            />
          }
        >
          Accueil court terme et urgence :{" "}
          <StrongList values={[fosterFamily.emergencies ? "Oui" : "Non"]} />
        </SimpleItem>
      </ItemList>
    </FactCard>
  )
}

function translate<TValue extends string>(
  sortedValues: TValue[],
  values: TValue[],
  translation: Record<TValue, string>,
) {
  return sortedValues
    .filter((value) => values.includes(value))
    .map((value) => translation[value])
}
