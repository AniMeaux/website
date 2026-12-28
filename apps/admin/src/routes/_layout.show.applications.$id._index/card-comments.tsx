import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { Comment } from "#i/core/data-display/comment.js"
import { Card } from "#i/core/layout/card.js"

import type { loader } from "./loader.server.js"

export function CardComments() {
  const { application } = useLoaderData<typeof loader>()

  if (application.comments == null) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Commentaires</Card.Title>
      </Card.Header>

      <Card.Content>
        <Comment
          author={{
            name: application.contactFirstname,
            date: DateTime.fromISO(application.createdAt).toLocaleString(
              DateTime.DATE_MED,
            ),
          }}
        >
          {application.comments}
        </Comment>
      </Card.Content>
    </Card>
  )
}
