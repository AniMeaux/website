import type { ScreeningResult } from "@animeaux/prisma"
import {
  FosterFamilyAnswer,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyType,
  Gender,
  Species,
} from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"

import { GENDER_TRANSLATION } from "#i/animals/gender.js"
import { SCREENING_RESULT_TRANSLATION } from "#i/animals/screening.js"
import { SPECIES_ICON, SPECIES_TRANSLATION } from "#i/animals/species.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { ANSWER_TRANSLATION } from "#i/foster-families/answer.js"
import { getSpeciesWithoutDetails } from "#i/foster-families/capacity.js"
import {
  getYoungChildCount,
  getYoungChildrenLabel,
} from "#i/foster-families/children.js"
import type { DefaultFamilyAnimal } from "#i/foster-families/family-animals-field.js"
import {
  GARDEN_TRANSLATION,
  HOUSING_TRANSLATION,
  ICON_BY_GARDEN,
  ICON_BY_HOUSING,
} from "#i/foster-families/housing.js"
import { TYPE_ICON, TYPE_TRANSLATION } from "#i/foster-families/type.js"
import { Icon } from "#i/generated/icon.js"

import { FactCard, StrongList } from "./fact-list.js"
import type { loader } from "./route.js"

export function HouseholdCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()

  const youngChildCount = getYoungChildCount(fosterFamily)

  const speciesWithoutDetails = getSpeciesWithoutDetails(fosterFamily)

  const facts: {
    icon: React.ReactNode
    label: string
    // `null` when unknown.
    value: null | string
  }[] = [
    {
      icon: <Icon href={TYPE_ICON[fosterFamily.type]} />,
      label: "Type",
      value:
        fosterFamily.type === FosterFamilyType.UNKNOWN
          ? null
          : TYPE_TRANSLATION[fosterFamily.type],
    },
    {
      icon: ICON_BY_HOUSING[fosterFamily.housing],
      label: "Logement",
      value:
        fosterFamily.housing === FosterFamilyHousing.UNKNOWN
          ? null
          : HOUSING_TRANSLATION[fosterFamily.housing],
    },
    {
      icon: <Icon href="icon-expand-solid" />,
      label: "Surface",
      value: fosterFamily.surface == null ? null : `${fosterFamily.surface} m²`,
    },
    {
      icon: ICON_BY_GARDEN[fosterFamily.garden],
      label: "Jardin",
      value:
        fosterFamily.garden === FosterFamilyGarden.UNKNOWN
          ? null
          : GARDEN_TRANSLATION[fosterFamily.garden],
    },
    {
      icon: <Icon href="icon-fence-solid" />,
      label: "Balcon",
      value: getAnswer(fosterFamily.hasBalcony),
    },
    {
      icon: <Icon href="icon-window-solid" />,
      label: "Fenêtres sécurisées",
      value: getAnswer(fosterFamily.hasSecuredWindows),
    },
    {
      icon: <Icon href="icon-car-solid" />,
      label: "Véhiculée",
      value: getAnswer(fosterFamily.hasVehicle),
    },
    {
      icon: <Icon href="icon-stethoscope-solid" />,
      label: "Accès à nos vétérinaires",
      value: getAnswer(fosterFamily.hasVetAccess),
    },
    {
      icon: <Icon href="icon-bowl-food-solid" />,
      label: "Accès au ravitaillement",
      value: getAnswer(fosterFamily.hasSupplyAccess),
    },
    {
      icon: <Icon href="icon-baby-solid" />,
      label: "Enfants au foyer",
      value:
        fosterFamily.hasChildren === FosterFamilyAnswer.YES
          ? fosterFamily.childrenBirthYears.length === 0
            ? "Oui, âge inconnu"
            : `${fosterFamily.childrenBirthYears.length} (${fosterFamily.childrenBirthYears.length > 1 ? "nés" : "né"} en ${fosterFamily.childrenBirthYears.join(", ")})`
          : getAnswer(fosterFamily.hasChildren),
    },
    ...(fosterFamily.hasFamilyAnimals === FosterFamilyAnswer.YES &&
    speciesWithoutDetails.length === 0
      ? []
      : [
          {
            icon: <Icon href="icon-house-chimney-paw-solid" />,
            label: "Ses propres animaux",
            value:
              fosterFamily.hasFamilyAnimals === FosterFamilyAnswer.YES
                ? `${speciesWithoutDetails
                    .map((species) => SPECIES_TRANSLATION[species])
                    .join(", ")} (à détailler)`
                : getAnswer(fosterFamily.hasFamilyAnimals),
          },
        ]),
  ]

  return (
    <FactCard
      title="Son foyer"
      unknownLabels={facts
        .filter((fact) => fact.value == null)
        .map((fact) => fact.label.toLowerCase())}
    >
      {youngChildCount > 0 ? (
        <InlineHelper variant="warning" icon="icon-baby-solid">
          {getYoungChildrenLabel(youngChildCount)}
        </InlineHelper>
      ) : null}

      <ItemList>
        {facts.map((fact) =>
          fact.value == null ? null : (
            <SimpleItem key={fact.label} icon={fact.icon}>
              {fact.label} : <StrongList values={[fact.value]} />
            </SimpleItem>
          ),
        )}
      </ItemList>

      {fosterFamily.familyAnimals.length > 0 ? (
        <section className="flex flex-col">
          <h3 className="text-body-emphasis">Animaux de la famille</h3>

          <ItemList>
            {fosterFamily.familyAnimals.map((animal, index) => (
              <SimpleItem
                // Animals have no identity and are not editable here.
                key={index}
                icon={<Icon href={SPECIES_ICON[animal.species]} />}
              >
                <StrongList
                  values={[
                    `${SPECIES_TRANSLATION[animal.species]} ${GENDER_TRANSLATION[animal.gender].toLowerCase()}`,
                  ]}
                />

                <span className="block text-caption-default text-texte-secondaire">
                  {getAnimalDetails(animal).join(" • ")}
                </span>
              </SimpleItem>
            ))}
          </ItemList>
        </section>
      ) : null}
    </FactCard>
  )
}

