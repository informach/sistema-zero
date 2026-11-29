import { describe, expect, test } from 'bun:test'
import { publicInteractiveBlock } from '@sistemazero/core/learning'
import {
  discoveryGuidance,
  type ExperimentationActivity,
  openScene,
  type SceneAction,
  type SceneState,
  sceneStart,
  stepScene,
} from '@sistemazero/core/learning/scene'
import { renderToStaticMarkup } from 'react-dom/server'
import { ExplorationStage } from '../src/components/exploration-stage'
import { SceneActivityView } from '../src/components/scene-activity'
import { DiscoveryContext } from '../src/components/scene-discovery-frame'
import { sceneDisplaySamples } from '../src/components/scene-display-samples'
import { TELAS_DO_JEITO } from '../src/components/scene-jeito'
import { LessonSceneControls } from '../src/components/scene-lesson-controls'
import { TELAS_LIVRES } from '../src/components/scene-livre'
import {
  LivreJeitoFolhaQuadros,
  proximoGestoDaFolha,
} from '../src/components/scene-livre/jeito-folha-quadros'

/**
 * A folha de quadros da nave (Aula 6 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a ideia, sem
 * bloco nem código; cada linha de "A nave que vem de uma folha" só aparece depois do teste dela; o
 * destaque é o gesto da fala do Zappy; o palco corta a imagem minha-nave como o Estúdio.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-folha-quadros',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['squashed-sheet', 'right-frame-size', 'wrong-size-cuts', 'animate-plays', 'box-stays'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const SIMPLES: SceneAction = { type: 'jeito-folha-simples' }
const Q16: SceneAction = { type: 'jeito-folha-carregar', quadro: 16 }
const Q32: SceneAction = { type: 'jeito-folha-carregar', quadro: 32 }
const Q64: SceneAction = { type: 'jeito-folha-carregar', quadro: 64 }
const ANIMAR: SceneAction = { type: 'jeito-folha-animar', on: true }
const CAIXA: SceneAction = { type: 'jeito-folha-caixa', on: true }
const tela = (state: SceneState) =>
  renderToStaticMarkup(
    <DiscoveryContext.Provider
      value={{
        activity,
        state,
        dispatch: () => {},
        running: false,
        setRunning: () => {},
        tick: () => {},
        instruction: discoveryGuidance(activity, state).text,
        dialogue: (text) => <p>{text}</p>,
        tools: null,
      }}
    >
      <LivreJeitoFolhaQuadros />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const contar = (html: string, marca: string) => html.split(marca).length - 1
const TUDO = [SIMPLES, Q32, Q16, ANIMAR, Q32, CAIXA, SIMPLES]

describe('a folha de quadros', () => {
  test('abre com a imagem de antes e os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('A folha de quadros da nave')
    for (const rotulo of [
      'Imagem simples',
      'Quadro 16',
      'Quadro 32',
      'Quadro 64',
      'Animar',
      'Mostrar caixa',
      'quadros por segundo',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 5 descobertas')
    expect(destaques(html)).toEqual(['Imagem simples'])
    // A nave de antes é a figura do herói do elenco.
    expect(html).toContain('data-figure="nave"')
    expect(html).toContain('data-imagem="antiga"')
    expect(html).not.toContain('data-corte=')
  })

  test('o palco: espremida, cortada no tamanho certo, em pedaços e num quadro só', () => {
    const espremida = palco(play([SIMPLES]))
    expect(espremida).toContain('data-nave-espremida')
    expect(espremida).toContain('viewBox="0 0 64 32"')
    expect(espremida).not.toContain('data-figure="nave"')
    const certa = palco(play([Q32]))
    expect(contar(certa, 'data-corte=')).toBe(2)
    expect(contar(certa, 'data-quadro-da-folha=')).toBe(2)
    expect(certa).toContain('data-nave-do-quadro="1"')
    expect(certa).toContain('viewBox="0 0 32 32"')
    expect(texto(certa)).toContain('quadros de 32 por 32: 2')
    const pedacos = palco(play([Q16]))
    expect(contar(pedacos, 'data-corte=')).toBe(8)
    expect(pedacos).toContain('viewBox="0 0 16 16"')
    const grande = palco(play([Q64]))
    expect(contar(grande, 'data-corte=')).toBe(1)
    expect(grande).toContain('viewBox="0 0 64 64"')
    // Cada quadro da folha certa guarda uma nave com o seu fogo (o pequeno e o grande).
    expect(certa).toContain('data-fogo="5"')
    expect(certa).toContain('data-fogo="9"')
  })

  test('a animação e a caixa no palco', () => {
    expect(palco(play([Q32, ANIMAR]))).toContain('data-animacao="trocando"')
    expect(texto(palco(play([Q32, ANIMAR])))).toContain('animando: 8 por segundo')
    expect(palco(play([SIMPLES, ANIMAR]))).toContain('data-animacao="um-quadro"')
    expect(palco(play([]))).toContain('data-animacao="parada"')
    const comCaixa = palco(play([CAIXA]))
    expect(comCaixa).toContain('data-caixa="42x48"')
    expect(palco(play([CAIXA, Q32]))).toContain('data-caixa="42x48"')
    expect(texto(comCaixa)).toContain('caixa de colisão 42 por 48')
    expect(palco(play([]))).not.toContain('data-caixa=')
    // O fundo é o da Nave, o jogo do curso.
    expect(comCaixa).toContain('data-fundo="nave"')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play([SIMPLES]), play([Q16, ANIMAR]), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "A nave que vem de uma folha" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('A nave que vem de uma folha')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(5)
    expect(inicio).not.toMatch(/espremidas no lugar|nave inteira|não bateram|fogo pulsou|75%/)
    const simples = texto(tela(play([SIMPLES])))
    expect(simples).toContain('As duas naves apareceram espremidas no lugar de uma')
    expect(simples.match(/Teste para descobrir/g)?.length).toBe(4)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('5 de 5 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([SIMPLES])))).toEqual(['Quadro 32'])
    expect(destaques(tela(play([SIMPLES, Q32])))).toEqual(['Quadro 16'])
    expect(destaques(tela(play([SIMPLES, Q32, Q16])))).toEqual(['Quadro 32'])
    expect(destaques(tela(play([SIMPLES, Q32, Q16, Q32])))).toEqual(['Animar'])
    expect(destaques(tela(play([SIMPLES, Q32, Q16, ANIMAR, Q32])))).toEqual(['Mostrar caixa'])
    expect(destaques(tela(play([SIMPLES, Q32, Q16, ANIMAR, Q32, CAIXA])))).toEqual([
      'Imagem simples',
    ])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const f = openScene(start).jeitoFolhaQuadros
    expect(proximoGestoDaFolha('jeito-folha-quadros-complete', f)).toBeNull()
    expect(proximoGestoDaFolha('jeito-folha-quadros-start', f)).toBe('simples')
    expect(proximoGestoDaFolha('jeito-folha-quadros-ask-errado', f)).toBe('q16')
    expect(
      proximoGestoDaFolha('jeito-folha-quadros-ask-caixa', {
        ...f,
        imagem: 'simples',
        caixa: true,
        caixaVista: ['simples'],
      }),
    ).toBe('q32')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre a folha de quadros', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'A folha de quadros',
      instructions: 'Teste a folha.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-folha', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Quadro 32')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-folha-quadros']).toBeDefined()
    expect(TELAS_LIVRES['jeito-folha-quadros']).toBe(LivreJeitoFolhaQuadros)
    expect(sceneDisplaySamples('jeito-folha-quadros').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-folha-quadros"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of ['Imagem simples', 'Quadro 64', 'Animar', 'Mostrar caixa'])
      expect(texto(bancada)).toContain(rotulo)
  })
})
