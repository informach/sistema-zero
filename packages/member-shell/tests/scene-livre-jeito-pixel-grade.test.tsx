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
  LivreJeitoPixelGrade,
  proximoGestoDaGrade,
} from '../src/components/scene-livre/jeito-pixel-grade'

/**
 * A grade de pixels (Aula 2 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a ideia, sem bloco
 * nem código; cada linha de "O que a grade mostrou" só aparece depois do teste dela; o destaque é o
 * gesto da fala do Zappy; o palco desenha o espelho, o balde e a nave no tamanho escolhido.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-pixel-grade',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['mirror-repeats', 'fill-closed', 'fill-leaks', 'bigger-not-sharper'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const ESPELHO: SceneAction = { type: 'jeito-pixel-espelho', on: true }
const PINTAR: SceneAction = { type: 'jeito-pixel-pintar' }
const BURACO: SceneAction = { type: 'jeito-pixel-borda', buraco: true }
const BALDE: SceneAction = { type: 'jeito-pixel-balde' }
const JOGO: SceneAction = { type: 'jeito-pixel-tamanho', tamanho: 'jogo' }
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
      <LivreJeitoPixelGrade />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const contar = (html: string, marca: string) => html.split(marca).length - 1
const TUDO = [ESPELHO, PINTAR, BALDE, BURACO, BALDE, JOGO]

describe('a grade de pixels', () => {
  test('abre com a grade vazia e os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('A grade de pixels')
    for (const rotulo of [
      'Espelho lado a lado',
      'Pintar a asa',
      'Limpar a grade',
      'Abrir um buraco na borda',
      'Balde de tinta',
      'Tamanho do desenho',
      'Tamanho do jogo',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    expect(destaques(html)).toEqual(['Espelho lado a lado'])
    // Nenhuma figura do elenco: o desenho é o da criança.
    expect(html).not.toContain('data-figure=')
    expect(html).not.toContain('data-casa-pintada=')
    expect(html).toContain('data-fundo="nave"')
  })

  test('o palco: o espelho copia, o balde fica dentro ou escapa, e a nave cresce', () => {
    expect(palco(play([ESPELHO]))).toContain('data-linha-do-meio')
    expect(palco(play([]))).not.toContain('data-linha-do-meio')
    const sem = palco(play([PINTAR]))
    expect(contar(sem, 'data-lado="esquerda"')).toBe(3)
    expect(contar(sem, 'data-lado="direita"')).toBe(0)
    const com = palco(play([ESPELHO, PINTAR]))
    expect(contar(com, 'data-lado="direita"')).toBe(3)
    expect(com).toContain('data-casa-pintada="13,9"')
    expect(palco(play([BALDE]))).toContain('data-casas-com-tinta="36"')
    const vazou = palco(play([BURACO, BALDE]))
    expect(vazou).toContain('data-casas-com-tinta="73"')
    expect(vazou).toContain('data-buraco')
    expect(vazou).toContain('data-tinta="vazou"')
    expect(palco(play([]))).toContain('data-casas-com-tinta="0"')
    expect(palco(play([]))).toContain('data-nave-no-tamanho="32x32"')
    const grande = palco(play([JOGO]))
    expect(grande).toContain('data-nave-no-tamanho="56x64"')
    expect(texto(grande)).toContain('no jogo: 56 por 64')
    // A nave é o desenho do Pinta: o quadro 1 da folha, esticado (o fogo pequeno à vista).
    expect(grande).toContain('viewBox="0 0 32 32"')
    expect(grande).toContain('preserveAspectRatio="none"')
    expect(grande).toContain('data-fogo="5"')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play([ESPELHO, PINTAR]), play([BURACO]), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "O que a grade mostrou" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('O que a grade mostrou')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(/também do outro lado|ficou só dentro|escapou|sem ficar mais lisa/)
    const espelho = texto(tela(play([ESPELHO, PINTAR])))
    expect(espelho).toContain('O traço apareceu também do outro lado do meio')
    expect(espelho.match(/Teste para descobrir/g)?.length).toBe(3)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([ESPELHO])))).toEqual(['Pintar a asa'])
    expect(destaques(tela(play([ESPELHO, PINTAR])))).toEqual(['Balde de tinta'])
    expect(destaques(tela(play([ESPELHO, PINTAR, BALDE])))).toEqual(['Abrir um buraco na borda'])
    expect(destaques(tela(play([ESPELHO, PINTAR, BALDE, BURACO])))).toEqual(['Balde de tinta'])
    expect(destaques(tela(play([ESPELHO, PINTAR, BALDE, BURACO, BALDE])))).toEqual([
      'Tamanho do jogo',
    ])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const p = openScene(start).jeitoPixelGrade
    expect(proximoGestoDaGrade('jeito-pixel-grade-complete', p)).toBeNull()
    expect(proximoGestoDaGrade('jeito-pixel-grade-start', p)).toBe('espelho')
    expect(proximoGestoDaGrade('jeito-pixel-grade-ask-fechada', { ...p, buraco: true })).toBe(
      'borda',
    )
    expect(
      proximoGestoDaGrade('jeito-pixel-grade-ask-espelho', {
        ...p,
        espelho: true,
        asa: { esquerda: true, direita: true },
      }),
    ).toBe('limpar')
    expect(proximoGestoDaGrade('jeito-pixel-grade-ask-ampliada', p)).toBe('jogo')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre a grade de pixels', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'A grade de pixels',
      instructions: 'Teste a grade.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-grade', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Pintar a asa')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-pixel-grade']).toBeDefined()
    expect(TELAS_LIVRES['jeito-pixel-grade']).toBe(LivreJeitoPixelGrade)
    expect(sceneDisplaySamples('jeito-pixel-grade').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-pixel-grade"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of [
      'Espelho lado a lado',
      'Pintar a asa',
      'Balde de tinta',
      'Tamanho do jogo',
    ])
      expect(texto(bancada)).toContain(rotulo)
  })
})
