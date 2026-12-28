import type { FieldMetadata } from "@conform-to/react"

import { Markdown, SENTENCE_COMPONENTS } from "#i/core/data-display/markdown.js"
import { FieldTextarea } from "#i/core/form-elements/field-textarea.js"
import { Form } from "#i/core/form-elements/form.js"
import { Card } from "#i/core/layout/card.js"

import { useForm } from "./form.js"

export function FieldsetOnStandAnimation() {
  const { fields } = useForm()

  const fieldOnStandAnimations = fields.onStandAnimations as FieldMetadata<
    undefined | string
  >

  return (
    <Card>
      <Card.Header>
        <Card.Title>Animations sur stand</Card.Title>
      </Card.Header>

      <Card.Content>
        <Form.Fields>
          <Form.Row>
            <FieldTextarea
              label="Description"
              field={fieldOnStandAnimations}
              rows={5}
              placeholder="Personnalisation d’accessoires. [Inscrivez-vous !](https://lien.fr)"
            />

            {fieldOnStandAnimations.value != null ? (
              <Form.Field>
                <Form.Label>Aperçu</Form.Label>

                <p className="rounded-3 bg-charte-creme p-3">
                  <Markdown components={SENTENCE_COMPONENTS}>
                    {fieldOnStandAnimations.value}
                  </Markdown>
                </p>
              </Form.Field>
            ) : null}
          </Form.Row>
        </Form.Fields>
      </Card.Content>
    </Card>
  )
}
