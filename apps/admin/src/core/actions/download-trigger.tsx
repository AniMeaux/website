import { Primitive } from "@animeaux/react-primitives"
import { forwardRef, useState } from "react"

export const DownloadTrigger = forwardRef<
  React.ComponentRef<typeof Primitive.button>,
  React.ComponentPropsWithoutRef<typeof Primitive.button> & {
    fileName: string
    url: string
  }
>(function DownloadTrigger({ fileName, url, ...props }, ref) {
  // We can't use a regular download anchor because of native UI not displayed
  // on iOS when the application is in standalone (installed).
  // https://developer.apple.com/forums/thread/95911
  return (
    <Primitive.button
      {...props}
      ref={ref}
      onClick={(event) => {
        props.onClick?.(event)

        if (!event.isDefaultPrevented()) {
          download(fileName, url).catch((error: unknown) => {
            console.error("Could not download file:", error)
          })
        }
      }}
    />
  )
})

/** Use it to display the state of a download that can take a while. */
export function useDownload() {
  const [state, setState] = useState<"error" | "idle" | "loading">("idle")

  return {
    state,
    start: async (fileName: string, url: string) => {
      setState("loading")

      try {
        await download(fileName, url)
        setState("idle")
      } catch (error) {
        console.error("Could not download file:", error)
        setState("error")
      }
    },
  }
}

const REVOKE_DELAY_MS = 60_000

async function download(fileName: string, url: string) {
  const blob = await fetchBlob(url)
  const objectUrl = window.URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = objectUrl
  link.download = fileName
  link.click()

  // Free the memory, once the browser had time to save the file.
  setTimeout(() => window.URL.revokeObjectURL(objectUrl), REVOKE_DELAY_MS)
}

async function fetchBlob(url: string) {
  return await new Promise<Blob>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("GET", url, true)
    xhr.responseType = "blob"

    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve(xhr.response)
      } else {
        reject(new Error(`Unexpected status: ${xhr.status}`))
      }
    }

    xhr.onerror = () => reject(new Error("The request failed"))
    xhr.send()
  })
}
