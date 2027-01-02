import { expect, test } from 'bun:test'
import { applyToolCommand, type ToolState, toolCommandSchema } from '../../core/src/course-tools'
import { type LearningAnswers, platformCompleted } from '../../core/src/learning'
import {
  days,
  week,
} from '../src/components/familia/lesson-activities/tres-jeitos-de-ajudar/content'

test('cada situação tem três jeitos, três reações e um resumo por frase', () => {
  expect(week.length).toBe(4)
  for (const item of week) {
    expect(item.hints.filter(Boolean)).toHaveLength(2)
    expect(item.hints[item.method]).toBe('')
    expect(item.choices).toHaveLength(3)
    expect(item.choices.filter((x) => x.independent)).toHaveLength(1)
    for (const choice of item.choices) {
      for (const text of [choice.phrase, choice.reaction, choice.line, ...item.concepts])
        expect(text.trim()).toBeTruthy()
      expect(choice.parts.length).toBeGreaterThanOrEqual(2)
      for (const part of choice.parts) {
        expect(part.weight).toBeGreaterThan(0)
        expect(part.text).toBeTruthy()
      }
    }
  }
  for (const day of days) expect(Object.values(day).every(Boolean)).toBe(true)
})
test('semana exige as quatro decisões, aceita qualquer frase e dispensa o tipo de dia', () => {
  const answers: LearningAnswers = { completed: true }
  const finished = () => platformCompleted('tres-jeitos-de-ajudar', answers)
  for (let i = 0; i < 4; i++) {
    expect(finished()).toBe(false)
    answers['method' + i] = 2
    answers['phrase' + i] = 0
  }
  expect(finished()).toBe(true)
  for (const invalid of [null, 1.2, -1, 3, '0']) {
    answers.phrase0 = invalid
    expect(finished()).toBe(false)
  }
  expect(platformCompleted('inexistente', answers)).toBe(false)
})
test('os três ritmos ficam só na ficha escolhida e o servidor recusa outro filho', () => {
  const id = '66666666-aaaa-4666-8666-666666666666'
  const state: ToolState = {
    children: [id, 'outro', 'terceiro'].map((id) => ({ id, answers: {}, source: {}, games: [] })),
  }
  const invalid = (): never => {
    throw Error('inexistente')
  }
  for (const participar of ['tempo', 'corrido', 'parar'] as const) {
    const cmd = toolCommandSchema.parse({
      action: 'activity',
      lessonId: id,
      blockId: id,
      child: id,
      data: { participar },
    })
    applyToolCommand(state, cmd, 'agora', invalid)
    expect(state.children.map((x) => x.answers.participar)).toEqual([
      participar,
      undefined,
      undefined,
    ])
    if (cmd.action === 'activity')
      expect(() => applyToolCommand(state, { ...cmd, child: 'fora' }, 'agora', invalid)).toThrow()
  }
})

import { feminine, lessons } from '../src/components/familia/lesson-activities/language'

test('Pra quê acompanha a filha em todas as atividades', () => {
  expect(lessons).toHaveLength(12)
  for (const { goal } of lessons) {
    const text = feminine(goal)
    expect(text).not.toMatch(/\b(do|no|pro|o) sua filha|seu filho|\bele\b/)
    if (goal.includes('seu filho')) expect(text).toContain('sua filha')
  }
  expect(feminine('do seu filho, no seu filho, pro seu filho, o seu filho')).toBe(
    'da sua filha, na sua filha, pra sua filha, a sua filha',
  )
})

import { readdirSync, readFileSync } from 'node:fs'
import { moments } from '../src/components/familia/lesson-activities/assiste-comigo/content'
import {
  clues,
  sources,
} from '../src/components/familia/lesson-activities/da-pra-concluir-isso/content'
import { scenes } from '../src/components/familia/lesson-activities/o-que-entrou-em-acao/content'
import {
  selectedSkills,
  situations,
} from '../src/components/familia/lesson-activities/o-que-treinar/content'
import { conversations } from '../src/components/familia/lesson-activities/quem-ta-do-outro-lado/content'
import {
  genres,
  observations,
  phrases,
} from '../src/components/familia/lesson-activities/uma-rodada-do-seu-lado/content'

test('as escolhas da tela coincidem com o que valida cada atividade', () => {
  expect(scenes.map((x) => x.options.length)).toEqual([4, 4, 4, 4, 4, 4])
  expect(situations.length).toBe(10)
  expect([genres.length, observations.length, phrases.length]).toEqual([6, 3, 3])
  for (const rows of [moments, conversations, sources])
    expect(rows.map((s) => s.length)).toEqual([3, 3, 3])
  const valid: Record<string, LearningAnswers> = {
    'o-que-entrou-em-acao': { scene0: 3, scene1: 0, scene2: 1, scene3: 2, scene4: 3, scene5: 2 },
    'o-que-treinar': { selection: ['8', '9'] },
    'assiste-comigo': { pick0: 2, pick1: 1, pick2: 0 },
    'uma-rodada-do-seu-lado': { look: 1, reply: 0, genre: 5 },
    'quem-ta-do-outro-lado': { pick0: 1, pick1: 1, pick2: 1 },
    'da-pra-concluir-isso': {
      q00: 0,
      q01: 0,
      q02: 0,
      q10: 0,
      q11: 0,
      q12: 0,
      q20: 0,
      q21: 0,
      q22: 0,
      reply: 2,
    },
  }
  for (const [id, data] of Object.entries(valid)) {
    expect(platformCompleted(id, { ...data, completed: true })).toBe(true)
    for (const k of Object.keys(data))
      expect(platformCompleted(id, { ...data, completed: true, [k]: -1 })).toBe(false)
  }
})

