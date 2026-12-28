import { FosterFamilyAnswer } from "@animeaux/prisma"

import { Form } from "#i/core/form-elements/form.js"
import {
  CheckboxInput,
  CheckboxInputList,
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import {
  ANSWER_TRANSLATION,
  SORTED_ANSWERS,
} from "#i/foster-families/answer.js"

export function FormSectionTitle({ children }: { children?: React.ReactNode }) {
  return <h3 className="text-title-subsection">{children}</h3>
}

export function AnswerField({
  defaultValue = FosterFamilyAnswer.UNKNOWN,
  label,
  name,
  onChange,
}: {
  defaultValue?: FosterFamilyAnswer
  label: string
  name: string
  onChange?: (answer: FosterFamilyAnswer) => void
}) {
  return (
    <Form.Field>
      <Form.Label>
        {label} <RequiredStar />
      </Form.Label>

      <RadioInputList>
        {SORTED_ANSWERS.map((answer) => (
          <RadioInput
            key={answer}
            label={ANSWER_TRANSLATION[answer]}
            name={name}
            value={answer}
            defaultChecked={answer === defaultValue}
            onChange={() => onChange?.(answer)}
          />
        ))}
      </RadioInputList>
    </Form.Field>
  )
}

export function MultipleChoicesField<TValue extends string>({
  className,
  defaultValues = [],
  label,
  name,
  translation,
  values,
}: {
  className?: string
  defaultValues?: TValue[]
  label: string
  name: string
  translation: Record<TValue, string>
  values: TValue[]
}) {
  return (
    <Form.Field>
      <Form.Label>{label}</Form.Label>

      <CheckboxInputList className={className}>
        {values.map((value) => (
          <CheckboxInput
            key={value}
            label={translation[value]}
            name={name}
            value={value}
            defaultChecked={defaultValues.includes(value)}
          />
        ))}
      </CheckboxInputList>
    </Form.Field>
  )
}
