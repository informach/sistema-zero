/** Valores do processo Railway, compostos no servidor; não vêm de comandos ou cabeçalhos. */
export type ActivityPublicationEnvironment = Readonly<{ id?: string; name?: string }>

/** Homologação permite aprovação pelo autor real; os demais ambientes exigem outra pessoa. */
export function allowsActivityAuthorApproval(environment: ActivityPublicationEnvironment): boolean {
  return environment.id === 'f634cff6-aafb-4804-8b69-172fad4e946e' && environment.name === 'staging'
}
