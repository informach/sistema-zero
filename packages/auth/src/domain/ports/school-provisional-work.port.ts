/**
 * Revisão final da Escola: o perfil provisório já tem trabalho da escola? A fonte é o Members
 * (`/members/internal/kids-journey/school-provisional-work`): ele admite o perfil do crachá antes
 * da primeira escrita canônica, e o envio ao mural exige o objeto canônico da aula. Falha da
 * leitura nunca vira "sem trabalho".
 */
export interface SchoolProvisionalWorkReader {
  hasWork(profileId: string): Promise<boolean>
}

export interface SchoolProvisionalWorkBatchReader extends SchoolProvisionalWorkReader {
  hasWorkBatch(profileIds: readonly string[]): Promise<ReadonlyMap<string, boolean>>
}
