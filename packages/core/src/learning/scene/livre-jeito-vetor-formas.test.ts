import { describe, expect, test } from 'bun:test'
import {
  abrirCaminho,
  CAMINHOS_LIVRES_JEITO,
  contornoLaranja,
  contornoSemCor,
  emCurva,
  emReta,
  fecharCaminho,
  ponto2,
  ponto3,
  pontoDaPonta,
  preenchimentoMarrom,
  preenchimentoSemCor,
  tamanho48,
  tamanho128,
  tamanho192,
} from '../../../tests/fixtures/caminhos-livres/jeito'
import { scenePaths } from '../../../tests/fixtures/exploration-paths'
import { isSceneAction, type SceneAction } from './actions'
import { openScene, stepScene } from './engine'
import {
  discoveryGuidance,
  discoverySpeechSteps,
  type ExperimentationActivity,
  isSceneSetup,
  sceneStart,
  sceneTargets,
} from './index'
import { jeitoVetorCaminho, jeitoVetorCurvasNaTela } from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * A pedra de vetor (`jeito-vetor-formas`, Aula 4 de O Jogo do Meu Jeito reescrito, 29/11/2026): o
 * Ponto suave arredonda o canto, o caminho aberto continua com a cor de dentro e só a linha do
 * contorno deixa de fechar (como o Pinta), o preenchimento é dentro e o contorno é a borda, e a pedra
 * ampliada continua lisa. Só a ideia, em exploração livre
 * com o Zappy. (O registro `jeito/` inteiro é conferido em `livre-jeito-folha-quadros.test.ts`.)
 */
export const BLOCO_DO_VETOR: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-vetor-formas',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['curve-rounds', 'open-no-fill', 'fill-vs-stroke', 'vector-scales-smooth'],
  },
}
const start = sceneStart(BLOCO_DO_VETOR)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DO_VETOR, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries

const falas = new Map(
  discoverySpeechSteps('jeito-vetor-formas').map(({ id, text }) => [id, text] as const),
)

