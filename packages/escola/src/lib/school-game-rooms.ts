import {
  SCHOOL_ROOM_REASON_LABELS,
  SCHOOL_ROOM_REASON_TEXT_MAX,
  SCHOOL_ROOM_STAFF_ROLE_LABELS,
  type SchoolClassGameRooms,
  type SchoolRoomActionReason,
  type SchoolRoomLogEntry,
  type SchoolStaffRoom,
  type SchoolUnitGameRooms,
} from '@sistemazero/core/multiplayer/school-rooms'
import { formatHour, plural } from './escola-format'

/**
 * Multiplayer na escola (proposta aprovada em 23/12/2026): as frases das salas de jogo da turma no
 * app Escola (a aba "Salas de jogo", as janelas de encerrar e de tirar, o combinado e o cartão da
 * Visão da unidade). Puro: roda nos testes sem Next.
 */

/** "Salas de jogo · 2" (o número é o de salas abertas agora); sem a leitura, sem número. */
export function gameRoomsTabLabel(rooms: SchoolClassGameRooms | null): string {
  return rooms ? `Salas de jogo · ${rooms.rooms.length}` : 'Salas de jogo'
}

/** "Sala de Bruno T. · Corrida no espaço". */
export function roomTitle(room: Pick<SchoolStaffRoom, 'hostLabel' | 'title'>): string {
  return room.title ? `Sala de ${room.hostLabel} · ${room.title}` : `Sala de ${room.hostLabel}`
}

/** "Aberta às 10h12 · partida em andamento" (ou "esperando colegas"). */
export function roomDetail(room: Pick<SchoolStaffRoom, 'openedAt' | 'playing'>): string {
  return `Aberta às ${formatHour(room.openedAt)} · ${room.playing ? 'partida em andamento' : 'esperando colegas'}`
}

/** A linha do registro de hoje: "Sala de Davi R. encerrada às 9h40". */
export function logTitle(entry: SchoolRoomLogEntry): string {
  const at = formatHour(entry.at)
  return entry.kind === 'close'
    ? `Sala de ${entry.roomLabel} encerrada às ${at}`
    : `${entry.targetLabel ?? 'Um aluno'} tirado da sala de ${entry.roomLabel} às ${at}`
}

/** "Por Carla, Professor · Hora de outra atividade" (no "Outro motivo", o texto escrito). */
export function logDetail(entry: SchoolRoomLogEntry): string {
  const reason =
    entry.reason === 'other' && entry.text ? entry.text : SCHOOL_ROOM_REASON_LABELS[entry.reason]
  return `Por ${entry.actor.label}, ${SCHOOL_ROOM_STAFF_ROLE_LABELS[entry.actor.role]} · ${reason}`
}

/** As três opções da janela, na ordem da prancha. */
export const ACTION_REASONS: readonly { value: SchoolRoomActionReason; label: string }[] = [
  { value: 'other-activity', label: SCHOOL_ROOM_REASON_LABELS['other-activity'] },
  { value: 'room-behavior', label: SCHOOL_ROOM_REASON_LABELS['room-behavior'] },
  { value: 'other', label: SCHOOL_ROOM_REASON_LABELS.other },
]

/**
 * O corpo que a janela manda: o motivo e, só em "Outro motivo", o texto (de 1 a 200 caracteres).
 * `null` enquanto falta o motivo ou o texto: o botão fica desligado.
 */
export function actionBody(
  reason: SchoolRoomActionReason | null,
  text: string,
): { reason: SchoolRoomActionReason; text?: string } | null {
  if (!reason) return null
  if (reason !== 'other') return { reason }
  const clean = text.trim()
  if (!clean || [...clean].length > SCHOOL_ROOM_REASON_TEXT_MAX) return null
  return { reason, text: clean }
}

/** O título e a frase da janela de encerrar (prancha Escola-Encerrar). */
export function closeDialogText(room: SchoolStaffRoom): { title: string; text: string } {
  const people = room.players.length
  return {
    title: `Encerrar a sala de ${room.hostLabel}?`,
    text: `${people === 1 ? 'A pessoa sai' : `As ${people} pessoas saem`} da partida agora. O jogo de ${room.hostLabel} continua guardado.`,
  }
}

/** O título e a frase da janela de tirar (prancha Escola-Tirar). */
export function removeDialogText(label: string): { title: string; text: string } {
  return {
    title: `Tirar ${label} da sala?`,
    text: `${label} sai da partida agora e não volta para esta sala. Outras salas da turma continuam abertas para ${label}${label.endsWith('.') ? '' : '.'}`,
  }
}

/** O cartão da Visão da unidade: "3 salas em 2 turmas · 8 alunos jogando". */
export function unitSummary(unit: SchoolUnitGameRooms): string {
  const rooms = unit.classes.reduce((sum, item) => sum + item.rooms, 0)
  const players = unit.classes.reduce((sum, item) => sum + item.players, 0)
  return `${plural(rooms, 'sala', 'salas')} em ${plural(unit.classes.length, 'turma', 'turmas')} · ${plural(players, 'aluno jogando', 'alunos jogando')}`
}

/** "2 salas · 4 alunos jogando · Professor: Carla" (a linha de cada turma no cartão). */
export function unitClassLine(
  item: SchoolUnitGameRooms['classes'][number],
  teachers: readonly string[],
): string {
  const who = teachers.length
    ? ` · ${teachers.length === 1 ? 'Professor' : 'Professores'}: ${teachers.join(', ')}`
    : ''
  return `${plural(item.rooms, 'sala', 'salas')} · ${plural(item.players, 'aluno jogando', 'alunos jogando')}${who}`
}

/** "Hoje: 5 salas encerradas pela escola e 1 aluno tirado de uma sala." */
export function unitToday(unit: SchoolUnitGameRooms): string {
  const { closed, removed } = unit.today
  if (closed === 0 && removed === 0) return 'Hoje: nenhuma sala encerrada pela escola.'
  const parts = [
    ...(closed
      ? [plural(closed, 'sala encerrada pela escola', 'salas encerradas pela escola')]
      : []),
    ...(removed ? [plural(removed, 'aluno tirado de uma sala', 'alunos tirados de uma sala')] : []),
  ]
  return `Hoje: ${parts.join(' e ')}. O registro de cada turma mostra quem fez e o motivo.`
}
