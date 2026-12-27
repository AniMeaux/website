import { getPageTitle } from "#i/core/page-title.js"
import backgroundPattern from "#i/images/background-pattern.svg"
import nameAndLogo from "#i/images/name-and-logo.svg"

export const AuthPage = {
  Main: function AuthPageMain({ children }: React.PropsWithChildren) {
    return (
      <main className="grid w-full grid-cols-[minmax(0px,500px)] justify-center justify-items-center md:min-h-screen md:grid-cols-[1fr_minmax(500px,1fr)]">
        <section
          className="hidden w-full bg-charte-marine bg-repeat md:block"
          style={{ backgroundImage: `url(${backgroundPattern})` }}
        />

        <section className="flex w-full max-w-125 flex-col justify-start py-safe-5 px-safe-4 md:py-safe-8 md:pr-safe-10 md:pl-10">
          <img
            src={nameAndLogo}
            alt={getPageTitle()}
            className="h-7.5 self-start md:h-10"
          />

          <section className="mt-8 flex flex-col gap-5 md:mt-[10vh]">
            {children}
          </section>
        </section>
      </main>
    )
  },

  Title: function AuthPageTitle({ children }: React.PropsWithChildren) {
    return (
      <h1 className="text-title-hero-small md:text-title-hero-large">
        {children}
      </h1>
    )
  },
}
