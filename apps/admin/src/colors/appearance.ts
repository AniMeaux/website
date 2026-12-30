import { orderEnumBy } from "@animeaux/core"
import type { Color } from "@animeaux/prisma"
import { ColorPattern, ColorShade } from "@animeaux/prisma"

export type ColorAppearance = Pick<Color, "mainShade" | "markShade" | "pattern">

export const COLOR_PATTERN_TRANSLATION: Record<ColorPattern, string> = {
  [ColorPattern.BICOLOR]: "Deux couleurs",
  [ColorPattern.BRINDLE]: "Bringé",
  [ColorPattern.CHARCOAL]: "Charbonné",
  [ColorPattern.COLORPOINT]: "Typé siamois",
  [ColorPattern.MERLE]: "Merle",
  [ColorPattern.SOLID]: "Uni",
  [ColorPattern.TABBY]: "Tigré",
  [ColorPattern.TABBY_TRICOLOR]: "Tigré tricolore",
  [ColorPattern.TABBY_WITH_WHITE]: "Tigré avec du blanc",
  [ColorPattern.TORTOISESHELL]: "Écaille",
  [ColorPattern.TRICOLOR]: "Tricolore",
  [ColorPattern.WITH_WHITE]: "Avec du blanc",
}

export const SORTED_COLOR_PATTERNS = orderEnumBy(
  Object.values(ColorPattern),
  (pattern) => COLOR_PATTERN_TRANSLATION[pattern],
)

/** Illustrates each pattern with a common color, to help choosing it. */
export const COLOR_PATTERN_EXAMPLE: Record<
  ColorPattern,
  Omit<ColorAppearance, "pattern">
> = {
  [ColorPattern.BICOLOR]: {
    mainShade: ColorShade.FAWN,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.BRINDLE]: {
    mainShade: ColorShade.FAWN,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.CHARCOAL]: {
    mainShade: ColorShade.FAWN,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.COLORPOINT]: {
    mainShade: ColorShade.CREAM,
    markShade: ColorShade.CHOCOLATE,
  },
  [ColorPattern.MERLE]: {
    mainShade: ColorShade.BLUE,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.SOLID]: {
    mainShade: ColorShade.BROWN,
    markShade: null,
  },
  [ColorPattern.TABBY]: {
    mainShade: ColorShade.BROWN,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.TABBY_TRICOLOR]: {
    mainShade: ColorShade.RED,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.TABBY_WITH_WHITE]: {
    mainShade: ColorShade.BROWN,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.TORTOISESHELL]: {
    mainShade: ColorShade.BLACK,
    markShade: ColorShade.RED,
  },
  [ColorPattern.TRICOLOR]: {
    mainShade: ColorShade.RED,
    markShade: ColorShade.BLACK,
  },
  [ColorPattern.WITH_WHITE]: {
    mainShade: ColorShade.BROWN,
    markShade: ColorShade.WHITE,
  },
}

export const COLOR_SHADE_TRANSLATION: Record<ColorShade, string> = {
  [ColorShade.BEIGE]: "Beige",
  [ColorShade.BLACK]: "Noir",
  [ColorShade.BLUE]: "Bleu",
  [ColorShade.BROWN]: "Marron",
  [ColorShade.CHOCOLATE]: "Chocolat",
  [ColorShade.CREAM]: "Crème",
  [ColorShade.FAWN]: "Fauve",
  [ColorShade.GREY]: "Gris",
  [ColorShade.RED]: "Roux",
  [ColorShade.SAND]: "Sable",
  [ColorShade.TAN]: "Feu",
  [ColorShade.WHITE]: "Blanc",
}

export const SORTED_COLOR_SHADES = orderEnumBy(
  Object.values(ColorShade),
  (shade) => COLOR_SHADE_TRANSLATION[shade],
)

/** Whether the shade of the marks has to be chosen for the pattern. */
export function canChooseMarkShade(pattern: ColorPattern) {
  return pattern !== ColorPattern.SOLID && pattern !== ColorPattern.WITH_WHITE
}

/** Returns the shade of the marks, ignoring the choice when it's implied. */
export function getMarkShade(
  pattern: ColorPattern,
  markShade: null | undefined | ColorShade,
) {
  if (pattern === ColorPattern.SOLID) {
    return null
  }

  if (pattern === ColorPattern.WITH_WHITE) {
    return ColorShade.WHITE
  }

  return markShade ?? null
}
