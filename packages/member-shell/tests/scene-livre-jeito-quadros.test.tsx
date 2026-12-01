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
  LivreJeitoQuadros,
  proximoGestoDosQuadros,
} from '../src/components/scene-livre/jeito-quadros'

/**
 * Os quadros da animação (Aula 3 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a ideia, sem
 * bloco nem código; cada linha de "Os quadros da animação" só aparece depois do teste dela; o
 * destaque é o gesto da fala do Zappy; o palco desenha a faixa Spritesheet e a Prévia.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-quadros',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['same-frames-still', 'small-change-pulses', 'body-moved-shakes', 'fps-speed'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const TOCAR: SceneAction = { type: 'jeito-quadros-tocar', on: true }
const PARAR: SceneAction = { type: 'jeito-quadros-tocar', on: false }
const FOGO: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'fogo' }
const CORPO: SceneAction = { type: 'jeito-quadros-quadro2', quadro2: 'corpo' }
const F16: SceneAction = { type: 'jeito-quadros-fps', fps: 16 }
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
      <LivreJeitoQuadros />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const TUDO = [TOCAR, FOGO, CORPO, F16]

describe('os quadros da animação', () => {
  test('abre com os quadros iguais e os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('Os quadros da animação')
    for (const rotulo of [
      'Quadros iguais',
      'Mudar só o fogo',
      'Mudar a nave inteira',
      'Tocar a Prévia',
      '4 quadros por segundo',
      '16 quadros por segundo',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    expect(destaques(html)).toEqual(['Tocar a Prévia'])
    expect(html).not.toContain('data-figure=')
    expect(html).toContain('data-fundo="nave"')
  })

  test('o palco: a faixa com os dois quadros e a Prévia no quadro 1', () => {
    const iguais = palco(play([]))
    expect(iguais).toContain('data-quadro2="igual"')
    expect(iguais).toContain('data-previa="parada"')
    // Iguais: os dois quadros recortam o quadro 1 da folha (o fogo pequeno).
    expect(iguais.split('viewBox="0 0 32 32"').length - 1).toBe(3)
    expect(iguais).not.toContain('viewBox="32 0 32 32"')
    const fogo = palco(play([FOGO, TOCAR]))
    expect(fogo).toContain('data-previa="tocando"')
    expect(fogo).toContain('data-mexe')
    expect(fogo).toContain('viewBox="32 0 32 32"')
    expect(fogo).toContain('data-deslize="0"')
    expect(texto(fogo)).toContain('tocando: 8 por segundo')
    const corpo = palco(play([CORPO]))
    expect(corpo).toContain('data-deslize="2"')
    expect(corpo).toContain('translate(2 0)')
    expect(palco(play([TOCAR]))).not.toContain('data-mexe')
    expect(palco(play([FOGO, TOCAR, F16]))).toContain('data-fps="16"')
    // No servidor, a Prévia mostra o quadro 1.
    expect(fogo).toContain('data-quadro-na-previa="1"')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play([TOCAR]), play([CORPO, TOCAR]), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "Os quadros da animação" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(/ficou parada|pulsou|tremeu|mais rápido/)
    const iguais = texto(tela(play([TOCAR])))
    expect(iguais).toContain('A nave ficou parada, sem nada se mexer')
    expect(iguais.match(/Teste para descobrir/g)?.length).toBe(3)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([TOCAR])))).toEqual(['Mudar só o fogo'])
    expect(destaques(tela(play([TOCAR, PARAR, FOGO])))).toEqual(['Tocar a Prévia'])
    expect(destaques(tela(play([TOCAR, FOGO])))).toEqual(['Mudar a nave inteira'])
    expect(destaques(tela(play([TOCAR, FOGO, CORPO])))).toEqual(['4 quadros por segundo'])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const q = openScene(start).jeitoQuadros
    expect(proximoGestoDosQuadros('jeito-quadros-complete', q)).toBeNull()
    expect(proximoGestoDosQuadros('jeito-quadros-start', q)).toBe('tocar')
    expect(proximoGestoDosQuadros('jeito-quadros-ask-corpo', q)).toBe('corpo')
    expect(proximoGestoDosQuadros('jeito-quadros-ask-ritmo', q)).toBe('fogo')
    expect(
      proximoGestoDosQuadros('jeito-quadros-ask-ritmo', {
        ...q,
        quadro2: 'fogo',
        tocando: true,
        ritmosVistos: [8],
      }),
    ).toBe('fps-4')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre os quadros da animação', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'Os quadros da animação',
      instructions: 'Teste os quadros.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-quadros', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Mudar só o fogo')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-quadros']).toBeDefined()
    expect(TELAS_LIVRES['jeito-quadros']).toBe(LivreJeitoQuadros)
    expect(sceneDisplaySamples('jeito-quadros').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-quadros"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of ['Quadros iguais', 'Mudar a nave inteira', 'Tocar a Prévia'])
      expect(texto(bancada)).toContain(rotulo)
  })
})
