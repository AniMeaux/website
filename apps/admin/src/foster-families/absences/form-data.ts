import { FormDataDelegate } from "@animeaux/form-data"
import { zu } from "@animeaux/zod-utils"

const dateSchema = zu
  .string()
  .min(1, "Veuillez entrer une date")
  .pipe(
    zu.coerce.date({ invalid_type_error: "Veuillez entrer une date valide" }),
  )

export const AbsenceFormData = FormDataDelegate.create(
  zu.object({ endDate: dateSchema, startDate: dateSchema }),
)

export type AbsenceErrors = {
  [key in keyof typeof AbsenceFormData.keys]?: string[]
}
