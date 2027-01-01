/**
 * Split the imported comments into one comment per message.
 *
 * Messages start with the initials of their author and a date, in any order:
 * "AB 01/02/25 :", "AB - 01/02/25 :", "AB 01/02/2025", "01.02.25 - AB -".
 * The first name of an author is supported too, "Alice 01/02/25 :", when a single
 * user has it.
 *
 * Without a year, "AB 01/02 :", it's found only if a single one is possible since
 * the animal or the foster family exists.
 *
 * Messages of Pollen, "Pollen 01/02/25 (mail) :", are kept whole in a note with a
 * date but without author, as Pollen isn't a user.
 *
 * The text before the first message stays in a note without author nor date.
 *
 * When there is a doubt about who wrote a line, everything is left as is.
 *
 * By default nothing is changed, only a report is created. It can be done before
 * the `Comment` table exists, as it reads the previous columns:
 *
 *   pnpm split-comments ./dumps/authors.json
 *
 * Once the report is validated, use `--apply`. Use `--skip` with the IDs of the
 * animals and foster families to leave as is:
 *
 *   pnpm split-comments ./dumps/authors.json --apply --skip id1,id2
 *
 * The authors file maps initials to the display name or email of users. It must
 * not be committed: { "AB": "Alice" }
 */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import type { Prisma } from "@animeaux/prisma/server"
import { PrismaClient } from "@animeaux/prisma/server"
import { dsvFormat } from "d3-dsv"
import { DateTime } from "luxon"
import invariant from "tiny-invariant"

const TIME_ZONE = "Europe/Paris"
const MIN_YEAR = 2010
const NOTE_LABEL = "Ancienne note"

const DATE = String.raw`(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?(?![/.-]?\d)`

/** "AB 01/02/25 :", "AB - 01/02/25 :", "AB le 01/02/25", "Alice 01/02 :". */
const AUTHOR_FIRST_HEADER = new RegExp(
  String.raw`^\s*(\p{L}{2,})(?:\s*[-–:]\s*|\s+)(?:le\s+)?${DATE}(\s*[-–:])?`,
  "iu",
)

/** "01.02.25 - AB -", "01/02/25 AB :". */
const DATE_FIRST_HEADER = new RegExp(
  String.raw`^\s*${DATE}\s*[-–:]?\s*([A-Z]{2})(\s*[-–:])`,
)

/** "Pollen 01/02/25 (mail) :". */
const POLLEN_HEADER = new RegExp(
  String.raw`^\s*pollen\s+${DATE}\s*(?:\([^)]*\))?\s*:`,
  "i",
)

/** The date isn't the one of the message: "AB 01/02/25 au 03/02/25". */
const DATE_CONTINUATION = /^\s*(?:[+&,]|(?:au|et|ou|puis)\b)/i

/**
 * Anything that could be a new message, without being sure. Keeping it in the
 * previous one could give the text of someone to someone else.
 */
const SUSPICIOUS_LINES = [
  // Starts with a date: "12/03", "12.03.24", "le 12-03".
  /^\W*(le\s+)?\d{1,2}[/.-]\d{1,2}\b/i,
  // Starts with initials, then a date: "AB: 12/03", "AB le 12/03", "A.B 12/03".
  /^\W*[a-z]\.?\s?[a-z]\.?[a-z]?\b\W*(le\s+)?\d{1,2}[/.-]\d{1,2}\b/i,
  // Starts with uppercase initials, then a number: "AB le 12 mars".
  /^\W*[A-Z]{2}\s+(le\s+)?\d/,
  // Starts with uppercase initials, then a colon: "AB : ".
  /^\W*[A-Z]{2}\s*:/,
  /^\W*pollen\b/i,
]

type Author = { authorId: string; authorName: string }
type Message = {
  /** Unset for Pollen. */
  author: null | Author
  date: Date
  header: string
  isYearDeduced: boolean
  text: string
}

type Result =
  | { status: "SPLIT"; context: string; messages: Message[] }
  | { status: "TO_CHECK"; reason: string }
  | { status: "UNCHANGED" }

const { positionals, values: options } = parseArgs({
  allowPositionals: true,
  options: {
    apply: { type: "boolean", default: false },
    skip: { type: "string", default: "" },
  },
})