function getAnswer(answer: FosterFamilyAnswer) {
  return answer === FosterFamilyAnswer.UNKNOWN
    ? null
    : ANSWER_TRANSLATION[answer]
}

function getAnimalDetails(animal: DefaultFamilyAnimal) {
  const isFemale = animal.gender === Gender.FEMALE
  const sterilized = isFemale ? "stérilisée" : "stérilisé"
  const vaccinated = isFemale ? "vaccinée" : "vacciné"

  const details = [
    animal.birthYear == null
      ? "Année de naissance inconnue"
      : `${isFemale ? "Née" : "Né"} en ${animal.birthYear}`,
    getAnimalAnswer(animal.isSterilized, sterilized, "Stérilisation inconnue"),
    getAnimalAnswer(animal.isVaccinated, vaccinated, "Vaccination inconnue"),
  ]

  if (animal.species === Species.CAT) {
    details.push(
      `FIV ${getScreeningLabel(animal.screeningFiv)}`,
      `FeLV ${getScreeningLabel(animal.screeningFelv)}`,
    )
  }

  return details
}

function getAnimalAnswer(
  answer: FosterFamilyAnswer,
  adjective: string,
  unknownLabel: string,
) {
  switch (answer) {
    case FosterFamilyAnswer.YES: {
      return adjective.charAt(0).toUpperCase() + adjective.slice(1)
    }

    case FosterFamilyAnswer.NO: {
      return `Non ${adjective}`
    }

    case FosterFamilyAnswer.UNKNOWN: {
      return unknownLabel
    }

    default: {
      return answer satisfies never
    }
  }
}

function getScreeningLabel(result: ScreeningResult) {
  return SCREENING_RESULT_TRANSLATION[result][Gender.MALE].toLowerCase()
}
