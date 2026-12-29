/** Fora do `'use client'`: as páginas do servidor (Início, perfil) também leem a resposta. */
export type JaProgramouResposta = 'nunca' | 'blocos' | 'codigo'

/** A resposta guardada nas preferências (`priorBlocks` e `priorCode`); ausente = não respondeu. */
export function jaProgramouDe(
  preference: { priorBlocks?: boolean; priorCode?: boolean } | null | undefined,
): JaProgramouResposta | undefined {
  if (preference?.priorBlocks === undefined) return undefined
  if (!preference.priorBlocks) return 'nunca'
  return preference.priorCode ? 'codigo' : 'blocos'
}
