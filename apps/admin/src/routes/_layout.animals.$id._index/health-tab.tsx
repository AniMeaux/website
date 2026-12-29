import { Diagnosis, ScreeningResult, Species } from "@animeaux/prisma"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { useEffect, useId, useState } from "react"

import { ACTIVE_ANIMAL_STATUS } from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

import { ActionFormData } from "./action-form-data.js"
import {
  DiagnosisItem,
  DietItem,
  formatDate,
  HealthHelpers,
  NextVaccinationItem,
  ScreeningItems,
  SterilizationItem,
} from "./health-items.js"
import type { action, loader } from "./route.js"
import { WeighingsCard } from "./weighings-card.js"

export function HealthTab() {
  const { animal } = useLoaderData<loader>()

  return (
    <section className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start md:gap-5">
      <HealthSection title="Prévention">
        <HealthHelpers />

        <ItemList>
          <SterilizationItem />

          <SimpleItem icon={<Icon href="icon-syringe-solid" />}>
            {animal.lastVaccinationDate == null ? (
              "Dernière vaccination non renseignée"
            ) : (
              <>
                Dernière vaccination le{" "}
                <strong className="text-body-emphasis">
                  {formatDate(animal.lastVaccinationDate)}
                </strong>
              </>
            )}
          </SimpleItem>

          <NextVaccinationItem />
        </ItemList>

        <TreatmentRow
          action="GIVE_DEWORMING"
          icon="icon-worm-solid"
          label="vermifuge"
          date={animal.lastDewormingDate}
          product={animal.lastDewormingProduct}
        />

        <TreatmentRow
          action="GIVE_FLEA_TREATMENT"
          icon="icon-bug-solid"
          label="antipuce"
          date={animal.lastFleaTreatmentDate}
          product={animal.lastFleaTreatmentProduct}
        />
      </HealthSection>

      <div className="flex flex-col gap-3 md:gap-5">
        <TestsSection />

        <HealthSection title="Alimentation">
          <ItemList>
            {animal.diet == null ? (
              <SimpleItem icon={<Icon href="icon-bowl-food-solid" />}>
                Alimentation non renseignée
              </SimpleItem>
            ) : (
              <DietItem />
            )}
          </ItemList>
        </HealthSection>

        <WeighingsCard />
      </div>
    </section>
  )
}

function TestsSection() {
  const { animal } = useLoaderData<loader>()

  const isCat = animal.species === Species.CAT
  const isDiagnosisNeeded =
    animal.species === Species.DOG &&
    animal.diagnosis !== Diagnosis.NOT_APPLICABLE

  if (!isCat && !isDiagnosisNeeded) {
    return null
  }

  const unknownScreenings = [
    animal.screeningFiv === ScreeningResult.UNKNOWN ? "FIV" : null,
    animal.screeningFelv === ScreeningResult.UNKNOWN ? "FeLV" : null,
  ].filter((label) => label != null)

  return (
    <HealthSection title="Tests">
      <ItemList>
        <ScreeningItems />

        {isCat && unknownScreenings.length > 0 ? (
          <SimpleItem icon={<Icon href="icon-circle-question-solid" />}>
            Résultat {unknownScreenings.join(" et ")} inconnu
          </SimpleItem>
        ) : null}

        <DiagnosisItem />
      </ItemList>
    </HealthSection>
  )
}

/** All the sections are edited with the same form. */
function HealthSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const { animal, canEdit } = useLoaderData<loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>{title}</Card.Title>

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink to={Routes.animals.id(animal.id).edit.health.toString()}>
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>{children}</Card.Content>
    </Card>
  )
}

type TreatmentProps = {
  action: "GIVE_DEWORMING" | "GIVE_FLEA_TREATMENT"
  label: string
}

function TreatmentRow({
  icon,
  date,
  product,
  ...treatment
}: TreatmentProps & {
  icon: IconName
  date?: null | string
  product?: null | string
}) {
  const { animal, canEdit } = useLoaderData<loader>()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ItemList className="flex-1 basis-50">
        <SimpleItem icon={<Icon href={icon} />}>
          {date == null ? (
            `Dernier ${treatment.label} non renseigné`
          ) : (
            <>
              Dernier {treatment.label} le{" "}
              <strong className="text-body-emphasis">{formatDate(date)}</strong>
              {product != null ? (
                <>
                  <br />
                  {product}
                </>
              ) : null}
            </>
          )}
        </SimpleItem>
      </ItemList>

      {canEdit && ACTIVE_ANIMAL_STATUS.includes(animal.status) ? (
        <GivenTodayAction {...treatment} />
      ) : null}
    </div>
  )
}

function GivenTodayAction(treatment: TreatmentProps) {
  const [isOpened, setIsOpened] = useState(false)

  return (
    <Dialog open={isOpened} onOpenChange={setIsOpened}>
      <Dialog.Trigger asChild>
        <Action
          variant="secondary"
          aria-label={`Donné aujourd’hui : ${treatment.label}`}
        >
          Donné aujourd’hui
        </Action>
      </Dialog.Trigger>

      <Dialog.Content variant="info">
        <GivenTodayForm {...treatment} onDone={() => setIsOpened(false)} />
      </Dialog.Content>
    </Dialog>
  )
}

/** The product is always asked again, as it can change each time. */
function GivenTodayForm({
  action,
  label,
  onDone,
}: TreatmentProps & { onDone: () => void }) {
  const fetcher = useFetcher<action>()
  const id = useId()
  const errorId = `${id}-error`
  const error = fetcher.data?.productError
  const isDone =
    fetcher.state === "idle" && fetcher.data != null && error == null

  useEffect(() => {
    if (isDone) {
      onDone()
    }
    // Only when the state changes, the callback is not stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone])

  return (
    <fetcher.Form method="POST" noValidate className="flex flex-col gap-4">
      <Dialog.Header>Dernier {label} : donné aujourd’hui</Dialog.Header>

      <input type="hidden" name={ActionFormData.keys.action} value={action} />

      <Form.Field>
        <Form.Label htmlFor={id}>
          Produit utilisé <RequiredStar />
        </Form.Label>

        <Input
          id={id}
          name={ActionFormData.keys.product}
          autoComplete="off"
          hasError={error != null}
          aria-describedby={errorId}
        />

        {error != null ? (
          <Form.ErrorMessage id={errorId}>{error}</Form.ErrorMessage>
        ) : null}
      </Form.Field>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>
        <Dialog.ConfirmAction type="submit">Enregistrer</Dialog.ConfirmAction>
      </Dialog.Actions>
    </fetcher.Form>
  )
}
