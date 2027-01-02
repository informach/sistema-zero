import { isLearningAnswers, type LearningAnswers } from '@sistemazero/core/learning'
import { beto } from './beto'
import { lia } from './lia'
import { luna } from './luna'
import { pedidos } from './pedidos'

// Uma entrada por ficha. Os campos da história continuam disponíveis à validação da aula.
export function homeAnswers(answers: LearningAnswers, child?: string) {
  const key = 'home_' + (child ?? 'guest')
  const value = answers[key]
  let current: LearningAnswers = {}
  if (typeof value === 'string') {
    try {
      const decoded: unknown = JSON.parse(value)
      if (isLearningAnswers(decoded)) current = decoded
    } catch {
      // Uma anotação incompleta não impede a abertura das outras fichas.
    }
  }
  return {
    read: (field: string) => current[field],
    change: (changes: LearningAnswers) => ({ [key]: JSON.stringify({ ...current, ...changes }) }),
  }
}
export const activities = [luna, beto, pedidos, lia] as const
export const homeKeys = [
  [
    ['tiny', 'seconds', 'minute', 'unknown'],
    ['toy', 'snack', 'game', 'phone'],
  ],
  [
    ['help', 'pause', 'nervous', 'turn'],
    ['word', 'picture', 'gesture', 'device'],
  ],
  [
    ['walk', 'repeat', 'ears', 'rock', 'still', 'unknown'],
    ['room', 'phones', 'near', 'pillow', 'water', 'unknown'],
  ],
] as const
export function toggle(values: string[], value: string) {
  if (values.includes(value)) return values.filter((v) => v !== value)
  if (value === 'unknown') return [value]
  return [...values.filter((v) => v !== 'unknown'), value]
}
export function personal(text: string, girl: boolean, first?: string) {
  const s = girl
    ? text
        .replace(/\bele\b/g, 'ela')
        .replace(/\bEle\b/g, 'Ela')
        .replace(/\bdele\b/g, 'dela')
        .replace(/\bnele\b/g, 'nela')
        .replace(/\b(nervos|tranquil|parad|sozinh)o\b/g, '$1a')
    : text
  return s.replace(/\b(do|o) Theo\b/g, (_, prep) =>
    first
      ? (prep === 'do' ? (girl ? 'da ' : 'do ') : girl ? 'a ' : 'o ') + first
      : prep === 'do'
        ? 'do seu filho'
        : 'seu filho',
  )
}
export function plan(kind: number, left: string[], right: string[], variant: number, age = 0) {
  const keys = homeKeys[kind - 1]
  if (!keys) return
  const i = keys[0].findIndex((k) => k === left[0]),
    j = keys[1].findIndex((k) => k === right[0])
  if (i < 0 || j < 0) return
  if (kind === 1) {
    const c = beto.casa,
      f = c.l1[i],
      item = c.l2[j]
    if (!f || !item) return
    const ideas = [c.depois[item], ...c.outras.filter((_, n) => n !== j)]
    return {
      phrase: c.frase[f][Number(age >= 12)],
      after: ideas[variant % ideas.length],
      count: ideas.length,
    }
  }
  if (kind === 2) {
    const c = pedidos.casa,
      request = c.l1[i],
      how = c.l2[j]
    if (!request || !how) return
    return {
      phrase: c.frase[request],
      after: (variant % 2 ? c.outras : c.depois)[request] + ' ' + c.como[how],
      count: 2,
    }
  }
  const c = lia.casa
  return { phrase: c.frase, after: c.depois[variant % 3], count: 3 }
}
export function localDate(date: Date, offset = 0) {
  const d = new Date(date)
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function validEntry(day: string, time: string, now = new Date()) {
  const when = new Date(day + 'T' + time + ':00')
  return luna.casa.quando.l2.some(([, t]) => t === time) && localDate(when) === day && when <= now
}