import { responses } from '../src/components/familia/lesson-activities/atelie-de-ideias/content'
import { scenes as illustrations } from '../src/components/familia/lesson-activities/tres-jeitos-de-ajudar/scenes'

test('sexta e sábado têm cenas iniciais distintas das três consequências, com descrição', () => {
  for (const [day, rows] of Object.entries(illustrations)) {
    const ids: string[] = rows.map((r) => r.id)
    expect(ids).toEqual(['antes', 0, 1, 2].map((i) => day + '-' + i))
    for (const { id, alt } of rows) {
      const svg = new URL('../public/atividades/' + id + '.svg', import.meta.url)
      expect(readFileSync(svg, 'utf8')).toContain('aria-label="' + alt + '"')
    }
  }
})
test('dez situações, isoladas e em pares nos dois sentidos, preservam ordem e não repetem pensar', () => {
  for (const [i, row] of situations.entries()) {
    expect(selectedSkills([i])).toEqual([row.skill])
    for (const [j, other] of situations.entries()) {
      if (i === j) continue
      expect(selectedSkills([i, j])).toEqual([...new Set([row.skill, other.skill])])
      expect(
        platformCompleted('o-que-treinar', { completed: true, selection: [String(i), String(j)] }),
      ).toBe(true)
    }
  }
})
test('cada fala tem reação, linha e barra com uma participação de cada lado', () => {
  for (const rows of [...moments, ...conversations, phrases, responses, clues]) {
    for (const item of rows) {
      expect(item.parts.length).toBeGreaterThanOrEqual(2)
      for (const s of [
        item.phrase,
        item.reaction,
        ...(item.line === null ? [] : [item.line]),
        ...item.parts.map((p) => p.text),
      ])
        expect(s.trim().length).toBeGreaterThan(0)
    }
  }
})

test('a arte de cada cena funciona em img sem referências externas', () => {
  const dir = new URL('../public/atividades/', import.meta.url)
  for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) =>
    file.endsWith('.svg'),
  )) {
    const svg = readFileSync(new URL(file, dir), 'utf8')
    for (const match of svg.matchAll(/\bhref\s*=\s*["']([^"']*)["']/gi)) {
      expect(file + ':' + match[1]).toContain(':#')
    }
  }
})

import {
  game,
  places,
  togglePath,
} from '../src/components/familia/lesson-activities/o-esconderijo-do-filhote/game'

test('os 216 jogos têm dois caminhos diferentes e só terminam com a seta', () => {
  let count = 0
  for (const x of places.keys())
    for (const y of places.keys()) {
      if (x === y) continue
      const paths = togglePath([String(x)], String(y))
      for (const good of paths)
        for (const ending of [0, 1, 2])
          for (const other of [0, 1, 2]) {
            const answers = { paths, good, ending, other, fix: 1, completed: true }
            const model = game(answers)
            expect(model.home).not.toEqual(model.away)
            expect(model.other?.[1]).toBeTruthy()
            expect(model.prize?.[1]).toBeTruthy()
            const id = 'esconderijo-do-filhote'
            expect(platformCompleted(id, answers)).toBe(true)
            for (const invalid of [
              { paths: [good, good] },
              { good: '4' },
              { fix: 0 },
              { other: 3 },
              { ending: -1 },
            ])
              expect(platformCompleted(id, { ...answers, ...invalid })).toBe(false)
            count++
          }
    }
  expect(count).toBe(216)
})

import { ideaList, describe as renderIdea } from '../src/components/familia/lesson-activities/ideas'
import preview from '../src/components/familia/lesson-activities/preview-ideas.json'

