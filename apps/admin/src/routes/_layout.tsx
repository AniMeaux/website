import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"
import { Link, Outlet, useLoaderData, useLocation } from "@remix-run/react"
import { useEffect, useState } from "react"
import { promiseHash } from "remix-utils/promise"

import { BaseLink } from "#i/core/base-link.js"
import { db } from "#i/core/db.server.js"
import {
  getMobileNavigationItems,
  getNavigationItems,
  isPathActive,
} from "#i/core/layout/navigation-items.js"
import { SideBar } from "#i/core/layout/side-bar.js"
import { TabBar } from "#i/core/layout/tab-bar.js"
import { useCurrentUserForMonitoring } from "#i/core/monitoring.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { DropdownSheet } from "#i/core/popovers/dropdown-sheet.js"
import { LogoutForm } from "#i/current-user/logout-form.js"
import { getCurrentUserPreferences } from "#i/current-user/preferences.server.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"
import logo from "#i/images/animeaux-logo.svg"
import { GlobalSearch } from "#i/routes/resources.global-search/input.js"
import { usePreferencesFetcher } from "#i/routes/resources.preferences/fetcher.js"
import { UserAvatar } from "#i/users/avatar.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const { currentUser, preferences } = await promiseHash({
    preferences: getCurrentUserPreferences(request),
    currentUser: db.currentUser.get(request, {
      select: {
        id: true,
        displayName: true,
        email: true,
        groups: true,
      },
    }),
  })

  return json({ currentUser, preferences })
}

export default function Route() {
  const { currentUser } = useLoaderData<typeof loader>()

  useCurrentUserForMonitoring(currentUser)

  return (
    <div className="grid grid-cols-1 items-start md:grid-cols-auto-fr">
      <CurrentUserSideBar />

      <div className="flex flex-col" style={{ "--header-height": "60px" }}>
        <header className="grid w-full grid-cols-fr-auto items-center justify-between gap-2 bg-charte-creme pt-safe-3 px-safe-3 md:sticky md:top-0 md:z-20 md:grid-cols-[minmax(200px,460px)_auto] md:gap-5 md:pt-safe-4 md:pr-safe-6 md:pl-6">
          <GlobalSearch currentUser={currentUser} />
          <CurrentUserMenu />
        </header>

        <div className="flex flex-col">
          <Outlet />
        </div>

        <CurrentUserTabBar />
      </div>
    </div>
  )
}

function CurrentUserTabBar() {
  const { currentUser } = useLoaderData<typeof loader>()
  const { pathname } = useLocation()
  const { shortcuts, others } = getMobileNavigationItems(currentUser)

  // There is nowhere else to go, and the header gives access to the profile.
  if (shortcuts.length < 2) {
    return <div aria-hidden className="flex pb-safe-0 md:hidden" />
  }

  return (
    <TabBar>
      {shortcuts.map((item) => (
        <TabBar.Item
          key={item.to}
          icon={item.icon}
          label={item.label}
          to={item.to}
        />
      ))}

      <TabBar.Item
        icon="icon-ellipsis-solid"
        label="Plus"
        to={Routes.menu.toString()}
        isActive={[Routes.me.toString(), ...others.map((item) => item.to)].some(
          (to) => isPathActive(to, pathname),
        )}
      />
    </TabBar>
  )
}

function CurrentUserSideBar() {
  useEffect(() => {
    // Clean up old local storage usage.
    localStorage.removeItem("isSideBarCollapsed")
  }, [])

  const { currentUser, preferences } = useLoaderData<typeof loader>()
  const preferencesFetcher = usePreferencesFetcher()

  // Optimistic UI.
  const isOpened = !(
    preferencesFetcher.formData?.isSideBarCollapsed ??
    preferences.isSideBarCollapsed
  )

  const navigationItems = getNavigationItems(currentUser)

  return (
    <SideBar
      isOpened={isOpened}
      onIsOpenedChange={() =>
        preferencesFetcher.submit({
          isSideBarCollapsed: !preferences.isSideBarCollapsed,
        })
      }
    >
      <SideBar.RootItem
        logo={logo}
        to={Routes.home.toString()}
        name={getPageTitle()}
      />

      <SideBar.Content>
        {navigationItems.map((item) => (
          <SideBar.Item asChild key={item.label}>
            <BaseLink isNavLink to={item.to}>
              <SideBar.ItemIcon href={item.icon} />
              <SideBar.ItemContent>{item.label}</SideBar.ItemContent>
            </BaseLink>
          </SideBar.Item>
        ))}
      </SideBar.Content>
    </SideBar>
  )
}

function CurrentUserMenu() {
  const { currentUser } = useLoaderData<typeof loader>()
  const [isOpened, setIsOpened] = useState(false)

  return (
    <DropdownSheet open={isOpened} onOpenChange={setIsOpened}>
      <DropdownSheet.Trigger className="flex items-center gap-2 rounded-2 focus-ring-spaced focus-visible:focus-ring">
        <span className="hidden text-body-emphasis md:inline-flex">
          {currentUser.displayName}
        </span>

        <UserAvatar size="base" user={currentUser} />
      </DropdownSheet.Trigger>

      <DropdownSheet.Portal>
        <DropdownSheet.Content
          side="bottom"
          sideOffset={Spacing.unitPx * 2}
          collisionPadding={Spacing.unitPx * 2}
        >
          <div className="grid grid-cols-auto-fr items-center gap-2">
            <UserAvatar size="md" user={currentUser} />
            <div className="flex flex-col">
              <span>{currentUser.displayName}</span>
              <span className="text-caption-default text-texte-secondaire">
                {currentUser.email}
              </span>
            </div>
          </div>

          <hr className="border-t border-bordure-ligne" />

          <Link
            to={Routes.me.toString()}
            onClick={() => setIsOpened(false)}
            className="grid cursor-pointer grid-cols-auto-fr items-center rounded-2 pr-3 text-left text-texte-secondaire transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme"
          >
            <span className="flex size-10 items-center justify-center icon-5">
              <Icon href="icon-user-solid" />
            </span>

            <span className="text-body-emphasis">Mon profil</span>
          </Link>

          <hr className="border-t border-bordure-ligne" />

          <LogoutForm className="grid">
            <button
              onClick={() => setIsOpened(false)}
              className="grid cursor-pointer grid-cols-auto-fr items-center rounded-2 pr-3 text-left text-texte-secondaire transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme"
            >
              <span className="flex size-10 items-center justify-center icon-5">
                <Icon href="icon-right-from-bracket-solid" />
              </span>

              <span className="text-body-emphasis">Se déconnecter</span>
            </button>
          </LogoutForm>
        </DropdownSheet.Content>
      </DropdownSheet.Portal>
    </DropdownSheet>
  )
}
