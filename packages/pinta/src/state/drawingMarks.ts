import { useCaixaDosTirados } from '@sistemazero/ui/kids/galeria/caixa'
import { useCallback, useEffect, useRef } from 'react'
import { normalizeAssetName } from '../core/projectConfig'
import type { PintaDrawingMarks } from '../core/types'
import { uniqueName } from './importPlan'

/**
 * O que a galeria precisa para aplicar as marcas (só leitura do que existe e as duas gravações).
 * Passada pela `GalleryScreen` (a galeria do Pinta, sem importar o store aqui).
 */
export interface DrawingMarksGallery {
  /** Os desenhos deste aparelho (id e nome). */
  drawings(): readonly { id: string; name: string }[]
  /** Apaga de vez. `false` = não deu (um mapa usa, ou o armazenamento recusou). */
  remove(id: string): Promise<boolean>
  /** Renomeia como dono. `false` = não deu. */
  /** `title` é o nome como o responsável escreveu (o Explorador guarda o acento). */
  rename(id: string, name: string, title: string): Promise<boolean>
}

/**
 * As marcas dos desenhos (galeria do Pinta da Faísca, 19/12/2026), o molde do `useStudioGameMarks`
 * do Estúdio: relê depois de receber os desenhos da conta. Esconde os tirados (em
 * toda faixa), apaga de vez os vencidos que estão neste aparelho pelo relógio do SERVIDOR e aplica
 * os nomes novos (com o número, se o nome já é de outro desenho). O `remove` grava a marca e só
 * então esconde.
 */
export function usePintaDrawingMarks(
  adapter: PintaDrawingMarks | undefined,
  loaded: boolean,
  gallery: DrawingMarksGallery,
  synchronized = true,
) {
  const { hidden, tirados, iniciarLeitura, guardar, trazer } = useCaixaDosTirados(adapter)
  const galleryRef = useRef(gallery)
  galleryRef.current = gallery
  const waiting = useRef(new Map<string, { itemId: string; name: string }>())
  const failures = useRef(0)
  const ready = adapter !== undefined && loaded

  useEffect(() => {
    if (!ready || !adapter) return
    let alive = true
    let retry: ReturnType<typeof setTimeout> | undefined
    function retrySync(failed = false) {
      if (!alive || retry || !adapter?.refreshGallery || !synchronized) return
      // Uma falha de rede não encerra a espera. Limite as tentativas automáticas sem conexão.
      if (failed && failures.current >= 4) return
      const delay = failed ? 3500 * 2 ** failures.current++ : 3500
      retry = setTimeout(adapter.refreshGallery, delay)
    }
    void (async () => {
      const ler = iniciarLeitura()
      let marks: Awaited<ReturnType<PintaDrawingMarks['list']>>
      try {
        marks = await adapter.list()
      } catch {
        retrySync(true)
        return
      }
      if (!alive || !ler(marks.removed, marks.checkedAt)) return
      // A primeira lista pode vir do aparelho vazio ou com uma versão antiga.
      if (!synchronized) {
        for (const mark of marks.renames) waiting.current.set(mark.id, mark)
        return
      }
      const here = new Map(galleryRef.current.drawings().map((d) => [d.id, d.name]))
      // O outro aparelho pode confirmar entre a leitura do desenho e a das marcas.
      // Nesse caso ainda precisamos de uma última descida, mesmo com a lista vazia.
      const open = new Set(marks.renames.map((mark) => mark.id))
      for (const [id, previous] of waiting.current) {
        if (open.has(id)) continue
        waiting.current.delete(id)
        if (here.get(previous.itemId) !== previous.name) retrySync()
      }
      // Nunca o relógio do aparelho para uma exclusão definitiva (sem `checkedAt`, só esconde).
      const now = Date.parse(marks.checkedAt ?? '')
      const expired = marks.removed.filter(
        (mark) => here.has(mark.itemId) && Date.parse(mark.expiresAt) <= now,
      )
      for (const mark of expired) {
        if (!alive) return
        try {
          if (!(await galleryRef.current.remove(mark.itemId))) continue
          await adapter.resolve(mark.id, 'deleted')
        } catch {
          // Fica para a próxima vez (o desenho segue escondido).
        }
      }
      for (const mark of marks.renames) {
        if (!alive) return
        const current = here.get(mark.itemId)
        const target = normalizeAssetName(mark.name)
        if (current === undefined || !target) continue
        try {
          const taken = new Set(
            galleryRef.current
              .drawings()
              .filter((d) => d.id !== mark.itemId)
              .map((d) => d.name),
          )
          const name = uniqueName(target, taken)
          if (current !== name) {
            if (adapter.claimRename && !(await adapter.claimRename(mark.id))) {
              if (!alive) return
              waiting.current.set(mark.id, { itemId: mark.itemId, name })
              retrySync()
              continue
            }
            if (!alive || !(await galleryRef.current.rename(mark.itemId, name, mark.name))) continue
          }
          // A gravação local agenda o envio. O próximo sync-end confere o recibo da conta.
          if (adapter.renameSaved && !(await adapter.renameSaved(mark.itemId, name))) continue
          if (!alive) return
          await adapter.resolve(mark.id, 'applied')
          waiting.current.delete(mark.id)
        } catch {
          if (!alive) return
          waiting.current.set(mark.id, mark)
          retrySync(true)
        }
      }
      if (alive && !retry) failures.current = 0
    })()
    return () => {
      alive = false
      clearTimeout(retry)
    }
  }, [ready, adapter, iniciarLeitura, synchronized])

  const remove = useCallback(
    async (itemId: string, name: string) => {
      if (!adapter) return
      await adapter.remove(itemId, name)
      guardar(itemId)
    },
    [adapter, guardar],
  )

  return { hidden, tirados, remove: adapter ? remove : null, restore: trazer }
}
