import { describe, expect, test } from 'bun:test'
import { CAMINHOS_LIVRES_MEU_JEITO_E } from '../../../tests/fixtures/caminhos-livres/meu-jeito-e'
import type { SceneAction } from './actions'

import { discoveryGuidance, discoverySpeechSteps, type ExperimentationActivity } from './index'
import { initialExperiment, stepExperiment } from './session'
import type { SceneStart } from './state'

/**
 * O Jogo do Meu Jeito em exploração livre (Construtor, 02/11/2026): `copy-vs-original`, `published-copy`,
 * `same-rules-new-skin`, `sheet-vs-sprite`, `two-clocks` e `unique-names`. A experiência trabalha só a
 * IDEIA e convida à investigação: antes do teste, o Zappy pergunta e diz o que observar; o resultado só
 * vem na fala de DEPOIS dele. ⚠️ Exceção decidida pela responsável: nas aulas 6 e 7 (`unique-names`,
 * `sheet-vs-sprite`, `two-clocks`) o conceito é o próprio bloco, e o nome dele pode aparecer.
 */
const CENAS = ['copy-vs-original'] as const
type Cena = (typeof CENAS)[number]
/** As metas que os blocos do manifesto do Meu Jeito cobram (aulas 1, 6, 7 e 8). */
const METAS: Record<Cena, string[]> = {
  'copy-vs-original': ['exported', 'imported', 'independent'],
}
/** A cena com o caso do manifesto (cenário e elenco) e a exploração livre ligada. */
const atividadeLivre = (scene: Cena): ExperimentationActivity => ({
  type: 'experimentation',
  scene,
  cenario: 'meu-jeito',
  ...{},
  setup: { freeExploration: true, goals: METAS[scene] },
})
/**
 * Os gestos passam pela SESSÃO de verdade (`stepExperiment`), como no player e no servidor: na
 * exploração livre o `reset` dela é o "Recomeçar experiência", que apaga tudo.
 */
const jogar = (scene: Cena, actions: SceneAction[]) => {
  const activity = atividadeLivre(scene)
  const start: SceneStart = { scene, setup: activity.setup }
  return actions.reduce((s, a) => stepExperiment(start, s, a).session, initialExperiment(start))
    .state
}
const fala = (scene: Cena, actions: SceneAction[]) =>
  discoveryGuidance(atividadeLivre(scene), jogar(scene, actions))?.id
const viu = (scene: Cena, actions: SceneAction[]) => jogar(scene, actions).evidence.discoveries

const falas = new Map(
  CENAS.flatMap((cena) => discoverySpeechSteps(cena).map(({ id, text }) => [id, text] as const)),
)

describe('Meu Jeito (E): o Zappy fala só da ideia', () => {
  test.each(CENAS)('%s tem falas próprias, com a chave da cena', (cena) => {
    const ids = discoverySpeechSteps(cena).map((s) => s.id)
    expect(ids.length).toBeGreaterThanOrEqual(4)
    for (const id of ids) expect(id.startsWith(`${cena}-`)).toBe(true)
    expect(ids).toContain(`${cena}-complete`)
  })

  const SO_A_IDEIA = /\bregra|\bbloco|\bcódigo|\bcomando|\bsprite|\bvariável/i
  test.each(
    [...falas.keys()].filter((id) =>
      ['copy-vs-original-', 'published-copy-', 'same-rules-new-skin-'].some((p) =>
        id.startsWith(p),
      ),
    ),
  )('%s não fala de regra, bloco nem código', (id) => {
    expect(falas.get(id)).not.toMatch(SO_A_IDEIA)
  })

  // A exceção das aulas 6 e 7: o bloco pode aparecer, a regra de programação e o código não.
  test.each(
    [...falas.keys()].filter((id) =>
      ['sheet-vs-sprite-', 'two-clocks-', 'unique-names-'].some((p) => id.startsWith(p)),
    ),
  )('%s (aulas 6 e 7) não fala de regra nem de código', (id) => {
    expect(falas.get(id)).not.toMatch(/\bregra|\bcódigo|\bcomando/i)
  })

  /** Cada fala de ANTES de um teste não conta o resultado dele. */
  const ANTES: [string, RegExp][] = [
    ['copy-vs-original-start', /continuou|cópia|ficou na aula/i],
    ['copy-vs-original-exported', /apareceu|o mesmo jogo|projeto seu/i],
    ['copy-vs-original-imported', /ficou como estava|não mud|cada um segue/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    // A explicação do que JÁ foi testado vem antes do pedido: só o pedido é conferido.
    const texto = falas.get(id) ?? ''
    const pedido = /^sheet-vs-sprite-\d+-|^two-clocks-(each|more|faster)-/.test(id)
      ? texto.slice(texto.indexOf('. ') + 2)
      : texto
    expect(pedido).not.toMatch(resultado)
  })
})

describe('Meu Jeito (E): o caminho livre completa as metas', () => {
  test.each(CENAS)('%s', (cena) => {
    const caminho = CAMINHOS_LIVRES_MEU_JEITO_E[cena] ?? []
    const s = jogar(cena, caminho)
    for (const meta of METAS[cena]) expect(s.evidence.discoveries).toContain(meta)
    expect(fala(cena, caminho)).toBe(`${cena}-complete`)
    // Nenhuma fatia de tempo passa de 1 s (o teto do comando da criança).
    for (const a of caminho) if (a.type === 'advance') expect(a.seconds).toBeLessThanOrEqual(1)
  })
})

describe('Meu Jeito (E): a fala acompanha a ordem da criança', () => {
  test('copy-vs-original: a fala segue baixar, importar e pintar', () => {
    expect(fala('copy-vs-original', [])).toBe('copy-vs-original-start')
    expect(fala('copy-vs-original', [{ type: 'export-file' }])).toBe('copy-vs-original-exported')
    expect(fala('copy-vs-original', [{ type: 'export-file' }, { type: 'import-file' }])).toBe(
      'copy-vs-original-imported',
    )
  })
  test('copy-vs-original: pintar a aula depois de baixar e importar em seguida mostra a diferença', () => {
    const caminho: SceneAction[] = [
      { type: 'export-file' },
      { type: 'recolor', side: 'lesson', color: 'verde' },
      { type: 'import-file' },
    ]
    expect(viu('copy-vs-original', caminho)).toEqual(['exported', 'imported', 'independent'])
    expect(fala('copy-vs-original', caminho)).toBe('copy-vs-original-complete')
  })
  test('copy-vs-original: pintar antes de importar não conta, e importar sem arquivo não faz nada', () => {
    expect(viu('copy-vs-original', [{ type: 'recolor', side: 'lesson', color: 'rosa' }])).toEqual(
      [],
    )
    expect(viu('copy-vs-original', [{ type: 'import-file' }])).toEqual([])
  })
})
