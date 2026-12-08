import type { Locale } from '../../i18n'
import { parseLegal, type ParsedLegal } from './parseLegal'

export const LEGAL_IDS = ['terms', 'privacy'] as const
export type LegalId = (typeof LEGAL_IDS)[number]

const modules = import.meta.glob<string>('./*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function moduleKey(locale: Locale, id: LegalId): string {
  return `./${locale}/${id}.md`
}

export function isLegalId(value: string): value is LegalId {
  return (LEGAL_IDS as readonly string[]).includes(value)
}

export function readLegal(locale: Locale, id: LegalId): ParsedLegal {
  const raw = modules[moduleKey(locale, id)] ?? modules[moduleKey('es', id)]
  if (typeof raw !== 'string') {
    throw new Error(`Missing legal document: ${id}`)
  }
  return parseLegal(raw)
}
