import { cn } from "@animeaux/core"
import { useSearchParams } from "@remix-run/react"
import type { ReactNode } from "react"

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

  const items: ReactNode[] = []
  for (let index = 0; index < pageCount; index++) {
    items.push(
      <PaginatorItem
        key={index}
        isActive={page === index}
        to={{
          search: PageSearchParams.set(new URLSearchParams(searchParams), {
            page: index,
          }).toString(),
        }}
      >
        {index + 1}
      </PaginatorItem>,
    )
  }

  if (pageCount - page >= 4) {
    items.splice(
      page + 2,
      pageCount - page - 3,
      <PaginatorItem key={pageCount - 2} isEllipsis>
        …
      </PaginatorItem>,
    )
  }

  if (page >= 3) {
    items.splice(
      1,
      page - 2,
      <PaginatorItem key={1} isEllipsis>
        …
      </PaginatorItem>,
    )
  }

  return <ul className={cn(className, "flex items-center gap-1")}>{items}</ul>
}

function PaginatorItem({
  to,
  isActive = false,
  isEllipsis = false,
  children,
}: {
  to?: BaseLinkProps["to"]
  isActive?: boolean
  isEllipsis?: boolean
  children: React.ReactNode
}) {
  return (
    <li className="flex flex-none">
      <BaseLink
        to={isActive ? undefined : to}
        className={cn(
          "flex min-h-10 min-w-10 items-center justify-center text-caption-emphasis transition-colors ease-in-out",
          { "rounded-2 px-3": !isEllipsis },
          {
            "bg-charte-jaune text-charte-marine": isActive,
            "text-texte-secondaire": !isActive,
            "hover:bg-doux-gris": !isActive && to != null,
          },
        )}
      >
        {children}
      </BaseLink>
    </li>
  )
}
