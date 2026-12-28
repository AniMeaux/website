import { cn } from "@animeaux/core"
import type { Animal, FosterFamily, Species, User } from "@animeaux/prisma"
import { Gender } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { forwardRef } from "react"

import { AnimalAvatar } from "#i/animals/avatar.js"
import { GENDER_ICON, GENDER_TRANSLATION } from "#i/animals/gender.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import {
  getNextVaccinationState,
  hasUpCommingSterilisation,
} from "#i/animals/situation/health.js"
import { getSpeciesLabels } from "#i/animals/species.js"
import { StatusBadge } from "#i/animals/status.js"
import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import type { DynamicImageProps } from "#i/core/data-display/image.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import type { SuggestionItemProps } from "#i/core/form-elements/resource-input.js"
import { SuggestionItem } from "#i/core/form-elements/resource-input.js"
import { Routes } from "#i/core/navigation.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export function AnimalItem({
  animal,
  hasImagePlaceholder,
  imageSizeMapping,
  imageLoading,
  listSearch,
  className,
}: {
  animal: SerializeFrom<
    Pick<
      Animal,
      | "alias"
      | "avatar"
      | "birthdate"
      | "gender"
      | "id"
      | "name"
      | "species"
      | "status"
    > &
      Partial<
        Pick<
          Animal,
          "isSterilizationMandatory" | "isSterilized" | "nextVaccinationDate"
        >
      > & {
        fosterFamily?: null | Pick<FosterFamily, "city" | "displayName">
        manager?: null | Pick<User, "displayName">
      }
  >
  hasImagePlaceholder?: DynamicImageProps["hasPlaceholder"]
  imageSizeMapping: DynamicImageProps["sizeMapping"]
  imageLoading?: DynamicImageProps["loading"]
  listSearch?: BaseLinkProps["listSearch"]
  className?: string
}) {
  let vaccinationBadge: React.ReactNode

  if (animal.nextVaccinationDate != null) {
    const state = getNextVaccinationState(
      animal.nextVaccinationDate,
      animal.status,
    )

    switch (state) {
      case "past": {
        vaccinationBadge = (
          <HealthBadge
            isUrgent
            icon="icon-syringe-solid"
            title="Date de vaccination passée"
          />
        )

        break
      }

      case "up-comming": {
        vaccinationBadge = (
          <HealthBadge icon="icon-syringe-solid" title="Vaccination prévue" />
        )
        break
      }
    }
  }

  return (
    <BaseLink
      to={Routes.animals.id(animal.id).toString()}
      listSearch={listSearch}
      className={cn(
        className,
        "flex flex-col gap-1 rounded-4 bg-fond-blanc p-2 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring",
      )}
    >
      <span className="relative flex flex-col">
        <DynamicImage
          loading={imageLoading}
          imageId={animal.avatar}
          alt={animal.name}
          fallbackSize="512"
          hasPlaceholder={hasImagePlaceholder}
          sizeMapping={imageSizeMapping}
          className="w-full flex-none rounded-3"
        />

        <span className="absolute top-0 left-0 flex gap-1 p-1.75">
          {hasUpCommingSterilisation(animal) ? (
            <HealthBadge
              icon="icon-scissors-solid"
              title="Stérilisation à prévoir"
            />
          ) : null}

          {vaccinationBadge}
        </span>

        <StatusBadge
          status={animal.status}
          className="absolute right-1 bottom-1"
        />
      </span>

      <div className="flex flex-col gap-1">
        <p className="flex items-start gap-1">
          <span
            className={cn(
              "flex h-5.5 flex-none items-center",
              animal.gender === Gender.FEMALE
                ? "text-texte-femelle"
                : "text-texte-lien",
            )}
            title={GENDER_TRANSLATION[animal.gender]}
          >
            <Icon href={GENDER_ICON[animal.gender].solid} />
          </span>

          <span className="flex-1 text-body-emphasis transition-colors ease-in-out">
            {getAnimalDisplayName(animal)}
          </span>
        </p>

        <div className="flex flex-col">
          {animal.fosterFamily != null ? (
            <p
              title={`${animal.fosterFamily.displayName}, ${animal.fosterFamily.city}`}
              className="truncate text-caption-default text-texte-secondaire"
            >
              {animal.fosterFamily.displayName}
            </p>
          ) : null}

          {animal.manager != null ? (
            <p className="truncate text-caption-default text-texte-secondaire">
              {animal.manager.displayName}
            </p>
          ) : null}
        </div>
      </div>
    </BaseLink>
  )
}

function HealthBadge({
  icon,
  isUrgent = false,
  title,
}: {
  icon: IconName
  isUrgent?: boolean
  title: string
}) {
  return (
    <span
      title={title}
      className={cn(
        "flex size-6.5 items-center justify-center rounded-full bg-fond-blanc icon-4",
        isUrgent ? "text-texte-danger" : "text-texte-alerte",
      )}
    >
      <Icon href={icon} />
    </span>
  )
}

export function AnimalSmallItem({
  animal,
  imageLoading,
  secondaryLabel,
  hasError = false,
  className,
}: {
  animal: Pick<Animal, "id" | "name" | "alias" | "gender" | "avatar" | "status">
  secondaryLabel: React.ReactNode
  imageLoading?: DynamicImageProps["loading"]
  hasError?: boolean
  className?: string
}) {
  return (
    <BaseLink
      to={Routes.animals.id(animal.id).toString()}
      className={cn(
        className,
        "grid grid-cols-[auto_minmax(0px,1fr)_auto] items-center gap-2 rounded-2 bg-fond-blanc px-1 py-2 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3",
      )}
    >
      <AnimalAvatar animal={animal} size="md" loading={imageLoading} />

      <div className="flex flex-col">
        <p className="flex items-start gap-1">
          <span
            className={cn(
              "flex h-5.5 flex-none items-center",
              animal.gender === Gender.FEMALE
                ? "text-texte-femelle"
                : "text-texte-lien",
            )}
            title={GENDER_TRANSLATION[animal.gender]}
          >
            <Icon href={GENDER_ICON[animal.gender].solid} />
          </span>

          <span className="flex-1 truncate text-body-emphasis">
            {getAnimalDisplayName(animal)}
          </span>
        </p>

        <p
          className={cn(
            "flex",
            hasError
              ? "text-caption-emphasis text-texte-danger"
              : "text-caption-default text-texte-secondaire",
          )}
        >
          {secondaryLabel}
        </p>
      </div>

      <StatusBadge status={animal.status} />
    </BaseLink>
  )
}

export const AnimalSuggestionItem = forwardRef<
  React.ComponentRef<typeof SuggestionItem>,
  Omit<SuggestionItemProps, "leftAdornment" | "label" | "secondaryLabel"> & {
    animal: {
      avatar: string
      alias: string | null
      name: string
      id: string
      species: Species
      breed: null | { name: string }
      color: null | { name: string }
    }
  }
>(function AnimalSuggestionItem({ animal, ...rest }, ref) {
  return (
    <SuggestionItem
      {...rest}
      ref={ref}
      leftAdornment={<AnimalAvatar animal={animal} loading="eager" />}
      label={getAnimalDisplayName({
        name: animal.name,
        alias: animal.alias,
      })}
      secondaryLabel={getSpeciesLabels(animal)}
    />
  )
})
