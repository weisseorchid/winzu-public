import type { Messages } from './en'

export const es: Messages = {
  meta: {
    title: 'winzu proyectos',
  },
  brand: {
    name: 'winzu proyectos',
    tag: 'proyectos',
  },
  a11y: {
    skip: 'Saltar al contenido',
  },
  lighthouse: {
    label: 'Faro con un haz de luz animado',
  },
  language: {
    label: 'Idioma',
    english: 'English',
    spanish: 'Español',
  },
  legal: {
    terms: 'Condiciones',
    privacy: 'Privacidad',
    close: 'Cerrar',
    contents: 'Contenido',
    updated: 'Actualizado',
    loading: 'Cargando…',
    docsNav: 'Documentos legales',
  },
  footer: {
    nav: 'Pie de página',
  },
  nav: {
    label: 'Sitio',
    menu: 'Menú',
    data: 'Datos',
  },
  insurers: {
    nav: 'Seguros',
    loading: 'Cargando…',
    loadingData: 'Cargando datos de aseguradoras…',
    error: 'No se han podido cargar los datos de aseguradoras.',
    retry: 'Reintentar',
    empty: 'Sin datos.',
    meta: {
      title: 'Seguros · winzu',
    },
    title: 'Aseguradoras en España',
    lede: 'Entidades activas en el registro de la DGSFP: de dónde proceden, qué ramos tienen y cuándo se autorizaron. Estas cifras son el registro actual, no la historia del mercado.',
    kpi: {
      insurers: 'Aseguradoras',
      branches: 'Ramos',
      generated: 'Datos generados',
    },
    countries: {
      title: 'Aseguradoras por país de origen',
      note: 'Los países con más entidades. El resto se agrupa como Otros. La tabla lista todos los países.',
      other: 'Otros',
      unknown: 'Desconocido',
      table: 'Tabla de datos',
      country: 'País',
      insurers: 'Aseguradoras',
    },
    lines: {
      title: 'Aseguradoras por ramo',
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
      title: 'Aseguradoras domiciliadas en España por provincia',
      note: '{{missing}} de {{total}} aseguradoras no tienen provincia porque son entidades del EEE.',
      table: 'Tabla de datos',
      province: 'Provincia',
      insurers: 'Aseguradoras',
    },
    authorizations: {
      title: 'Autorizaciones por año',
      note: 'Año de autorización de las aseguradoras que siguen activas. Es un recuento de supervivientes, no la evolución del mercado. Las barras son las autorizaciones de ese año. La línea es el acumulado.',
      table: 'Tabla de datos',
      year: 'Año',
      annual: 'Autorizaciones',
      cumulative: 'Acumulado',
    },
    branchYears: {
      title: 'Altas de ramo por año',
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
    distributors: {
      kicker: 'Espacio reservado · paquete 0.2.0',
      title: 'Mapa de distribuidores',
      body: 'Este paquete de datos no incluye agregados de mediadores, así que aquí no hay nada representado.',
    },
    source:
      'Fuente: registro público de la DGSFP, empaquetado en {{pkg}}. No es una publicación oficial de la DGSFP.',
  },
  notFound: {
    meta: {
      title: 'Página no encontrada · winzu',
    },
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
