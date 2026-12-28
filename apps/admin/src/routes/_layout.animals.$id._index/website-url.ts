/** The website only reads the ID, the name is not required in the URL. */
export function getAnimalWebsiteUrl(animalId: string) {
  return new URL(`/animal/${animalId}`, CLIENT_ENV.WEBSITE_URL).toString()
}
