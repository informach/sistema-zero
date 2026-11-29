import { describe, expect, test } from 'bun:test'
import {
  animarPedras,
  CAMINHOS_LIVRES_JEITO,
  caixaCheia,
  caixaMedida,
  esconderCaixaDaPedra,
  mostrarCaixaDaPedra,
  nascerA1e5,
  nascerA3,
  passar6Segundos,
  pedrasQps4,
  pedrasQps16,
  tirarAnimacao,
} from '../../../tests/fixtures/caminhos-livres/jeito'
import { scenePaths } from '../../../tests/fixtures/exploration-paths'
import { isSceneAction, type SceneAction } from './actions'
import { SCENE_ROLES } from './cast'
import { openScene, stepScene } from './engine'
import {
  discoveryGuidance,
  discoverySpeechSteps,
  type ExperimentationActivity,
  isSceneSetup,
  sceneStart,
  sceneTargets,
} from './index'
import {
  JEITO_CENAS,
  JEITO_PEDRAS_CAIXAS,
  JEITO_PEDRAS_NASCER,
  JEITO_PEDRAS_QPS,
  jeitoPedrasCaixa,
  jeitoPedrasPorTrecho,
  jeitoPedrasQuadro,
  jeitoPedrasTiroAcerta,
} from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * As pedras que nascem animadas (`jeito-pedras-animadas`, Aula 7 de O Jogo do Meu Jeito reescrito,
 * 29/11/2026): o relógio de nascer, a velocidade da animação, a animação de cada pedra nova e a
 * caixa de 100%. Só a ideia, em exploração livre com o Zappy.
 */
export const BLOCO_DAS_PEDRAS: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-pedras-animadas',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['spawn-clock-count', 'anim-clock-speed', 'each-rock-animated', 'box-full'],
  },
}
const start = sceneStart(BLOCO_DAS_PEDRAS)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DAS_PEDRAS, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries

const falas = new Map(
  discoverySpeechSteps('jeito-pedras-animadas').map(({ id, text }) => [id, text] as const),
)

