/** O que dá para fazer com um jogo de uma versão antiga. Cada uma devolve o que a galeria conta. */

export async function trazerCopiaGuardada(
  id: string,
  aoChegar: (id: string) => void,
): Promise<string> {
  const { restorePreservedProject } = await import('../../project-migrations/localBackups')
  const copia = await restorePreservedProject(id)
  if (!copia) return 'Este jogo não tem uma cópia para trazer. Ele continua guardado inteiro.'
  if (copia.warnings.length) console.warn('[studio] cópia restaurada com avisos', copia.warnings)
  aoChegar(copia.id)
  return copia.warnings.length
    ? 'A cópia entrou nos seus jogos, mas com partes de fora.'
    : 'A cópia entrou nos seus jogos.'
}

export async function baixarGuardado(id: string): Promise<string | undefined> {
  const [{ exportPreservedProjectRecords }, { triggerDownload }] = await Promise.all([
    import('../../project-migrations/localBackups'),
    import('../../export/download'),
  ])
  let emParte = false
  const texto = await exportPreservedProjectRecords(id, undefined, () => {
    emParte = true
  })
  triggerDownload(
    new Blob([texto], { type: 'application/json' }),
    `${id.replace(/[^\w-]+/g, '_')}.preservado.json`,
  )
  return emParte ? 'Baixei o que está guardado. Algumas partes não vieram.' : undefined
}
