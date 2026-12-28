import { useLocation, useNavigation } from "@remix-run/react"
import { useEffect, useState } from "react"

import { Pollen } from "#i/core/illustrations/pollen.js"
import { Spinner } from "#i/core/loaders/spinner.js"

/** Don't flash the loader when the next page is almost ready. */
const DELAY_MS = 400

export function NavigationLoader() {
  const isVisible = useIsSlowNavigation()
  const location = useLocation()
  const navigation = useNavigation()

  // The animal may be deceased, and we can't know it before the page is loaded.
  const isPollenHidden =
    isAnimalPage(location.pathname) ||
    isAnimalPage(navigation.location?.pathname)

  return (
    // Always render the status so screen readers announce its changes.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-18 z-30 flex justify-center print:hidden"
    >
      {isVisible ? (
        <div className="flex items-center gap-3 rounded-full bg-fond-blanc px-4 py-2 text-body-emphasis shadow-popover-sm">
          {isPollenHidden ? (
            <Spinner className="icon-5" />
          ) : (
            <Pollen isFlying className="h-11" />
          )}
          Chargement…
        </div>
      ) : null}
    </div>
  )
}

function useIsSlowNavigation() {
  const navigation = useNavigation()
  const isLoading = navigation.state === "loading"
  const [isSlow, setIsSlow] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      return undefined
    }

    const timeout = setTimeout(() => setIsSlow(true), DELAY_MS)

    return () => {
      clearTimeout(timeout)
      setIsSlow(false)
    }
  }, [isLoading])

  return isLoading && isSlow
}

function isAnimalPage(pathname = "") {
  return /^\/animals\/(?!new(\/|$))./.test(pathname)
}
