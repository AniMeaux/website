import { FormDataDelegate } from "@animeaux/form-data"
import { zu } from "@animeaux/zod-utils"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    absenceId: zu.string().uuid().optional(),
    action: zu.enum([
      "ADD_ABSENCE",
      "DELETE_ABSENCE",
      "SET_AVAILABILITY",
      "UPDATE_ABSENCE",
    ]),
  }),
)
