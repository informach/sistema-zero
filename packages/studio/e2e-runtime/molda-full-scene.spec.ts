import { expect, test } from '@playwright/test'

type Proof = Awaited<
  ReturnType<typeof import('../src/testing/moldaFullScenario.browser').provarCenarioCompleto>
>
declare global {
  interface Window {
    fullSceneProof?: Proof
    fullSceneError?: string
  }
}

test('cena completa: textura real, água, relevo, caminhos, colisões, dados autorais e descarte', async ({
  page,
}) => {
  await page.goto('/')
  await expect
    .poll(() => page.evaluate(() => 'fullSceneProof' in window || 'fullSceneError' in window), {
      timeout: 180_000,
    })
    .toBe(true)
  const result = await page.evaluate(() => ({
    result: window.fullSceneProof!,
    error: window.fullSceneError,
  }))
  expect(result.error).toBeUndefined()
  const { cycles, expected, compiled, python } = result.result
  expect(cycles).toHaveLength(3)
  expect(expected.texture).toMatch(/^[a-f0-9]{64}$/)
  expect(compiled.regioes?.map((x) => x.nome)).toEqual(['Oeste', 'Centro', 'Leste'])
  expect(python.map((x) => x.kind)).toEqual(['classic', 'pro'])
  for (const cycle of cycles) {
    expect(cycle.entities).toEqual(expected.entities)
    expect(cycle.height).toBeCloseTo(expected.height, 3)
    expect(cycle.region).toBe('Oeste')
    expect(cycle.water).toEqual(['lago'])
    expect(cycle.paths.sort()).toEqual(['muro', 'trilha'])
    expect(cycle.marker).toMatchObject({ id: 'bau', propriedades: { item: 'chave', moedas: 5 } })
    expect(cycle.properties).toEqual({ tipo: 'pedra', peso: 3, solida: true })
    expect(cycle.painted).toBeGreaterThan(0)
    expect(cycle.calls).toBeGreaterThan(0)
    expect(cycle.textures).toBeGreaterThan(0)
    expect(cycle.colliders).toBeGreaterThan(0)
    expect(cycle.childrenAfter).toBe(0)
    expect(cycle.collidersAfter).toBe(0)
    expect(cycle.after).toEqual(cycles[0]!.after)
  }
})
