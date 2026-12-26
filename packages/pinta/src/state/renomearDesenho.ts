import type { PintaWorkshopAsset } from '../core/assetMemory'
import type { PintaEditorStore } from './editorStore'
import type { PintaGalleryStore } from './galleryStore'

/**
 * Muda o nome do desenho aberto pelo caminho da galeria, depois de guardar o que está pendente. O
 * editor recebe o nome por um commit: a autogravação não volta o antigo e Desfazer desfaz a troca.
 * Devolve a frase do que não deu certo, ou `null`.
 */
export async function renomearDesenho(
  editor: Pick<PintaEditorStore<PintaWorkshopAsset>, 'getState'>,
  gallery: PintaGalleryStore,
  nome: string,
  como: 'rename' | 'retitle' = 'rename',
): Promise<string | null> {
  const { id } = editor.getState().asset
  const guardado = await editor.getState().flush()
  if (!guardado.ok) return guardado.error
  if (!(await gallery.getState()[como](id, nome))) return gallery.getState().mutateError ?? ''
  const novo = gallery.getState().assets.find((asset) => asset.id === id)
  const atual = editor.getState()
  if (!novo || atual.asset.id !== id) return null
  const { title: _antigo, ...resto } = atual.asset
  if (novo.name !== atual.asset.name || novo.title !== atual.asset.title)
    atual.commit({
      ...resto,
      name: novo.name,
      ...(novo.title ? { title: novo.title } : {}),
    } as PintaWorkshopAsset)
  return null
}
