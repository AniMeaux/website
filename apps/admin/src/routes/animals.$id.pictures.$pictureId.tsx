import { cn } from "@animeaux/core"
import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData, useLocation } from "@remix-run/react"
import { useCallback, useEffect, useRef } from "react"

import { getAllAnimalPictures } from "#i/animals/pictures/all-pictures.js"
import { MainPictureChip } from "#i/animals/pictures/main-picture-chip.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { getErrorTitle } from "#i/core/data-display/error-page.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { db } from "#i/core/db.server.js"
import type { RouteHandle } from "#i/core/handles.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { useLocationState } from "#i/core/location-state.js"
import { useCurrentUserForMonitoring } from "#i/core/monitoring.js"
import { Routes, useNavigate } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import type { IconName } from "#i/generated/icon.js"
import { DownloadPictureLink } from "#i/routes/downloads.picture.$id/link.js"

export const handle: RouteHandle = {
  htmlBackgroundColor: cn("bg-fond-blanc"),
  isFullHeight: true,
}

const ParamsSchema = zu.object({
  id: zu.string().uuid(),
  pictureId: zu.string().uuid(),
})

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { displayName: true, email: true, groups: true, id: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
    UserGroup.VOLUNTEER,
  ])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const animal = await prisma.animal.findUnique({
    where: { id: paramsResult.data.id },
    select: {
      alias: true,
      avatar: true,
      id: true,
      name: true,
      pictures: true,
    },
  })

  assertIsDefined(animal)
  const allPictures = getAllAnimalPictures(animal)

  if (!allPictures.includes(paramsResult.data.pictureId)) {
    throw notFound()
  }

  return json({
    currentUser,
    animal,
    visiblePictureId: paramsResult.data.pictureId,
  })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const animal = data?.animal
  if (animal == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(`Photos de ${getAnimalDisplayName(animal)}`) }]
}

export default function Route() {
  const { currentUser, animal, visiblePictureId } =
    useLoaderData<typeof loader>()

  useCurrentUserForMonitoring(currentUser)

  const allPictures = getAllAnimalPictures(animal)
  const visiblePictureIndex = allPictures.indexOf(visiblePictureId)

  const previousPath = getPicturePath(allPictures[visiblePictureIndex - 1])
  const nextPath = getPicturePath(allPictures[visiblePictureIndex + 1])

  function getPicturePath(pictureId: undefined | string) {
    return pictureId == null
      ? null
      : Routes.animals.id(animal.id).pictures.pictureId(pictureId).toString()
  }

  const close = useClose(Routes.animals.id(animal.id).toString())

  useKeyboard({ previousPath, nextPath, close })
  const swipeProps = useSwipe({ previousPath, nextPath })

  const visibleThumbnailRef = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    visibleThumbnailRef.current?.scrollIntoView({
      block: "nearest",
      inline: "center",
    })
  }, [visiblePictureId])

  return (
    <main className="grid size-full grid-cols-1 grid-rows-[auto_minmax(0px,1fr)_auto]">
      <header className="flex min-h-12.5 items-center justify-between gap-2 pt-safe-1 px-safe-3 pb-1 md:min-h-15 md:pt-safe-2 md:px-safe-5 md:pb-2">
        <div className="flex items-center gap-2">
          <p aria-live="polite" className="text-body-emphasis">
            <span className="sr-only">Photo </span>
            {visiblePictureIndex + 1} / {allPictures.length}
          </p>

          {visiblePictureIndex === 0 ? <MainPictureChip /> : null}
        </div>

        <div className="flex items-center gap-2 md:gap-5">
          <DownloadPictureLink
            pictureId={visiblePictureId}
            fileName={`${getAnimalDisplayName(animal)} (${
              visiblePictureIndex + 1
            })`}
            asChild
          >
            <Action variant="text">
              <Action.Icon href="icon-download-solid" />
              Télécharger
            </Action>
          </DownloadPictureLink>

          <Action
            isIconOnly
            variant="soft"
            title="Fermer"
            aria-label="Fermer"
            onClick={close}
          >
            <Action.Icon href="icon-x-mark-solid" />
          </Action>
        </div>
      </header>

      <div
        {...swipeProps}
        className="relative flex flex-col items-center justify-center"
      >
        <DynamicImage
          // Don't keep displaying the previous picture while this one loads.
          key={visiblePictureId}
          imageId={visiblePictureId}
          alt={`Photo ${visiblePictureIndex + 1} de ${getAnimalDisplayName(
            animal,
          )}`}
          sizeMapping={{ default: "100vw" }}
          fallbackSize="2048"
          aspectRatio="none"
          background="none"
          className="max-h-full min-h-0 max-w-full min-w-0"
        />

        {allPictures.length > 1 ? (
          <>
            <SiblingPictureLink
              icon="icon-angle-left-solid"
              label="Photo précédente"
              to={previousPath}
              className="left-safe-3 md:left-safe-5"
            />

            <SiblingPictureLink
              icon="icon-angle-right-solid"
              label="Photo suivante"
              to={nextPath}
              className="right-safe-3 md:right-safe-5"
            />
          </>
        ) : null}
      </div>

      <footer className="flex justify-center pt-1 pb-safe-1 md:pt-2 md:pb-safe-2">
        <div className="scrollbars-none grid max-w-full auto-cols-[60px] grid-flow-col justify-start gap-2 overflow-x-auto px-safe-3 md:auto-cols-[80px] md:gap-5">
          {allPictures.map((pictureId, index) => (
            <BaseLink
              key={pictureId}
              ref={
                pictureId === visiblePictureId ? visibleThumbnailRef : undefined
              }
              to={Routes.animals
                .id(animal.id)
                .pictures.pictureId(pictureId)
                .toString()}
              replace
              className="flex aspect-4/3 rounded-2 transition-transform ease-in-out focus-ring-spaced focus-visible:focus-ring active:scale-95"
            >
              <DynamicImage
                imageId={pictureId}
                alt={`Photo ${index + 1} de ${getAnimalDisplayName(animal)}`}
                sizeMapping={{ md: "80px", default: "60px" }}
                fallbackSize="512"
                className={cn(
                  "w-full rounded-2 transition-opacity ease-in-out",
                  pictureId === visiblePictureId
                    ? "opacity-100"
                    : "opacity-disabled",
                )}
              />
            </BaseLink>
          ))}
        </div>
      </footer>
    </main>
  )
}