const [authorsPath] = positionals
invariant(authorsPath, "The path of the authors file should be defined")

const skippedIds = new Set(options.skip.split(",").filter(Boolean))
const prisma = new PrismaClient()

try {
  const authors = await getAuthors(authorsPath)

  const where = { legacyComments: { not: null } }
  const [animals, fosterFamilies] = await Promise.all([
    prisma.animal.findMany({
      where,
      orderBy: { name: "asc" },
      select: {
        createdAt: true,
        id: true,
        legacyComments: true,
        name: true,
        pickUpDate: true,
      },
    }),
    prisma.fosterFamily.findMany({
      where,
      orderBy: { displayName: "asc" },
      select: {
        createdAt: true,
        displayName: true,
        id: true,
        legacyComments: true,
      },
    }),
  ])

  const resources = [
    ...animals.map(({ createdAt, id, legacyComments, name, pickUpDate }) => ({
      id,
      name,
      original: legacyComments ?? "",
      startDate: pickUpDate < createdAt ? pickUpDate : createdAt,
      type: "Animal",
      where: { animalId: id },
    })),
    ...fosterFamilies.map(({ createdAt, displayName, id, legacyComments }) => ({
      id,
      name: displayName,
      original: legacyComments ?? "",
      startDate: createdAt,
      type: "FA",
      where: { fosterFamilyId: id },
    })),
  ]
    .filter(({ original }) => original.trim() !== "")
    .map((resource) => ({
      ...resource,
      result: skippedIds.has(resource.id)
        ? ({ status: "TO_CHECK", reason: "Ignoré à la demande" } as const)
        : split(resource.original, authors, resource.startDate),
    }))

  await writeReport(resources)

  for (const status of ["SPLIT", "UNCHANGED", "TO_CHECK"] as const) {
    const count = resources.filter((r) => r.result.status === status).length
    console.log(`- ${status}: ${count}`)
  }

  if (options.apply) {
    await apply(resources)
  } else {
    console.log("👀 Nothing has been changed, use --apply once validated")
  }
} finally {
  await prisma.$disconnect()
}

async function getAuthors(path: string) {
  const names = JSON.parse(await readFile(path, "utf-8")) as Record<
    string,
    string
  >

  const users = await prisma.user.findMany({
    select: { displayName: true, email: true, id: true },
  })

  const authors = new Map(
    Object.entries(names).map(([initials, name]): [string, Author] => {
      const matches = users.filter((user) =>
        [user.displayName, user.email].some(
          (value) => normalizeName(value) === normalizeName(name),
        ),
      )

      const [user] = matches
      invariant(
        user != null && matches.length === 1,
        `${initials}: ${matches.length} users match "${name}", use an email. Users: ${users.map((user) => user.displayName).join(", ")}`,
      )

      return [
        normalizeName(initials),
        { authorId: user.id, authorName: user.displayName },
      ]
    }),
  )

  for (const author of [...authors.values()]) {
    const firstName = getFirstName(author.authorName)
    const hasSingleUser =
      users.filter((user) => getFirstName(user.displayName) === firstName)
        .length === 1

    if (hasSingleUser) {
      authors.set(firstName, author)
    }
  }

  return authors
}

function getFirstName(displayName: string) {
  return normalizeName(displayName).split(/\s+/)[0] ?? ""
}

/** Ignores the case and accents. */
function normalizeName(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
}

