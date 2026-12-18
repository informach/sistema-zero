/**
 * "Trazer de volta um arquivo seu" (18/12/2026): o MESMO caminho do "Trazer de volta" da galeria
 * (`readPintaBackupFile`, o leitor da oficina quando a persistência tem, senão o `.pinta.json`, e
 * `gallery.importAssets`), comum às telas de vetor (`useArquivoVetorial`) e ao pixel do Visionário.
 * Na aula nunca é oferecido (trocaria o desenho do bloco): quem chama decide.
 */
import { COPY } from '../../../core/copy'
import { isTilemapBundle } from '../../../export/assetJson'
import { readPintaBackupFile } from '../../../export/backupFile'
import { importPintaJson } from '../../../export/projectJson'
import { usePintaApp } from '../../appContext'
import { useToast } from '../../ui/Toast'

export function useTrazerDeVolta(): (file: File) => Promise<void> {
  const { gallery, persistence } = usePintaApp()
  const { showToast } = useToast()

  return async function trazerDeVolta(file: File): Promise<void> {
    try {
      const read = await readPintaBackupFile(file)
      if (!read.ok) {
        showToast(COPY.gallery.restoreError)
        return
      }
      const { assets: restored, warnings } = persistence.workshopReader
        ? await (await import('../../../export/workshopDocument')).readPintaWorkshopBackup(
            read.text,
          )
        : importPintaJson(read.text)
      if (restored.length === 0) {
        showToast(warnings[0] ?? COPY.gallery.restoreError)
        return
      }
      const { added } = await gallery
        .getState()
        .importAssets(restored, { atomic: isTilemapBundle(restored) })
      showToast(
        added === 0
          ? (gallery.getState().mutateError ?? COPY.gallery.restoreError)
          : added === 1
            ? COPY.gallery.restoredOne
            : COPY.gallery.restoredMany(added),
      )
    } catch {
      showToast(COPY.gallery.restoreError)
    }
  }
}
