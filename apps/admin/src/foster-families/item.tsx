import { getShortLocation } from "@animeaux/core"
import type { FosterFamily } from "@animeaux/prisma"
import { forwardRef } from "react"

import { SuggestionItem } from "#i/core/form-elements/resource-input.js"
import { FosterFamilyAbsenceChip } from "#i/foster-families/absences/chip.js"
import { FosterFamilyVisibilityChips } from "#i/foster-families/availability.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"

export const FosterFamilySuggestionItem = forwardRef<
  React.ComponentRef<typeof SuggestionItem>,
  Omit<
    React.ComponentPropsWithoutRef<typeof SuggestionItem>,
    "leftAdornment" | "label" | "secondaryLabel"
  > & {
    fosterFamily: Pick<
      FosterFamily,
      | "availability"
      | "city"
      | "displayName"
      | "isArchived"
      | "isBanned"
      | "zipCode"
    > &
      React.ComponentProps<typeof FosterFamilyAbsenceChip>
  }
>(function FosterFamilySuggestionItem({ fosterFamily, ...rest }, ref) {
  return (
    <SuggestionItem
      {...rest}
      ref={ref}
      leftAdornment={
        <FosterFamilyAvatar fosterFamily={fosterFamily} size="sm" />
      }
      label={fosterFamily.displayName}
      secondaryLabel={
        <>
          {getShortLocation(fosterFamily)}{" "}
          <FosterFamilyAbsenceChip absence={fosterFamily.absence} />{" "}
          <FosterFamilyVisibilityChips fosterFamily={fosterFamily} />
        </>
      }
    />
  )
})
