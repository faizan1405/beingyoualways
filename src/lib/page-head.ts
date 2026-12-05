/** Each content route owns its title and sharing tags; private screens remain unindexed. */
export const pageHead = (title: string, description: string, privatePage = false) => () => ({
  meta: [
    { title: `${title} | Being You – Always` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | Being You – Always` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...(privatePage ? [{ name: "robots", content: "noindex, nofollow" }] : []),
  ],
});