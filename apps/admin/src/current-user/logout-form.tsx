import { useFetcher, useLocation } from "@remix-run/react"
import { createPath } from "history"

import { Routes } from "#i/core/navigation.js"
import { NextSearchParams } from "#i/core/search-params.js"

export function LogoutForm({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  const fetcher = useFetcher()
  const location = useLocation()

  return (
    <fetcher.Form
      method="POST"
      action={createPath({
        pathname: Routes.logout.toString(),
        search: NextSearchParams.format({ next: createPath(location) }),
      })}
      className={className}
    >
      {children}
    </fetcher.Form>
  )
}
