import type { User } from "@animeaux/prisma"
import { UserGroup } from "@animeaux/prisma"
import { matchPath } from "react-router"

import { Routes } from "#i/core/navigation.js"
import type { IconName } from "#i/generated/icon.js"
import { hasGroups } from "#i/users/groups.js"

export type NavigationItem = {
  to: string
  icon: IconName
  label: string
  authorizedGroups: UserGroup[]
}

const MAX_SHORTCUT_COUNT = 4

export function getNavigationItems(currentUser: Pick<User, "groups">) {
  return ALL_NAVIGATION_ITEMS.filter((item) =>
    hasGroups(currentUser, item.authorizedGroups),
  )
}

/**
 * On small screens, only the first items are directly accessible. The others
 * are listed in the menu page.
 */
export function getMobileNavigationItems(currentUser: Pick<User, "groups">) {
  const items = getNavigationItems(currentUser)

  return {
    shortcuts: items.slice(0, MAX_SHORTCUT_COUNT),
    others: items.slice(MAX_SHORTCUT_COUNT),
  }
}

/** Checks if `pathname` is `to` or one of its children. */
export function isPathActive(to: string, pathname: string) {
  return matchPath({ path: to, end: false }, pathname) != null
}

const ALL_NAVIGATION_ITEMS: NavigationItem[] = [
  {
    to: Routes.dashboard.toString(),
    icon: "icon-table-layout-solid",
    label: "Tableau de bord",
    authorizedGroups: [
      UserGroup.ADMIN,
      UserGroup.ANIMAL_MANAGER,
      UserGroup.SHOW_ORGANIZER,
    ],
  },
  {
    to: Routes.animals.toString(),
    icon: "icon-paw-solid",
    label: "Animaux",
    authorizedGroups: [
      UserGroup.ADMIN,
      UserGroup.ANIMAL_MANAGER,
      UserGroup.VETERINARIAN,
      UserGroup.VOLUNTEER,
    ],
  },
  {
    to: Routes.fosterFamilies.toString(),
    icon: "icon-house-solid",
    label: "Familles d’accueil",
    authorizedGroups: [UserGroup.ADMIN, UserGroup.ANIMAL_MANAGER],
  },
  {
    to: Routes.events.toString(),
    icon: "icon-calendar-days-solid",
    label: "Événements",
    authorizedGroups: [UserGroup.ADMIN],
  },
  {
    to: Routes.users.toString(),
    icon: "icon-user-solid",
    label: "Utilisateurs",
    authorizedGroups: [UserGroup.ADMIN],
  },
  {
    to: Routes.activity.toString(),
    icon: "icon-wave-pulse-solid",
    label: "Activité",
    authorizedGroups: [UserGroup.ADMIN],
  },
  {
    to: Routes.pressArticles.toString(),
    icon: "icon-newspaper-solid",
    label: "Articles de presse",
    authorizedGroups: [UserGroup.ADMIN],
  },
  {
    to: Routes.breeds.toString(),
    icon: "icon-dna-solid",
    label: "Races",
    authorizedGroups: [UserGroup.ADMIN],
  },
  {
    to: Routes.colors.toString(),
    icon: "icon-palette-solid",
    label: "Couleurs",
    authorizedGroups: [UserGroup.ADMIN],
  },
  {
    to: Routes.show.toString(),
    icon: "icon-show-solid",
    label: "Salon",
    authorizedGroups: [UserGroup.ADMIN, UserGroup.SHOW_ORGANIZER],
  },
]
