import { FormDataDelegate } from "@animeaux/form-data"
import { zu } from "@animeaux/zod-utils"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    action: zu.enum([
      "ADD_WEIGHING",
      "DELETE_WEIGHING",
      "GIVE_DEWORMING",
      "GIVE_FLEA_TREATMENT",
      "LIKE_NAME",
      "PENDING_REQUEST",
      "UPDATE_WEIGHING",
    ]),
    isEnabled: zu.checkbox(),
    product: zu.string().trim().optional(),
    weighingId: zu.string().uuid().optional(),
  }),
)

export function createActionFormData(
  action: "LIKE_NAME" | "PENDING_REQUEST",
  { isEnabled }: { isEnabled: boolean },
) {
  const formData = new FormData()
  formData.set(ActionFormData.keys.action, action)

  if (isEnabled) {
    formData.set(ActionFormData.keys.isEnabled, "on")
  }

  return formData
}
