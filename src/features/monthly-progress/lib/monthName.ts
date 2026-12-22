/** "2026-12" as "December 2026", in the page's language (with Latin digits). */
export function monthName(month: string, language: string): string {
  const [year, number] = month.split("-").map(Number)
  return new Intl.DateTimeFormat(
    language === "ar" ? "ar-EG-u-nu-latn" : "en-GB",
    {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(new Date(Date.UTC(year!, number! - 1, 1)))
}