function split(
  original: string,
  authors: Map<string, Author>,
  startDate: Date,
): Result {
  const contextLines: string[] = []
  const messages: (Omit<Message, "text"> & { lines: string[] })[] = []

  for (const line of original.split(/\r\n|\r|\n/)) {
    const header = parseHeader(line, authors)

    if (header == null) {
      // Lines before the first message aren't given to anyone.
      const isSuspicious =
        startsWithAuthor(line, authors) ||
        (messages.length > 0 &&
          SUSPICIOUS_LINES.some((regExp) => regExp.test(line)))

      if (isSuspicious) {
        return toCheck("Format inhabituel", line)
      }

      ;(messages.at(-1)?.lines ?? contextLines).push(line)
      continue
    }

    if (header.author === undefined) {
      return toCheck("Initiales inconnues", line)
    }

    const dates = getPossibleDates(header, startDate)
    const [date] = dates
    if (date == null || dates.length > 1) {
      return toCheck(
        header.year == null ? "Année incertaine" : "Date impossible",
        line,
      )
    }

    messages.push({
      author: header.author,
      date,
      header: header.text,
      isYearDeduced: header.year == null,
      lines: [line.slice(header.text.length)],
    })
  }

  if (messages.length === 0) {
    return { status: "UNCHANGED" }
  }

  const result = {
    status: "SPLIT" as const,
    context: contextLines.join("\n").trim(),
    messages: messages.map(({ lines, ...message }) => ({
      ...message,
      text: lines.join("\n").trim(),
    })),
  }

  const emptyMessage = result.messages.find(({ text }) => text === "")
  if (emptyMessage != null) {
    return toCheck("Message vide", emptyMessage.header)
  }

  // Nothing can be lost, except spaces around messages.
  invariant(
    withoutSpaces(original) ===
      withoutSpaces(
        [
          result.context,
          ...result.messages.map(({ header, text }) => header + text),
        ].join(""),
      ),
    "The split text is different from the original one",
  )

  return result
}

type Header = {
  /** `undefined` when the initials are unknown. */
  author: undefined | null | Author
  day: string
  month: string
  /** Removed from the text of the message. */
  text: string
  year: undefined | string
}

function parseHeader(
  line: string,
  authors: Map<string, Author>,
): null | Header {
  const pollenMatch = POLLEN_HEADER.exec(line)
  if (pollenMatch != null) {
    const [, day = "", month = "", year] = pollenMatch
    // Keep the header in the text, it's the only mention of Pollen.
    return { author: null, day, month, text: "", year }
  }

  const authorMatch = AUTHOR_FIRST_HEADER.exec(line)
  if (authorMatch != null) {
    const [text, name = "", day = "", month = "", year, separator] = authorMatch
    const author = authors.get(normalizeName(name))
    const hasColon = separator?.trim() === ":"
    const isInitials = name.length === 2

    if (author == null) {
      // Could be any word.
      return isInitials &&
        hasColon &&
        year != null &&
        name === name.toUpperCase()
        ? { author, day, month, text, year }
        : null
    }

    const isHeader =
      hasColon ||
      (year != null &&
        // "Alice 01/02/25 text" could be about Alice.
        (isInitials || separator != null) &&
        !DATE_CONTINUATION.test(line.slice(text.length)))

    return isHeader ? { author, day, month, text, year } : null
  }

  const dateMatch = DATE_FIRST_HEADER.exec(line)
  if (dateMatch != null) {
    const [text, day = "", month = "", year, initials = ""] = dateMatch
    const author = authors.get(normalizeName(initials))
    return author == null ? null : { author, day, month, text, year }
  }

  return null
}

/** Without a year, several dates can be possible. */
function getPossibleDates(
  { day, month, year }: Pick<Header, "day" | "month" | "year">,
  startDate: Date,
) {
  const now = DateTime.now().setZone(TIME_ZONE)
  const start = DateTime.fromJSDate(startDate, { zone: TIME_ZONE })
  const minYear = year == null ? Math.max(start.year, MIN_YEAR) : MIN_YEAR

  const years =
    year == null
      ? Array.from(
          { length: now.year - minYear + 1 },
          (_, index) => minYear + index,
        )
      : [year.length === 2 ? 2000 + Number(year) : Number(year)]

  return years
    .map((year) =>
      DateTime.fromObject(
        { day: Number(day), month: Number(month), year },
        { zone: TIME_ZONE },
      ),
    )
    .filter(
      (date) =>
        date.isValid &&
        date.year >= minYear &&
        date <= now &&
        (year != null || date >= start.startOf("day")),
    )
    .map((date) => date.toJSDate())
}

