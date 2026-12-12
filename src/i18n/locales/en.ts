export const en = {
  a11y: {
    skip: 'Skip to content',
  },
  lighthouse: {
    label: 'Lighthouse with an animated light beam',
    pause: 'Pause animation',
  },
  home: {
    title: 'What do public records show?',
    subtitle:
      'Start with insurance in Spain: which insurers are active, where they are based, and which lines they are authorised to write.',
    contribute: 'How to contribute',
    seeInsights: 'See the insights',
  },
  insights: {
    title: 'Insights',
    lede: 'Each figure comes from a published project, with its source.',
    loading: 'Loading…',
  },
  projects: {
    loading: 'Loading…',
  },
  legal: {
    terms: 'Terms',
    privacy: 'Privacy',
    updated: 'Updated',
    loading: 'Loading…',
  },
  footer: {
    copyright: '© 2026 winzu',
    github: 'GitHub',
    cookies: 'Cookies',
  },
  nav: {
    label: 'Site',
    home: 'Home',
    open: 'Open menu',
    close: 'Close menu',
    projects: 'Projects',
    insights: 'Insights',
    switchToEnglish: 'Switch to English',
    switchToSpanish: 'Switch to Spanish',
  },
  insurers: {
    nav: 'Insurance',
    loading: 'Loading…',
    loadingData: 'Loading insurer data…',
    error: 'Insurer data could not be loaded.',
    retry: 'Try again',
    empty: 'No data.',
    breadcrumb: 'Breadcrumb',
    heading: 'Insurance in Spain',
    code: 'Code on GitHub',
    lede: 'The current DGSFP register of active insurers: where they are based, which lines they are authorised to write, and when those authorisations were recorded.',
    scope: {
      title: 'What this register can answer',
      intro: 'Use it to explore:',
      origin: 'Where active insurers are based.',
      lines: 'Which insurance lines they are authorised to write.',
      dates:
        'When insurers and authorisations still active today entered the register.',
      limits:
        'It does not show premiums, market share, customers or insurers that have left the register.',
    },
    kpi: {
      insurers: 'Insurers',
      branches: 'Lines',
      generated: 'Data generated',
    },
    countries: {
      title: 'Where are active insurers based?',
      note: 'Colour intensity is the number of active entities domiciled in each country. The table lists every country, including those outside Europe.',
      unknown: 'Unknown',
      table: 'Data table',
      country: 'Country',
      insurers: 'Insurers',
      outside: 'Outside Europe or unknown: {{count}}',
    },
    lines: {
      title: 'Which lines are active insurers authorised to write?',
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
      title: 'Where do insurers list an address in Spain?',
      note: '{{missing}} of {{total}} insurers have no province because they are EEA entities.',
      table: 'Data table',
      province: 'Province',
      insurers: 'Insurers',
    },
    authorizations: {
      title: 'When were today’s active insurers authorised?',
      note: 'Year of authorization for insurers that are still active. This is a count of survivors, not how the market evolved. Bars are authorizations that year. The line is the running total.',
      table: 'Data table',
      year: 'Year',
      annual: 'Authorizations',
      cumulative: 'Cumulative',
    },
    branchYears: {
      title: 'When were current insurance lines added?',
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
    source:
      'Source: public DGSFP registry, packaged as {{pkg}}. Not an official DGSFP publication.',
  },
  notFound: {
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
