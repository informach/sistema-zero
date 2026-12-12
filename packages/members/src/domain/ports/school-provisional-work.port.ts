/**
 * Revisão final da Escola: o perfil provisório da escola já tem trabalho no Members? O Auth
 * pergunta antes de ligar o perfil da família (`link_existing`): com trabalho, o resgate recusa e a
 * família usa o perfil da escola (`take_provisional`), porque a matrícula, os relatórios e o mural
 * leem o perfil de agora e o trabalho ficaria preso ao provisório arquivado.
 */
export interface SchoolProvisionalWorkReader {
  hasWork(profileId: string): Promise<boolean>
}

export interface SchoolProvisionalWorkBatchReader extends SchoolProvisionalWorkReader {
  hasWorkBatch(profileIds: readonly string[]): Promise<ReadonlyMap<string, boolean>>
}