/** "AB : text", "AB text", "Alice 12/03", "Alice : text". */
function startsWithAuthor(line: string, authors: Map<string, Author>) {
  const [, initials = "", rest = ""] = /^\W*([a-z]{2})\b(.*)$/i.exec(line) ?? []
  if (
    authors.has(normalizeName(initials)) &&
    // In lowercase, it could be any word of two letters.
    (initials === initials.toUpperCase() || /^\W*\d/.test(rest))
  ) {
    return true
  }

  const [, word = "", end = ""] = /^\W*(\p{L}{3,})(.*)$/u.exec(line) ?? []

  return (
    [...authors.values()].some(
      ({ authorName }) => getFirstName(authorName) === normalizeName(word),
    ) && /^(\s*:|.{0,15}\b\d{1,2}[/.-]\d{1,2}\b)/.test(end)
  )
}

function toCheck(reason: string, line: string): Result {
  return { status: "TO_CHECK", reason: `${reason} : « ${line.trim()} »` }
}

function withoutSpaces(text: string) {
  return text.replace(/\s/g, "")
}

type Resource = {
  id: string
  name: string
  original: string
  result: Result
  type: string
  where: Pick<Prisma.CommentUncheckedCreateInput, "animalId" | "fosterFamilyId">
}

async function writeReport(resources: Resource[]) {
  const rows = resources.flatMap(({ id, name, original, result, type }) => {
    const row = (
      status: string,
      author: string,
      date: string,
      text: string,
    ) => ({
      Type: type,
      Fiche: name,
      Résultat: status,
      Auteur: author,
      Date: date,
      Texte: text,
      Identifiant: id,
    })

    switch (result.status) {
      case "SPLIT": {
        return [
          ...(result.context === ""
            ? []
            : [row("Découpé", NOTE_LABEL, "", result.context)]),
          ...result.messages.map(({ author, date, isYearDeduced, text }) =>
            row(
              isYearDeduced ? "Découpé, année déduite" : "Découpé",
              author?.authorName ?? NOTE_LABEL,
              DateTime.fromJSDate(date, { zone: TIME_ZONE }).toFormat(
                "dd/MM/yyyy",
              ),
              text,
            ),
          ),
        ]
      }

      case "TO_CHECK": {
        return [
          row(
            `À vérifier, laissé tel quel. ${result.reason}`,
            NOTE_LABEL,
            "",
            original,
          ),
        ]
      }

      case "UNCHANGED": {
        return [row("Inchangé", NOTE_LABEL, "", original)]
      }

      default: {
        return result satisfies never
      }
    }
  })

  const folder = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../dumps/",
    DateTime.now().toFormat("yyyy-MM-dd'T'HH-mm-ss"),
  )
  const path = join(folder, "comments.csv")

  await mkdir(folder, { recursive: true })
  // Spreadsheets need the BOM to read accents.
  await writeFile(path, `\uFEFF${dsvFormat(";").format(rows)}`)

  console.log(`📄 Report: ${relative(process.cwd(), path)}`)
}

async function apply(resources: Resource[]) {
  let updatedCount = 0
  let ignoredCount = 0

  // All or nothing.
  await prisma.$transaction(
    async (prisma) => {
      for (const { original, result, where } of resources) {
        if (result.status !== "SPLIT") {
          continue
        }

        // Only notes nobody changed since the import, so the original text is
        // always available in the previous column. It also allows this script to
        // be used several times.
        const notes = await prisma.comment.findMany({
          where: {
            ...where,
            authorId: null,
            effectiveDate: null,
            text: original,
          },
        })

        const [note] = notes
        if (note == null) {
          ignoredCount++
          continue
        }

        invariant(notes.length === 1, "A text should only be imported once")

        if (result.context === "") {
          await prisma.comment.delete({ where: { id: note.id } })
        } else {
          await prisma.comment.update({
            where: { id: note.id },
            // Nobody edited it, so don't set `textUpdatedAt`.
            data: { text: result.context },
          })
        }

        const now = Date.now()

        await prisma.comment.createMany({
          data: result.messages.map(({ author, date, text }, index) => ({
            ...where,
            authorId: author?.authorId,
            // Keep the order of the messages of the same day.
            createdAt: new Date(now + index),
            effectiveDate: date,
            text,
          })),
        })

        updatedCount++
      }
    },
    { timeout: 5 * 60 * 1000 },
  )

  console.log(`🎉 Split the comments of ${updatedCount} resource(s)`)
  console.log(`- ${ignoredCount} ignored, already split or edited`)
}
