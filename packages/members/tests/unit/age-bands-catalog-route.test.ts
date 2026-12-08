import { expect, test } from 'bun:test'
import { AGE_BAND_DEFAULT_CAPABILITIES, AGE_BANDS } from '@sistemazero/core/age-bands'
import { AgeBandsCatalogSchema, ageBandSettingsViews } from '@sistemazero/core/band-authoring'
import { bandAuthoringRoutes } from '../../src/interfaces/http/routes/band-authoring.routes'

const TOKEN = 'age-bands-catalog-token'

test('o catálogo das faixas leva as ferramentas em vigor de cada faixa (revisão do U2)', async () => {
  // A autoria liberou o Zappy (`ai`) já na Explorador; as outras faixas seguem o padrão do core.
  const policy = AGE_BANDS.map((band) => ({
    band,
    capabilities:
      band === 'explorador'
        ? [...AGE_BAND_DEFAULT_CAPABILITIES.explorador, 'ai' as const]
        : AGE_BAND_DEFAULT_CAPABILITIES[band],
  }))
  const app = bandAuthoringRoutes({
    bands: {
      bands: async () => ageBandSettingsViews(new Map()),
      areas: async () => [],
    } as never,
    tracks: {} as never,
    learnerTracks: {} as never,
    tools: { policies: async () => policy } as never,
    internalToken: TOKEN,
    requireAdminEnabled: false,
  })
  const response = await app.handle(
    new Request('http://members.test/members/age-bands', {
      headers: {
        'x-internal-token': TOKEN,
        'x-auth-user-id': '6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f',
      },
    }),
  )
  expect(response.status).toBe(200)
  const catalog = AgeBandsCatalogSchema.parse(await response.json())
  expect(catalog.bands.find((item) => item.band === 'explorador')?.capabilities).toContain('ai')
  expect(catalog.bands.find((item) => item.band === 'faisca')?.capabilities).toEqual([
    ...AGE_BAND_DEFAULT_CAPABILITIES.faisca,
  ])
})
