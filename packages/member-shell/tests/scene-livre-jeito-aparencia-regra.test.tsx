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
  LivreJeitoAparenciaRegra,
  proximoGestoDaAparencia,
} from '../src/components/scene-livre/jeito-aparencia-regra'

/**
 * A aparência e a regra (Aula 1 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a ideia; cada
 * linha de "O jogo do seu jeito" só aparece depois do teste dela; o destaque é o gesto da fala do
 * Zappy; o palco mostra o jogo (título só na tela de início) e a nave de perto com a caixa.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-aparencia-regra',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['skin-keeps-rules', 'same-box', 'title-only-screen', 'rule-changes-game'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const ENTER: SceneAction = { type: 'jeito-aparencia-enter' }
const ACERTAR: SceneAction = { type: 'jeito-aparencia-acertar' }
const BATIDA: SceneAction = { type: 'jeito-aparencia-batida' }
const RECOMECAR: SceneAction = { type: 'jeito-aparencia-recomecar' }
const CAIXA: SceneAction = { type: 'jeito-aparencia-caixa', on: true }
const ARRAIA: SceneAction = { type: 'jeito-aparencia-nave', nave: 'arraia' }
const COMETA: SceneAction = { type: 'jeito-aparencia-nave', nave: 'cometa' }
const TITULO: SceneAction = { type: 'jeito-aparencia-titulo', titulo: 'ROTA DO MEU JEITO' }
const META_5: SceneAction = { type: 'jeito-aparencia-meta', meta: 5 }
const NEBULOSA: SceneAction = { type: 'jeito-aparencia-cenario', cenario: 'nebulosa' }
const CINCO = [ACERTAR, ACERTAR, ACERTAR, ACERTAR, ACERTAR]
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
      <LivreJeitoAparenciaRegra />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const NAVE = [ENTER, ACERTAR, ARRAIA, ACERTAR]
const CAIXA_EM_DUAS = [...NAVE, CAIXA, COMETA]
const TITULO_NA_ABERTURA = [...CAIXA_EM_DUAS, RECOMECAR, TITULO, ENTER]
const TUDO = [...TITULO_NA_ABERTURA, META_5, ...CINCO]

describe('a aparência e a regra', () => {
  test('abre na tela de início com os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('A aparência e a regra')
    for (const rotulo of [
      'Enter',
      'Acertar uma pedra',
      'Pedra bate na nave',
      'Recomeçar o jogo',
      'Mostrar caixa',
      'Falcão Azul',
      'Exploradora Coral',
      'Arraia Lilás',
      'Cometa Verde',
      'ROTA DO MEU JEITO',
      'Meta 5',
      'Meta 10',
      'Nebulosa',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    expect(destaques(html)).toEqual(['Enter'])
    expect(html).toContain('data-figure="nave"')
    expect(html).toContain('data-tela="inicio"')
  })

  test('o palco: o título só na tela de início, a pedra só na partida, o cenário do jogo', () => {
    const abertura = palco(openScene(start))
    expect(abertura).toContain('data-titulo="NAVE CONTRA ASTEROIDES"')
    expect(abertura).toContain('data-cenario-do-jogo="aurora"')
    expect(abertura).not.toContain('data-figure="asteroide"')
    expect(abertura).toContain('data-fundo="nave"')
    const partida = palco(play([TITULO, ENTER, NEBULOSA]))
    expect(partida).toContain('data-tela="jogando"')
    expect(partida).not.toContain('data-titulo=')
    expect(partida).toContain('data-figure="asteroide"')
    expect(partida).toContain('data-cenario-do-jogo="nebulosa"')
    expect(palco(play([ENTER, ACERTAR]))).toContain('data-acerto')
    expect(palco(play([ENTER, BATIDA]))).toContain('data-batida')
    expect(palco(play([META_5, ENTER, ...CINCO]))).toContain('data-painel="vitoria"')
  })

  test('a caixa de colisão é a mesma nas duas naves', () => {
    const falcao = palco(play([CAIXA]))
    const arraia = palco(play([CAIXA, ARRAIA]))
    for (const html of [falcao, arraia]) {
      expect(html).toContain('data-caixa="42x48"')
      expect(html).toContain('data-caixa-no-jogo="42x48"')
      expect(texto(html)).toContain('caixa 42 por 48')
    }
    expect(falcao).toContain('data-nave-de-perto="falcao"')
    expect(arraia).toContain('data-nave-de-perto="arraia"')
    expect(palco(play([]))).not.toContain('data-caixa=')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play(NAVE), play(TITULO_NA_ABERTURA), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(/\bbloco|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/)
    }
  })

  test('cada caso de "O jogo do seu jeito" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('O jogo do seu jeito')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(
      /continuaram os mesmos|Continuou com 42|só na tela de início|outro número/,
    )
    const nave = texto(tela(play(NAVE)))
    expect(nave).toContain('A velocidade, as vidas e os acertos continuaram os mesmos')
    expect(nave.match(/Teste para descobrir/g)?.length).toBe(3)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([ENTER])))).toEqual(['Acertar uma pedra'])
    expect(destaques(tela(play([ENTER, ACERTAR])))).toEqual(['Exploradora Coral'])
    expect(destaques(tela(play([ENTER, ACERTAR, ARRAIA])))).toEqual(['Acertar uma pedra'])
    expect(destaques(tela(play(NAVE)))).toEqual(['Mostrar caixa'])
    expect(destaques(tela(play([...NAVE, CAIXA])))).toEqual(['Falcão Azul'])
    expect(destaques(tela(play(CAIXA_EM_DUAS)))).toEqual(['Recomeçar o jogo'])
    expect(destaques(tela(play([...CAIXA_EM_DUAS, RECOMECAR])))).toEqual(['ROTA DO MEU JEITO'])
    expect(destaques(tela(play([...CAIXA_EM_DUAS, RECOMECAR, TITULO])))).toEqual(['Enter'])
    expect(destaques(tela(play(TITULO_NA_ABERTURA)))).toEqual(['Meta 5'])
    expect(destaques(tela(play([...TITULO_NA_ABERTURA, META_5])))).toEqual(['Acertar uma pedra'])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const a = openScene(start).jeitoAparenciaRegra
    expect(proximoGestoDaAparencia('jeito-aparencia-regra-complete', a)).toBeNull()
    expect(proximoGestoDaAparencia('jeito-aparencia-regra-start', a)).toBe('enter')
    expect(
      proximoGestoDaAparencia('jeito-aparencia-regra-ask-meta', { ...a, tela: 'vitoria' }),
    ).toBe('enter')
    expect(proximoGestoDaAparencia('jeito-aparencia-regra-ask-meta', a)).toBe('meta-5')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre a aparência e a regra', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'A aparência e a regra',
      instructions: 'Compare o jogo.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-aparencia', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Acertar uma pedra')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-aparencia-regra']).toBeDefined()
    expect(TELAS_LIVRES['jeito-aparencia-regra']).toBe(LivreJeitoAparenciaRegra)
    expect(sceneDisplaySamples('jeito-aparencia-regra').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-aparencia-regra"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of ['Arraia Lilás', 'Enter', 'Acertar uma pedra', 'Mostrar caixa', 'Meta 5'])
      expect(texto(bancada)).toContain(rotulo)
  })
})
