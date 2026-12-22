// Words that are not a name on their own: they go with the word after them ("عبد الله", "أبو بكر", "Abdel Rahman").
const JOINED_WITH_NEXT = new Set([
  "عبد",
  "أبو",
  "ابو",
  "abd",
  "abdel",
  "abdul",
  "abu",
  "el",
  "al",
])

/**
 * A contractor's first name, as every page but the payments shows it: the first word of the name, with the word after
 * it when the first is part of a compound name. A name of one word is shown whole; no name stays empty.
 */
export function contractorFirstName(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""
  const [first, second] = words
  if (second && JOINED_WITH_NEXT.has(first!.toLowerCase())) {
    return `${first} ${second}`
  }
  return first!
}
