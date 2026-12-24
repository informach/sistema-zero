import type { PintaWorkshopAsset } from '../../../core/assetMemory'
import { importPintaJson } from '../../../export/projectJson'
import type { PintaPersistence } from '../../../state/persistence'

/** A mudança que ficou neste aparelho e não entrou na conta, com o desenho de que ela é. */
export interface VersaoGuardada {
  opId: string
  itemId: string
  desenho: PintaWorkshopAsset
}

const ARQUIVO = /^([^/]+)\/(.+)\.pinta\.json\.gz$/

/**
 * As mudanças guardadas que a criança pode escolher: só as que este Pinta lê inteiras e que são de
 * um desenho que ainda está na galeria. As outras seguem com a equipe ("Preciso de ajuda").
 */
export async function lerVersoesGuardadas(
  persistence: Pick<
    PintaPersistence<PintaWorkshopAsset>,
    'loadRetainedRecoveryFiles' | 'workshopReader'
  >,
  existe: (id: string) => boolean,
): Promise<VersaoGuardada[]> {
  const arquivos = await persistence.loadRetainedRecoveryFiles?.()
  const saida: VersaoGuardada[] = []
  for (const [caminho, blob] of arquivos ?? []) {
    const achado = ARQUIVO.exec(caminho)
    if (!achado) continue
    const [, opId = '', codificado = ''] = achado
    try {
      const itemId = decodeURIComponent(codificado)
      if (!existe(itemId)) continue
      const texto = await new Response(
        blob.stream().pipeThrough(new DecompressionStream('gzip')),
      ).text()
      const { assets } = persistence.workshopReader
        ? await (await import('../../../export/workshopDocument')).readPintaWorkshopBackup(texto)
        : importPintaJson(texto)
      const desenho = assets.find((asset) => asset.id === itemId)
      if (desenho) saida.push({ opId, itemId, desenho })
    } catch {
      // Ilegível aqui: continua guardada, e a equipe lê.
    }
  }
  return saida.sort((a, b) => b.desenho.updatedAt - a.desenho.updatedAt)
}

const CHAVE = 'sz-pinta-versao-escolhida'

/** A criança já escolheu entre as duas versões desta gravação (lembrado neste aparelho). */
export function versaoJaEscolhida(opId: string): boolean {
  try {
    return (window.localStorage.getItem(CHAVE) ?? '').split(' ').includes(opId)
  } catch {
    return false
  }
}

export function lembrarEscolha(opId: string): void {
  try {
    const antes = (window.localStorage.getItem(CHAVE) ?? '').split(' ').filter(Boolean)
    window.localStorage.setItem(CHAVE, [...new Set([...antes, opId])].slice(-30).join(' '))
  } catch {
    // Sem armazenamento, a pergunta volta na próxima visita.
  }
}
