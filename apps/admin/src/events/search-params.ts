import { SearchParamsIO } from "@animeaux/search-params-io"
import { zu } from "@animeaux/zod-utils"
import { DateTime } from "luxon"

const MONTH_FORMAT = "yyyy-MM"
const DAY_FORMAT = "yyyy-MM-dd"

/** Any day of the month displayed by the calendar. */
export const EventMonthSearchParams = SearchParamsIO.create({
  keys: { month: "month" },

  parseFunction: (searchParams, keys) => ({
    month: parseDate(SearchParamsIO.getValue(searchParams, keys.month), {
      format: MONTH_FORMAT,
    }),
  }),

  setFunction: (searchParams, data, keys) => {
    SearchParamsIO.setValue(
      searchParams,
      keys.month,
      data.month?.toFormat(MONTH_FORMAT),
    )
  },
})

/** Default values of a new event. */
export const NewEventSearchParams = SearchParamsIO.create({
  keys: { date: "date", duplicatedEventId: "duplicate" },

  parseFunction: (searchParams, keys) => ({
    date: parseDate(SearchParamsIO.getValue(searchParams, keys.date), {
      format: DAY_FORMAT,
    }),

    duplicatedEventId: DuplicatedEventIdSchema.parse(
      SearchParamsIO.getValue(searchParams, keys.duplicatedEventId),
    ),
  }),

  setFunction: (searchParams, data, keys) => {
    SearchParamsIO.setValue(
      searchParams,
      keys.date,
      data.date?.toFormat(DAY_FORMAT),
    )

    SearchParamsIO.setValue(
      searchParams,
      keys.duplicatedEventId,
      data.duplicatedEventId,
    )
  },
})

const DuplicatedEventIdSchema = zu.string().uuid().optional().catch(undefined)

function parseDate(
  value: undefined | null | FormDataEntryValue,
  { format }: { format: string },
) {
  if (typeof value !== "string") {
    return undefined
  }

  try {
    return DateTime.fromFormat(value, format)
  } catch {
    // Luxon is configured to throw on invalid dates.
    return undefined
  }
}
