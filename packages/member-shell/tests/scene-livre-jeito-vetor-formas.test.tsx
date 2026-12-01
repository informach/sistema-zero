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
  LivreJeitoVetorFormas,
  proximoGestoDoVetor,
} from '../src/components/scene-livre/jeito-vetor-formas'

/**
 * A pedra de vetor (Aula 4 de O Jogo do Meu Jeito reescrito, 29/11/2026): só a ideia, sem bloco nem
 * código; cada linha de "A pedra feita de formas" só aparece depois do teste dela; o destaque é o
 * gesto da fala do Zappy; o palco desenha a pedra pelo caminho do core.
 */
const activity: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-vetor-formas',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['curve-rounds', 'open-no-fill', 'fill-vs-stroke', 'vector-scales-smooth'],
  },
}
const start = sceneStart(activity)
const play = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const P2: SceneAction = { type: 'jeito-vetor-ponto', ponto: 2 }
const P1: SceneAction = { type: 'jeito-vetor-ponto', ponto: 1 }
const CURVA: SceneAction = { type: 'jeito-vetor-curva', on: true }
const ABRIR: SceneAction = { type: 'jeito-vetor-caminho', aberto: true }
const FECHAR: SceneAction = { type: 'jeito-vetor-caminho', aberto: false }
const MARROM: SceneAction = { type: 'jeito-vetor-preenchimento', cor: 'marrom' }
const SEM_CONTORNO: SceneAction = { type: 'jeito-vetor-contorno', cor: 'sem-cor' }
const T192: SceneAction = { type: 'jeito-vetor-tamanho', tamanho: 192 }
const TUDO = [P2, CURVA, ABRIR, FECHAR, MARROM, SEM_CONTORNO, T192]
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
      <LivreJeitoVetorFormas />
    </DiscoveryContext.Provider>,
  )
const palco = (state: SceneState) =>
  renderToStaticMarkup(<ExplorationStage activity={activity} state={state} dispatch={() => {}} />)
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const destaques = (html: string) =>
  [...html.matchAll(/data-tom="gesto"[^>]*>(.*?)<\/button>/g)].map((m) => texto(m[1] ?? '').trim())
const contar = (html: string, marca: string) => html.split(marca).length - 1

