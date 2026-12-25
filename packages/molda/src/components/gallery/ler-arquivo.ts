import { readMoldaBackupFile, readMoldaBackupProjects } from '../../export/backupFile'
import { MAX_BACKUP_FILE_BYTES } from '../../export/backupFormat'
import { importMoldaJson } from '../../export/projectJson'
import { readSceneDocument } from '../../scene/readDocument'
import type { GalleryStore } from '../../state/galleryStore'

/** O pacote do "Baixar tudo" e o arquivo de uma criação só. */
export const ARQUIVOS_DO_MOLDA =
  '.zip,.json,application/zip,application/x-zip-compressed,application/json'
export const MAXIMO_EM_MB = MAX_BACKUP_FILE_BYTES / (1024 * 1024)

export type MotivoDaRecusa =
  | 'outro-arquivo'
  | 'grande'
  | 'mais-de-uma'
  /** Entrou uma parte: `entraram` diz quantas. */
  | 'partes'
  | 'sem-espaco'
  | 'agora-nao'

export type Trazido =
  | { ok: true; entraram: number }
  | { ok: false; motivo: MotivoDaRecusa; entraram: number }

const recusa = (motivo: MotivoDaRecusa, entraram = 0): Trazido => ({ ok: false, motivo, entraram })
const DA_LEITURA = {
  'too-large': 'grande',
  'duplicate-backup': 'mais-de-uma',
  'invalid-zip': 'outro-arquivo',
  'missing-backup': 'outro-arquivo',
  'read-error': 'outro-arquivo',
} as const

/**
 * Lê o `.zip` ou o `.molda.json` e grava as criações como da criança. `ok` só quando tudo entrou (é
 * o que deixa confirmar o envio do responsável). Nunca lança.
 */
export async function trazerDoArquivo(file: File, gallery: GalleryStore): Promise<Trazido> {
  try {
    const read = await readMoldaBackupFile(file)
    if (!read.ok) return recusa(DA_LEITURA[read.reason])
    const bundle = await readMoldaBackupProjects(file)
    if (!bundle.ok) return recusa(DA_LEITURA[bundle.reason])
    const raw = read.source === 'json' ? JSON.parse(read.text) : null
    const native = raw?.kind === 'model' && raw.formatVersion >= 2
    const parsed = native ? null : importMoldaJson(read.text)
    const texts = bundle.projects.slice()
    if (!parsed && read.source === 'json') texts.push(read.text)
    // Tudo é conferido antes da primeira gravação, inclusive as versões que ainda não existem.
    const projects: { name: string; json: string }[] = []
    for (const json of texts) {
      const project = readSceneDocument(JSON.parse(json))
      if (project.status !== 'valid') return recusa('outro-arquivo')
      projects.push({ name: project.document.name, json })
    }
    if (!(parsed?.assets.length ?? 0) && !projects.length) return recusa('outro-arquivo')
    const antigas = await gallery.getState().importAssets(parsed?.assets ?? [])
    if (antigas.reason)
      return recusa(
        antigas.reason === 'storage-budget' ? 'sem-espaco' : 'agora-nao',
        antigas.imported,
      )
    const novas = projects.length
      ? await gallery.getState().importProjects(projects)
      : { imported: 0 }
    const entraram = antigas.imported + novas.imported
    return novas.reason || parsed?.skipped ? recusa('partes', entraram) : { ok: true, entraram }
  } catch {
    return recusa('outro-arquivo')
  }
}
