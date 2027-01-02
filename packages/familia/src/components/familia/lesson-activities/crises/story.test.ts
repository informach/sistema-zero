import { describe, expect, test } from 'bun:test'
import { applyToolCommand, readyActivities, type ToolState } from '@sistemazero/core/course-tools'
import {
  isLearningAnswers,
  type LearningAnswers,
  platformCompleted,
} from '@sistemazero/core/learning'
import { beto } from './beto'
import { observe, report } from './clock'
import {
  activities,
  homeAnswers,
  homeKeys,
  localDate,
  personal,
  plan,
  toggle,
  validEntry,
} from './home'
import type { Question } from './parts'

const ids = ['o-que-veio-antes', 'quanto-ele-aguenta', 'qual-pedido-cabe', 'treino-da-hora-dificil']
describe('Histórias em família', () => {
  test('trocar a ficha, reabrir e repetir guardar mantém uma anotação por filho', () => {
    let answers: LearningAnswers = { step: 4, completed: true }
    const children = Array.from({ length: 8 }, () => crypto.randomUUID())
    for (const [i, id] of children.entries()) {
      for (let j = 0; j < 2; j++)
        answers = {
          ...answers,
          ...homeAnswers(answers, id).change({
            answer0: 'dor',
            answer1: 'chao',
            answer2: 'sair',
            step: 3,
            saved: true,
            date: '2027-01-01',
            time: '09:00',
            variant: i,
          }),
        }
    }
    expect(isLearningAnswers(answers)).toBeTrue()
    expect(Object.keys(answers)).toHaveLength(10)
    for (const [i, id] of children.entries())
      expect(homeAnswers(answers, id).read('variant')).toBe(i)
    expect(homeAnswers(answers).read('variant')).toBeUndefined()
  })
  test('22 perguntas e 88 cenas com nomes para leitura', () => {
    const scenes = new Set<string>()
    function check(value: unknown) {
      if (typeof value === 'string')
        expect(value).not.toMatch(
          /—|–|\{\{|\bpais\b|\balunos?\b|resposta errada|você errou| {2}|\bestá\b|\bpara [oa]\b/i,
        )
      if (!value || typeof value !== 'object') return
      if ('src' in value && typeof value.src === 'string') {
        expect('alt' in value && value.alt).toBeTruthy()
        scenes.add(value.src)
      }
      for (const item of Object.values(value)) check(item)
    }
    check(activities)
    const all: Question[] = activities.flatMap<Question>((item) => item.questions)
    expect(all).toHaveLength(22)
    expect(scenes.size).toBe(88)
    for (const q of all) {
      expect(q.l.filter((a) => a.boa)).toHaveLength(1)
      expect(new Set(q.l.map((a) => a.id)).size).toBe(q.l.length)
      for (const a of q.l) {
        expect(a.t && a.h && a.p && (a.scene ?? q.scene).alt).toBeTruthy()
        expect(a.p.length).toBeLessThanOrEqual(150)
        expect(a.h.length).toBeLessThanOrEqual(52)
      }
    }
  })
  test('as quatro conclusões exigem as escolhas e aceitam outra tentativa', () => {
    activities.forEach((activity, i) => {
      const id = ids[i] ?? ''
      expect(readyActivities.find((item) => item.id === id)).toMatchObject({
        title: activity.nome,
        instructions: activity.sub,
        goal: activity.pra,
        collects: [],
      })
      const answers: Record<string, string | boolean> = { completed: true }
      expect(platformCompleted(id, answers)).toBeFalse()
      if (i === 1) Object.assign(answers, { day: 'deu', night: 'amanha' })
      activity.questions.forEach((q, j) => {
        answers['pick' + (j + 1 + Number(i === 1 && j > 0))] = q.l[0].id
      })
      expect(platformCompleted(id, answers)).toBeTrue()
      answers.pick1 = activity.questions[0].l[1].id
      expect(platformCompleted(id, answers)).toBeTrue()
      expect(platformCompleted(id, {})).toBeFalse()
    })
  })
  test('espera por relógio ou em passos, inclusive empate e reinício', () => {
    for (const day of ['bom', 'ruim'] as const) {
      for (const p of beto.segundos[day]) {
        for (const [h, max] of beto.aguenta[day].entries()) {
          if (!p) {
            expect(observe(day, p, h, 0).end).toBe('amanha')
            continue
          }
          const done = observe(day, p, h, 61)
          expect(done.end).toBe(p >= max ? 'passou' : day === 'ruim' ? 'pouco' : 'deu')
          expect(observe(day, p, h, Math.ceil(done.time))).toEqual(done)
          expect(observe(day, p, h, 0).signal).toBe(0)
          expect(observe(day, p, h, 0, true).end).toBe('cedo')
          for (const [i, r] of [0, 0.4, 0.8, 1].entries()) {
            const o = observe(day, 60, h, max * r, true)
            expect(Number(o.signal)).toBe(i)
            expect(o.end).toBe((['cedo', 'cedo', 'parou', 'passou'] as const)[i] ?? null)
            expect(report(o.end, 60, h, o.time, o.signal)).not.toContain('undefined')
          }
        }
      }
    }
    expect(observe('bom', 5, 1, 5, true).end).toBe('passou')
  })
  test('frases de casa, inclusive sem ficha, antes e depois dos 12', () => {
    for (const [k, [one, two]] of homeKeys.entries())
      for (const a of one)
        for (const b of two)
          for (const age of [0, 11, 12])
            for (const girl of [false, true]) {
              const first = age ? (girl ? 'Nina' : 'Ivo') : undefined
              const p = plan(k + 1, [a], [b], 0, age)
              expect(p?.phrase).toBeTruthy()
              for (let v = 0; v < (p?.count ?? 0); v++) {
                const x = plan(k + 1, [a], [b], v, age)
                expect(x?.after).toBeTruthy()
                for (const text of [x?.phrase, x?.after, activities[k + 1]?.casa.h]) {
                  const out = personal(text ?? '', girl, first)
                  expect(out).not.toMatch(/Theo|undefined|\{\{/)
                  if (girl)
                    expect(out).not.toMatch(/\b(ele|dele|nervoso|tranquilo|parado|sozinho)\b/i)
                }
              }
            }
    expect(plan(1, ['tiny'], ['phone'], 0, 11)?.phrase).not.toBe(
      plan(1, ['tiny'], ['phone'], 0, 12)?.phrase,
    )
    expect(personal('Os sinais do Theo', true, 'Nina')).toBe('Os sinais da Nina')
    expect(toggle(['unknown'], 'walk')).toEqual(['walk'])
    expect(toggle(['ears', 'walk'], 'unknown')).toEqual(['unknown'])
  })
  test('dia e hora locais, sem futuro', () => {
    const now = new Date(2027, 0, 1, 10)
    expect(localDate(now, -1)).toBe('2026-12-31')
    expect(validEntry('2027-01-01', '15:00', now)).toBeFalse()
    expect(validEntry('2027-01-01', '09:00', now)).toBeTrue()
    expect(validEntry('2027-01-02', '09:00', now)).toBeFalse()
    expect(validEntry('', '', now)).toBeFalse()
  })
  test('combinado separado por filho e do curso anterior', () => {
    const previous = {
      lessonId: crypto.randomUUID(),
      use: 0,
      topic: null,
      variant: 0,
      workshop: false,
      partner: 0,
    }
    const state: ToolState = {
      guestIdea: previous,
      children: ['a', 'b'].map((id) => ({
        id,
        answers: {},
        source: {},
        games: [],
        takeaway: previous,
      })),
    }
    for (const child of ['a', null]) {
      const idea = { ...previous, lessonId: crypto.randomUUID(), practice: 'wait' as const }
      const cmd = { action: 'takeaway' as const, child, idea }
      for (const operation of ['agree', 'reply'] as const) {
        applyToolCommand(state, { ...cmd, operation }, new Date().toISOString(), () => {
          throw Error()
        })
        expect(state.children[1]?.practiceIdea).toBeUndefined()
        expect((child ? state.children[0] : state)?.practiceIdea).toEqual(
          operation === 'agree' ? idea : undefined,
        )
        expect(state.guestIdea).toEqual(previous)
        expect(state.children[0]?.takeaway).toEqual(previous)
      }
    }
  })
})
