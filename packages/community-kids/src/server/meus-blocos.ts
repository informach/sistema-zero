import { CENA_DRAWER_COLOURS as cores } from '@sistemazero/core/cena-art/drawers'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import { cenaEntryOfBlock } from '@sistemazero/studio/cena-viva-catalogo'
import { SERVER_BLOCK_CATALOG } from '@sistemazero/studio/server-catalog'
import { nomeDaGaveta } from '@/lib/gaveta-visual'
import { apresentacaoDoBloco, type BlocoDoPerfil } from './rotulos-dos-blocos'

export interface GavetaDoPerfil {
  nome: string
  cor: string
  blocos: BlocoDoPerfil[]
}

export interface ExtensaoDoPerfil {
  id: string
  nome: string
  total: number
  gavetas: GavetaDoPerfil[]
}

const CORES: Record<string, string> = {
  Movimento: cores.mover,
  Controles: cores.jeito,
  'Vida e placar': cores.cena,
  Cenários: cores.som,
  Mundo: cores.cena,
  Jogador: cores.mover,
  'Céu e clima': cores.jeito,
  Som: cores.som,
  'Sala e jogadores': cores.mover,
  Cooperação: cores.cena,
  Turnos: cores.jeito,
  'Ação e competição': cores.som,
  Aparência: cores.jeito,
  Regra: cores.mover,
}
const PALETA = Object.values(cores)
const NUCLEO = 'nucleo'

// A cor de uma gaveta é estável, mesmo quando a criança ganha outra antes dela.
const COR_POR_GAVETA = new Map<string, string>()
for (const { extension, palettePath, category } of SERVER_BLOCK_CATALOG) {
  const [familia = category, principal = familia] = palettePath
  const chave = extension ? principal : familia
  if (COR_POR_GAVETA.has(chave)) continue
  COR_POR_GAVETA.set(
    chave,
    CORES[nomeDaGaveta(chave)] ?? PALETA[COR_POR_GAVETA.size % PALETA.length] ?? cores.mover,
  )
}

/**
 * Só no servidor. Percorrer a paleta preserva a ordem do Estúdio e elimina ids repetidos ou
 * antigos. A seção é a extensão, a linha é a gaveta principal. A folha interna de um kit não
 * vira outra gaveta nem se mistura com a gaveta de mesmo nome de outra extensão.
 */
export function blocosDoPerfil(ids: readonly string[]): ExtensaoDoPerfil[] {
  if (!ids.length) return []
  const adquiridos = new Set(ids)
  const grupos = new Map<string, ExtensaoDoPerfil>()
  for (const entrada of SERVER_BLOCK_CATALOG) {
    if (!adquiridos.delete(entrada.type)) continue
    const { type, extension, palettePath, category, label } = entrada
    const [familia = category, principal = familia] = palettePath
    const id = extension ?? NUCLEO
    let grupo = grupos.get(id)
    if (!grupo) {
      grupo = {
        id,
        nome: extension ? nomeDaGaveta(familia) : 'Blocos do Estúdio',
        total: 0,
        gavetas: [],
      }
      grupos.set(id, grupo)
    }
    const chave = extension ? principal : familia
    const nome = nomeDaGaveta(chave)
    const cena = cenaEntryOfBlock(type)
    let gaveta = grupo.gavetas.find((g) => g.nome === nome)
    if (!gaveta) {
      const cor = cena ? cores[cena.drawer] : (COR_POR_GAVETA.get(chave) ?? cores.mover)
      gaveta = { nome, cor, blocos: [] }
      grupo.gavetas.push(gaveta)
    }
    if (cena) {
      // Carinha, tamanho, luz e aparecer mostram a primeira opção do seletor no editor.
      const parte = cena.parts.find((p) => p.icon || p.options?.length)
      const figura = parte?.icon ? CENA_ICONS[parte.icon] : parte?.options?.[0]?.src
      gaveta.blocos.push({ type, nome: cena.label.replaceAll('\n', ' '), figura })
    } else {
      gaveta.blocos.push(apresentacaoDoBloco(type, label))
    }
    grupo.total++
    if (!adquiridos.size) break
  }
  return [...grupos.values()].sort(
    (a, b) => Number(a.id === NUCLEO) - Number(b.id === NUCLEO) || b.total - a.total,
  )
}
