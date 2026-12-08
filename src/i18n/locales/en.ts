export const en = {
  meta: {
    title: 'winzu projects',
  },
  brand: {
    name: 'winzu projects',
    tag: 'projects',
  },
  a11y: {
    skip: 'Skip to content',
  },
  lighthouse: {
    label: 'Lighthouse with an animated light beam',
  },
  language: {
    label: 'Language',
    english: 'English',
    spanish: 'Español',
  },
  legal: {
    terms: 'Terms',
    privacy: 'Privacy',
    close: 'Close',
    contents: 'Contents',
    updated: 'Updated',
    loading: 'Loading…',
    docsNav: 'Legal documents',
  },
  footer: {
    nav: 'Footer',
  },
  nav: {
    label: 'Site',
    menu: 'Menu',
    data: 'Data',
  },
  insurers: {
    nav: 'Insurance',
    loading: 'Loading…',
    loadingData: 'Loading insurer data…',
    error: 'Insurer data could not be loaded.',
    retry: 'Try again',
    empty: 'No data.',
    meta: {
      title: 'Insurance · winzu',
    },
    title: 'Insurers in Spain',
    lede: 'Active entities in the DGSFP register: where they come from, which lines they write, and when they were authorized. These counts are the current register, not a history of the market.',
    kpi: {
      insurers: 'Insurers',
      branches: 'Lines',
      generated: 'Data generated',
    },
    countries: {
      title: 'Insurers by country of origin',
      note: 'The countries with the most entities. The rest are grouped as Other. The table lists every country.',
      other: 'Other',
      unknown: 'Unknown',
      table: 'Data table',
      country: 'Country',
      insurers: 'Insurers',
    },
    lines: {
      title: 'Insurers by line of business',
      note: 'An insurer is counted once per line it is authorized for, so the bars add up to more than the number of insurers. Life and non-life follow the DGSFP catalogue. Reinsurance is listed separately.',
      life: 'Life',
      nonLife: 'Non-life',
      reinsurance: 'Reinsurance',
      other: 'Other',
      table: 'Data table',
      group: 'Group',
      line: 'Line',
      insurers: 'Insurers',
    },
    provinces: {
      title: 'Spanish-domiciled insurers by province',
      note: '{{missing}} of {{total}} insurers have no province because they are EEA entities.',
      table: 'Data table',
      province: 'Province',
      insurers: 'Insurers',
    },
    authorizations: {
      title: 'Authorizations per year',
      note: 'Year of authorization for insurers that are still active. This is a count of survivors, not how the market evolved. Bars are authorizations that year. The line is the running total.',
      table: 'Data table',
      year: 'Year',
      annual: 'Authorizations',
      cumulative: 'Cumulative',
    },
    branchYears: {
      title: 'Line authorizations per year',
      note: 'Year each line was added on insurers that are still active. Survivors only, not market evolution. Bars are additions that year. The line is the running total.',
      table: 'Data table',
      year: 'Year',
      annual: 'Line authorizations',
      cumulative: 'Cumulative',
    },
    series: {
      annual: 'That year',
      cumulative: 'Cumulative',
    },
    distributors: {
      kicker: 'Placeholder · package 0.2.0',
      title: 'Distributor map',
      body: 'Intermediary aggregates are not in this data package, so nothing is plotted here.',
    },
    source:
      'Source: public DGSFP registry, packaged as {{pkg}}. Not an official DGSFP publication.',
  },
  notFound: {
    meta: {
      title: 'Page not found · winzu',
    },
    title: 'This page does not exist.',
    alt: '404 painted in ink on paper, with a red lighthouse seal',
    home: 'Back to home',
    error: 'This page could not be loaded.',
  },
  cookies: {
    title: 'Cookies',
    body: 'We use analytics tools such as Microsoft Clarity to see how people use this site (session recordings and heatmaps). They only run if you accept.',
    accept: 'Accept',
    reject: 'Reject',
    privacyLink: 'Privacy policy',
  },
}

export type Messages = typeof en
