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
  LivreJeitoVersaoPublicada,
  proximoGestoDaPublicada,
} from '../src/components/scene-livre/jeito-versao-publicada'

/**
 * A versão publicada (Aula 8 de O Jogo do Meu Jeito reescrito, 29/11/2026): o projeto e o Mural
 * lado a lado; o Mural guarda a cópia, não segue o projeto e só muda publicando de novo; a partida
 * inteira do projeto, da abertura ao recomeço.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-versao-publicada',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['snapshot', 'change-not-published', 'republish-updates', 'full-test-path'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const PUBLICAR: SceneAction = { type: 'jeito-publicada-publicar' }
const NOVA: SceneAction = {
  type: 'jeito-publicada-frase',
  frase: 'Voei com a minha nave do meu jeito!',
}
const ENTER: SceneAction = { type: 'jeito-publicada-enter' }
const BATIDA: SceneAction = { type: 'jeito-publicada-batida' }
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
      <LivreJeitoVersaoPublicada />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const TESTE = [ENTER, BATIDA, BATIDA, BATIDA, ENTER]
const TUDO = [PUBLICAR, NOVA, PUBLICAR, ...TESTE]

describe('a versão publicada', () => {
  test('abre com o projeto e o Mural vazio, e os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('O projeto e o Mural')
    for (const rotulo of [
      'Enviar e compartilhar',
      'Enter',
      'Acertar uma pedra',
      'Pedra bate na nave',
      'Voei com a minha nave do meu jeito!',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    expect(destaques(html)).toEqual(['Enviar e compartilhar'])
    expect(html).toContain('data-mural="vazio"')
    expect(html).toContain('data-figure="nave"')
  })

  test('o palco: a cópia do Mural fica com a frase de quando publicou, até publicar de novo', () => {
    const publicado = palco(play([PUBLICAR]))
    expect(publicado).toContain('data-mural="1"')
    expect(publicado).toContain('data-frase="Boa viagem, comandante!"')
    expect(publicado).toContain('data-mural-diferente="false"')
    const mudou = palco(play([PUBLICAR, NOVA]))
    expect(mudou).toContain('data-mural="1"')
    expect(mudou).toContain('data-mural-diferente="true"')
    expect(texto(mudou)).toContain('no Mural &quot;Boa viagem, comandante!&quot;')
    const atualizado = palco(play([PUBLICAR, NOVA, PUBLICAR]))
    expect(atualizado).toContain('data-mural="2"')
    expect(atualizado).toContain('data-atualizado')
    expect(atualizado).toContain('data-mural-diferente="false"')
    expect(palco(play([PUBLICAR]))).not.toContain('data-atualizado')
    expect(publicado).toContain('data-fundo="nave"')
  })

  test('o palco: a partida do projeto, o resultado e o recomeço', () => {
    expect(palco(play([ENTER]))).toContain('data-figure="asteroide"')
    const fim = palco(play([ENTER, BATIDA, BATIDA, BATIDA]))
    expect(fim).toContain('data-painel="derrota"')
    const recomeco = palco(play(TESTE))
    expect(recomeco).toContain(
      'data-tela-do-jogo="projeto" data-tela="inicio" data-acertos="0" data-vidas="3"',
    )
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play([PUBLICAR, NOVA]), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "O jogo no Mural" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('O jogo no Mural')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(
      /guardou uma cópia|versão de antes|versão de agora|funcionaram juntos/,
    )
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([PUBLICAR])))).toEqual(['Voei com a minha nave do meu jeito!'])
    expect(destaques(tela(play([PUBLICAR, NOVA])))).toEqual(['Enviar e compartilhar'])
    expect(destaques(tela(play([PUBLICAR, NOVA, PUBLICAR])))).toEqual(['Enter'])
    expect(destaques(tela(play([PUBLICAR, NOVA, PUBLICAR, ENTER])))).toEqual(['Pedra bate na nave'])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const v = openScene(start).jeitoVersaoPublicada
    expect(proximoGestoDaPublicada('jeito-versao-publicada-complete', v)).toBeNull()
    expect(proximoGestoDaPublicada('jeito-versao-publicada-ask-muda', v)).toBe('publicar')
    expect(
      proximoGestoDaPublicada('jeito-versao-publicada-ask-atualiza', {
        ...v,
        mural: 'Boa viagem, comandante!',
      }),
    ).toBe('frase-1')
    expect(
      proximoGestoDaPublicada('jeito-versao-publicada-ask-teste', { ...v, tela: 'vitoria' }),
    ).toBe('enter')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre a versão publicada', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'A versão publicada',
      instructions: 'Compare o projeto com o Mural.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-publicada', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Enviar e compartilhar')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-versao-publicada']).toBeDefined()
    expect(TELAS_LIVRES['jeito-versao-publicada']).toBe(LivreJeitoVersaoPublicada)
    expect(sceneDisplaySamples('jeito-versao-publicada').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-versao-publicada"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of [
      'Enviar e compartilhar',
      'Enter',
      'Pedra bate na nave',
      'Rota livre, até a próxima!',
    ])
      expect(texto(bancada)).toContain(rotulo)
  })
})