test('aula 8 e as ideias do plano respeitam assunto, idade e linguagem', () => {
  const items = ideaList([6, 0, 51], 2, false, 'lesson', 0)
  expect(items.map((i) => i.use)).toEqual([2, 0, 1, 3, 4, 2, 0, 1, 3, 4, 2, 0, 1, 3, 4])
  expect(new Set(items.map((i) => i.topic + '-' + i.use)).size).toBe(15)
  const guest = ideaList([], 4, true, 'lesson', 2)
  expect(guest.length).toBe(2)
  for (const choice of guest) {
    const young = renderIdea(preview, choice, true, 5)
    const teen = renderIdea(preview, choice, true, 13)
    expect(young.phrase).not.toContain('{quando}')
    expect(young.after).toContain('Mostra pra uma amiga')
    expect(teen.after).toContain('Manda pra uma amiga')
  }
  const answers = { completed: true, request: 2, response: 1 }
  expect(platformCompleted('atelie-de-ideias', answers)).toBe(false)
  expect(platformCompleted('atelie-de-ideias', { ...answers, partner: 0 })).toBe(true)
})
test('o combinado é por filho e uma resposta antiga não apaga o último', () => {
  const state: ToolState = {
    children: ['a', 'b'].map((id) => ({ id, games: [], source: {}, answers: {} })),
  }
  const [first, next] = ideaList([6], 1, false, 'aula', 0)
  if (!first || !next) throw Error()
  const send = (operation: 'agree' | 'reply', idea: typeof first) =>
    applyToolCommand(state, { action: 'takeaway', operation, child: 'a', idea }, 'hoje', () => {
      throw Error()
    })
  send('agree', first)
  send('agree', next)
  send('reply', first)
  expect(state.children[0]?.takeaway).toEqual(next)
  expect(state.children[1]?.takeaway).toBeUndefined()
  send('reply', next)
  expect(state.children[0]?.takeaway).toBeUndefined()
})

import { readyActivities } from '../../core/src/course-tools'
import { isLearningManifest } from '../../core/src/learning'
import { advice } from '../src/components/familia/lesson-activities/survey-copy'

test('as dezesseis atividades prontas são importáveis e recolhem só o que declaram', () => {
  expect(readyActivities.length).toBe(16)
  for (const [i, r] of readyActivities.entries()) {
    const file = new URL(
      '../../../docs/propostas/' +
        (i < 12
          ? 'vilao-em-aliado-2026-12-30/atividades/'
          : 'frustracoes-e-crises-2027-01-02/atividades/blocos/') +
        r.id +
        '.json',
      import.meta.url,
    )
    const manifest = JSON.parse(readFileSync(file, 'utf8'))
    expect(manifest.blocks[0].content.instructions).toBe(r.instructions)
    if (i < 12) expect(r.instructions).toBe(lessons[i]?.instructions)
    else {
      expect(r.collects).toEqual([])
      expect(manifest.sections[0].objective).toBe(r.goal)
    }
    expect(isLearningManifest(manifest)).toBe(true)
    manifest.blocks[0].content.collects = ['inexistente']
    expect(isLearningManifest(manifest)).toBe(false)
  }
})
test('a devolutiva usa a primeira regra aplicável', () => {
  for (const belief of [0, 1, 2, 3] as const)
    for (const recognize of [0, 1, 2]) {
      const tip = advice({ belief, recognize }, 'a Lara', true)
      expect(tip.lesson).toBe(([1, 5, 4, recognize === 0 ? 2 : 0] as const)[belief])
      expect(tip.text).not.toMatch(/\bele\b|Theo/)
    }
})
test('mapa por filho e respostas com limite, exclusão e janela única', () => {
  const id = crypto.randomUUID()
  const state: ToolState = { children: [{ id, answers: {}, source: {}, games: [] }] }
  const save = (x: unknown, at = '2027-01-02T12:00:00.000Z') =>
    applyToolCommand(state, toolCommandSchema.parse(x), at, () => {
      throw Error('inválido')
    })
  const cmd = { child: id, lessonId: id, blockId: id }
  save({ ...cmd, action: 'map', topics: [6, 0], uses: [1, 12] })
  expect(state.children[0]?.usos).toEqual({ 6: 1, 0: 12 })
  const end = {
    ...cmd,
    action: 'survey',
    phase: 'end',
    finished: true,
    data: { belief: 2, recognize: 1, idea: 'escrito' },
  }
  expect(() => save({ ...end, data: { ...end.data, idea: 'x'.repeat(601) } })).toThrow()
  save(end)
  save({ ...end, data: { ...end.data, idea: '' } })
  expect(state.reflection?.end?.idea).toBe('')
  const response = { action: 'week', child: id, times: 1 }
  expect(() => save(response)).toThrow()
  save(response, '2027-01-09T12:00:00.000Z')
  save({ ...response, times: 3 }, '2027-01-09T12:00:01.000Z')
  expect(state.reflection?.week).toBe(1)
})

test('as dez aulas de teste incluem os doze blocos uma única vez e em ordem', () => {
  const ids: string[] = []
  for (let n = 1; n <= 10; n++) {
    const file = new URL(
      '../../../docs/propostas/vilao-em-aliado-2026-12-30/aulas-teste/aula-' + n + '.json',
      import.meta.url,
    )
    const doc = JSON.parse(readFileSync(file, 'utf8'))
    expect(isLearningManifest(doc)).toBe(true)
    for (const block of doc.blocks) ids.push(block.content.activity.readyId)
  }
  expect(ids).toEqual(readyActivities.slice(0, 12).map((a) => a.id))
})