function SiblingPictureLink({
  icon,
  label,
  to,
  className,
}: {
  icon: IconName
  label: string
  to: null | string
  className?: string
}) {
  // There is nothing before the first picture nor after the last one.
  if (to == null) {
    return null
  }

  return (
    <div className={cn("absolute top-1/2 -translate-y-1/2", className)}>
      <Action
        asChild
        isIconOnly
        variant="floating"
        title={label}
        aria-label={label}
        className="shadow-popover-md"
      >
        <BaseLink to={to} replace>
          <Action.Icon href={icon} />
        </BaseLink>
      </Action>
    </div>
  )
}

type SiblingPaths = {
  previousPath: null | string
  nextPath: null | string
}

function useClose(animalPath: string) {
  const { fromApp } = useLocationState()
  const navigate = useNavigate()
  const { key: locationKey } = useLocation()
  const closedLocationKeyRef = useRef<null | string>(null)

  return useCallback(() => {
    // Going back twice would also leave the page of the animal.
    if (closedLocationKeyRef.current === locationKey) {
      return
    }

    closedLocationKeyRef.current = locationKey

    if (fromApp) {
      navigate(-1)
    } else {
      navigate(animalPath, { replace: true })
    }
  }, [animalPath, fromApp, locationKey, navigate])
}

function useKeyboard({
  previousPath,
  nextPath,
  close,
}: SiblingPaths & { close: () => void }) {
  const navigate = useNavigate()

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Preserve native shortcuts, like `Alt + ArrowLeft` to go back.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return
      }

      if (event.key === "Escape") {
        event.preventDefault()
        close()
        return
      }

      const path =
        event.key === "ArrowLeft"
          ? previousPath
          : event.key === "ArrowRight"
            ? nextPath
            : null

      if (path != null) {
        event.preventDefault()
        navigate(path, { replace: true })
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [close, navigate, nextPath, previousPath])
}

const MIN_SWIPE_DISTANCE_PX = 50

function useSwipe({
  previousPath,
  nextPath,
}: SiblingPaths): React.HTMLAttributes<HTMLElement> {
  const navigate = useNavigate()
  const startRef = useRef<null | { x: number; y: number }>(null)

  return {
    onTouchStart: (event) => {
      const touch = event.touches[0]

      // Ignore gestures with multiple fingers, like zooming.
      startRef.current =
        touch == null || event.touches.length > 1
          ? null
          : { x: touch.clientX, y: touch.clientY }
    },

    onTouchCancel: () => {
      startRef.current = null
    },

    onTouchEnd: (event) => {
      const start = startRef.current
      const touch = event.changedTouches[0]
      startRef.current = null

      if (start == null || touch == null) {
        return
      }

      const deltaX = touch.clientX - start.x
      const deltaY = touch.clientY - start.y

      if (
        Math.abs(deltaX) < MIN_SWIPE_DISTANCE_PX ||
        Math.abs(deltaX) < Math.abs(deltaY)
      ) {
        return
      }

      const path = deltaX > 0 ? previousPath : nextPath
      if (path != null) {
        navigate(path, { replace: true })
      }
    },
  }
}
