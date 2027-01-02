import type { Inputs } from './activities'
import { changeEntry } from './activities'
import type { Agreement } from './agreement'
import type { CrisisCommand, Routine } from './commands'
import { addDays, brasilia, type Trial } from './diary'
import { recent, sizeAfter } from './routine'
export interface CrisisState extends Inputs {
  revision: string | null
  now: number
  person?: string
  trial?: Trial
  routine?: Routine
  agreement?: Agreement
  shared?: boolean
}
export const emptyCrisis = (now: number): CrisisState => ({ entries: [], revision: null, now })
export function updateCrisis(state: CrisisState, cmd: CrisisCommand, now: number): CrisisState {
  const e = cmd.edit
  const today = brasilia(now).date
  if (e.op === 'read') return { ...state, now }
  if (cmd.revision !== state.revision) throw Error('Abra a ferramenta de novo.')
  const next = { ...state, revision: crypto.randomUUID(), now }
  const routine = state.routine ?? { recent: [], waits: [] }
  const current = routine.current
  switch (e.op) {
    case 'person':
      next.person = e.person
      break
    case 'erase':
      if (cmd.tool === 'diario') {
        next.entries = []
        if (next.firstEntry) next.firstEntry = { ...next.firstEntry, protected: true }
        delete next.trial
      } else if (cmd.tool === 'agora') {
        delete next.wait
        delete next.routine
      } else {
        delete next.agreement
        delete next.method
        delete next.request
        delete next.signs
        delete next.help
        next.shared = false
      }
      break
    case 'delete':
      return changeEntry(next, e.id, null)
    case 'save':
      if (e.entry.date > today) throw Error('Confira a data.')
      if (next.entries.some((item) => item.id === e.entry.id))
        return changeEntry(next, e.entry.id, e.entry)
      next.entries = [e.entry, ...state.entries]
      break
    case 'trial':
      if (state.trial && today < addDays(state.trial.start, 14))
        throw Error('Já tem um ajuste em teste.')
      next.trial = { start: today, text: e.text, clue: e.clue, days: {} }
      break
    case 'answer':
      if (!state.trial || today >= addDays(state.trial.start, 14)) throw Error('Confira o ajuste.')
      next.trial = { ...state.trial, days: { ...state.trial.days, [today]: e.answer } }
      break
    case 'stopTrial':
      delete next.trial
      break
    case 'agreement': {
      next.agreement = e.agreement
      const { method, request, help, signs } = e.agreement
      Object.assign(next, { method, request, help, signs })
      break
    }
    case 'start': {
      const a = e.assembly
      next.routine = {
        current: a,
        recent: recent(routine.recent, a),
        waits: a.mode === 'wait' ? recent(routine.waits, a) : routine.waits,
        day: today,
        index: 0,
        deadline:
          a.mode === 'day'
            ? undefined
            : now + (a.mode === 'stop' ? a.minutes * 60000 : a.seconds * 1000),
      }
      break
    }
    case 'close':
      if (current?.mode !== 'stop') throw Error('Escolha a hora de parar.')
      next.routine = { ...routine, current: undefined, deadline: undefined }
      break
    case 'finish':
      next.routine = { ...routine, deadline: now }
      break
    case 'feedback':
      if (current?.mode !== 'wait') throw Error('Escolha uma espera.')
      next.wait = { seconds: sizeAfter(current.seconds, e.feedback) }
      next.routine = { ...routine, current: undefined, deadline: undefined }
      break
    case 'next':
      if (current?.mode !== 'day' || routine.day !== today) throw Error('Escolha o dia.')
      next.routine = {
        ...routine,
        index: Math.min(current.figures.length, (routine.index ?? 0) + 1),
        change: undefined,
      }
      break
    case 'switch': {
      const from = current?.mode === 'day' ? current.figures[e.index] : undefined
      if (
        current?.mode !== 'day' ||
        routine.day !== today ||
        !from ||
        from === e.to ||
        e.index < (routine.index ?? 0)
      )
        throw Error('Confira a figura.')
      next.routine = {
        ...routine,
        current: {
          mode: 'day',
          figures: current.figures.map((k, i) => (i === e.index ? e.to : k)),
        },
        change: { index: e.index, reason: e.reason, from },
      }
      break
    }
    case 'share':
      next.shared = true
      break
    case 'revoke':
      next.shared = false
      break
  }
  return next
}
export function reminderAt(kind: 'trial' | 'evening' | 'appointment', now: number) {
  const { date, time } = brasilia(now)
  const days = kind === 'trial' ? 14 : kind === 'appointment' || time > '19:00' ? 1 : 0
  return new Date(`${addDays(date, days)}T${kind === 'evening' ? '20' : '09'}:00:00-03:00`)
}
