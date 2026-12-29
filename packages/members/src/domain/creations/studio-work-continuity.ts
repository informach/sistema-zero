import {
  type RightsInterval,
  resolveHostedPlayRule,
} from '@sistemazero/core/multiplayer/hosted-play'

const DAY = 86_400_000
/** 11 §4: editar o trabalho iniciado vai até T + 30 dias, no mesmo escopo. */
export const STUDIO_EDIT_CONTINUITY_MS = 30 * DAY
/** 11 §4: consultar e exportar vão até T + 90 dias, contados do MESMO T (sem somar 30 e 90). */
export const STUDIO_CONSULT_CONTINUITY_MS = 90 * DAY

/**
 * A janela do projeto do Estúdio depois do fim do direito (MP-11, Passo 2). `T` é o fim da última
 * fonte do escopo do Estúdio deste sujeito (as mesmas fontes do jogo hospedado, pela mesma conta do
 * calendário). Só vale para o trabalho que começou ANTES de T: a continuidade nunca abre trabalho
 * novo, e nunca volta a editar depois dos 30 dias.
 *
 * - `covered`: o direito vale agora (quem decide é a posse de sempre).
 * - `edit`: depois de T, antes de T + 30 dias: editar e salvar o projeto que já existia.
 * - `consult`: depois de T + 30 dias, antes de T + 90: abrir e exportar, sem salvar.
 * - `closed`: depois de T + 90 dias (ou o projeto nasceu depois de T): nem editar nem abrir.
 * - `no-source`: nenhuma fonte valeu até agora: não existe T e nenhum prazo é inventado.
 */
export type StudioWorkWindow =
  | { readonly state: 'covered' }
  | { readonly state: 'no-source' }
  | {
      readonly state: 'edit' | 'consult' | 'closed'
      readonly rightsEnd: string
      readonly editUntil: string
      readonly consultUntil: string
    }

export function studioWorkWindow(input: {
  intervals: readonly RightsInterval[]
  now: Date
  workCreatedAt: Date
}): StudioWorkWindow {
  const rule = resolveHostedPlayRule({ now: input.now.toISOString(), intervals: input.intervals })
  if (rule.state === 'covered') return { state: 'covered' }
  if (rule.rightsEnd === null) return { state: 'no-source' }
  const end = Date.parse(rule.rightsEnd)
  const now = input.now.getTime()
  const window = {
    rightsEnd: rule.rightsEnd,
    editUntil: new Date(end + STUDIO_EDIT_CONTINUITY_MS).toISOString(),
    consultUntil: new Date(end + STUDIO_CONSULT_CONTINUITY_MS).toISOString(),
  }
  // O projeto que nasceu depois de T não foi coberto por fonte nenhuma deste escopo.
  if (!(input.workCreatedAt.getTime() < end)) return { state: 'closed', ...window }
  if (now < end + STUDIO_EDIT_CONTINUITY_MS) return { state: 'edit', ...window }
  if (now < end + STUDIO_CONSULT_CONTINUITY_MS) return { state: 'consult', ...window }
  return { state: 'closed', ...window }
}