describe('as pedras animadas: o motor', () => {
  test('abre parado, sem pedras, com 1,5 s, 8 quadros por segundo, animando e a caixa medida', () => {
    expect(openScene(start).jeitoPedrasAnimadas).toEqual({
      nascer: 1.5,
      qps: 8,
      animar: true,
      caixa: 'medida',
      mostrarCaixa: false,
      tempo: 0,
      nascidas: 0,
      pedras: [],
      trechos: [],
      caixaVista: [],
      last: null,
    })
  })

  test('as medidas: 6 s dão 4 pedras com 1,5 s e 2 com 3 s; a caixa medida e a de 100%', () => {
    expect(jeitoPedrasPorTrecho(1.5)).toBe(4)
    expect(jeitoPedrasPorTrecho(3)).toBe(2)
    expect(jeitoPedrasCaixa('cheia')).toEqual({ x: 0, y: 0, largura: 48, altura: 48 })
    expect(jeitoPedrasCaixa('medida')).toEqual({ x: 6, y: 1, largura: 37, altura: 46 })
    // O tiro perto da borda do quadrado, longe da tinta: só a caixa de 100% acerta.
    expect(jeitoPedrasTiroAcerta('cheia')).toBe(true)
    expect(jeitoPedrasTiroAcerta('medida')).toBe(false)
    // Cada pedra começa o giro no quadro 0, na hora em que nasce; sem animação, fica no 0.
    const pedra = { id: 1, nasceuEm: 1.5, animada: true }
    expect(jeitoPedrasQuadro(pedra, 1.5, 8)).toBe(0)
    expect(jeitoPedrasQuadro(pedra, 1.5 + 1 / 8, 8)).toBe(1)
    expect(jeitoPedrasQuadro({ ...pedra, animada: false }, 3, 8)).toBe(0)
  })

  test('deixar passar 6 segundos cria as pedras do trecho, com a animação das escolhas de agora', () => {
    const um = jogar([passar6Segundos]).jeitoPedrasAnimadas
    expect(um.tempo).toBe(6)
    expect(um.pedras).toEqual([
      { id: 1, nasceuEm: 1.5, animada: true },
      { id: 2, nasceuEm: 3, animada: true },
      { id: 3, nasceuEm: 4.5, animada: true },
      { id: 4, nasceuEm: 6, animada: true },
    ])
    const dois = jogar([
      passar6Segundos,
      nascerA3,
      tirarAnimacao,
      passar6Segundos,
    ]).jeitoPedrasAnimadas
    expect(dois.tempo).toBe(12)
    expect(dois.nascidas).toBe(6)
    expect(dois.pedras).toEqual([
      { id: 5, nasceuEm: 9, animada: false },
      { id: 6, nasceuEm: 12, animada: false },
    ])
    // Tirar a animação não muda as pedras que já nasceram.
    expect(jogar([passar6Segundos, tirarAnimacao]).jeitoPedrasAnimadas.pedras).toEqual(um.pedras)
  })

  test('o mesmo gesto duas vezes não muda nada', () => {
    const aberta = openScene(start)
    for (const gesto of [nascerA1e5, animarPedras, caixaMedida, esconderCaixaDaPedra])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
    expect(stepScene(start, aberta, { type: 'jeito-pedras-qps', qps: 8 })).toBe(aberta)
    for (const gesto of [nascerA3, tirarAnimacao, caixaCheia, mostrarCaixaDaPedra, pedrasQps16]) {
      const uma = jogar([gesto])
      expect(stepScene(start, uma, gesto)).toBe(uma)
    }
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    // Um trecho só não compara nada; mudar o relógio sem deixar o tempo passar também não.
    expect(metas(jogar([passar6Segundos]))).toEqual([])
    expect(metas(jogar([passar6Segundos, nascerA3]))).toEqual([])
    expect(metas(jogar([passar6Segundos, nascerA3, passar6Segundos]))).toEqual([
      'spawn-clock-count',
    ])
    // Mudar o relógio E a velocidade não é mudar só o relógio (a velocidade trocada com as pedras
    // girando na tela é que mostrou o giro).
    expect(metas(jogar([passar6Segundos, nascerA3, pedrasQps4, passar6Segundos]))).toEqual([
      'anim-clock-speed',
    ])
    // A velocidade sem pedra na tela, ou com as pedras sem animação, não mostra giro nenhum.
    expect(metas(jogar([pedrasQps16]))).toEqual([])
    expect(metas(jogar([tirarAnimacao, passar6Segundos, pedrasQps16]))).toEqual([])
    expect(metas(jogar([passar6Segundos, pedrasQps16]))).toEqual(['anim-clock-speed'])
    // Ou dois trechos animados que diferem só na velocidade.
    expect(metas(jogar([pedrasQps4, passar6Segundos, pedrasQps16, passar6Segundos]))).toEqual([
      'anim-clock-speed',
    ])
    expect(metas(jogar([tirarAnimacao, passar6Segundos, pedrasQps16, passar6Segundos]))).toEqual([])
    // Tirar a animação sem deixar o tempo passar, ou sem um trecho animado para comparar, não basta.
    expect(metas(jogar([passar6Segundos, tirarAnimacao]))).toEqual([])
    expect(metas(jogar([tirarAnimacao, passar6Segundos]))).toEqual([])
    expect(metas(jogar([passar6Segundos, tirarAnimacao, passar6Segundos]))).toEqual([
      'each-rock-animated',
    ])
    // A caixa vista numa escolha só não compara; trocar a caixa escondida também não.
    expect(metas(jogar([mostrarCaixaDaPedra]))).toEqual([])
    expect(metas(jogar([caixaCheia, mostrarCaixaDaPedra]))).toEqual([])
    expect(metas(jogar([mostrarCaixaDaPedra, esconderCaixaDaPedra, caixaCheia]))).toEqual([])
    expect(metas(jogar([mostrarCaixaDaPedra, caixaCheia]))).toEqual(['box-full'])
    expect(metas(jogar([caixaCheia, mostrarCaixaDaPedra, caixaMedida]))).toEqual(['box-full'])
  })

  test('a legenda conta o trecho depois do gesto', () => {
    expect(jogar([passar6Segundos]).caption).toContain('nasceram 4 pedras, uma a cada 1,5 segundo')
    expect(jogar([nascerA3, passar6Segundos]).caption).toContain('nasceram 2 pedras')
    expect(jogar([tirarAnimacao, passar6Segundos]).caption).toContain('nasceram sem a animação')
    expect(jogar([passar6Segundos, tirarAnimacao]).caption).toContain('continuam como estavam')
    expect(jogar([passar6Segundos, pedrasQps16]).caption).toContain('Continuam 4 pedras na tela')
    expect(jogar([mostrarCaixaDaPedra]).caption).toContain('37 por 46')
    expect(jogar([caixaCheia]).caption).toContain('100%, 48 por 48')
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [passar6Segundos, nascerA3, pedrasQps16, tirarAnimacao, caixaCheia]) {
      expect(isSceneAction(a, 'jeito-pedras-animadas')).toBe(true)
      expect(isSceneAction(a, 'jeito-folha-quadros')).toBe(false)
      expect(
        isSceneSetup({ ...BLOCO_DAS_PEDRAS.setup, actions: [a] }, 'jeito-pedras-animadas'),
      ).toBe(false)
    }
    expect(isSceneAction({ type: 'jeito-folha-simples' }, 'jeito-pedras-animadas')).toBe(false)
    for (const errada of [
      { type: 'jeito-pedras-nascer', segundos: 2 },
      { type: 'jeito-pedras-nascer', segundos: '3' },
      { type: 'jeito-pedras-qps', qps: 12 },
      { type: 'jeito-pedras-animar', on: 'sim' },
      { type: 'jeito-pedras-caixa', caixa: 75 },
      { type: 'jeito-pedras-mostrar-caixa' },
    ])
      expect(isSceneAction(errada, 'jeito-pedras-animadas')).toBe(false)
    expect(isSceneAction({ type: 'reset' }, 'jeito-pedras-animadas')).toBe(true)
    expect(isSceneSetup(BLOCO_DAS_PEDRAS.setup, 'jeito-pedras-animadas')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [
      passar6Segundos,
      nascerA3,
      tirarAnimacao,
      passar6Segundos,
      mostrarCaixaDaPedra,
    ])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession(
      'jeito-pedras-animadas',
      packExperiment('jeito-pedras-animadas', sessao),
    )
    expect(lido?.state.jeitoPedrasAnimadas).toEqual(sessao.state.jeitoPedrasAnimadas)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, p: Partial<SceneState['jeitoPedrasAnimadas']>) =>
      isSceneState({ ...e, jeitoPedrasAnimadas: { ...e.jeitoPedrasAnimadas, ...p } })
    expect(com(s, { nascer: 2 as never })).toBe(false)
    expect(com(s, { qps: 12 as never })).toBe(false)
    expect(com(s, { tempo: 7 })).toBe(false)
    expect(com(s, { caixaVista: ['medida', 'medida'] })).toBe(false)
    // A caixa à vista sem a caixa de agora na memória é um retrato que nenhum gesto faz.
    expect(com(s, { caixaVista: [] })).toBe(false)
    // Pedra de fora do último trecho, ou com número de quem ainda não nasceu.
    expect(com(s, { pedras: [{ id: 5, nasceuEm: 2, animada: false }] })).toBe(false)
    expect(com(s, { pedras: [{ id: 9, nasceuEm: 9, animada: false }] })).toBe(false)
    expect(com(s, { trechos: [] })).toBe(false)
    expect(com(openScene(start), { last: 'tempo' })).toBe(false)
    expect(com(openScene(start), { pedras: [{ id: 1, nasceuEm: 0, animada: true }] })).toBe(false)
    // A cópia não compartilha as pedras nem a memória.
    const copia = cloneScene(s)
    copia.jeitoPedrasAnimadas.pedras[0]!.animada = true
    copia.jeitoPedrasAnimadas.trechos.pop()
    copia.jeitoPedrasAnimadas.caixaVista.push('cheia')
    expect(s.jeitoPedrasAnimadas.pedras[0]?.animada).toBe(false)
    expect(s.jeitoPedrasAnimadas.trechos).toHaveLength(2)
    expect(s.jeitoPedrasAnimadas.caixaVista).toEqual(['medida'])
  })

  test('a faixa e a frase dizem as escolhas e os números, nunca a regra', () => {
    expect(sceneReadout('jeito-pedras-animadas', openScene(start)).map((r) => r.value)).toEqual([
      'a cada 1,5 segundo',
      '8 quadros por segundo',
      'escondida',
    ])
    expect(
      sceneReadout(
        'jeito-pedras-animadas',
        jogar([nascerA3, tirarAnimacao, mostrarCaixaDaPedra, caixaCheia]),
      ).map((r) => `${r.label} ${r.value}`),
    ).toEqual([
      'relógio de nascer a cada 3 segundos',
      'animação desligada · 8 quadros por segundo',
      'caixa de colisão 100%, 48 por 48',
    ])
    expect(sceneSituation('jeito-pedras-animadas', openScene(start))).toBe(
      'As pedras nascem a cada 1,5 segundo. Ainda não nasceu nenhuma pedra. Cada pedra nova ganha a animação, com 8 quadros por segundo.',
    )
    const misturada = { ...jogar([passar6Segundos, tirarAnimacao]), caption: '' }
    expect(sceneSituation('jeito-pedras-animadas', misturada)).toBe(
      'As pedras nascem a cada 1,5 segundo. Há 4 pedras na tela, todas girando. As pedras novas nascem sem a animação.',
    )
  })

  test('as pedras são o desenho da criança: o palco não desenha papel do elenco', () => {
    expect(SCENE_ROLES['jeito-pedras-animadas']).toEqual([])
    expect(JEITO_PEDRAS_NASCER).toEqual([1.5, 3])
    expect(JEITO_PEDRAS_QPS).toEqual([4, 8, 16])
    expect(JEITO_PEDRAS_CAIXAS).toEqual(['medida', 'cheia'])
    expect(JEITO_CENAS['jeito-pedras-animadas'].perguntas.prediction.revealOn).toBe(
      'spawn-clock-count',
    )
  })
})

