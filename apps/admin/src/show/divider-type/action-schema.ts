import { zu } from "@animeaux/zod-utils"

export const actionSchema = zu.object({
  label: zu
    .string({ required_error: "Veuillez entrer un label" })
    .trim()
    .min(1, "Veuillez entrer un label")
    .max(128, "Veuillez entrer un label plus court"),

  maxCount: zu.coerce
    .number({ message: "Veuillez entrer un nombre valide" })
    .int("Veuillez entrer un nombre entier")
    .min(0, "Veuillez entrer un nombre positif"),
})
