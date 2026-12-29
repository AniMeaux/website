import { cn, toBooleanAttribute } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"

import type { ActionProps } from "#i/core/actions.js"
import { Action } from "#i/core/actions.js"
import { DenseHelper } from "#i/core/data-display/helper.js"
import {
  DataUrlOrDynamicImage,
  isImageOverSize,
} from "#i/core/data-display/image.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

const ImageInputNative = forwardRef<
  React.ComponentRef<"input">,
  Omit<React.ComponentPropsWithoutRef<"input">, "accept" | "className" | "type">
>(function ImageInputNative(props, ref) {
  return (
    <input
      {...props}
      ref={ref}
      type="file"
      accept="image/*"
      className="invisible hidden"
    />
  )
})

function ImageInputTrigger({
  className,
  hasError = false,
  icon,
  label,
  ...rest
}: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type"> & {
  hasError?: boolean
  icon: IconName
  label: React.ReactNode
}) {
  return (
    <button
      {...rest}
      type="button"
      data-invalid={toBooleanAttribute(hasError)}
      className={cn(
        className,
        "flex flex-col items-center justify-center gap-1 rounded-3 border border-dashed border-bordure-champ text-texte-lien transition-colors ease-in-out hover:border-charte-marine focus-visible:border-0 focus-visible:focus-ring data-invalid:border-texte-danger data-invalid:hover:border-texte-danger",
      )}
    >
      <Icon href={icon} className="icon-7.5" />
      <span className="text-body-emphasis">{label}</span>
    </button>
  )
}

const ImageInputPreview = forwardRef<
  React.ComponentRef<typeof Primitive.div>,
  React.ComponentPropsWithoutRef<typeof Primitive.div>
>(function ImageInputPreview({ className, ...rest }, ref) {
  return (
    <Primitive.div
      {...rest}
      ref={ref}
      className={cn(className, "relative aspect-4/3 overflow-hidden rounded-3")}
    />
  )
})

function ImageInputPreviewImage({
  className,
  image,
  ...rest
}: Omit<
  React.ComponentPropsWithoutRef<typeof DataUrlOrDynamicImage>,
  "loading"
>) {
  const isOverSize = isImageOverSize(image)

  return (
    <DataUrlOrDynamicImage
      {...rest}
      image={image}
      loading="eager"
      data-is-over-size={String(isOverSize)}
      className={cn(
        className,
        "peer w-full data-[is-over-size=true]:opacity-disabled",
      )}
    />
  )
}

function ImageInputPreviewOverSizeHelper({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <DenseHelper
      variant="error"
      className="absolute top-1 left-1 w-[calc(100%-8px)] peer-data-[is-over-size=false]:hidden"
    >
      {children}
    </DenseHelper>
  )
}

function ImageInputPreviewAction({
  className,
  isIconOnly = false,
  ...rest
}: Omit<ActionProps, "color" | "type" | "variant">) {
  return (
    <Action
      {...rest}
      type="button"
      isIconOnly={isIconOnly}
      variant={isIconOnly ? "floating" : "secondary"}
      className={cn(className, "absolute right-1 bottom-1")}
    />
  )
}

export const ImageInput = {
  Native: ImageInputNative,
  Trigger: ImageInputTrigger,
  Preview: ImageInputPreview,
  PreviewImage: ImageInputPreviewImage,
  PreviewOverSizeHelper: ImageInputPreviewOverSizeHelper,
  PreviewAction: ImageInputPreviewAction,
}
