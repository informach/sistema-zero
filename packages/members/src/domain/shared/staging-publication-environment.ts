/** Valores do processo Railway; comandos e cabeçalhos não escolhem o ambiente. */
export type StagingPublicationEnvironment = Readonly<{ id?: string; name?: string }>

/** A homologação identificada admite publicação de autoria para teste. */
export function isStagingPublicationEnvironment(
  environment: StagingPublicationEnvironment,
): boolean {
  return environment.id === 'f634cff6-aafb-4804-8b69-172fad4e946e' && environment.name === 'staging'
}
