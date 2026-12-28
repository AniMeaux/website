import { cn } from "@animeaux/core"
import { useSearchParams } from "@remix-run/react"
import { Fragment } from "react"

import { Action } from "#i/core/actions.js"
import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import { PageSearchParams } from "#i/core/search-params.js"

export function Paginator({
  pageCount,
  className,
}: {
  pageCount: number
  className?: string
}) {
  const [searchParams] = useSearchParams()
  const { page } = PageSearchParams.parse(searchParams)

  const lastPage = pageCount - 1
  const visiblePages = getVisiblePages({ page, lastPage })

  function getTo(page: number): BaseLinkProps["to"] {
    return {
      search: PageSearchParams.set(new URLSearchParams(searchParams), {
        page,
      }).toString(),
    }
  }

  return (
    <ul className={cn(className, "flex flex-wrap items-center gap-1")}>
      {visiblePages.map((visiblePage, index) => (
        <Fragment key={visiblePage}>
          {index > 0 && visiblePage - visiblePages[index - 1]! > 1 ? (
            <li aria-hidden className="text-caption-emphasis">
              …
            </li>
          ) : null}

          <li className="flex flex-none">
            <BaseLink
              to={visiblePage === page ? undefined : getTo(visiblePage)}
              aria-label={`Page ${visiblePage + 1}`}
              aria-current={visiblePage === page ? "page" : undefined}
              className={cn(
                "flex min-h-10 min-w-10 items-center justify-center rounded-full px-1 text-body-emphasis transition-colors ease-in-out focus-ring-spaced focus-visible:focus-ring",
                visiblePage === page
                  ? "bg-charte-marine text-fond-blanc"
                  : "hover:bg-charte-creme",
              )}
            >
              {visiblePage + 1}
            </BaseLink>
          </li>
        </Fragment>
      ))}

      {!visiblePages.includes(lastPage) ? (
        <li className="flex flex-none">
          <Action asChild variant="soft">
            <BaseLink to={getTo(lastPage)}>Dernière page</BaseLink>
          </Action>
        </li>
      ) : null}
    </ul>
  )
}

/** The first page, then the pages around the current one. */
function getVisiblePages({
  page,
  lastPage,
}: {
  page: number
  lastPage: number
}) {
  // The page comes from the URL, it can be out of range.
  const start = Math.max(0, Math.min(page, lastPage) - 1)
  const end = Math.min(lastPage, Math.max(page + 1, 3))
  const pages = Array.from(
    { length: Math.max(0, end - start + 1) },
    (_, index) => start + index,
  )

  return start > 0 ? [0, ...pages] : pages
}
