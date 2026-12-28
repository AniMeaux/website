import { Avatar } from "#i/core/data-display/avatar.js"
import { ARTICLE_COMPONENTS, Markdown } from "#i/core/data-display/markdown.js"

/**
 * The author is optional because the comments of animals and foster families
 * are a single text, shared by everyone: we don't know who wrote it nor when.
 */
export function Comment({
  author,
  children,
}: {
  author?: { name: string; date: string }
  children: string
}) {
  if (author == null) {
    return <CommentBubble>{children}</CommentBubble>
  }

  return (
    <div className="grid grid-cols-auto-fr items-start gap-2">
      <Avatar isRound size="md" color="yellow-light">
        {author.name[0]?.toUpperCase()}
      </Avatar>

      <CommentBubble author={author}>{children}</CommentBubble>
    </div>
  )
}

function CommentBubble({
  author,
  children,
}: React.ComponentProps<typeof Comment>) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-3 rounded-tl-1 bg-doux-bleu-tres-clair px-3 py-2">
      {author != null ? (
        <p className="flex flex-wrap items-baseline gap-x-1">
          <strong className="text-body-emphasis">{author.name}</strong>

          <span className="text-caption-default text-texte-secondaire">
            {author.date}
          </span>
        </p>
      ) : null}

      <div>
        <Markdown components={ARTICLE_COMPONENTS}>{children}</Markdown>
      </div>
    </div>
  )
}
