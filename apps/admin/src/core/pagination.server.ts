import { redirect } from "@remix-run/node"
import { createPath } from "@remix-run/react"

import { PageSearchParams } from "#i/core/search-params.js"

/**
 * The requested page may no longer exist, for example after deleting the only
 * item of the last page.
 */
export function assertPageExists(request: Request, pageCount: number) {
  const url = new URL(request.url)
  const { page } = PageSearchParams.parse(url.searchParams)
  const lastPage = Math.max(0, pageCount - 1)

  if (page > lastPage) {
    PageSearchParams.set(url.searchParams, { page: lastPage })

    throw redirect(
      createPath({
        pathname: url.pathname,
        search: url.searchParams.toString(),
      }),
    )
  }
}
