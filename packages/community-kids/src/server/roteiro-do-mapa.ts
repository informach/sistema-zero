import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import type { DesenhoDaEtapa } from '@/components/kids/bibliotecas/etapa-com-mapa'
import { arquivosDaTela } from '@/components/kids/computacao/arquivos'
import { type Nivel, nivelDeComputacao } from '@/components/kids/computacao/catalogo'
import type { RoteiroDoMapa } from '@/components/kids/computacao/primeiras-paradas'

type Jogo = {
  title?: string
  t?: string
  steps?: string[]
  stops?: string[]
  fases?: string[]
  area?: string
  treina?: string
}

// Só nomes públicos do nível exibido. O mesmo public/ do build acompanha o
// standalone. Nunca guardar ids, sessão ou progresso no cache dos 21 roteiros.
const roteiros = new Map<Nivel, Promise<RoteiroDoMapa | undefined>>()
async function ler(nivel: Nivel) {
  // O Next standalone inicia no pacote. A bateria do monorepo também roda a partir da raiz.
  const cwd = process.cwd()
  const app = basename(cwd) === 'community-kids' ? cwd : join(cwd, 'packages', 'community-kids')
  const caminho = join(app, 'public', arquivosDaTela(nivel).arquivos.roteiro)
  const json = await readFile(/* turbopackIgnore: true */ caminho, 'utf8')
  const { games }: { games: Jogo[] } = JSON.parse(json)
  const realizador = nivel.startsWith('realizador-')
  return {
    nivel,
    paradas: games.map((g) => ({
      nome: g.title ?? g.t ?? '',
      rodadas: realizador ? (g.fases ?? ['Planejar', 'Simular', 'Decidir']) : (g.steps ?? g.stops),
      serve: realizador ? g.treina : g.area,
    })),
  }
}

export function roteiroDoMapa(desenho?: DesenhoDaEtapa) {
  if (desenho?.materia !== 'computacao') return
  const nivel = nivelDeComputacao(desenho.faixa, desenho.nivel)
  if (!nivel) return
  const atual = roteiros.get(nivel)
  if (atual) return atual
  const leitura = ler(nivel).catch(() => {
    roteiros.delete(nivel)
    return undefined
  })
  if (process.env.NODE_ENV === 'production') roteiros.set(nivel, leitura)
  return leitura
}
