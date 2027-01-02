import { z } from 'zod'
import { pontoNoPoligono } from '../poligonos'
import type { MarcadorDeCenario } from './documento'
import { comEvento, eventoDoMarcador } from './regras-de-jogo'

export const FUNCOES = {
  area: 'Área de jogo',
  portal: 'Passagem de ida e volta',
  usar: 'Usar',
  chegar: 'Chegar',
  sequencia: 'Sequência',
  bloco: 'Bloco móvel',
  placa: 'Placa de pressão',
  portao: 'Portão',
} as const
export const CHAVE_ATIVIDADE = 'molda.atividade.v1'
export const AtividadeSchema = z.strictObject({
  tipo: z.enum(chavesDasFuncoes()),
  grupo: z.string().trim().min(1).max(48),
  ordem: z.number().int().min(1).max(64),
  alcance: z.number().min(0.25).max(100),
  raio: z.number().min(0).max(5),
})
function chavesDasFuncoes() {
  return Object.keys(FUNCOES) as [keyof typeof FUNCOES, ...(keyof typeof FUNCOES)[]]
}
export type Atividade = z.infer<typeof AtividadeSchema>
export const padraoAtividade: Atividade = {
  tipo: 'usar',
  grupo: 'A',
  ordem: 1,
  alcance: 1.75,
  raio: 0,
}
type Marca = Pick<MarcadorDeCenario, 'id' | 'nome' | 'propriedades'>
export function atividadeDe(m: Marca): Atividade | null {
  const dado = m.propriedades?.[CHAVE_ATIVIDADE]
  const evento = eventoDoMarcador(m)
  if (dado === undefined) return evento ? { ...padraoAtividade, tipo: evento } : null
  if (typeof dado !== 'string') throw Error('Atividade inválida')
  const a = AtividadeSchema.parse(JSON.parse(dado))
  if (evento !== eventoPara(a.tipo)) throw Error('Evento incompatível com a atividade')
  return a
}
function eventoPara(tipo: Atividade['tipo']) {
  return tipo === 'chegar'
    ? 'chegar'
    : tipo === 'usar' || tipo === 'sequencia' || tipo === 'portal' || tipo === 'bloco'
      ? 'usar'
      : undefined
}
export function definirAtividade(m: MarcadorDeCenario, a: Atividade | null) {
  const novo = comEvento(m, a ? (eventoPara(a.tipo) ?? null) : null)
  if (a)
    novo.propriedades = {
      ...novo.propriedades,
      [CHAVE_ATIVIDADE]: JSON.stringify(AtividadeSchema.parse(a)),
    }
  else if (novo.propriedades) {
    delete novo.propriedades[CHAVE_ATIVIDADE]
    if (!Object.keys(novo.propriedades).length) delete novo.propriedades
  }
  return novo
}
export interface PontoAtivo extends Atividade {
  id: string
  nome: string
  x: number
  y: number
  z: number
  objeto?: string
  contorno?: { x: number; z: number }[]
}
export function pontoAtivo(m: MarcadorDeCenario): PontoAtivo | null {
  const a = atividadeDe(m)
  if (!a) return null
  const p: PontoAtivo = {
    ...a,
    ...m.posicao,
    id: m.id,
    nome: m.nome,
    ...(m.objeto ? { objeto: m.objeto } : {}),
  }
  if (a.tipo !== 'area' || m.configuracao?.tipo !== 'zona') return p
  const f = m.configuracao.forma
  if (f.tipo === 'esfera') return { ...p, alcance: f.raio }
  const locais =
    f.tipo === 'poligono'
      ? f.pontos
      : [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([x, z]) => ({ x: (x! * f.tamanho.x) / 2, z: (z! * f.tamanho.z) / 2 }))
  const cos = Math.cos(m.giro),
    sin = Math.sin(m.giro)
  p.contorno = locais.map(({ x, z }) => ({
    x: p.x + x * cos + z * sin,
    z: p.z - x * sin + z * cos,
  }))
  p.alcance = Math.max(...locais.map((q) => Math.hypot(q.x, q.z)))
  return p
}
/** Área geográfica em planta. O volume 3D da zona continua disponível para sensores. */
export function dentroDaArea(p: PontoAtivo, local: { x: number; z: number }) {
  return p.contorno
    ? pontoNoPoligono(local, p.contorno)
    : Math.hypot(local.x - p.x, local.z - p.z) <= p.alcance
}
export function conferirAtividades(pontos: readonly PontoAtivo[], raioPersonagem: number) {
  const erros: string[] = []
  const grupos = new Map<string, PontoAtivo[]>()
  for (const p of pontos) {
    const lista = grupos.get(p.grupo) ?? []
    lista.push(p)
    grupos.set(p.grupo, lista)
    if (
      ['usar', 'chegar', 'sequencia'].includes(p.tipo) &&
      p.raio > 0 &&
      p.alcance <= p.raio + raioPersonagem
    )
      erros.push(
        `${p.nome} fica fora de alcance. Use mais de ${(p.raio + raioPersonagem).toFixed(2)} m ou reduza o colisor.`,
      )
  }
  for (const [id, g] of grupos) {
    const contar = (tipo: Atividade['tipo']) => g.filter((p) => p.tipo === tipo).length
    if (contar('portal') && contar('portal') !== 2)
      erros.push(`Passagem ${id} precisa de duas pontas visíveis.`)
    const bloco = g.find((p) => p.tipo === 'bloco'),
      placa = g.find((p) => p.tipo === 'placa')
    if (bloco && placa) {
      const x = placa.x - bloco.x,
        z = placa.z - bloco.z
      if (Math.hypot(x, z) < 0.18 || Math.hypot(x - Math.round(x), z - Math.round(z)) > 0.18)
        erros.push(`Alinhe a placa de ${id} a um ou mais passos de 1 m do bloco.`)
    }
    const seq = g.filter((p) => p.tipo === 'sequencia').sort((a, b) => a.ordem - b.ordem)
    if (seq.length === 1 || seq.some((p, i) => p.ordem !== i + 1))
      erros.push(`Sequência ${id} precisa de passos consecutivos a partir de 1, sem repetição.`)
    if (
      (contar('placa') || contar('bloco') || contar('portao')) &&
      (contar('bloco') !== 1 || contar('placa') !== 1)
    )
      erros.push(`Grupo ${id} precisa de um bloco e uma placa.`)
  }
  return erros
}
