import { cn } from "@animeaux/core"
import { forwardRef } from "react"
import type { Merge } from "type-fest"

import { CLOUDINARY_IMAGE_SIZE_LIMIT_MB } from "#i/core/cloudinary.js"
import { generateId } from "#i/core/id.js"
import { Breakpoint } from "#i/generated/theme.js"

export const IMAGE_SIZE_LIMIT_MB = CLOUDINARY_IMAGE_SIZE_LIMIT_MB
export const IMAGE_SIZE_LIMIT_B =
  IMAGE_SIZE_LIMIT_MB *
  // 1024 * 1024 B
  1048576

export function isImageOverSize(image: ImageFileOrId) {
  return isImageFile(image) && image.file.size > IMAGE_SIZE_LIMIT_B
}

// Ordered by decreasing size.
const IMAGE_SIZES = ["2048", "1536", "1024", "512", "256", "128"] as const
export type ImageSize = (typeof IMAGE_SIZES)[number]

// So small that it looks blurry once stretched.
const PLACEHOLDER_SIZE = "32"

// Larger to smaller.
const BREAKPOINT_NAMES = [...Breakpoint.names, "default"] as const

type AspectRatio = "none" | "1:1" | "4:3"

const ASPECT_RATIO_CLASS_NAME: Record<AspectRatio, string> = {
  "1:1": cn("aspect-square"),
  "4:3": cn("aspect-4/3"),
  none: cn(""),
}

type ImageBackground = "none" | "gray"

const IMAGE_BACKGROUND_CLASS_NAME: Record<ImageBackground, string> = {
  gray: cn("bg-charte-creme"),
  none: cn(""),
}

type ObjectFit = "cover" | "contain"

const OBJECT_FIT_CLASS_NAME: Record<ObjectFit, string> = {
  contain: cn("object-contain"),
  cover: cn("object-cover"),
}

export type DynamicImageProps = React.ComponentPropsWithoutRef<
  typeof BaseImage
> & {
  fallbackSize: ImageSize
  /** Displays a tiny and blurry version while the image is loading. */
  hasPlaceholder?: boolean
  imageId: string
  sizeMapping: Partial<Record<Breakpoint, string>> & {
    // `default` is mandatory.
    default: string
  }
}

export function DynamicImage({
  imageId,
  sizeMapping,
  aspectRatio = "4:3",
  fallbackSize,
  hasPlaceholder = false,
  style,
  ...rest
}: DynamicImageProps) {
  const srcSet = IMAGE_SIZES.map((size) => {
    const url = createCloudinaryUrl(CLIENT_ENV.CLOUDINARY_CLOUD_NAME, imageId, {
      size,
      aspectRatio,
    })

    return `${url} ${size}w`
  }).join(",")

  const sizes = BREAKPOINT_NAMES.reduce<string[]>((sizes, breakpoint) => {
    const width = sizeMapping[breakpoint]

    if (width != null) {
      sizes.push(
        breakpoint === "default"
          ? width
          : `(min-width: ${Breakpoint.value[breakpoint]}px) ${width}`,
      )
    }

    return sizes
  }, []).join(",")

  return (
    <BaseImage
      {...rest}
      aspectRatio={aspectRatio}
      src={createCloudinaryUrl(CLIENT_ENV.CLOUDINARY_CLOUD_NAME, imageId, {
        size: fallbackSize,
        aspectRatio,
      })}
      srcSet={srcSet}
      sizes={sizes}
      style={
        hasPlaceholder
          ? {
              ...style,
              backgroundImage: `url("${createCloudinaryUrl(
                CLIENT_ENV.CLOUDINARY_CLOUD_NAME,
                imageId,
                { size: PLACEHOLDER_SIZE, aspectRatio },
              )}")`,
              backgroundSize: "cover",
            }
          : style
      }
    />
  )
}

