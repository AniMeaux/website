/**
 * Split the imported comments into one comment per message.
 *
 * Messages are expected to start with "<initials> <day>/<month>/<year> :".
 * The text before the first message stays in a note without author nor date.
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

const HEADER = /^\s*([a-z]{2})\s+(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\s*:/i

/**
 * Anything looking like a message without having the exact format. Splitting its
 * comment could give the text of someone to someone else.
 */
const SUSPICIOUS_LINES = [
  // Starts with a date: "12/03", "12.03.24", "le 12-03".
  /^\W*(le\s+)?\d{1,2}[/.-]\d{1,2}\b/i,
  // Starts with initials, then a date: "AB: 12/03", "AB le 12/03", "A.B 12/03".
  /^\W*[a-z]\.?\s?[a-z]\.?[a-z]?\b\W*(le\s+)?\d{1,2}[/.-]\d{1,2}\b/i,
  // Starts with uppercase initials, then a colon: "AB : ".
  /^\W*[A-Z]{2}\s*:/,
]

type Author = { authorId: string; authorName: string }
type Message = Author & { date: Date; header: string; text: string }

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
      select: { id: true, legacyComments: true, name: true },
    }),
    prisma.fosterFamily.findMany({
      where,
      orderBy: { displayName: "asc" },
      select: { displayName: true, id: true, legacyComments: true },
    }),
  ])

  const resources = [
    ...animals.map(({ id, legacyComments, name }) => ({
      id,
      name,
      original: legacyComments ?? "",
      type: "Animal",
      where: { animalId: id },
    })),
    ...fosterFamilies.map(({ displayName, id, legacyComments }) => ({
      id,
      name: displayName,
      original: legacyComments ?? "",
      type: "FA",
      where: { fosterFamilyId: id },
    })),
  ]
    .filter(({ original }) => original.trim() !== "")
    .map((resource) => ({
      ...resource,
      result: skippedIds.has(resource.id)
        ? ({ status: "TO_CHECK", reason: "Ignoré à la demande" } as const)
        : split(resource.original, authors),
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

  return new Map(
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
        initials.toUpperCase(),
        { authorId: user.id, authorName: user.displayName },
      ]
    }),
  )
}

/** Ignores the case and accents. */
function normalizeName(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
}

function split(original: string, authors: Map<string, Author>): Result {
  const contextLines: string[] = []
  const messages: (Omit<Message, "text"> & { lines: string[] })[] = []

  for (const line of original.split(/\r\n|\r|\n/)) {
    const match = HEADER.exec(line)

    if (match == null) {
      if (SUSPICIOUS_LINES.some((regExp) => regExp.test(line))) {
        return toCheck("Format inhabituel", line)
      }

      ;(messages.at(-1)?.lines ?? contextLines).push(line)
      continue
    }

    const [header, initials = "", day, month, year = ""] = match

    const author = authors.get(initials.toUpperCase())
    if (author == null) {
      return toCheck("Initiales inconnues", line)
    }

    const date = DateTime.fromObject(
      {
        day: Number(day),
        month: Number(month),
        year: year.length === 2 ? 2000 + Number(year) : Number(year),
      },
      { zone: TIME_ZONE },
    )

    if (!date.isValid || date.year < MIN_YEAR || date > DateTime.now()) {
      return toCheck("Date impossible", line)
    }

    messages.push({
      ...author,
      date: date.toJSDate(),
      header,
      lines: [line.slice(header.length)],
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
          ...result.messages.map(({ authorName, date, text }) =>
            row(
              "Découpé",
              authorName,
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
          where: { ...where, authorId: null, text: original },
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
            // Nobody edited it, so keep `updatedAt`.
            data: { text: result.context, updatedAt: note.updatedAt },
          })
        }

        const now = Date.now()

        await prisma.comment.createMany({
          data: result.messages.map(({ authorId, date, text }, index) => {
            // Keep the order of the messages of the same day.
            const createdAt = new Date(now + index)
            return {
              ...where,
              authorId,
              createdAt,
              date,
              text,
              updatedAt: createdAt,
            }
          }),
        })

        updatedCount++
      }
    },
    { timeout: 5 * 60 * 1000 },
  )

  console.log(`🎉 Split the comments of ${updatedCount} resource(s)`)
  console.log(`- ${ignoredCount} ignored, already split or edited`)
}
