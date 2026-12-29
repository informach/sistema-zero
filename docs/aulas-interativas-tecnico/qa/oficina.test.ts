import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { ActivityPublicationContentSchema } from '../../../packages/core/src/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '../../../packages/core/src/activity-manifests'
import { FAIXAS } from '../computador/bibliotecas'
import { reproduzir, simConfig, simLogica, simSolution } from '../computador/nucleo'
import { ambientes, destinoLivre } from '../computador/uso-livre'
import { biblioteca, caminho } from '../oficina/gerar'

test('o Meu Computador acompanha o repertório das missões de cada faixa', () => {
  expect(JSON.parse(readFileSync(destinoLivre, 'utf8'))).toEqual(
    JSON.parse(JSON.stringify(ambientes())),
  )
})
for (const f of FAIXAS)
  test(`Oficina de Ideias · ${f}`, () => {
    const texto = readFileSync(caminho(f), 'utf8')
    expect(JSON.parse(texto)).toEqual(biblioteca(f))
    const l = parseActivityManifestJson(texto)
    if (l.kind !== 'library') throw Error(f)
    const content = ActivityPublicationContentSchema.parse(
      materializeActivityManifestContent(l.activities[0]!.content, () => crypto.randomUUID()),
    )
    expect(content.record?.ageBand).toBe(f)
    const steps = content.variants[0]!.steps
    expect(steps).toHaveLength(3)
    for (const [i, passo] of steps.entries()) {
      if (
        passo.workspace?.kind !== 'interactive' ||
        passo.workspace.interaction.kind !== 'faisca_game'
      )
        throw Error(f)
      const { config, solution } = passo.workspace.interaction
      const c = simConfig.parse(config),
        s = simSolution.parse(solution)
      expect(c.band).toBe(f)
      expect(c.apps).toEqual(['Oficina de Ideias'])
      expect(c.workshop?.round).toBe(i + 1)
      expect(simLogica.configIssue?.(c)).toBeNull()
      expect(simLogica.solutionIssue?.(c, s)).toBeNull()
      // Uma fruta só é cesta pela metade na feira; nas outras faixas não quer dizer nada.
      const fruta = f === 'faisca' || f === 'explorador' ? 'pera' : 'maçã'
      for (const valor of ['sim', '99,0', '1,2,3,4', fruta, '999,8,1'])
        expect(reproduzir(c, [['oficina', valor]])).toBeNull()
      const avaliar = (steps: typeof s.example) =>
        simLogica.evaluate(c, s, { mechanic: 'simulador', id: c.id, steps }, {} as never).result
      expect(avaliar([])).toBe('not_yet')
      expect(avaliar(s.example)).toBe('passed')
    }
  })
