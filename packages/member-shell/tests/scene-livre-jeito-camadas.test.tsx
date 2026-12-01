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
  LivreJeitoCamadas,
  proximoGestoDasCamadas,
} from '../src/components/scene-livre/jeito-camadas'

/**
 * As camadas e o quadro 2 da pedra (Aula 5 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a
 * ideia, sem bloco nem código; cada linha de "A pedra com chamas e crateras" só aparece depois do
 * teste dela; o destaque é o gesto da fala do Zappy; o palco empilha as formas pela lista Camadas.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-camadas',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['top-in-front', 'flame-behind', 'details-flicker', 'whole-jumps'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const PEDRA: SceneAction = { type: 'jeito-camadas-escolher', forma: 'pedra' }
const CHAMA: SceneAction = { type: 'jeito-camadas-escolher', forma: 'chama' }
const FRENTE: SceneAction = { type: 'jeito-camadas-frente' }
const FUNDO: SceneAction = { type: 'jeito-camadas-fundo' }
const DETALHES: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'detalhes' }
const INTEIRA: SceneAction = { type: 'jeito-camadas-quadro2', mudanca: 'inteira' }
const TOCAR: SceneAction = { type: 'jeito-camadas-previa', on: true }
const TUDO = [PEDRA, FRENTE, CHAMA, FUNDO, DETALHES, TOCAR, INTEIRA]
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
      <LivreJeitoCamadas />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
/** A ordem em que as formas são desenhadas na Prévia (a primeira fica atrás). */
const desenhadas = (html: string) => {
  const previa = html.slice(html.indexOf('data-previa='), html.indexOf('data-painel-camadas'))
  return [...previa.matchAll(/data-forma="(\w+)"/g)].map((m) => m[1])
}

describe('as camadas', () => {
  test('abre com a chama no alto e os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('A pedra com chamas e crateras')
    for (const rotulo of [
      'Forma escolhida',
      'Chama',
      'Crateras',
      'Pedra',
      'Trazer bem para a frente',
      'Levar bem para o fundo',
      'No quadro 2',
      'Só as crateras e as pontas',
      'A pedra inteira',
      'Reproduzir',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    // A fala do começo pede a Pedra.
    expect(destaques(html)).toEqual(['Pedra'])
    expect(html).toContain('data-camadas-ordem="chama,crateras,pedra"')
    expect(html).not.toContain('data-figure=')
  })

  test('o palco: a forma do alto da lista é desenhada por último, e a Prévia troca os quadros', () => {
    expect(desenhadas(palco(play([])))).toEqual(['pedra', 'crateras', 'chama'])
    expect(desenhadas(palco(play([PEDRA, FRENTE])))).toEqual(['crateras', 'chama', 'pedra'])
    expect(desenhadas(palco(play([FUNDO])))).toEqual(['chama', 'pedra', 'crateras'])
    const lista = palco(play([PEDRA, FRENTE]))
    expect(lista).toContain('data-camada="pedra" data-lugar="1" data-escolhida')
    expect(palco(play([]))).toContain('data-previa="parada"')
    const tocando = palco(play([INTEIRA, TOCAR]))
    expect(tocando).toContain('data-previa="tocando"')
    expect(tocando).toContain('data-quadro2="inteira"')
    // A fita mostra o quadro 2 com a pedra inteira mais para baixo.
    expect(tocando).toContain('transform="translate(0 5)"')
    expect(texto(tocando)).toContain('tocando · quadro 1')
    expect(palco(play([DETALHES]))).toContain('L32 4L37')
    expect(palco(play([]))).toContain('data-fundo="nave"')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [
      openScene(start),
      play([PEDRA, FRENTE]),
      play([DETALHES, TOCAR]),
      play(TUDO),
    ]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "A pedra com chamas e crateras" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('A pedra com chamas e crateras')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(/cobrindo as formas|foi para trás|parece viva|pulou/)
    const frente = texto(tela(play([PEDRA, FRENTE])))
    expect(frente).toContain('Apareceu na frente, cobrindo as formas de baixo')
    expect(frente.match(/Teste para descobrir/g)?.length).toBe(3)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([PEDRA])))).toEqual(['Trazer bem para a frente'])
    expect(destaques(tela(play([PEDRA, FRENTE])))).toEqual(['Chama'])
    expect(destaques(tela(play([PEDRA, FRENTE, CHAMA])))).toEqual(['Levar bem para o fundo'])
    expect(destaques(tela(play([PEDRA, FRENTE, CHAMA, FUNDO])))).toEqual([
      'Só as crateras e as pontas',
    ])
    expect(destaques(tela(play([PEDRA, FRENTE, CHAMA, FUNDO, DETALHES])))).toEqual(['Reproduzir'])
    expect(destaques(tela(play([PEDRA, FRENTE, CHAMA, FUNDO, DETALHES, TOCAR])))).toEqual([
      'A pedra inteira',
    ])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const f = openScene(start).jeitoCamadas
    expect(proximoGestoDasCamadas('jeito-camadas-complete', f)).toBeNull()
    expect(proximoGestoDasCamadas('jeito-camadas-start', f)).toBe('forma-pedra')
    // A chama já no fundo: primeiro trazer para a frente.
    expect(
      proximoGestoDasCamadas('jeito-camadas-ask-fundo', {
        ...f,
        ordem: ['pedra', 'crateras', 'chama'],
      }),
    ).toBe('frente')
    // A Prévia tocando com o quadro 2 certo: parar para tocar de novo.
    expect(
      proximoGestoDasCamadas('jeito-camadas-ask-inteira', {
        ...f,
        quadro2: 'inteira',
        previa: true,
      }),
    ).toBe('parar')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre as camadas', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'Camadas e crateras',
      instructions: 'Teste as camadas.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-camadas', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Levar bem para o fundo')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-camadas']).toBeDefined()
    expect(TELAS_LIVRES['jeito-camadas']).toBe(LivreJeitoCamadas)
    expect(sceneDisplaySamples('jeito-camadas').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-camadas"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of [
      'Forma escolhida',
      'Trazer bem para a frente',
      'No quadro 2',
      'Reproduzir',
    ])
      expect(texto(bancada)).toContain(rotulo)
  })
})
