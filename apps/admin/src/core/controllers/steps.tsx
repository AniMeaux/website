import { cn, joinReactNodes } from "@animeaux/core"
import { cloneElement } from "react"

import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import { Icon } from "#i/generated/icon.js"

export function Steps({
  activeIndex,
  children,
}: {
  activeIndex: number
  children: React.ReactElement<StepProps>[]
}) {
  const steps = children.map((child, index) =>
    cloneElement(child, {
      key: `step-${index}`,
      stepIndex: index + 1,
      isActive: index <= activeIndex,
    }),
  )

  return (
    <nav className="flex items-center gap-2">
      {joinReactNodes(
        steps,
        <Icon href="icon-angle-right-solid" className="text-bordure-choix" />,
      )}
    </nav>
  )
}

type StepProps = {
  children?: React.ReactNode
  isActive?: boolean
  stepIndex?: number
  to: NonNullable<BaseLinkProps["to"]>
}

Steps.Step = function Step({
  children,
  isActive = false,
  stepIndex = 0,
  to,
}: {
  children?: React.ReactNode
  isActive?: boolean
  stepIndex?: number
  to: NonNullable<BaseLinkProps["to"]>
}) {
  return (
    <BaseLink
      to={to}
      replace
      className="group/step relative flex gap-1 rounded-2 text-caption-emphasis focus-ring-spaced before:absolute before:-inset-x-1 before:-inset-y-2.5 focus-visible:focus-ring"
    >
      <span
        className={cn(
          "flex size-5 items-center justify-center rounded-2 border",
          isActive
            ? "border-charte-marine bg-charte-marine text-fond-blanc"
            : "border-bordure-champ text-texte-secondaire group-hover/step:text-charte-marine",
        )}
      >
        {stepIndex}
      </span>

      <span
        className={
          isActive
            ? "text-charte-marine"
            : "text-texte-secondaire group-hover/step:text-charte-marine"
        }
      >
        {children}
      </span>
    </BaseLink>
  )
}
