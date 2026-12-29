import { useEffect, useState } from "react"

import { Action } from "#i/core/actions.js"

type CopyState = "error" | "idle" | "success"

export function CopyAction({ text }: { text: string }) {
  const [state, setState] = useState<CopyState>("idle")

  useEffect(() => {
    if (state !== "idle") {
      const timeout = setTimeout(() => setState("idle"), 2000)
      return () => clearTimeout(timeout)
    }

    return undefined
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState("success")
    } catch {
      setState("error")
    }
  }

  return (
    <Action variant="text" onClick={copy}>
      <Action.Icon
        href={state === "success" ? "icon-check-solid" : "icon-copy-solid"}
      />
      <span aria-live="polite">{LABEL[state]}</span>
    </Action>
  )
}

const LABEL: Record<CopyState, string> = {
  error: "Copie impossible",
  idle: "Copier",
  success: "Copié",
}
