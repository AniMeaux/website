import { Avatar } from "#i/core/data-display/avatar.js"
import { ARTICLE_COMPONENTS, Markdown } from "#i/core/data-display/markdown.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export function Comment({
  actions,
  author,
  children,
  icon,
}: {
  actions?: React.ReactNode
  author: { name: string; date: string }
  children: string
  /** Displayed instead of the first letter of the author. */
  icon?: IconName
}) {
  return (
    <div className="grid grid-cols-auto-fr items-start gap-2">
      <Avatar isRound size="md" color="gray">
        {icon != null ? (
          <Icon href={icon} className="icon-4.5" />
        ) : (
          author.name[0]?.toUpperCase()
        )}
      </Avatar>

      <div className="flex min-w-0 items-start gap-2 rounded-3 rounded-tl-1 bg-doux-bleu-tres-clair px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex flex-wrap items-baseline gap-x-1">
            <strong className="text-body-emphasis">{author.name}</strong>

            <span className="text-caption-default text-texte-secondaire">
              {author.date}
            </span>
          </p>

          <div className="wrap-break-word">
            <Markdown components={ARTICLE_COMPONENTS}>{children}</Markdown>
          </div>
        </div>

        {actions}
      </div>
    </div>
  )
}