describe('a pedra de vetor: o motor', () => {
  test('abre com os 6 pontos em canto, o caminho fechado, cinza e escuro, em 64', () => {
    expect(openScene(start).jeitoVetorFormas).toEqual({
      ponto: null,
      curvas: [],
      aberto: false,
      preenchimento: 'cinza',
      contorno: 'escuro',
      tamanho: 64,
      trocas: [],
      last: null,
    })
  })

  test('o caminho: cantos com retas, a curva com a alça no ponto, o aberto sem o trecho do 6 ao 1', () => {
    const fechado = jeitoVetorCaminho({ curvas: [], aberto: false })
    expect(fechado.startsWith('M18 44')).toBe(true)
    expect(fechado.endsWith('Z')).toBe(true)
    expect(fechado).not.toContain('Q')
    const curva = jeitoVetorCaminho({ curvas: [2], aberto: false })
    expect(curva).toContain('Q22 16 31 14')
    const aberto = jeitoVetorCaminho({ curvas: [1, 6], aberto: true })
    expect(aberto.startsWith('M12 34')).toBe(true)
    expect(aberto.endsWith('L24 54')).toBe(true)
    expect(aberto).not.toContain('Q')
    expect(aberto).not.toContain('Z')
    expect(jeitoVetorCurvasNaTela({ curvas: [1, 3, 6], aberto: true })).toEqual([3])
  })

  test('o mesmo gesto duas vezes não muda nada, e sem ponto não há curva', () => {
    for (const gesto of [ponto2, abrirCaminho, preenchimentoMarrom, contornoSemCor, tamanho128]) {
      const uma = jogar([gesto])
      expect(stepScene(start, uma, gesto)).toBe(uma)
    }
    const aberta = openScene(start)
    for (const gesto of [emCurva, emReta, fecharCaminho])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
    const curva = jogar([ponto2, emCurva])
    expect(stepScene(start, curva, emCurva)).toBe(curva)
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    // Escolher um ponto não é ver a curva.
    expect(metas(jogar([ponto2]))).toEqual([])
    expect(metas(jogar([ponto2, emCurva]))).toEqual(['curve-rounds'])
    // A ponta do caminho aberto não tem canto para arredondar.
    expect(metas(jogar([abrirCaminho, pontoDaPonta, emCurva]))).toEqual(['open-no-fill'])
    // Com a pedra invisível, nada se vê.
    expect(metas(jogar([preenchimentoSemCor, contornoSemCor, ponto2, emCurva]))).not.toContain(
      'curve-rounds',
    )
    // A abertura do contorno só aparece com uma cor no Contorno (o Preenchimento não importa: aberto,
    // a cor de dentro continua).
    expect(metas(jogar([abrirCaminho]))).toEqual(['open-no-fill'])
    expect(metas(jogar([preenchimentoSemCor, abrirCaminho]))).toEqual(['open-no-fill'])
    expect(metas(jogar([contornoSemCor, abrirCaminho]))).toEqual([])
    // As duas cores, em qualquer ordem, com o caminho aberto ou fechado (as duas aparecem).
    expect(metas(jogar([preenchimentoMarrom]))).toEqual([])
    expect(metas(jogar([contornoLaranja, preenchimentoMarrom]))).toEqual(['fill-vs-stroke'])
    expect(metas(jogar([abrirCaminho, preenchimentoMarrom, contornoLaranja]))).toEqual([
      'open-no-fill',
      'fill-vs-stroke',
    ])
    // A curva feita na ponta do caminho aberto aparece, e conta, quando o caminho fecha.
    expect(
      metas(jogar([contornoSemCor, abrirCaminho, pontoDaPonta, emCurva, fecharCaminho])),
    ).toEqual(['curve-rounds'])
    expect(metas(jogar([contornoSemCor, abrirCaminho, fecharCaminho]))).toEqual([])
    // Diminuir não é ampliar; ampliar só conta acima do quadro de 64.
    expect(metas(jogar([tamanho48]))).toEqual([])
    expect(metas(jogar([tamanho48, { type: 'jeito-vetor-tamanho', tamanho: 64 }]))).toEqual([])
    expect(metas(jogar([tamanho192, tamanho128]))).toEqual(['vector-scales-smooth'])
    expect(metas(jogar([tamanho128]))).toEqual(['vector-scales-smooth'])
  })

  test('a legenda conta o gesto, sem a regra', () => {
    expect(jogar([ponto2]).caption).toBe('O ponto 2 está escolhido.')
    expect(jogar([ponto2, emCurva]).caption).toBe('O ponto 2 ficou suave.')
    expect(jogar([abrirCaminho, pontoDaPonta, emCurva]).caption).toContain(
      'ponta do caminho aberto',
    )
    expect(jogar([abrirCaminho]).caption).toContain('o trecho do ponto 6 ao ponto 1 saiu')
    expect(jogar([contornoSemCor]).caption).toBe('O Contorno agora está em Sem cor.')
    expect(jogar([tamanho192]).caption).toBe('A pedra agora tem 192 por 192.')
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [
      ponto2,
      emCurva,
      abrirCaminho,
      preenchimentoMarrom,
      contornoSemCor,
      tamanho48,
    ]) {
      expect(isSceneAction(a, 'jeito-vetor-formas')).toBe(true)
      expect(isSceneAction(a, 'jeito-folha-quadros')).toBe(false)
      expect(isSceneSetup({ ...BLOCO_DO_VETOR.setup, actions: [a] }, 'jeito-vetor-formas')).toBe(
        false,
      )
    }
    for (const errada of [
      { type: 'jeito-vetor-ponto', ponto: 7 },
      { type: 'jeito-vetor-ponto', ponto: 0 },
      { type: 'jeito-vetor-preenchimento', cor: 'roxo' },
      { type: 'jeito-vetor-contorno', cor: 'cinza' },
      { type: 'jeito-vetor-tamanho', tamanho: 100 },
      { type: 'jeito-vetor-caminho', aberto: 'sim' },
    ])
      expect(isSceneAction(errada, 'jeito-vetor-formas')).toBe(false)
    expect(isSceneAction({ type: 'jeito-folha-simples' }, 'jeito-vetor-formas')).toBe(false)
    expect(isSceneSetup(BLOCO_DO_VETOR.setup, 'jeito-vetor-formas')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [ponto3, emCurva, abrirCaminho, contornoSemCor, tamanho128])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession(
      'jeito-vetor-formas',
      packExperiment('jeito-vetor-formas', sessao),
    )
    expect(lido?.state.jeitoVetorFormas).toEqual(sessao.state.jeitoVetorFormas)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, f: Partial<SceneState['jeitoVetorFormas']>) =>
      isSceneState({ ...e, jeitoVetorFormas: { ...e.jeitoVetorFormas, ...f } })
    expect(com(s, { ponto: 7 as never })).toBe(false)
    expect(com(s, { curvas: [3, 2] as never })).toBe(false)
    expect(com(s, { curvas: [3, 3] as never })).toBe(false)
    expect(com(s, { tamanho: 100 as never })).toBe(false)
    expect(com(s, { trocas: ['contorno', 'contorno'] })).toBe(false)
    expect(com(s, { last: 'abrir', aberto: false })).toBe(false)
    expect(com(openScene(start), { curvas: [2] })).toBe(false)
    const copia = cloneScene(s)
    copia.jeitoVetorFormas.curvas.push(5)
    copia.jeitoVetorFormas.trocas.push('preenchimento')
    expect(s.jeitoVetorFormas.curvas).toEqual([3])
    expect(s.jeitoVetorFormas.trocas).toEqual(['contorno'])
  })

  test('a faixa e a frase dizem as escolhas e os números, nunca a regra', () => {
    expect(
      sceneReadout('jeito-vetor-formas', openScene(start)).map((r) => `${r.label} ${r.value}`),
    ).toEqual([
      'caminho fechado · 0 pontos suaves',
      'cores preenchimento cinza · contorno escuro',
      'tamanho 64 por 64',
    ])
    expect(
      sceneReadout('jeito-vetor-formas', jogar([ponto2, emCurva, abrirCaminho, contornoSemCor]))
        .map((r) => r.value)
        .join(' | '),
    ).toBe('aberto · 1 ponto suave | preenchimento cinza · contorno Sem cor | 64 por 64')
    expect(sceneSituation('jeito-vetor-formas', openScene(start))).toBe(
      'A pedra tem 6 pontos e 64 por 64. Todos os pontos são cantos. O caminho está fechado. Preenchimento cinza, contorno escuro.',
    )
  })
})

