import {
  atlasDeViagens,
  type Ligacao,
  type Territorio,
} from '@sistemazero/molda-cenarios-core/atlas'
import type { ComandoDeCenario } from '@sistemazero/molda-cenarios-core/v2'
import { bytes as lerBytes } from '@sistemazero/molda-cenarios-motor/malha-compacta'
import type { Caminho, Item } from '@sistemazero/molda-cenarios-motor/prancha'
import type { CenarioAberto, CenariosHost } from './portas'
export type Ensaio = {
  ilhas: Territorio[]
  areas: Local[]
  ligacoes: Ligacao[]
  altura: number
  pecas: Item[]
  volumes: number[][]
  caminhos: Caminho[]
}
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
export { decorativa as livre } from '@sistemazero/molda-cenarios-core/composicao'

import {
  assinar,
  composicao,
  decorativa as livre,
  type Publicar,
} from '@sistemazero/molda-cenarios-core/composicao'
export async function conferir({ digest, conteudo }: { digest: string; conteudo: string }) {
  const bytes = lerBytes(conteudo)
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
  const ref = await host.referencia!(espaco)
  const { d, digest } = await conferir(ref)
  const e = ref.ensaio
  if (e) {
    d.areas.push(...e.areas)
    for (const _ of e.areas) d.terreno.push(Array(51 * 51).fill(e.altura))
    d.pecas.push(...e.pecas)
    d.volumes.push(...e.volumes)
    d.caminhos.push(...e.caminhos)
  }
  const atlas = e ? atlasDeViagens(e.ilhas, d.areas, e.ligacoes) : undefined
  const porta = ref.staging ? host.aventura : undefined
  const mundo = (await host.listarMundos(espaco)).find((m) => m.nome === nome)
  const cena = mundo && (await host.listarCenarios(mundo.id)).find((c) => c.nome === digest)
  const aberto = cena ? await host.abrirCenario(cena.id) : undefined
  const salvo = lerMudancas(d, digest, aberto)
  return {
    d,
    digest,
    salvo,
    atlas,
    revisao: aberto?.revisao ?? 0,
    publicacao: porta
      ? {
          async conferir() {
            const painel = await porta.painel(espaco)
            const conteudo = composicao(digest, salvo)
            const hash = await assinar(conteudo)
            const esperada = painel.ativa.revisao
            return {
              painel,
              hash,
              conteudo,
              async executar(restaurar?: number) {
                const operacao = crypto.randomUUID()
                const retorno = painel.anteriores.find((a) => a.revisao === restaurar)
                let pedido: Publicar
                if (retorno)
                  pedido = {
                    restaurar: retorno.revisao,
                    digest: retorno.digest,
                    esperada,
                    operacao,
                  }
                else {
                  if (restaurar !== undefined || !aberto || !cena)
                    throw Error('Guarde o rascunho e compare novamente.')
                  pedido = {
                    cenario: cena.id,
                    revisao: aberto.revisao,
                    esperada,
                    digest: hash,
                    operacao,
                  }
                }
                const resposta = await porta.publicar(espaco, pedido)
                const atual = (await porta.painel(espaco)).ativa
                if (
                  atual.revisao !== resposta.revisao ||
                  atual.digest !== pedido.digest ||
                  (await assinar(atual.conteudo)) !== pedido.digest
                )
                  throw Error('A versão ativa mudou. Confira novamente.')
                return atual
              },
            }
          },
        }
      : undefined,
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
