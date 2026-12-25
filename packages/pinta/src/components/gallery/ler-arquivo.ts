import { COPY } from '../../core/copy'
import { isTilemapBundle } from '../../export/assetJson'
import { readPintaBackupFile } from '../../export/backupFile'
import { importPintaJson, MAX_BACKUP_FILE_BYTES } from '../../export/projectJson'
import type { PintaGalleryStore } from '../../state/galleryStore'
import type { PintaPersistence } from '../../state/persistence'

/** O pacote do "Baixar tudo" e o arquivo de um desenho só. */
export const ARQUIVOS_DO_PINTA =
  '.pinta.json,.json,.zip,application/json,application/zip,application/x-zip-compressed'
export const MAXIMO_EM_MB = MAX_BACKUP_FILE_BYTES / (1024 * 1024)

export type MotivoDaRecusa =
  | 'outro-arquivo'
  | 'grande'
  | 'mais-de-uma'
  /** O mapa veio sem o conjunto de peças que ele usa. */
  | 'sem-pecas'
  | 'sem-espaco'
  | 'agora-nao'

export type Trazido =
  | {
      ok: true
      entraram: number
      /** "Trouxe 2 desenhos de volta! Alguns ficaram de fora." */
      texto: string
    }
  | { ok: false; motivo: MotivoDaRecusa }

const recusa = (motivo: MotivoDaRecusa): Trazido => ({ ok: false, motivo })
const DA_LEITURA = {
  'too-large': 'grande',
  'duplicate-backup': 'mais-de-uma',
  'invalid-zip': 'outro-arquivo',
  'missing-backup': 'outro-arquivo',
  'read-error': 'outro-arquivo',
} as const

/**
 * Lê o `.zip` ou o `.pinta.json` e grava os desenhos como da criança. O mapa e as peças dele entram
 * juntos ou não entram. Nunca lança.
 */
export async function trazerDoArquivo(
  file: File,
  gallery: PintaGalleryStore,
  persistence: Pick<PintaPersistence, 'workshopReader'>,
): Promise<Trazido> {
  try {
    const lido = await readPintaBackupFile(file)
    if (!lido.ok) return recusa(DA_LEITURA[lido.reason])
    const { assets, warnings } = persistence.workshopReader
      ? await (await import('../../export/workshopDocument')).readPintaWorkshopBackup(lido.text)
      : importPintaJson(lido.text)
    if (!assets.length)
      return recusa(
        warnings.includes(COPY.gallery.restoreMissingTileset) ? 'sem-pecas' : 'outro-arquivo',
      )
    const mapa = isTilemapBundle(assets)
    const { added, skipped } = await gallery.getState().importAssets(assets, { atomic: mapa })
    if (!added)
      return recusa(
        gallery.getState().mutateError === COPY.gallery.storageBudget ? 'sem-espaco' : 'agora-nao',
      )
    const { restoredMany, restoredMapBundle, restoredOne, restorePartial } = COPY.gallery
    const texto =
      mapa && added === assets.length
        ? restoredMapBundle
        : added === 1
          ? restoredOne
          : restoredMany(added)
    return {
      ok: true,
      entraram: added,
      texto: skipped || warnings.length ? texto + restorePartial : texto,
    }
  } catch {
    return recusa('outro-arquivo')
  }
}
