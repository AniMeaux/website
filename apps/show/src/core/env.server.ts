import { zu } from "@animeaux/zod-utils"
import { DateTime } from "luxon"

export function checkEnv() {
  const result = processEnvSchema.safeParse(process.env)

  if (!result.success) {
    console.error(
      "Invalid environment variables:",
      formatErrors(result.error.flatten()),
    )

    throw new Error("Invalid envirmonment variables")
  }
}

function formatErrors(
  errors: zu.inferFlattenedErrors<typeof processEnvSchema>,
) {
  const payload: Record<string, string[]> = {
    ...errors.fieldErrors,
  }

  if (errors.formErrors.length > 0) {
    payload.formErrors = errors.formErrors
  }

  return JSON.stringify(payload, null, 2)
}

/**
 * This is used in both `entry.server.ts` and `root.tsx` to ensure that
 * the client environment variables are set and globally available before the
 * app is started.
 *
 * NOTE: Do *not* add any environment variables in here that you do not wish to
 * be included in the client.
 *
 * @returns All public ENV variables for client side
 */
export function getClientEnv() {
  return {
    ANIMEAUX_URL: process.env.ANIMEAUX_URL,
    APPLICATION_VALIDATION_START_DATE:
      process.env.APPLICATION_VALIDATION_START_DATE,
    CARPOOL_FACEBOOK_GROUP_URL: process.env.CARPOOL_FACEBOOK_GROUP_URL,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    FACEBOOK_URL: process.env.FACEBOOK_URL,
    FEATURE_FLAG_EXHIBITOR_APPLICATION_ONLINE:
      process.env.FEATURE_FLAG_EXHIBITOR_APPLICATION_ONLINE,
    FEATURE_FLAG_SHOW_EXHIBITORS: process.env.FEATURE_FLAG_SHOW_EXHIBITORS,
    FEATURE_FLAG_SHOW_ON_STAND_ANIMATIONS:
      process.env.FEATURE_FLAG_SHOW_ON_STAND_ANIMATIONS,
    FEATURE_FLAG_SHOW_PROVIDERS: process.env.FEATURE_FLAG_SHOW_PROVIDERS,
    FEATURE_FLAG_SHOW_PROGRAM: process.env.FEATURE_FLAG_SHOW_PROGRAM,
    FEATURE_FLAG_SHOW_SPONSORS: process.env.FEATURE_FLAG_SHOW_SPONSORS,
    FEATURE_FLAG_SITE_ONLINE: process.env.FEATURE_FLAG_SITE_ONLINE,
    GOOGLE_TAG_MANAGER_ID: process.env.GOOGLE_TAG_MANAGER_ID,
    INSTAGRAM_URL: process.env.INSTAGRAM_URL,
    PRESS_RELEASE_URL: process.env.PRESS_RELEASE_URL,
    PRICE_ADDITIONAL_BRACELET: process.env.PRICE_ADDITIONAL_BRACELET,
    PRICE_BREAKFAST_PER_PERSON_PER_DAY:
      process.env.PRICE_BREAKFAST_PER_PERSON_PER_DAY,
    PRICE_CORNER_STAND: process.env.PRICE_CORNER_STAND,
    PRICE_DIVIDER: process.env.PRICE_DIVIDER,
    PRICE_ELECTRICAL_CONNECTION: process.env.PRICE_ELECTRICAL_CONNECTION,
    PRICE_TABLE_CLOTHS: process.env.PRICE_TABLE_CLOTHS,
    PUBLIC_HOST: process.env.PUBLIC_HOST,
    RUNTIME_ENV: process.env.RUNTIME_ENV,
    SENTRY_DSN: process.env.SENTRY_DSN,
    SENTRY_TRACES_SAMPLE_RATE: process.env.SENTRY_TRACES_SAMPLE_RATE,
    SPONSORSHIP_URL: process.env.SPONSORSHIP_URL,
    STAND_SIZE_PRICES_URL: process.env.STAND_SIZE_PRICES_URL,
    TICKETING_URL: process.env.TICKETING_URL,
  }
}

type CLIENT_ENV = ReturnType<typeof getClientEnv>

declare global {
  var CLIENT_ENV: CLIENT_ENV

  interface Window {
    CLIENT_ENV: CLIENT_ENV
  }

  namespace NodeJS {
    interface ProcessEnv extends zu.infer<typeof processEnvSchema> {}
  }
}

