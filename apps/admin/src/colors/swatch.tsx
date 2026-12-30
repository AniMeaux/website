import { cn } from "@animeaux/core"
import { ColorPattern, ColorShade } from "@animeaux/prisma"
import { useId } from "react"

import type { ColorAppearance } from "#i/colors/appearance.js"
import { Icon } from "#i/generated/icon.js"
import swatches from "#i/images/color-swatches.webp"

/**
 * Small illustrated square of a color.
 *
 * Colors without a dedicated illustration are drawn from their pattern and
 * shades. Colors that are not described yet use the palette icon.
 */
export function ColorSwatch({
  color,
  size = "sm",
}: {
  color: ColorAppearance
  size?: ColorSwatchSize
}) {
  const { pattern, mainShade, markShade } = color

  if (pattern == null || mainShade == null) {
    return <Icon href="icon-palette-solid" />
  }

  const index = ILLUSTRATIONS.indexOf(
    getIllustrationKey(pattern, mainShade, markShade),
  )

  return (
    <span
      // It only decorates the name it's displayed with.
      aria-hidden
      className={cn(
        "block flex-none overflow-hidden border border-bordure-choix",
        SIZE_CLASS_NAME[size],
      )}
    >
      {index === -1 ? (
        <DrawnSwatch
          pattern={pattern}
          mainShade={mainShade}
          markShade={markShade ?? mainShade}
        />
      ) : (
        <span
          className="block size-full"
          style={{
            backgroundImage: `url("${swatches}")`,
            backgroundSize: `${COLUMN_COUNT * 100}% ${ROW_COUNT * 100}%`,
            backgroundPosition: [
              `${((index % COLUMN_COUNT) / (COLUMN_COUNT - 1)) * 100}%`,
              `${(Math.floor(index / COLUMN_COUNT) / (ROW_COUNT - 1)) * 100}%`,
            ].join(" "),
          }}
        />
      )}
    </span>
  )
}

type ColorSwatchSize = "md" | "sm"

const SIZE_CLASS_NAME: Record<ColorSwatchSize, string> = {
  md: cn("size-10 rounded-2"),
  sm: cn("size-6 rounded-1"),
}

function getIllustrationKey(
  pattern: ColorPattern,
  mainShade: ColorShade,
  markShade: null | ColorShade = null,
) {
  return [pattern, mainShade, markShade].join("-")
}

const COLUMN_COUNT = 6

/** In the same order as in the image, from left to right, top to bottom. */
const ILLUSTRATIONS = [
  getIllustrationKey(ColorPattern.SOLID, ColorShade.BEIGE),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.WHITE),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.BLUE),
  getIllustrationKey(ColorPattern.MERLE, ColorShade.BLUE, ColorShade.BLACK),
  getIllustrationKey(ColorPattern.BRINDLE, ColorShade.FAWN, ColorShade.BLACK),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.CHOCOLATE),

  getIllustrationKey(ColorPattern.SOLID, ColorShade.CREAM),
  getIllustrationKey(
    ColorPattern.TORTOISESHELL,
    ColorShade.BLACK,
    ColorShade.RED,
  ),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.FAWN),
  getIllustrationKey(ColorPattern.BICOLOR, ColorShade.FAWN, ColorShade.BLACK),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.GREY),
  getIllustrationKey(
    ColorPattern.WITH_WHITE,
    ColorShade.GREY,
    ColorShade.WHITE,
  ),

  getIllustrationKey(ColorPattern.SOLID, ColorShade.BROWN),
  getIllustrationKey(
    ColorPattern.WITH_WHITE,
    ColorShade.BROWN,
    ColorShade.WHITE,
  ),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.BLACK),
  getIllustrationKey(
    ColorPattern.WITH_WHITE,
    ColorShade.BLACK,
    ColorShade.WHITE,
  ),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.RED),
  getIllustrationKey(ColorPattern.WITH_WHITE, ColorShade.RED, ColorShade.WHITE),

  getIllustrationKey(ColorPattern.TABBY, ColorShade.BROWN, ColorShade.BLACK),
  getIllustrationKey(
    ColorPattern.TABBY_WITH_WHITE,
    ColorShade.BROWN,
    ColorShade.BLACK,
  ),
  getIllustrationKey(ColorPattern.TABBY, ColorShade.GREY, ColorShade.BLACK),
  getIllustrationKey(ColorPattern.TABBY, ColorShade.RED, ColorShade.BROWN),
  getIllustrationKey(ColorPattern.TRICOLOR, ColorShade.RED, ColorShade.BLACK),
  getIllustrationKey(
    ColorPattern.COLORPOINT,
    ColorShade.CREAM,
    ColorShade.CHOCOLATE,
  ),

  getIllustrationKey(
    ColorPattern.WITH_WHITE,
    ColorShade.CREAM,
    ColorShade.WHITE,
  ),
  getIllustrationKey(
    ColorPattern.TORTOISESHELL,
    ColorShade.BLUE,
    ColorShade.CREAM,
  ),
  getIllustrationKey(
    ColorPattern.TABBY_WITH_WHITE,
    ColorShade.GREY,
    ColorShade.BLACK,
  ),
  getIllustrationKey(
    ColorPattern.TABBY_WITH_WHITE,
    ColorShade.RED,
    ColorShade.BROWN,
  ),
  getIllustrationKey(ColorPattern.TRICOLOR, ColorShade.CREAM, ColorShade.BLUE),
  getIllustrationKey(
    ColorPattern.WITH_WHITE,
    ColorShade.BEIGE,
    ColorShade.WHITE,
  ),
  getIllustrationKey(ColorPattern.CHARCOAL, ColorShade.FAWN, ColorShade.BLACK),
  getIllustrationKey(ColorPattern.BICOLOR, ColorShade.BLACK, ColorShade.TAN),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.SAND),
  getIllustrationKey(ColorPattern.SOLID, ColorShade.TAN),
  getIllustrationKey(
    ColorPattern.TABBY_TRICOLOR,
    ColorShade.RED,
    ColorShade.BLACK,
  ),
]

