import type { Messages } from './en'

export const es: Messages = {
  a11y: {
    skip: 'Saltar al contenido',
  },
  lighthouse: {
    label: 'Faro con un haz de luz animado',
    pause: 'Pausar animación',
  },
  home: {
    title: '¿Qué muestran los registros públicos?',
    subtitle:
      'Empieza por los seguros en España: qué aseguradoras están activas, de dónde proceden y qué ramos tienen autorizados.',
    contribute: 'Cómo colaborar',
    seeInsights: 'Ver los insights',
  },
  insights: {
    title: 'Insights',
    lede: 'Cada cifra sale de un proyecto publicado, con su fuente.',
    loading: 'Cargando…',
  },
  projects: {
    loading: 'Cargando…',
  },
  legal: {
    terms: 'Condiciones',
    privacy: 'Privacidad',
    updated: 'Actualizado',
    loading: 'Cargando…',
  },
  footer: {
    copyright: '© 2026 winzu',
    github: 'GitHub',
    cookies: 'Cookies',
  },
  nav: {
    label: 'Sitio',
    home: 'Inicio',
    open: 'Abrir menú',
    close: 'Cerrar menú',
    projects: 'Proyectos',
    insights: 'Insights',
    switchToEnglish: 'Cambiar a inglés',
    switchToSpanish: 'Cambiar a español',
  },
  insurers: {
    nav: 'Seguros',
    loading: 'Cargando…',
    loadingData: 'Cargando datos de aseguradoras…',
    error: 'No se han podido cargar los datos de aseguradoras.',
    retry: 'Reintentar',
    empty: 'Sin datos.',
    breadcrumb: 'Ruta',
    heading: 'Seguros en España',
    code: 'Código en GitHub',
    lede: 'El registro actual de la DGSFP sobre aseguradoras activas: de dónde proceden, qué ramos tienen autorizados y cuándo se registraron esas autorizaciones.',
    scope: {
      title: 'Qué puede responder este registro',
      intro: 'Puedes usarlo para explorar:',
      origin: 'De dónde proceden las aseguradoras activas.',
      lines: 'Qué ramos tienen autorizados.',
      dates:
        'Cuándo entraron en el registro las aseguradoras y autorizaciones que siguen activas.',
      limits:
        'No muestra primas, cuota de mercado, clientes ni las aseguradoras que ya no figuran en el registro.',
    },
    kpi: {
      insurers: 'Aseguradoras',
      branches: 'Ramos',
      generated: 'Datos generados',
    },
    countries: {
      title: '¿De dónde proceden las aseguradoras activas?',
      note: 'La intensidad del color es el número de entidades activas domiciliadas en cada país. La tabla lista todos los países, también los de fuera de Europa.',
      unknown: 'Desconocido',
      table: 'Tabla de datos',
      country: 'País',
      insurers: 'Aseguradoras',
      outside: 'Fuera de Europa o desconocido: {{count}}',
    },
    lines: {
      title: '¿Qué ramos tienen autorizados las aseguradoras activas?',
      note: 'Cada aseguradora cuenta una vez por ramo autorizado, así que la suma de las barras supera el número de entidades. Vida y no vida siguen el catálogo de la DGSFP. El reaseguro figura aparte.',
      life: 'Vida',
      nonLife: 'No vida',
      reinsurance: 'Reaseguro',
      other: 'Otros',
      table: 'Tabla de datos',
      group: 'Grupo',
      line: 'Ramo',
      insurers: 'Aseguradoras',
    },
    provinces: {
      title: '¿Dónde figuran direcciones de aseguradoras en España?',
      note: '{{missing}} de {{total}} aseguradoras no tienen provincia porque son entidades del EEE.',
      table: 'Tabla de datos',
      province: 'Provincia',
      insurers: 'Aseguradoras',
    },
    authorizations: {
      title: '¿Cuándo se autorizaron las aseguradoras activas de hoy?',
      note: 'Año de autorización de las aseguradoras que siguen activas. Es un recuento de supervivientes, no la evolución del mercado. Las barras son las autorizaciones de ese año. La línea es el acumulado.',
      table: 'Tabla de datos',
      year: 'Año',
      annual: 'Autorizaciones',
      cumulative: 'Acumulado',
    },
    branchYears: {
      title: '¿Cuándo se dieron de alta los ramos actuales?',
      note: 'Año de alta de cada ramo en aseguradoras que siguen activas. Solo supervivientes, no la evolución del mercado. Las barras son las altas de ese año. La línea es el acumulado.',
      table: 'Tabla de datos',
      year: 'Año',
      annual: 'Altas',
      cumulative: 'Acumulado',
    },
    series: {
      annual: 'Ese año',
      cumulative: 'Acumulado',
    },
    source:
      'Fuente: registro público de la DGSFP, empaquetado en {{pkg}}. No es una publicación oficial de la DGSFP.',
  },
  notFound: {
    title: 'Esta página no existe.',
    alt: '404 pintado en tinta sobre papel, con un sello rojo de un faro',
    home: 'Volver al inicio',
    error: 'No se ha podido cargar esta página.',
  },
  cookies: {
    title: 'Cookies',
    body: 'Usamos herramientas de analítica como Microsoft Clarity para ver cómo se usa este sitio (grabaciones de sesión y mapas de calor). Solo se activan si aceptas.',
    accept: 'Aceptar',
    reject: 'Rechazar',
    privacyLink: 'Política de privacidad',
  },
}