const processEnvSchema = zu
  .object({
    ANIMEAUX_URL: zu.string(),
    APPLICATION_TOKEN_ADMIN: zu.string(),
    APPLICATION_VALIDATION_START_DATE: zu.coerce
      .date()
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not Date.
      .transform((date) => DateTime.fromJSDate(date).toISODate()),
    CARPOOL_FACEBOOK_GROUP_URL: zu.string(),
    CLOUDINARY_API_KEY: zu.string(),
    CLOUDINARY_API_SECRET: zu.string(),
    CLOUDINARY_CLOUD_NAME: zu.string(),
    DATABASE_URL: zu.string(),
    FACEBOOK_URL: zu.string(),
    FEATURE_FLAG_EXHIBITOR_APPLICATION_ONLINE: zu
      .enum(["true", "false"])
      .optional(),
    FEATURE_FLAG_SHOW_EXHIBITORS: zu.enum(["true", "false"]).optional(),
    FEATURE_FLAG_SHOW_ON_STAND_ANIMATIONS: zu
      .enum(["true", "false"])
      .optional(),
    FEATURE_FLAG_SHOW_PROVIDERS: zu.enum(["true", "false"]).optional(),
    FEATURE_FLAG_SHOW_PROGRAM: zu.enum(["true", "false"]).optional(),
    FEATURE_FLAG_SHOW_SPONSORS: zu.enum(["true", "false"]).optional(),
    FEATURE_FLAG_SITE_ONLINE: zu.enum(["true", "false"]).optional(),
    GOOGLE_API_CLIENT_EMAIL: zu.string().optional(),
    GOOGLE_API_PRIVATE_KEY: zu.string().optional(),
    GOOGLE_DRIVE_APPLICATION_FOLDER_ID: zu.string(),
    GOOGLE_DRIVE_SHARED_FOLDER_ID: zu.string(),
    GOOGLE_TAG_MANAGER_ID: zu.string().optional(),
    INSTAGRAM_URL: zu.string(),
    NODE_ENV: zu.enum(["development", "production", "test"]),
    PRESS_RELEASE_URL: zu.string().optional(),
    PRICE_ADDITIONAL_BRACELET: zu.coerce
      .number()
      .min(0)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value)),
    PRICE_BREAKFAST_PER_PERSON_PER_DAY: zu.coerce
      .number()
      .min(0)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value)),
    PRICE_CORNER_STAND: zu.coerce
      .number()
      .min(0)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value)),
    PRICE_DIVIDER: zu.coerce
      .number()
      .min(0)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value)),
    PRICE_ELECTRICAL_CONNECTION: zu.coerce
      .number()
      .min(0)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value)),
    PRICE_TABLE_CLOTHS: zu.coerce
      .number()
      .min(0)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value)),
    PUBLIC_HOST: zu.string(),
    RESEND_API_KEY: zu.string().optional(),
    RESEND_USE_REAL_EMAIL: zu.enum(["false", "true"]).optional(),
    RUNTIME_ENV: zu.enum(["local", "production", "staging"]),
    SENTRY_DSN: zu.string().optional(),
    SENTRY_TRACES_SAMPLE_RATE: zu.coerce
      .number()
      .min(0)
      .max(1)
      // Because we access the raw value and not the parsed one, we need to be
      // sure the type remains string and not number.
      .transform((value) => String(value))
      .optional(),
    SPONSORSHIP_URL: zu.string().optional(),
    STAND_SIZE_PRICES_URL: zu.string(),
    TICKETING_URL: zu.string(),
  })
  .refine(
    (env) => env.GOOGLE_API_CLIENT_EMAIL != null || env.RUNTIME_ENV == "local",
    (env) => ({
      path: ["GOOGLE_API_CLIENT_EMAIL"],
      message: `Required when \`RUNTIME_ENV=${env.RUNTIME_ENV}\``,
    }),
  )
  .refine(
    (env) => env.GOOGLE_API_PRIVATE_KEY != null || env.RUNTIME_ENV === "local",
    (env) => ({
      path: ["GOOGLE_API_PRIVATE_KEY"],
      message: `Required when \`RUNTIME_ENV=${env.RUNTIME_ENV}\``,
    }),
  )
