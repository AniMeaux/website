import { FosterFamilyAnswer } from "@animeaux/prisma"
import { useId } from "react"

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
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export function FormSectionTitle({ children }: { children?: React.ReactNode }) {
  return <h3 className="text-title-subsection">{children}</h3>
}

/**
 * On a single line when there is enough space, as there are a lot of them.
 */
export function InlineChoicesField({
  children,
  icon,
  label,
}: {
  children?: React.ReactNode
  icon: IconName
  label: string
}) {
  const id = useId()

  return (
    <Form.Field
      role="group"
      aria-labelledby={id}
      className="md:grid md:grid-cols-2 md:items-center md:gap-3"
    >
      <Form.Label id={id} className="flex items-center gap-2">
        <Icon href={icon} className="flex-none icon-5 text-texte-secondaire" />

        <span>
          {label} <RequiredStar />
        </span>
      </Form.Label>

      <RadioInputList className="flex-nowrap *:min-w-0">
        {children}
      </RadioInputList>
    </Form.Field>
  )
}

export function AnswerField({
  defaultValue = FosterFamilyAnswer.UNKNOWN,
  icon,
  label,
  name,
  onChange,
}: {
  defaultValue?: FosterFamilyAnswer
  icon: IconName
  label: string
  name: string
  onChange?: (answer: FosterFamilyAnswer) => void
}) {
  return (
    <InlineChoicesField icon={icon} label={label}>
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
    </InlineChoicesField>
  )
}

export function MultipleChoicesField<TValue extends string>({
  className,
  defaultValues = [],
  getIcon,
  label,
  name,
  translation,
  values,
}: {
  className?: string
  defaultValues?: TValue[]
  getIcon: (value: TValue) => IconName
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
            icon={<Icon href={getIcon(value)} />}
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
