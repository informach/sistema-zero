import { describe, expect, test } from 'bun:test'
import type { SectionStep } from '@sistemazero/core/learning'
import { passosDaParte } from '../src/lib/passos-da-parte'

const video = { id: 'v', kind: 'video', blockRevision: 'r1', content: {} }
const jogo = { id: 'j', kind: 'interactive', content: { activity: { type: 'faisca-game' } } }
const passo = (kind: SectionStep['kind'], done = false, blockId?: string): SectionStep => ({
  kind,
  text: 'x',
  done,
  ...(blockId ? { blockId } : {}),
})
const caminho = (steps: SectionStep[], fraction?: number) =>
  passosDaParte({
    steps,
    blocks: [video, jogo],
    learningProgress: undefined,
    localWatched: fraction === undefined ? undefined : { v: { revision: 'r1', fraction } },
  })

describe('o caminho da parte', () => {
  test('cada passo leva o nome do bloco na tela, na ordem do servidor', () => {
    expect(
      caminho([
        passo('VIDEO_GATE_NOT_WATCHED', true, 'v'),
        passo('LEARNING_GATE_INCOMPLETE', false, 'j'),
        passo('project-check'),
        passo('STUDIO_GATE_NOT_SUBMITTED'),
      ]).map(({ nome, done }) => [nome, done]),
    ).toEqual([
      ['Assista', true],
      ['Faça você', false],
      ['Objetivos', false],
      ['Envie', false],
    ])
  })

  test('a barra do vídeo enche com o que foi visto aqui, e cheia quer dizer que já dá para seguir', () => {
    const passos = [passo('VIDEO_GATE_NOT_WATCHED', false, 'v')]
    expect(caminho(passos)[0]).toMatchObject({ quanto: 0, done: false })
    expect(caminho(passos, 0.475)[0]).toMatchObject({ quanto: 0.5, done: false })
    expect(caminho(passos, 0.95)[0]).toMatchObject({ quanto: 1, done: true })
  })

  test('três atividades iguais viram um passo, que enche a cada uma feita', () => {
    const [unico, ...resto] = caminho([
      passo('QUIZ_GATE_NOT_PASSED', true, 'a'),
      passo('QUIZ_GATE_NOT_PASSED', false, 'b'),
    ])
    expect(resto).toEqual([])
    expect(unico).toMatchObject({ nome: 'Responda', done: false, quanto: 0.5, blockId: 'b' })
  })

  test('o que não é um passo da criança fica fora do caminho', () => {
    expect(caminho([passo('authoring'), passo('LESSON_COMING_SOON'), passo('locked')])).toEqual([])
  })
})

test('o rodapé repete a etiqueta Faça você do computador, da digitação e da oficina', () => {
  for (const dados of [
    { apps: ['Texto'] },
    { apps: ['Digitação'], typing: {} },
    { apps: ['Oficina de Ideias'], workshop: {} },
  ]) {
    const config = { mechanic: 'simulador', ...dados }
    const content = { activity: { type: 'faisca-game', momentos: [{ interaction: { config } }] } }
    const passos = passosDaParte({
      steps: [passo('LEARNING_GATE_INCOMPLETE', false, 'j')],
      blocks: [{ ...jogo, content }],
      learningProgress: undefined,
      localWatched: undefined,
    })
    expect(passos[0]).toMatchObject({ nome: 'Faça você', cor: 'verde', done: false })
  }
})