export function createCloudinaryUrl(
  cloudName: string,
  imageId: string,
  {
    aspectRatio,
    format = "auto",
    size,
  }: {
    aspectRatio: AspectRatio
    format?: "auto" | "jpg"
    size?: ImageSize | typeof PLACEHOLDER_SIZE
  },
) {
  const transformations = [
    // https://cloudinary.com/documentation/image_optimization#automatic_quality_selection_q_auto
    "q_auto",
    // When using devtools to emulate different browsers, Cloudinary may return a
    // format that is unsupported by the main browser, so images may not display
    // as expected. For example, if using Chrome dev tools to emulate an iPhone
    // Safari browser, a JPEG-2000 may be returned, which Chrome does not support.
    // See: https://cloudinary.com/documentation/image_optimization#tips_and_considerations_for_using_f_auto
    // https://cloudinary.com/documentation/image_transformations#f_auto
    format === "auto" ? "f_auto" : "f_jpg",
  ]

  if (size != null) {
    transformations.push(`w_${size}`)
  }

  if (aspectRatio !== "none") {
    transformations.push(
      // https://cloudinary.com/documentation/transformation_reference#ar_aspect_ratio
      `ar_${aspectRatio}`,
      // https://cloudinary.com/documentation/transformation_reference#c_pad
      "c_pad",
      // https://cloudinary.com/documentation/transformation_reference#b_auto
      "b_auto",
    )
  }

  const transformationsStr = transformations.join(",")

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformationsStr}/${imageId}`
}

export type ImageFile = {
  dataUrl: string
  file: File
  id: string
}

export type ImageFileOrId = string | ImageFile

export function isImageFile(image: ImageFileOrId): image is ImageFile {
  return typeof image !== "string"
}

export function getImageId(image: ImageFileOrId) {
  return isImageFile(image) ? image.id : image
}

export function DataUrlOrDynamicImage({
  fallbackSize,
  image,
  sizeMapping: sizes,
  ...rest
}: Omit<React.ComponentPropsWithoutRef<typeof DataUrlImage>, "imageFile"> &
  Omit<DynamicImageProps, "imageId"> & {
    image: ImageFileOrId
  }) {
  if (isImageFile(image)) {
    return <DataUrlImage {...rest} imageFile={image} />
  }

  return (
    <DynamicImage
      {...rest}
      imageId={image}
      fallbackSize={fallbackSize}
      sizeMapping={sizes}
    />
  )
}

function DataUrlImage({
  imageFile,
  ...rest
}: React.ComponentPropsWithoutRef<typeof BaseImage> & {
  imageFile: ImageFile
}) {
  return <BaseImage {...rest} src={imageFile.dataUrl} />
}

export async function readFiles(fileList: FileList): Promise<ImageFile[]> {
  const files: Promise<ImageFile>[] = []
  for (const file of fileList) {
    files.push(readFile(file))
  }

  return await Promise.all(files)
}

export async function readFile(file: File): Promise<ImageFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (loadEvent) => {
      const dataUrl = loadEvent.target!.result as string
      const id = generateId()
      return resolve({ dataUrl, file, id })
    }

    reader.onerror = (error) => reject(error)
    reader.readAsDataURL(file)
  })
}

export const BaseImage = forwardRef<
  React.ComponentRef<"img">,
  Merge<
    React.ComponentPropsWithoutRef<"img">,
    {
      aspectRatio?: AspectRatio
      background?: ImageBackground
      objectFit?: ObjectFit

      // Make it required.
      alt: string
    }
  >
>(function BaseImage(
  {
    aspectRatio = "4:3",
    objectFit = "contain",
    background = "gray",
    alt,
    loading = "lazy",
    className,
    ...rest
  },
  ref,
) {
  return (
    <img
      {...rest}
      ref={ref}
      alt={alt}
      loading={loading}
      className={cn(
        ASPECT_RATIO_CLASS_NAME[aspectRatio],
        IMAGE_BACKGROUND_CLASS_NAME[background],
        OBJECT_FIT_CLASS_NAME[objectFit],
        className,
      )}
    />
  )
})
