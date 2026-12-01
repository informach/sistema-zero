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
  LivreJeitoPedrasAnimadas,
  proximoGestoDasPedras,
} from '../src/components/scene-livre/jeito-pedras-animadas'

/**
 * As pedras que nascem animadas (Aula 7 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a ideia,
 * sem bloco nem código; cada linha de "Os dois relógios das pedras" só aparece depois do teste
 * dela; o destaque é o gesto da fala do Zappy; o palco desenha as pedras do último trecho, animadas
 * ou espremidas, e a caixa de cada uma.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-pedras-animadas',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['spawn-clock-count', 'anim-clock-speed', 'each-rock-animated', 'box-full'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const TEMPO: SceneAction = { type: 'jeito-pedras-tempo' }
const N3: SceneAction = { type: 'jeito-pedras-nascer', segundos: 3 }
const Q16: SceneAction = { type: 'jeito-pedras-qps', qps: 16 }
const TIRAR: SceneAction = { type: 'jeito-pedras-animar', on: false }
const MOSTRAR: SceneAction = { type: 'jeito-pedras-mostrar-caixa', on: true }
const CHEIA: SceneAction = { type: 'jeito-pedras-caixa', caixa: 'cheia' }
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
      <LivreJeitoPedrasAnimadas />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const contar = (html: string, marca: string) => html.split(marca).length - 1
const TUDO = [TEMPO, N3, TEMPO, Q16, TEMPO, TIRAR, TEMPO, MOSTRAR, CHEIA]

describe('as pedras animadas', () => {
  test('abre parado, sem pedras, e com os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('As pedras que nascem animadas')
    for (const rotulo of [
      'Nascer a cada 1,5 segundo',
      'Nascer a cada 3 segundos',
      'Deixar passar 6 segundos',
      'Tirar a animação',
      'Mostrar caixa',
      'Caixa medida no desenho',
      'Caixa de 100%',
      'quadros por segundo',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    expect(destaques(html)).toEqual(['Deixar passar 6 segundos'])
    // As pedras são o desenho da criança, e não uma figura do elenco.
    expect(html).not.toContain('data-figure=')
    expect(html).toContain('data-pedras="0"')
    expect(lido).toContain('nenhuma pedra ainda')
  })

  test('o palco: o relógio decide quantas pedras, e sem animação a pedra nova fica espremida', () => {
    const quatro = palco(play([TEMPO]))
    expect(contar(quatro, 'data-pedra=')).toBe(4)
    expect(contar(quatro, 'data-pedra-animada=')).toBe(4)
    expect(quatro).toContain('viewBox="0 0 64 64"')
    expect(quatro).toContain('data-troca="trocando"')
    expect(texto(quatro)).toContain('pedras: 4')
    const duas = palco(play([N3, TEMPO]))
    expect(contar(duas, 'data-pedra=')).toBe(2)
    const espremidas = palco(play([TIRAR, TEMPO]))
    expect(contar(espremidas, 'data-pedra-espremida')).toBe(4)
    expect(espremidas).toContain('viewBox="0 0 128 64"')
    expect(espremidas).toContain('data-troca="parado"')
    // A folha minha-pedra tem os dois quadros, com as crateras em lugares diferentes.
    expect(quatro).toContain('data-quadro-da-pedra="0"')
    expect(quatro).toContain('data-quadro-da-pedra="1"')
    // O fundo é o da Nave, o jogo do curso.
    expect(quatro).toContain('data-fundo="nave"')
  })

  test('a caixa de cada pedra e o tiro na borda', () => {
    expect(palco(play([]))).not.toContain('data-caixa=')
    const medida = palco(play([TEMPO, MOSTRAR]))
    // Uma caixa em cada pedra do jogo e uma na pedra de perto.
    expect(contar(medida, 'data-caixa="37x46"')).toBe(5)
    expect(medida).toContain('data-tiro-na-borda="passou"')
    const cheia = palco(play([TEMPO, MOSTRAR, CHEIA]))
    expect(contar(cheia, 'data-caixa="48x48"')).toBe(5)
    expect(cheia).toContain('data-tiro-na-borda="acertou"')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play([TEMPO]), play([TIRAR, TEMPO]), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "Os dois relógios das pedras" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('Os dois relógios das pedras')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(/quantas pedras nasceram|giro de cada|espremidas, sem girar|inteira/)
    const nascer = texto(tela(play([TEMPO, N3, TEMPO])))
    expect(nascer).toContain('Mudou quantas pedras nasceram')
    expect(nascer.match(/Teste para descobrir/g)?.length).toBe(3)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([TEMPO])))).toEqual(['Nascer a cada 3 segundos'])
    expect(destaques(tela(play([TEMPO, N3])))).toEqual(['Deixar passar 6 segundos'])
    expect(destaques(tela(play([TEMPO, N3, TEMPO])))).toEqual(['16'])
    expect(destaques(tela(play([TEMPO, N3, TEMPO, Q16])))).toEqual(['Deixar passar 6 segundos'])
    expect(destaques(tela(play([TEMPO, N3, TEMPO, Q16, TEMPO])))).toEqual(['Tirar a animação'])
    expect(destaques(tela(play([TEMPO, N3, TEMPO, Q16, TEMPO, TIRAR])))).toEqual([
      'Deixar passar 6 segundos',
    ])
    expect(destaques(tela(play(TUDO.slice(0, 7))))).toEqual(['Mostrar caixa'])
    expect(destaques(tela(play(TUDO.slice(0, 8))))).toEqual(['Caixa de 100%'])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const p = openScene(start).jeitoPedrasAnimadas
    expect(proximoGestoDasPedras('jeito-pedras-animadas-complete', p)).toBeNull()
    expect(proximoGestoDasPedras('jeito-pedras-animadas-start', p)).toBe('tempo')
    expect(proximoGestoDasPedras('jeito-pedras-animadas-ask-giro', { ...p, animar: false })).toBe(
      'animar',
    )
    expect(
      proximoGestoDasPedras('jeito-pedras-animadas-ask-caixa', {
        ...p,
        mostrarCaixa: true,
        caixa: 'cheia',
      }),
    ).toBe('medida')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre as pedras animadas', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'Pedras que nascem animadas',
      instructions: 'Teste as pedras.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-pedras', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Deixar passar 6 segundos')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-pedras-animadas']).toBeDefined()
    expect(TELAS_LIVRES['jeito-pedras-animadas']).toBe(LivreJeitoPedrasAnimadas)
    expect(sceneDisplaySamples('jeito-pedras-animadas').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-pedras-animadas"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of [
      'Nascer a cada 3 segundos',
      'Deixar passar 6 segundos',
      'Tirar a animação',
      'Mostrar caixa',
      'Caixa de 100%',
    ])
      expect(texto(bancada)).toContain(rotulo)
  })
})