const ROW_COUNT = Math.ceil(ILLUSTRATIONS.length / COLUMN_COUNT)

/** Average colors of the illustrations. */
const SHADE_COLOR: Record<ColorShade, string> = {
  [ColorShade.BEIGE]: "#c9a27a",
  [ColorShade.BLACK]: "#141414",
  [ColorShade.BLUE]: "#4b5361",
  [ColorShade.BROWN]: "#5b2f1a",
  [ColorShade.CHOCOLATE]: "#2c150d",
  [ColorShade.CREAM]: "#ecd6ae",
  [ColorShade.FAWN]: "#a87b56",
  [ColorShade.GREY]: "#7b7875",
  [ColorShade.RED]: "#c46a20",
  [ColorShade.SAND]: "#d9ab68",
  [ColorShade.TAN]: "#a85f24",
  [ColorShade.WHITE]: "#ebe8e4",
}

const STRIPES_PATH =
  "M-2 5Q6 1 12 4T26 3M-2 12Q6 8 12 11T26 10M-2 19Q6 15 12 18T26 17"

const WHITE_AREA_PATH = "M0 21Q8 21 11 16T24 7V24H0Z"

function DrawnSwatch({
  pattern,
  mainShade,
  markShade,
}: {
  pattern: ColorPattern
  mainShade: ColorShade
  markShade: ColorShade
}) {
  const gradientId = useId()
  const markColor = SHADE_COLOR[markShade]

  const marks: Record<ColorPattern, React.ReactNode> = {
    [ColorPattern.BICOLOR]: <path d="M12 0H24V10L11 12L14 24H0V12L11 12Z" />,
    [ColorPattern.BRINDLE]: (
      <path
        d="M-2 10L10 -2M-2 18L6 11M9 8L18 -2M2 24L14 11M17 9L26 1M11 24L26 9M20 25L26 18"
        fill="none"
        stroke={markColor}
        strokeWidth={2.5}
      />
    ),
    [ColorPattern.CHARCOAL]: (
      <>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor={markColor} />
          <stop offset="0.8" stopColor={markColor} stopOpacity={0} />
        </linearGradient>
        <path d="M0 0H24V24H0Z" fill={`url(#${gradientId})`} />
      </>
    ),
    [ColorPattern.COLORPOINT]: (
      <>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.4" stopColor={markColor} stopOpacity={0} />
          <stop offset="0.75" stopColor={markColor} />
        </linearGradient>
        <path d="M0 0H24V24H0Z" fill={`url(#${gradientId})`} />
      </>
    ),
    [ColorPattern.MERLE]: (
      <path d="M13 2L20 1L21 7L15 9ZM1 9L8 6L9 10L3 13ZM8 13L13 12L14 20L8 19ZM17 13L22 11L21 16L16 17ZM1 19L4 18L5 23L1 24Z" />
    ),
    [ColorPattern.SOLID]: null,
    [ColorPattern.TABBY]: (
      <path d={STRIPES_PATH} fill="none" stroke={markColor} strokeWidth={2.5} />
    ),
    [ColorPattern.TABBY_TRICOLOR]: (
      <>
        <path d="M16 0H24V24H10Z" fill={SHADE_COLOR[ColorShade.BROWN]} />
        <path
          d={STRIPES_PATH}
          fill="none"
          stroke={markColor}
          strokeWidth={2.5}
        />
        <path d="M0 0H12Q8 8 0 9Z" fill={SHADE_COLOR[ColorShade.WHITE]} />
      </>
    ),
    [ColorPattern.TABBY_WITH_WHITE]: (
      <>
        <path
          d={STRIPES_PATH}
          fill="none"
          stroke={markColor}
          strokeWidth={2.5}
        />
        <path d={WHITE_AREA_PATH} fill={SHADE_COLOR[ColorShade.WHITE]} />
      </>
    ),
    [ColorPattern.TORTOISESHELL]: (
      <path d="M0 0H7L4 6L0 7ZM17 1H24V8L12 14L11 10ZM0 15L6 14L10 21L8 24H0ZM17 19L23 18L24 24H16Z" />
    ),
    [ColorPattern.TRICOLOR]: (
      <>
        <path d={WHITE_AREA_PATH} fill={SHADE_COLOR[ColorShade.WHITE]} />
        <path d="M0 7L8 4L11 10L5 15L0 16ZM15 16L24 13V24H17Z" />
      </>
    ),
    [ColorPattern.WITH_WHITE]: <path d={WHITE_AREA_PATH} />,
  }

  return (
    <svg viewBox="0 0 24 24" fill={markColor} className="size-full">
      <path d="M0 0H24V24H0Z" fill={SHADE_COLOR[mainShade]} />
      {marks[pattern]}
    </svg>
  )
}
