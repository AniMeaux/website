import { FormDataDelegate } from "@animeaux/form-data"
import { AnimalWeigher } from "@animeaux/prisma"
import { normalizeNumber, zu } from "@animeaux/zod-utils"

export const WeighingFormData = FormDataDelegate.create(
  zu.object({
    date: zu.string().min(1, "Veuillez entrer une date").pipe(zu.coerce.date()),
    weighedBy: zu
      .union([zu.nativeEnum(AnimalWeigher), zu.literal("")])
      .transform((value) => value || null),
    weight: zu.preprocess(
      (value) => {
        const number = normalizeNumber(value)
        return number === "" || number == null ? undefined : Number(number)
      },
      zu.number({
        invalid_type_error: "Veuillez entrer un nombre, par exemple 4,2",
        required_error: "Veuillez entrer un poids",
      }),
    ),
  }),
)

export type WeighingErrors = {
  [key in keyof typeof WeighingFormData.keys]?: string[]
}
