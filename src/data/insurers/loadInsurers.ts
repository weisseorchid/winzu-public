import { buildInsurerView, type InsurerView } from './model'

function moduleValue(mod: unknown): unknown {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return (mod as { default: unknown }).default
  }
  return mod
}

/**
 * Slim companies, the branch catalogue, and the manifest answer the headline
 * counts. Country, province of domicile, branch codes, and authorisation dates
 * exist only on the full company file, so that import stays inside this chunk.
 */
export async function loadInsurerView(): Promise<InsurerView> {
  const [slimMod, branchesMod, manifestMod, companiesMod] = await Promise.all([
    import('@winzu/insurance-product-data-spain/companies.slim.json'),
    import('@winzu/insurance-product-data-spain/branches.json'),
    import('@winzu/insurance-product-data-spain/manifest.json'),
    import('@winzu/insurance-product-data-spain/companies.json'),
  ])

  return buildInsurerView({
    slim: moduleValue(slimMod),
    branches: moduleValue(branchesMod),
    manifest: moduleValue(manifestMod),
    companies: moduleValue(companiesMod),
  })
}
