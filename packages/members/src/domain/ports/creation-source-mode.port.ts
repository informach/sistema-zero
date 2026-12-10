/**
 * Revisão do C3: o modo da fonte GLOBAL das criações (`creation_source_controls`). Só leitura: nunca
 * decide acesso nem ativa nada. O tablet usa para dizer se o perfil criado pela família já guarda os
 * rascunhos da aula no armazenamento canônico (`canonical`) ou ainda não (`legacy`, `frozen`).
 */
export type CreationSourceMode = 'legacy' | 'frozen' | 'canonical'

export interface CreationSourceModeReader {
  mode(): Promise<CreationSourceMode>
}