describe('as pedras animadas: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-pedras-animadas-')).toBe(true)
    expect(falas.size).toBe(18)
    const slots = falasDaCena({
      instructions: 'Teste as pedras.',
      activity: BLOCO_DAS_PEDRAS,
      prediction: {
        context: SCENE_QUESTIONS['jeito-pedras-animadas'].prediction.context,
        prompt: SCENE_QUESTIONS['jeito-pedras-animadas'].prediction.prompt,
        choices: SCENE_QUESTIONS['jeito-pedras-animadas'].prediction.choices,
      },
      checkpoint: SCENE_QUESTIONS['jeito-pedras-animadas'].explain,
    })
    expect(slots.length).toBeLessThanOrEqual(VOZ_LIMITS.entradas)
  })
  test.each([
    ...falas.keys(),
  ])('%s não fala de bloco, Se, então, senão, variável nem código', (id) => {
    expect(falas.get(id)).not.toMatch(
      /\bbloco|\bregra|\bentão\b|\bsenão\b|\bSe\b|variável|constante|código|\baperte\b|\bele\b|\bela\b|\beles\b|\belas\b|\bdele\b|\bnele\b|sprite|frame|hitbox/,
    )
  })
  test('os botões citados são os da tela', () => {
    const botoes = [
      'Deixar passar 6 segundos',
      'Nascer a cada 1,5 segundo',
      'Nascer a cada 3 segundos',
      'Tirar a animação',
      'Animar logo depois de criar',
      'Mostrar caixa',
      'Caixa medida no desenho',
      'Caixa de 100%',
    ]
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(
        /(?:[Cc]lique em|clicar em|depois em|ou em| e em) ([^.?:]+?)(?: e |[.?:]|, | ou | de novo)/g,
      )) {
        citados++
        expect(
          botoes.some((b) => citado[1]?.startsWith(b)),
          `${id}: "${citado[1]}"`,
        ).toBe(true)
      }
    expect(citados).toBeGreaterThan(15)
  })
  // Antes de um teste, a fala não conta o que ele mostra.
  const ANTES: [string, RegExp][] = [
    ['jeito-pedras-animadas-start', /menos|mais pedras|mesmo jeito|igual/i],
    ['jeito-pedras-animadas-ask-nascer', /menos|mais pedras|mesmo jeito|igual|outro número/i],
    ['jeito-pedras-animadas-ask-giro', /mais rápido|mais devagar|não mudou/i],
    ['jeito-pedras-animadas-ask-cada', /espremid|sem girar|precisa/i],
    ['jeito-pedras-animadas-ask-caixa', /menor|inteira|48/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('as pedras animadas: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-pedras-animadas-start')
    // Um trecho só ainda não comparou: a fala volta a pedir o relógio.
    expect(fala([passar6Segundos])).toBe('jeito-pedras-animadas-ask-nascer')
    const nascer = [passar6Segundos, nascerA3, passar6Segundos]
    expect(fala(nascer)).toBe('jeito-pedras-animadas-nascer-then-giro')
    const giro = [...nascer, pedrasQps16]
    expect(fala(giro)).toBe('jeito-pedras-animadas-giro-then-cada')
    // O trecho de depois do 16 compara de novo a velocidade: a fala explica o que a criança viu.
    expect(fala([...giro, passar6Segundos])).toBe('jeito-pedras-animadas-giro-then-cada')
    expect(fala([...giro, tirarAnimacao])).toBe('jeito-pedras-animadas-ask-cada')
    const cada = [...giro, passar6Segundos, tirarAnimacao, passar6Segundos]
    expect(fala(cada)).toBe('jeito-pedras-animadas-cada-then-caixa')
    expect(fala([...cada, mostrarCaixaDaPedra])).toBe('jeito-pedras-animadas-ask-caixa')
    expect(fala(CAMINHOS_LIVRES_JEITO['jeito-pedras-animadas'] ?? [])).toBe(
      'jeito-pedras-animadas-complete',
    )
  })
  test('começando por outro botão, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([mostrarCaixaDaPedra, caixaCheia])).toBe('jeito-pedras-animadas-caixa-then-nascer')
    expect(fala([passar6Segundos, pedrasQps16])).toBe('jeito-pedras-animadas-giro-then-nascer')
    expect(fala([mostrarCaixaDaPedra])).toBe('jeito-pedras-animadas-start')
  })
})

describe('as pedras animadas: o caminho livre', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-pedras-animadas']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-pedras-animadas'] ?? []],
  ])('%s completa as quatro metas e fecha com jeito-pedras-animadas-complete', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DAS_PEDRAS))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DAS_PEDRAS, sessao.state).id).toBe(
      'jeito-pedras-animadas-complete',
    )
  })
})
