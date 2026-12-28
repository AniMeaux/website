import { cn } from "@animeaux/core"
import { Children, isValidElement } from "react"

import { BaseLink } from "#i/core/base-link.js"

export const PageLayout = {
  Root: function PageLayoutRoot({ children }: React.PropsWithChildren) {
    const hasTabs = Children.toArray(children).some(
      (child) => isValidElement(child) && child.type === PageLayout.Tabs,
    )

    return (
      <section
        className="flex flex-col"
        style={hasTabs ? { "--header-height": "102px" } : undefined}
      >
        {children}
      </section>
    )
  },

  Tabs: function PageLayoutTabs(props: React.PropsWithChildren) {
    return (
      <nav
        {...props}
        className="scrollbars-none grid auto-cols-max grid-flow-col justify-start gap-1 overflow-auto bg-fond-blanc py-1 md:sticky md:top-14 md:z-20 md:gap-2 md:border-l md:border-bordure-ligne md:py-2"
      />
    )
  },

  Tab: function PageLayoutTab(
    props: Omit<React.ComponentPropsWithoutRef<typeof BaseLink>, "className">,
  ) {
    return (
      <span className="flex flex-col first:pl-safe-3 last:pr-safe-3 md:first:pl-5 md:last:pr-5">
        <BaseLink
          {...props}
          className="relative flex rounded-2 px-3 py-1 text-body-emphasis text-texte-secondaire transition-[color,background-color,scale] focus-ring-spaced before:absolute before:inset-x-0 before:-inset-y-1.25 hover:bg-charte-creme focus-visible:focus-ring active:scale-95 aria-[current=page]:bg-charte-jaune aria-[current=page]:text-charte-marine hover:aria-[current=page]:bg-charte-jaune"
        />
      </span>
    )
  },

  Header: {
    Root: function PageLayoutHeaderRoot({
      className,
      ...props
    }: React.PropsWithChildren<{ className?: string }>) {
      return (
        <header
          {...props}
          className={cn("bg-fond-blanc px-4 py-5 md:px-5 md:py-8", className)}
        />
      )
    },

    Title: function PageLayoutHeaderTitle({
      className,
      ...props
    }: React.PropsWithChildren<{ className?: string }>) {
      return (
        <h1
          {...props}
          className={cn(
            "text-title-hero-small md:text-title-hero-large",
            className,
          )}
        />
      )
    },
  },

  Content: function PageLayoutContent({
    className,
    ...props
  }: React.PropsWithChildren<{ className?: string }>) {
    return (
      <main
        {...props}
        className={cn("my-3 px-safe-3 md:my-5 md:px-5", className)}
      />
    )
  },
}
