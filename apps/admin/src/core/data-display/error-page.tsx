import {
  isRouteErrorResponse,
  useLocation,
  useRouteError,
} from "@remix-run/react"
import { captureRemixErrorBoundaryError } from "@sentry/remix"
import { useEffect } from "react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { isAnimalPage, Routes } from "#i/core/navigation.js"

export function ErrorPage() {
  const error = useRouteError()
  const location = useLocation()
  console.error("ErrorBoundary error", error)

  useEffect(() => {
    captureRemixErrorBoundaryError(error)
  }, [error])

  const status = isRouteErrorResponse(error)
    ? asStatusCode(error.status)
    : DEFAULT_STATUS_CODE

  const meta = STATUS_CODE_ERROR_META_DATA[status]

  return (
    <SimpleEmpty
      // The animal may be deceased, and we can't know it here.
      isPollenHidden={isAnimalPage(location.pathname)}
      title={meta.title}
      message={meta.message}
      action={<meta.action />}
    />
  )
}

export function getErrorTitle(status: number): string {
  return STATUS_CODE_ERROR_META_DATA[asStatusCode(status)].title
}

type ErrorMetaData = {
  title: string
  message: string
  action: React.ElementType
}

function GoHomeAction() {
  return (
    <Action asChild>
      <BaseLink to={Routes.home.toString()}>Page d’accueil</BaseLink>
    </Action>
  )
}

function RefreshAction() {
  const location = useLocation()

  return (
    <Action asChild>
      <BaseLink to={location} reloadDocument>
        Rafraîchir
      </BaseLink>
    </Action>
  )
}

const STATUS_CODE = [403, 404, 500] as const
type StatusCode = (typeof STATUS_CODE)[number]
const DEFAULT_STATUS_CODE = 500 satisfies StatusCode

function isStatusCode(status: number): status is StatusCode {
  return STATUS_CODE.includes(status as StatusCode)
}

function asStatusCode(status: number) {
  return isStatusCode(status) ? status : DEFAULT_STATUS_CODE
}

const STATUS_CODE_ERROR_META_DATA: Record<StatusCode, ErrorMetaData> = {
  403: {
    title: "Interdit",
    message: "Vous n’êtes pas autorisé à accéder à cette page.",
    action: GoHomeAction,
  },
  404: {
    title: "Page introuvable",
    message: "Nous n’avons pas trouvé la page que vous cherchez.",
    action: GoHomeAction,
  },
  500: {
    title: "Oups",
    message: "Une erreur est survenue.",
    action: RefreshAction,
  },
}