describe('a pedra de vetor', () => {
  test('abre com a pedra fechada e os controles com os nomes da aula', () => {
    const html = tela(openScene(start))
    const lido = texto(html)
    expect(lido).toContain('A pedra de vetor')
    for (const rotulo of [
      'Ponto escolhido',
      'Ponto suave',
      'Abrir o caminho',
      'Preenchimento',
      'Contorno',
      'Sem cor',
      'Tamanho da pedra',
    ])
      expect(lido).toContain(rotulo)
    expect(lido).toContain('0 de 4 descobertas')
    // A fala do começo pede um ponto: o destaque é um ponto livre.
    expect(destaques(html)).toEqual(['2'])
    expect(html).toContain('data-caminho="fechado"')
    expect(contar(html, 'data-ponto=')).toBe(6)
    // A pedra é o desenho da criança: nenhuma figura do elenco.
    expect(html).not.toContain('data-figure=')
  })

  test('o palco: a curva, o caminho aberto com a cor de dentro e a borda aberta, o Sem cor e a pedra ampliada', () => {
    const curva = palco(play([P2, CURVA]))
    expect(curva).toContain('data-ponto-escolhido')
    expect(curva).toContain('data-curvas="2"')
    expect(curva).toContain('Q22 16 31 14')
    const aberta = palco(play([ABRIR]))
    expect(aberta).toContain('data-caminho="aberto"')
    // Como o Pinta: aberto, a cor de dentro continua (o `<path>` sem `Z` pinta por dentro), e a lupa
    // vai para o lado do ponto 6 ao ponto 1, onde a linha da borda não passa mais.
    expect(aberta).toContain('data-preenchimento="cinza"')
    expect(aberta).toContain('fill-scene-rock stroke-scene-rock-dark')
    expect(aberta).not.toContain('Z"')
    expect(aberta).toContain('data-lado-de-perto="6-1"')
    expect(palco(play([]))).toContain('data-lado-de-perto="3-4"')
    // A ponta do caminho aberto não mostra a curva.
    expect(palco(play([ABRIR, P1, CURVA]))).toContain('data-ponta')
    expect(palco(play([ABRIR, P1, CURVA]))).not.toContain('data-curvas=')
    const sem = palco(play([SEM_CONTORNO]))
    expect(sem).toContain('data-contorno="sem-cor"')
    expect(sem).toContain('data-amostra="contorno" data-sem-cor')
    expect(sem).toContain('stroke-none')
    expect(palco(play([T192]))).toContain('data-tamanho="192"')
    expect(texto(palco(play([T192])))).toContain('pedra: 192 por 192')
    expect(palco(play([]))).toContain('data-de-perto')
    expect(palco(play([]))).toContain('data-fundo="nave"')
  })

  test('⚠️⚠️ só a ideia: nenhum bloco, Se, então, senão, variável nem código', () => {
    for (const s of [openScene(start), play([P2, CURVA]), play([ABRIR]), play(TUDO)]) {
      const lido = texto(tela(s))
      expect(lido).not.toMatch(
        /\bbloco|\bregra\b|\bentão\b|\bsenão\b|\bSe\b|variável|código|sprite|hitbox/,
      )
    }
  })

  test('cada caso de "A pedra feita de formas" só se revela depois de testado', () => {
    const inicio = texto(tela(openScene(start)))
    expect(inicio).toContain('A pedra feita de formas')
    expect(inicio.match(/Teste para descobrir/g)?.length).toBe(4)
    expect(inicio).not.toMatch(/arredondado|sumiu|pinta a borda|sem degraus/)
    const curva = texto(tela(play([P2, CURVA])))
    expect(curva).toContain('O canto pontudo ficou arredondado')
    expect(curva.match(/Teste para descobrir/g)?.length).toBe(3)
    const fim = texto(tela(play(TUDO)))
    expect(fim).not.toContain('Teste para descobrir')
    expect(fim).toContain('4 de 4 descobertas')
  })

  test('o destaque segue a fala', () => {
    expect(destaques(tela(play([P2])))).toEqual(['Ponto suave'])
    expect(destaques(tela(play([P2, CURVA])))).toEqual(['Abrir o caminho'])
    expect(destaques(tela(play([P2, CURVA, ABRIR])))).toEqual(['marrom'])
    expect(destaques(tela(play([P2, CURVA, ABRIR, FECHAR])))).toEqual(['marrom'])
    expect(destaques(tela(play([P2, CURVA, ABRIR, FECHAR, MARROM])))).toEqual(['Sem cor'])
    expect(destaques(tela(play([P2, CURVA, ABRIR, FECHAR, MARROM, SEM_CONTORNO])))).toEqual(['128'])
    expect(destaques(tela(play(TUDO)))).toEqual([])
  })

  test('a régua do destaque, sem a tela', () => {
    const f = openScene(start).jeitoVetorFormas
    expect(proximoGestoDoVetor('jeito-vetor-formas-complete', f)).toBeNull()
    expect(proximoGestoDoVetor('jeito-vetor-formas-start', f)).toBe('ponto-2')
    expect(
      proximoGestoDoVetor('jeito-vetor-formas-ask-aberto', { ...f, preenchimento: 'sem-cor' }),
    ).toBe('abrir')
    // A abertura da borda só aparece com uma cor no Contorno.
    expect(
      proximoGestoDoVetor('jeito-vetor-formas-ask-aberto', { ...f, contorno: 'sem-cor' }),
    ).toBe('contorno-escuro')
    expect(proximoGestoDoVetor('jeito-vetor-formas-ask-tamanho', { ...f, tamanho: 192 })).toBe(
      'tamanho-64',
    )
    // A pedra invisível: o destaque devolve o contorno antes do teste.
    expect(
      proximoGestoDoVetor('jeito-vetor-formas-ask-curva', {
        ...f,
        preenchimento: 'sem-cor',
        contorno: 'sem-cor',
      }),
    ).toBe('contorno-escuro')
    // Aberta, a pedra continua pintada por dentro: ela aparece, e o destaque vai ao ponto.
    expect(
      proximoGestoDoVetor('jeito-vetor-formas-ask-curva', {
        ...f,
        aberto: true,
        contorno: 'sem-cor',
      }),
    ).toBe('ponto-2')
  })
})

describe('a cena entra pelos registros', () => {
  test('o bloco com exploração livre abre a pedra de vetor', () => {
    const content = publicInteractiveBlock({
      kind: 'interactive',
      required: true,
      semPerguntaFinal: true,
      title: 'Formas de vetor',
      instructions: 'Teste a pedra.',
      hints: [],
      activity,
    })
    const html = renderToStaticMarkup(
      <SceneActivityView
        block={{ id: 'experiencia-vetor', kind: 'interactive', sortOrder: 0, content }}
        content={content}
        activity={activity}
      />,
    )
    expect(html).toContain('Ponto suave')
  })

  test('palco, bancada, tela livre e exemplos estão registrados', () => {
    expect(TELAS_DO_JEITO['jeito-vetor-formas']).toBeDefined()
    expect(TELAS_LIVRES['jeito-vetor-formas']).toBe(LivreJeitoVetorFormas)
    expect(sceneDisplaySamples('jeito-vetor-formas').readouts).toHaveLength(3)
    const bancada = renderToStaticMarkup(
      <LessonSceneControls
        scene="jeito-vetor-formas"
        state={openScene(start)}
        dispatch={() => {}}
        goals={[]}
        onRunning={() => {}}
      />,
    )
    for (const rotulo of ['Ponto escolhido', 'Ponto suave', 'Abrir o caminho', 'Contorno'])
      expect(texto(bancada)).toContain(rotulo)
  })
})