describe('a pedra de vetor: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-vetor-formas-')).toBe(true)
    expect(falas.size).toBe(18)
    const slots = falasDaCena({
      instructions: 'Teste a pedra.',
      activity: BLOCO_DO_VETOR,
      prediction: {
        context: SCENE_QUESTIONS['jeito-vetor-formas'].prediction.context,
        prompt: SCENE_QUESTIONS['jeito-vetor-formas'].prediction.prompt,
        choices: SCENE_QUESTIONS['jeito-vetor-formas'].prediction.choices,
      },
      checkpoint: SCENE_QUESTIONS['jeito-vetor-formas'].explain,
    })
    expect(slots.length).toBeLessThanOrEqual(VOZ_LIMITS.entradas)
  })
  test.each([
    ...falas.keys(),
  ])('%s não fala de bloco, Se, então, senão, variável nem código', (id) => {
    expect(falas.get(id)).not.toMatch(
      /\bbloco|\bregra|\bentão\b|\bsenão\b|\bSe\b|variável|constante|código|\baperte\b|\bele\b|\bela\b|\beles\b|\bdele\b|\bnele\b|sprite|frame|hitbox/,
    )
  })
  test('os botões citados são os da tela', () => {
    const botoes = ['Ponto suave', 'Abrir o caminho']
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(
        /(?:[Cc]lique em|depois em|ou em| e em) ([^.?,:]+?)(?: e |[.?,:]| ou )/g,
      )) {
        citados++
        expect(
          botoes.some((b) => citado[1]?.startsWith(b)),
          `${id}: "${citado[1]}"`,
        ).toBe(true)
      }
    expect(citados).toBeGreaterThan(5)
  })
  const ANTES: [string, RegExp][] = [
    ['jeito-vetor-formas-start', /arredond/i],
    ['jeito-vetor-formas-ask-curva', /arredond/i],
    ['jeito-vetor-formas-ask-aberto', /continuou|não passa|ficou aberta/i],
    ['jeito-vetor-formas-ask-cores', /dentro|borda/i],
    ['jeito-vetor-formas-ask-tamanho', /lis|degrau/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('a pedra de vetor: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-vetor-formas-start')
    expect(fala([ponto2])).toBe('jeito-vetor-formas-ask-curva')
    expect(fala([ponto2, emCurva])).toBe('jeito-vetor-formas-curva-then-aberto')
    expect(fala([ponto2, emCurva, abrirCaminho])).toBe('jeito-vetor-formas-aberto-then-cores')
    expect(fala([ponto2, emCurva, abrirCaminho, fecharCaminho])).toBe(
      'jeito-vetor-formas-ask-cores',
    )
    expect(
      fala([ponto2, emCurva, abrirCaminho, fecharCaminho, preenchimentoMarrom, contornoSemCor]),
    ).toBe('jeito-vetor-formas-cores-then-tamanho')
    expect(fala(CAMINHOS_LIVRES_JEITO['jeito-vetor-formas'] ?? [])).toBe(
      'jeito-vetor-formas-complete',
    )
  })
  test('o guia segue o motor: curva só num ponto que aparece, maior só quando cresceu (C17)', () => {
    // A ponta do caminho aberto não tem canto: a fala não explica uma curva que não apareceu.
    expect(fala([abrirCaminho, fecharCaminho, abrirCaminho, pontoDaPonta, emCurva])).toBe(
      'jeito-vetor-formas-ask-curva',
    )
    // Fechar o caminho mostra a curva da ponta: aí sim a fala explica.
    expect(
      fala([contornoSemCor, abrirCaminho, pontoDaPonta, emCurva, contornoLaranja, fecharCaminho]),
    ).toBe('jeito-vetor-formas-curva-then-aberto')
    // Encolher de 192 para 128 não é ampliar: a fala não diz "ficou maior".
    expect(fala([ponto2, emCurva, tamanho192])).toBe('jeito-vetor-formas-tamanho-then-aberto')
    expect(fala([ponto2, emCurva, tamanho192, tamanho128])).toBe('jeito-vetor-formas-ask-aberto')
    expect(jogar([tamanho192, tamanho128]).jeitoVetorFormas.last).toBe('diminuir')
  })
  test('começando por outro controle, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([tamanho192])).toBe('jeito-vetor-formas-tamanho-then-curva')
    expect(fala([abrirCaminho])).toBe('jeito-vetor-formas-aberto-then-curva')
    expect(fala([preenchimentoMarrom])).toBe('jeito-vetor-formas-ask-curva')
  })
})

describe('a pedra de vetor: o caminho livre', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-vetor-formas']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-vetor-formas'] ?? []],
  ])('%s completa as quatro metas e fecha com jeito-vetor-formas-complete', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DO_VETOR))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DO_VETOR, sessao.state).id).toBe('jeito-vetor-formas-complete')
  })
})
