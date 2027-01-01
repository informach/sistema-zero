import type { ComandoDeCenario } from '@sistemazero/molda-cenarios-core/v2'
import type { Caminho, Item } from '@sistemazero/molda-cenarios-motor/prancha'
import type { CenarioAberto, CenariosHost } from './portas'

type Ponto = { x: number; z: number }
type Local = Ponto & { id: string; nome: string; ilha: number; ponto: number }
type Missao = {
  ilha: number
  ponto: number
  id: string
  titulo: string
  texto: string
  dica: string
  alvo?: Ponto
  acao?: string
  bloqueio?: string
}
export type Perfil = {
  faixa: string
  missoes: Missao[]
  brotos: Missao[]
  festa: Missao[]
  convite: string
  tarefa: { luzes: string[]; vistas: string[]; pedido: string; pista: string }
}
export type Ilhas = {
  caminhos: Caminho[]
  areas: Local[]
  terreno: number[][]
  pecas: Item[]
  volumes: number[][]
  arte: Record<string, string>
  perfis: Perfil[]
  mirante: {
    encontro: Ponto
    alcanceDaConversa: number
    ganchos: Record<string, Ponto>
    vistasDoRecanto: Record<string, Ponto>
  }
}
export type Mudancas = Record<string, Ponto>
export function livre(p: Item) {
  return (
    !p.volume &&
    ['f03', 'f17', 'b10'].includes(p.area) &&
    [
      'cenario_cesta',
      'cenario_rega',
      'cenario_caixote',
      'cenario_colmeia',
      'cenario_carrinho',
      'cenario_flora',
      'cenario_arbusto',
      'recantoArbusto',
      'recantoFlores',
      'recantoRelva',
      'recantoSeixo',
    ].includes(p.modelo)
  )
}
export async function conferir({ digest, conteudo }: { digest: string; conteudo: string }) {
  const bytes = Uint8Array.from(atob(conteudo), (c) => c.charCodeAt(0))
  const raw = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
  if (hash !== digest) throw Error('A referência mudou. Recarregue antes de editar.')
  const d: Ilhas = JSON.parse(new TextDecoder().decode(raw))
  if (
    d.areas.length !== 33 ||
    d.terreno.length !== d.areas.length ||
    d.perfis.length !== 7 ||
    d.pecas.some((p) => !d.arte[p.modelo] || p.matriz.length !== 16) ||
    d.perfis.some(
      (f) =>
        f.missoes.length !== 53 ||
        f.missoes.some((m) => !d.areas.some((a) => a.ilha === m.ilha && a.ponto === m.ponto)),
    )
  )
    throw Error('Referência incompleta.')
  return { d, digest }
}
function conferirMovimento(p: Item | undefined, delta: Ponto) {
  if (!p || !livre(p) || !(Math.hypot(delta.x, delta.z) <= 2))
    throw Error('Movimento fora da área permitida.')
}
export function lerMudancas(d: Ilhas, digest: string, c?: CenarioAberto) {
  const alteracoes: Mudancas = {}
  for (const m of c?.documento.marcadores ?? []) {
    const id = m.propriedades?.['arquipelago.peca']
    if (typeof id !== 'string' || m.propriedades?.['arquipelago.base'] !== digest)
      throw Error('Rascunho de outra referência. Confira a versão.')
    const p = d.pecas.find((v) => v.id === id)
    if (!p || alteracoes[id]) throw Error('Peça desconhecida ou duplicada.')
    const delta = { x: m.posicao.x - p.matriz[12]!, z: m.posicao.z - p.matriz[14]! }
    conferirMovimento(p, delta)
    alteracoes[id] = delta
  }
  return alteracoes
}
const nome = 'Arquipélago · Composição'
export async function abrirBase(host: CenariosHost, espaco: string) {
  const { d, digest } = await conferir(await host.referencia!(espaco))
  const mundo = (await host.listarMundos(espaco)).find((m) => m.nome === nome)
  const cena = mundo && (await host.listarCenarios(mundo.id)).find((c) => c.nome === digest)
  const aberto = cena ? await host.abrirCenario(cena.id) : undefined
  const salvo = lerMudancas(d, digest, aberto)
  return {
    d,
    digest,
    salvo,
    revisao: aberto?.revisao ?? 0,
    async guardar(mudancas: Mudancas) {
      const comandos: ComandoDeCenario[] = []
      for (const [id, delta] of Object.entries(mudancas)) {
        const p = d.pecas.find((v) => v.id === id)!
        conferirMovimento(p, delta)
        if (salvo[id]?.x === delta.x && salvo[id]?.z === delta.z) continue
        comandos.push({
          tipo: 'marcador.definir',
          marcador: {
            id: 'peca-' + id.replace('/', '-'),
            nome: p.modelo,
            grupo: null,
            oculto: false,
            bloqueado: false,
            noChao: false,
            giro: 0,
            objeto: null,
            posicao: { x: p.matriz[12]! + delta.x, y: p.matriz[13]!, z: p.matriz[14]! + delta.z },
            propriedades: { 'arquipelago.base': digest, 'arquipelago.peca': id },
          },
        })
      }
      if (!comandos.length) return
      const destino = mundo ?? (await host.criarMundo(espaco, nome))
      const c = cena ?? (await host.criarCenario(destino.id, digest))
      await host.editarCenario(c.id, aberto?.revisao ?? 0, comandos, crypto.randomUUID())
    },
  }
}
