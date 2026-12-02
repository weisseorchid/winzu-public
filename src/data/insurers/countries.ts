/** Display names for country strings as they appear in the DGSFP register. */
const COUNTRIES: Record<string, { es: string; en: string }> = {
  España: { es: 'España', en: 'Spain' },
  Alemania: { es: 'Alemania', en: 'Germany' },
  Francia: { es: 'Francia', en: 'France' },
  Irlanda: { es: 'Irlanda', en: 'Ireland' },
  Luxemburgo: { es: 'Luxemburgo', en: 'Luxembourg' },
  Belgica: { es: 'Bélgica', en: 'Belgium' },
  Malta: { es: 'Malta', en: 'Malta' },
  'Países Bajos': { es: 'Países Bajos', en: 'Netherlands' },
  Suecia: { es: 'Suecia', en: 'Sweden' },
  Italia: { es: 'Italia', en: 'Italy' },
  Liechtenstein: { es: 'Liechtenstein', en: 'Liechtenstein' },
  Portugal: { es: 'Portugal', en: 'Portugal' },
  Austria: { es: 'Austria', en: 'Austria' },
  Dinamarca: { es: 'Dinamarca', en: 'Denmark' },
  Bulgaria: { es: 'Bulgaria', en: 'Bulgaria' },
  Chipre: { es: 'Chipre', en: 'Cyprus' },
  Polonia: { es: 'Polonia', en: 'Poland' },
  Noruega: { es: 'Noruega', en: 'Norway' },
  'Republica Checa': { es: 'República Checa', en: 'Czechia' },
  Finlandia: { es: 'Finlandia', en: 'Finland' },
  Lituania: { es: 'Lituania', en: 'Lithuania' },
  Rumania: { es: 'Rumanía', en: 'Romania' },
  Eslovenia: { es: 'Eslovenia', en: 'Slovenia' },
  Estonia: { es: 'Estonia', en: 'Estonia' },
  Grecia: { es: 'Grecia', en: 'Greece' },
  Hungria: { es: 'Hungría', en: 'Hungary' },
  Croacia: { es: 'Croacia', en: 'Croatia' },
  Letonia: { es: 'Letonia', en: 'Latvia' },
  México: { es: 'México', en: 'Mexico' },
  'Reino Unido': { es: 'Reino Unido', en: 'United Kingdom' },
  Eslovaquia: { es: 'Eslovaquia', en: 'Slovakia' },
  Islandia: { es: 'Islandia', en: 'Iceland' },
}

export function countryLabel(key: string, language: string): string {
  const row = COUNTRIES[key]
  if (!row) return key
  return language.startsWith('es') ? row.es : row.en
}
