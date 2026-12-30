import type { Locale } from '../routes/manifest'

export type StudyCiteMap = Record<
  string,
  {
    start: number
    end: number
    href: string
  }
>

export type StudyHowEntry = {
  title: string
  fn: string
  file: string
  also?: readonly { fn: string; file: string }[]
  formula: string
  body: string
}

export type StudyHowCopy = {
  lead: string
  entries: readonly StudyHowEntry[]
}

export type LocalizedHow = {
  readonly es: StudyHowCopy
  readonly en: StudyHowCopy
}

export type ResolvedHowEntry = Omit<StudyHowEntry, 'also'> & {
  href: string
  also?: readonly { fn: string; file: string; href: string }[]
}

export type ResolvedHow = {
  lead: string
  entries: readonly ResolvedHowEntry[]
}

export function resolveHow(
  how: LocalizedHow,
  locale: Locale,
  cites: Record<string, StudyCiteMap>,
): ResolvedHow {
  const copy = how[locale]
  return {
    lead: copy.lead,
    entries: copy.entries.map((entry) => {
      const hit = cites[entry.file]?.[entry.fn]
      if (!hit) {
        throw new Error(
          `Cited function ${entry.fn} no longer exists in ${entry.file}`,
        )
      }
      const also = entry.also?.map((item) => {
        const extra = cites[item.file]?.[item.fn]
        if (!extra) {
          throw new Error(
            `Cited function ${item.fn} no longer exists in ${item.file}`,
          )
        }
        return { ...item, href: extra.href }
      })
      return { ...entry, href: hit.href, also }
    }),
  }
}
