import type { LiveRoomView } from '@sistemazero/core/live'
import { liveRoomIsOnsite } from '../../lib/live/onsite'
import { liveHour } from '../../lib/live/schedule'
import type { LiveMedia } from './live-media-panel'

/** O que a sala diz, igual no Kids e na comunidade adulta. */

export function teacherNameOf(room: LiveRoomView): string | null {
  const names = room.cohort.teacherNames ?? {}
  for (const id of room.cohort.teacherIds) if (names[id]) return names[id]!
  const fromChat = room.occurrence?.messages.find((message) => message.role === 'teacher')
  return fromChat?.authorName ?? null
}

/** "3 colegas já chegaram": só o número, que o servidor manda (nunca quem são). */
export function presentLabel(count: number | undefined, adult: boolean): string | null {
  if (!count) return null
  const noun = adult ? (count === 1 ? 'pessoa' : 'pessoas') : count === 1 ? 'colega' : 'colegas'
  return `${count} ${noun} já ${count === 1 ? 'chegou' : 'chegaram'}`
}

/** Quem chama para entrar: o nome de quem conduz, ou uma frase sem gênero. */
export function calledBy(teacherName: string | null): string {
  return teacherName ? `${teacherName} já vai chamar você.` : 'Já já chamam você para entrar.'
}

/** O que a porta da sala diz, na recepção e no lugar da transmissão. */
export function doorCopy(
  room: LiveRoomView,
  teacherName: string | null,
  takeover: boolean,
  early: boolean,
): { title: string; text: string; canJoin: boolean } {
  const state = room.occurrence?.state
  const open = state === 'lobby' || state === 'live'
  const start = room.occurrence?.startsAt ?? room.session.startsAt
  const hour = liveHour(new Date(start), room.cohort.timeZone)
  // Quem conduz pode ser professora ou professor: vai o nome e, sem ele, uma frase sem gênero.
  return {
    title: takeover
      ? 'Esta oficina está aberta em outro computador'
      : open
        ? state === 'live'
          ? teacherName
            ? `${teacherName} já está na sala!`
            : 'O encontro já começou!'
          : teacherName
            ? `${teacherName} abriu a sala`
            : 'A sala abriu'
        : early || Date.now() >= Date.parse(start)
          ? teacherName
            ? `${teacherName} ainda vai abrir a sala`
            : 'A sala ainda vai abrir'
          : `A sala abre às ${hour}`,
    text: takeover
      ? 'Se continuar aqui, a outra janela sai da sala. Seu projeto continua o mesmo.'
      : open && liveRoomIsOnsite(room)
        ? 'Entre para abrir a aula e o seu projeto. O encontro é presencial: sem câmera nem microfone.'
        : open
          ? early
            ? `Você entra com a câmera e o microfone desligados. O encontro começa às ${hour}.`
            : 'Você entra com a câmera e o microfone desligados.'
          : early
            ? `O encontro começa às ${hour}. Quando a sala abrir, o botão para entrar aparece aqui.`
            : 'Enquanto isso, você já pode ver a primeira parte aqui do lado.',
    canJoin: open || takeover,
  }
}

/** A frase do microfone: diz o porquê, nunca só um botão apagado. */
export function microphoneHint(room: LiveRoomView, media: LiveMedia): string | null {
  const self = media.self
  if (!media.sessionReady || !self) return null
  if (self.microphoneLocked) return 'Seu microfone foi fechado por enquanto.'
  const mode = room.occurrence?.speakingMode
  if (mode === 'listen') return 'Hora de ouvir. Levante a mão se quiser falar.'
  if (mode === 'turns')
    return self.turnGranted ? 'É a sua vez de falar!' : 'Sua vez de falar já vai chegar.'
  return null
}
