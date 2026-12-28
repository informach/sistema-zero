/**
 * Só os campos do projeto que viram fonte da execução: arquivos, materiais, extensões e o tipo de
 * projeto. Datas, revisão local e marcas de "sujo" ficam de fora. Gravar o projeto troca o objeto
 * da store (a data muda) sem mudar o que roda: comparar por esta chave, e não pela identidade do
 * objeto, distingue uma gravação de uma edição de verdade.
 */
export function projectSourceKey(raw: object): string {
  const project = raw as Readonly<Record<string, unknown>>
  return JSON.stringify({
    id: project.id,
    files: project.files,
    // A árvore do Pro (MP-50): sem ela, editar um arquivo do Pro não mudaria a chave. Ausente no
    // Clássico, some do texto e a chave dele não muda.
    tree: project.tree,
    extraFiles: project.extraFiles ?? [],
    assets: project.assets ?? [],
    installedExtensions: project.installedExtensions ?? [],
    runtime: project.runtime,
    kind: project.kind,
    programmingLanguage: project.programmingLanguage,
  })
}
