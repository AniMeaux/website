import { FormDataDelegate } from "@animeaux/form-data"
import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
  SerializeFrom,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"
import { promiseHash } from "remix-utils/promise"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { prisma } from "#i/core/prisma.server.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

const PRESS_ARTICLES_COUNT_PER_PAGE = 20

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const searchParams = new URL(request.url).searchParams
  const pageSearchParams = PageSearchParams.parse(searchParams)

  const { pressArticles, totalCount } = await promiseHash({
    totalCount: prisma.pressArticle.count(),

    pressArticles: prisma.pressArticle.findMany({
      skip: pageSearchParams.page * PRESS_ARTICLES_COUNT_PER_PAGE,
      take: PRESS_ARTICLES_COUNT_PER_PAGE,
      orderBy: { publicationDate: "desc" },
      select: {
        id: true,
        image: true,
        publicationDate: true,
        publisherName: true,
        title: true,
        url: true,
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / PRESS_ARTICLES_COUNT_PER_PAGE)

  return json({ pageCount, pressArticles })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Articles de presse") }]
}

const DeleteActionFormData = FormDataDelegate.create(
  zu.object({
    id: zu.string().uuid(),
  }),
)

export async function action({ request }: ActionFunctionArgs) {
  if (request.method.toUpperCase() !== "DELETE") {
    throw notFound()
  }

  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const formData = DeleteActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    throw badRequest()
  }

  try {
    await db.pressArticle.delete(formData.data.id)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    throw error
  }

  return new Response("OK")
}

export default function Route() {
  const { pageCount, pressArticles } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="grid grid-cols-fr-auto items-center gap-2">
        <PageLayout.Header.Title>Articles de presse</PageLayout.Header.Title>

        <Action asChild>
          <BaseLink to={Routes.pressArticles.add.toString()}>
            <Action.Icon href="icon-plus-solid" />
            Ajouter
          </BaseLink>
        </Action>
      </PageLayout.Header.Root>

      <PageLayout.Content className="flex flex-col">
        <Card>
          <Card.Content>
            {pressArticles.length > 0 ? (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))] items-start gap-5">
                {pressArticles.map((pressArticle, index) => (
                  <li key={pressArticle.id}>
                    <PressArticleItem
                      pressArticle={pressArticle}
                      imageLoading={index < 8 ? "eager" : "lazy"}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <SimpleEmpty
                titleElementType="h2"
                title="Aucun article de presse"
                message="Les articles qui parlent de l’association s’afficheront ici."
                action={
                  <Action asChild variant="secondary">
                    <BaseLink to={Routes.pressArticles.add.toString()}>
                      Ajouter un article
                    </BaseLink>
                  </Action>
                }
              />
            )}
          </Card.Content>

          {pageCount > 1 ? (
            <Card.Footer>
              <Paginator pageCount={pageCount} />
            </Card.Footer>
          ) : null}
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function PressArticleItem({
  pressArticle,
  imageLoading,
}: {
  pressArticle: SerializeFrom<typeof loader>["pressArticles"][number]
  imageLoading: NonNullable<
    React.ComponentPropsWithoutRef<typeof DynamicImage>["loading"]
  >
}) {
  const fetcher = useFetcher<typeof action>()

  return (
    <article className="group/item relative flex flex-col gap-2">
      {pressArticle.image === null ? (
        <DynamicImage
          loading={imageLoading}
          imageId="press-articles/fallback_bwzzbv"
          alt=""
          fallbackSize="512"
          sizeMapping={{ default: "350px" }}
          className="w-full flex-none rounded-3"
        />
      ) : (
        <img
          loading={imageLoading}
          src={pressArticle.image}
          alt=""
          className="aspect-4/3 w-full flex-none rounded-3 bg-charte-creme object-cover"
        />
      )}

      <div className="grid grid-cols-fr-auto items-start gap-2">
        <div className="flex flex-col">
          {/* The link covers the whole item, except the menu. */}
          <BaseLink
            shouldOpenInNewTarget
            to={pressArticle.url}
            className="rounded-1 text-body-emphasis wrap-anywhere decoration-texte-lien underline-offset-4 group-hover/item:underline before:absolute before:inset-0 focus-visible:focus-ring"
          >
            {pressArticle.title}
          </BaseLink>

          <p className="text-caption-default wrap-anywhere text-texte-secondaire">
            {pressArticle.publisherName},{" "}
            {DateTime.fromISO(pressArticle.publicationDate).toLocaleString(
              DateTime.DATE_FULL,
            )}
          </p>
        </div>

        <div className="relative flex">
          <MoreMenu
            variant="ghost"
            label={`Actions pour ${pressArticle.title}`}
          >
            <MoreMenu.EditItem
              to={Routes.pressArticles.id(pressArticle.id).edit.toString()}
            />

            <MoreMenu.DeleteItem label="Retirer">
              <Dialog.Content variant="alert">
                <Dialog.Header>Retirer cet article de presse ?</Dialog.Header>

                <Dialog.Message>
                  «{" "}
                  <strong className="text-body-emphasis">
                    {pressArticle.title}
                  </strong>{" "}
                  » ne sera plus affiché sur le site, c’est définitif.
                </Dialog.Message>

                <Dialog.Actions>
                  <Dialog.CloseAction>Annuler</Dialog.CloseAction>

                  <fetcher.Form method="DELETE" className="flex">
                    <Dialog.ConfirmAction
                      type="submit"
                      name={DeleteActionFormData.keys.id}
                      value={pressArticle.id}
                    >
                      Oui, retirer
                    </Dialog.ConfirmAction>
                  </fetcher.Form>
                </Dialog.Actions>
              </Dialog.Content>
            </MoreMenu.DeleteItem>
          </MoreMenu>
        </div>
      </div>
    </article>
  )
}
