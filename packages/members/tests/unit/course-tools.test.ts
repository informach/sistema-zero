import { expect, test } from 'bun:test'
import { confirmedFamilyInterests } from '@sistemazero/core/learning'
import {
  CourseToolService,
  changeState,
  initialState,
  withMap,
} from '../../src/application/learning/course-tools'

test('mapa vale só para a primeira ficha e a ferramenta não substitui respostas', () => {
  const legacy = confirmedFamilyInterests({ ed: 7, passo: 2, tema: 7, segundo: 0, usos: 1 })
  const add = {
    action: 'add',
    data: { nome: { first: 'Lara', pronoun: 'ela' }, idade: 7 },
  } as const
  let state = changeState(initialState(legacy?.topics), add, 'a')
  state = changeState(state, { action: 'first', child: state.active!, data: { assunto: [1] } }, 'b')
  state = changeState(state, add, 'c')
  expect(state.children.map((c) => c.answers.assunto)).toEqual([[7, 0], undefined])
  expect(initialState([8]).legacy).toBeUndefined()
  expect(() => changeState(state, { action: 'select', child: 'outro' }, 'd')).toThrow()
})

const theo = { nome: { first: 'Theo', pronoun: 'ele' as const }, idade: 8 }
const lara = { nome: { first: 'Lara', pronoun: 'ela' as const }, idade: 6 }
function ficha() {
  let state = changeState(initialState(), { action: 'add', data: theo }, '1')
  const child = state.active!
  state = changeState(
    state,
    { action: 'first', child, data: { assunto: [6], exercitar: ['memoria'] } },
    '2',
  )
  return changeState(
    state,
    {
      action: 'save',
      child,
      game: { version: 1, game: 'lista', age: 8, topic: 6, answer: 1, seed: 77 },
    },
    '3',
  )
}
test('1. Atualizar idade, habilidade e assunto só muda os próximos jogos', () => {
  const state = ficha()
  const before = structuredClone(state.children[0]!.games)
  changeState(
    state,
    {
      action: 'activity',
      child: state.active!,
      lessonId: 'a',
      blockId: 'b',
      data: { idade: 12, assunto: [1, 2], exercitar: ['freio'] },
    },
    '4',
  )
  expect(state.children[0]!.games).toEqual(before)
  expect(state.children[0]!.answers.idade).toBe(12)
})
test('2. Mudar mantém as respostas. Acrescentar abre ficha independente', () => {
  const state = ficha()
  const child = state.active!
  changeState(
    state,
    { action: 'edit', child, data: { ...theo, nome: { first: 'Teo', pronoun: 'ele' }, idade: 9 } },
    '4',
  )
  const next = changeState(state, { action: 'add', data: lara }, '5')
  expect(next.children[0]!.answers).toMatchObject({ nome: { first: 'Teo' }, assunto: [6] })
  expect(next.children[0]!.games).toHaveLength(1)
  expect(next.children[1]!.answers).toEqual(lara)
  expect(next.children[1]!.games).toEqual([])
  expect(next.active).not.toBe(child)
})
test('3. Mapa marcado prevalece só na primeira ficha. Mapa vazio recupera a escolha inicial', () => {
  const state = changeState(ficha(), { action: 'add', data: lara }, '4')
  changeState(state, { action: 'first', child: state.active!, data: { assunto: [0] } }, '5')
  expect(withMap(state, [1, 2]).children.map((x) => x.answers.assunto)).toEqual([[1, 2], [0]])
  expect(withMap(state, []).children.map((x) => x.answers.assunto)).toEqual([[6], [0]])
  changeState(state, { action: 'remove', child: state.children[0]!.id }, '6')
  expect(withMap(state, [1]).children[0]!.answers.assunto).toEqual([0])
})

test('Sem curso, com perfil infantil ou em outra conta não se chega à ficha', async () => {
  let mode = 'study',
    owner = 'm',
    active = true
  let published = false
  let reads = 0
  const auth = {
    course: async () => ({
      mode,
      context: { kind: 'adult_account', accountId: owner },
      course: { courseTools: { enabled: active ? ['jogo'] : [], release: { jogo: null } } },
      assertCurrent() {},
    }),
  }
  const service = new CourseToolService(auth as never, {} as never, {
    hasPublishedActivity: async () => published,
    unlocked: async () => [],
    access: async () => {
      reads++
      return ficha()
    },
  })
  const enter = (userId = 'm') =>
    service.access({ actor: { userId, accountId: 'm' } } as never, 'teste')
  await expect(enter('filho')).rejects.toThrow()
  mode = 'preview'
  await expect(enter()).rejects.toThrow()
  mode = 'study'
  owner = 'outro'
  await expect(enter()).rejects.toThrow()
  owner = 'm'
  active = false
  await expect(enter()).rejects.toThrow()
  expect(reads).toBe(0)
  published = true
  expect((await enter()).children.length).toBe(1)
  await expect(
    service.access({ actor: { userId: 'm', accountId: 'm' } } as never, 'teste', {
      action: 'drop',
      child: 'a',
      id: 'b',
    }),
  ).rejects.toThrow()
  expect(reads).toBe(1)
  active = true
  expect((await enter()).children.length).toBe(1)
})

test('Repetir a mesma gravação mantém o jogo. A criação do filho entra à parte', () => {
  const state = ficha()
  const saved = state.children[0]!.games[0]!
  const cmd = { action: 'save' as const, child: state.active!, game: saved.game }
  changeState(state, cmd, '4')
  expect(state.children[0]!.games.map((g) => g.id)).toEqual([saved.id])
  changeState(state, { ...cmd, game: { ...saved.game, custom: [0, 2] } }, '5')
  expect(state.children[0]!.games).toHaveLength(2)
  changeState(state, { action: 'drop', child: state.active!, id: saved.id }, '6')
  expect(state.children[0]!.games.map((g) => g.game.custom)).toEqual([[0, 2]])
})

test('Acesso direto recusa salvar e apagar enquanto fechado e continua guardando respostas', async () => {
  const state = ficha()
  let granted = false
  const access = {
    mode: 'study',
    context: { kind: 'adult_account', accountId: 'a' },
    course: { id: 'c', courseTools: { enabled: ['jogo'], release: { jogo: 'l' } } },
    assertCurrent() {},
  }
  const service = new CourseToolService(
    { course: async () => access } as never,
    {
      findLessonWithContent: async () => ({
        courseId: 'c',
        isPublished: true,
        blocks: [{ id: 'b', kind: 'interactive', content: { collects: ['assunto'] } }],
      }),
    } as never,
    {
      unlocked: async () => (granted ? ['jogo'] : []),
      access: async (_, __, cmd) => (cmd ? changeState(state, cmd, 'agora') : state),
    },
  )
  const child = state.active!,
    saved = state.children[0]!.games[0]!,
    req = { actor: { accountId: 'a', userId: 'a' } } as never
  const save = { action: 'save' as const, child, game: saved.game }
  const drop = { action: 'drop' as const, child, id: saved.id }
  for (const cmd of [save, drop])
    await expect(service.access(req, 'curso', cmd)).rejects.toMatchObject({ code: 'LESSON_LOCKED' })
  await service.access(req, 'curso', {
    action: 'activity',
    child,
    lessonId: 'l',
    blockId: 'b',
    data: { assunto: [1] },
  })
  expect(state.children[0]!.answers.assunto).toEqual([1])
  granted = true
  await service.access(req, 'curso', drop)
  await service.access(req, 'curso', save)
  expect(state.children[0]!.games).toHaveLength(1)
})
