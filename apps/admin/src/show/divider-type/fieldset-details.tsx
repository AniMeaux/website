import type { FieldMetadata } from "@conform-to/react"

import { FieldNumeric } from "#i/core/form-elements/field-numeric.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"

export function FieldsetDetails({
  usedCount,
  fields,
}: {
  usedCount?: number
  fields: {
    maxCount: FieldMetadata<number>
  }
}) {
  return (
    <Card>
      <Card.Header>
        <Card.Title>Détails</Card.Title>
      </Card.Header>

      <Card.Content>
        <Form.Fields>
          <FieldNumeric
            label="Nombre maximum de cloisons"
            field={fields.maxCount}
            helper={
              usedCount != null ? (
                <Form.HelperMessage>
                  Il y en a actuellement {usedCount} de réservée
                  {usedCount > 1 ? "s" : null}
                </Form.HelperMessage>
              ) : null
            }
            leftAdornment={
              <Input.Adornment>
                <Icon href="icon-fence-light" />
              </Input.Adornment>
            }
          />
        </Form.Fields>
      </Card.Content>
    </Card>
  )
}
