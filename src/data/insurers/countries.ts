/** Display names and ISO codes for country strings as they appear in the DGSFP register. */
const COUNTRIES: Record<
  string,
  { es: string; en: string; iso: string | null }
> = {
  España: { es: 'España', en: 'Spain', iso: 'ES' },
  Alemania: { es: 'Alemania', en: 'Germany', iso: 'DE' },
  Francia: { es: 'Francia', en: 'France', iso: 'FR' },
  Irlanda: { es: 'Irlanda', en: 'Ireland', iso: 'IE' },
  Luxemburgo: { es: 'Luxemburgo', en: 'Luxembourg', iso: 'LU' },
  Belgica: { es: 'Bélgica', en: 'Belgium', iso: 'BE' },
  Malta: { es: 'Malta', en: 'Malta', iso: 'MT' },
  'Países Bajos': { es: 'Países Bajos', en: 'Netherlands', iso: 'NL' },
  Suecia: { es: 'Suecia', en: 'Sweden', iso: 'SE' },
  Italia: { es: 'Italia', en: 'Italy', iso: 'IT' },
  Liechtenstein: { es: 'Liechtenstein', en: 'Liechtenstein', iso: 'LI' },
  Portugal: { es: 'Portugal', en: 'Portugal', iso: 'PT' },
  Austria: { es: 'Austria', en: 'Austria', iso: 'AT' },
  Dinamarca: { es: 'Dinamarca', en: 'Denmark', iso: 'DK' },
  Bulgaria: { es: 'Bulgaria', en: 'Bulgaria', iso: 'BG' },
  Chipre: { es: 'Chipre', en: 'Cyprus', iso: 'CY' },
  Polonia: { es: 'Polonia', en: 'Poland', iso: 'PL' },
  Noruega: { es: 'Noruega', en: 'Norway', iso: 'NO' },
  'Republica Checa': { es: 'República Checa', en: 'Czechia', iso: 'CZ' },
  Finlandia: { es: 'Finlandia', en: 'Finland', iso: 'FI' },
  Lituania: { es: 'Lituania', en: 'Lithuania', iso: 'LT' },
  Rumania: { es: 'Rumanía', en: 'Romania', iso: 'RO' },
  Eslovenia: { es: 'Eslovenia', en: 'Slovenia', iso: 'SI' },
  Estonia: { es: 'Estonia', en: 'Estonia', iso: 'EE' },
  Grecia: { es: 'Grecia', en: 'Greece', iso: 'GR' },
  Hungria: { es: 'Hungría', en: 'Hungary', iso: 'HU' },
  Croacia: { es: 'Croacia', en: 'Croatia', iso: 'HR' },
  Letonia: { es: 'Letonia', en: 'Latvia', iso: 'LV' },
  México: { es: 'México', en: 'Mexico', iso: null },
  'Reino Unido': { es: 'Reino Unido', en: 'United Kingdom', iso: 'GB' },
  Eslovaquia: { es: 'Eslovaquia', en: 'Slovakia', iso: 'SK' },
  Islandia: { es: 'Islandia', en: 'Iceland', iso: 'IS' },
}

/** European ISO codes that appear on the origin heatmap. */
export const EUROPE_MAP_ISOS = new Set([
  'AD',
  'AL',
  'AT',
  'BA',
  'BE',
  'BG',
  'BY',
  'CH',
  'CY',
  'CZ',
  'DE',
  'DK',
  'EE',
  'ES',
  'FI',
  'FR',
  'GB',
  'GR',
  'HR',
  'HU',
  'IE',
  'IS',
  'IT',
  'LI',
  'LT',
  'LU',
  'LV',
  'MD',
  'ME',
  'MK',
  'MT',
  'NL',
  'NO',
  'PL',
  'PT',
  'RO',
  'RS',
  'SE',
  'SI',
  'SK',
  'UA',
  'XK',
])

export function countryLabel(key: string, language: string): string {
  const row = COUNTRIES[key]
  if (!row) return key
  return language.startsWith('es') ? row.es : row.en
}

/** ISO 3166-1 alpha-2 for a DGSFP country key, or null when not mapped / non-Europe. */
export function countryIso(key: string): string | null {
  const row = COUNTRIES[key]
  if (!row) return null
  return row.iso
}

export function isEuropeMapIso(iso: string): boolean {
  return EUROPE_MAP_ISOS.has(iso)
}
