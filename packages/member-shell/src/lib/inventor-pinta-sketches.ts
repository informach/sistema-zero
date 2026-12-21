/**
 * O "Esboço do Pinta" do Molda do Inventor (plano "Pinta e Molda do Inventor", 17/12/2026): a
 * criança escolhe um desenho da galeria do Pinta e ele fica atrás da vista de Frente, só de guia.
 *
 * A lista e o PNG vêm da mesma face de dados que o "Trazer do Pinta" do Estúdio usa
 * (`@sistemazero/pinta/studio-library`, por import dinâmico: o app do Pinta nunca vem junto), no
 * namespace do PERFIL passado em cada chamada (sem trocar o namespace global). Só entram os desenhos
 * com imagem (miniatura); `png` devolve o data URL PNG do desenho ou `null` (sumiu, não desenha).
 */

export interface InventorPintaSketches {
  list(): Promise<Array<{ id: string; name: string }>>
  png(id: string): Promise<string | null>
}

interface GallerySummary {
  id: string
  name: string
  thumbDataUrl: string | null
}

type ExportResult = { ok: true; asset: { dataUrl: string } } | { ok: false }

export interface InventorPintaSketchesDeps {
  /** Lê a galeria do perfil; padrão: o subpath `studio-library` do Pinta. */
  listGallery?: (namespace: string) => Promise<readonly GallerySummary[]>
  /** Os desenhos que a criança tirou da galeria do Pinta (19/12/2026): não aparecem. */
  hidden?: () => Promise<ReadonlySet<string>>
  /** Exporta um desenho; padrão: o `exportAssetForStudio` do mesmo subpath. */
  exportAsset?: (id: string, namespace: string) => Promise<ExportResult>
}

const PNG_PREFIX = 'data:image/png;base64,iVBORw0KGgo'

async function listFromPinta(namespace: string) {
  const lib = await import('@sistemazero/pinta/studio-library')
  return lib.listGalleryForStudio({ namespace })
}

async function exportFromPinta(id: string, namespace: string): Promise<ExportResult> {
  const lib = await import('@sistemazero/pinta/studio-library')
  return lib.exportAssetForStudio(id, { namespace })
}

export function createInventorPintaSketches(
  namespace: string,
  deps: InventorPintaSketchesDeps = {},
): InventorPintaSketches {
  const listGallery = deps.listGallery ?? listFromPinta
  const exportAsset = deps.exportAsset ?? exportFromPinta
  return {
    async list() {
      const [gallery, hidden] = await Promise.all([
        listGallery(namespace),
        deps.hidden ? deps.hidden() : null,
      ])
      return gallery
        .filter((item) => Boolean(item.thumbDataUrl) && !hidden?.has(item.id))
        .map((item) => ({ id: item.id, name: item.name }))
    },
    async png(id) {
      try {
        const result = await exportAsset(id, namespace)
        if (!result.ok) return null
        return result.asset.dataUrl.startsWith(PNG_PREFIX) ? result.asset.dataUrl : null
      } catch {
        return null
      }
    },
  }
}
