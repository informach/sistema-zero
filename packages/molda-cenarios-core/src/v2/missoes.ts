import { z } from 'zod'
import { atividadeDe } from './atividades'
import type { MarcadorDeCenario } from './documento'

const chave = 'molda.missao.v1'
const id = z.string().min(1).max(240)
const alvos = z
  .array(id)
  .min(1)
  .max(16)
  .refine((a) => new Set(a).size === a.length)
const etapa = z.strictObject({
  texto: z.string().trim().min(1).max(140),
  alvos,
  todos: z.boolean(),
})
const contexto = z.string().trim().min(1).max(48)
export const MissaoSchema = z
  .strictObject({
    nome: z.string().trim().min(1).max(80),
    premio: z.string().trim().max(80),
    etapas: z.array(etapa).min(1).max(32),
    obrigatoria: z.boolean(),
    variantes: z
      .array(
        z.strictObject({
          modo: contexto,
          etapas: z
            .array(etapa.partial().extend({ omitir: z.boolean().optional() }).nullable())
            .max(32),
        }),
      )
      .max(24),
  })
  .superRefine((m, c) => {
    const modos = new Set<string>()
    for (const v of m.variantes) {
      if (modos.has(v.modo) || v.etapas.length > m.etapas.length)
        c.addIssue({ code: 'custom', message: 'Confira modos repetidos ou passos sem base.' })
      if (m.etapas.every((_, i) => v.etapas[i]?.omitir))
        c.addIssue({ code: 'custom', message: 'Mantenha uma etapa por versão.' })
      modos.add(v.modo)
    }
    if (m.obrigatoria && !modos.size)
      c.addIssue({ code: 'custom', message: 'Cadastre uma versão antes de exigir o modo.' })
  })
export type Missao = z.infer<typeof MissaoSchema>
type Marca = Pick<MarcadorDeCenario, 'id' | 'nome' | 'propriedades'>
const parte = (k: string) => k === chave || k.startsWith(`${chave}.`)
export function missaoDe(m: Marca): Missao | null {
  const props = m.propriedades
  if (!props) return null
  const n = Object.keys(props).filter(parte).length
  if (!n) return null
  if (n > 16) throw Error('Missão grande demais.')
  let json = ''
  for (let i = 0; i < n; i++) {
    const v = props[i ? `${chave}.${i}` : chave]
    if (typeof v !== 'string' || !v) throw Error('Missão incompleta.')
    json += v
  }
  return MissaoSchema.parse(JSON.parse(json))
}
export function definirMissao(m: MarcadorDeCenario, dados: Missao | null): MarcadorDeCenario {
  const { propriedades, ...resto } = m
  const props = Object.fromEntries(Object.entries(propriedades ?? {}).filter(([k]) => !parte(k)))
  if (dados) {
    const json = JSON.stringify(MissaoSchema.parse(dados))
    const partes = json.match(/[\s\S]{1,1000}/gu)!
    if (partes.length > 16) throw Error('Reduza o número de etapas ou versões.')
    partes.forEach((v, i) => {
      props[i ? `${chave}.${i}` : chave] = v
    })
  }
  if (Object.keys(props).length > 64) throw Error('Sem espaço nas propriedades do marcador.')
  return Object.keys(props).length ? { ...resto, propriedades: props } : resto
}
export function resolverMissao(m: Missao, modo = '') {
  const v = m.variantes.find((x) => x.modo === modo)
  if (!v && m.obrigatoria) throw Error(`Escolha uma versão válida para ${m.nome}.`)
  return {
    modo: v?.modo ?? '',
    etapas: m.etapas.flatMap((e, i) => (v?.etapas[i]?.omitir ? [] : [{ ...e, ...v?.etapas[i] }])),
  }
}
export function vinculos(m: Missao, alvo: string) {
  return ['', ...m.variantes.map((v) => v.modo)].flatMap((modo) =>
    resolverMissao({ ...m, obrigatoria: false }, modo).etapas.flatMap((e, i) =>
      e.alvos.includes(alvo) ? [{ modo, passo: i + 1 }] : [],
    ),
  )
}
export function catalogoMissoes(marcas: readonly Marca[]) {
  const lista = marcas.flatMap((p) => {
    const m = missaoDe(p)
    return m ? [{ ...m, id: p.id }] : []
  })
  if (!lista.length) return []
  if (lista.length > 64) throw Error('O cenário aceita até 64 missões.')
  const exigidas = lista.filter((m) => m.obrigatoria)
  if (
    exigidas.length &&
    !exigidas[0]!.variantes.some((v) =>
      exigidas.every((m) => m.variantes.some((a) => a.modo === v.modo)),
    )
  )
    throw Error('As missões obrigatórias precisam de pelo menos uma versão em comum.')
  const tipos = new Map(marcas.map((p) => [p.id, atividadeDe(p)]))
  const fim = new Map<string, number>()
  for (const a of tipos.values())
    if (a?.tipo === 'sequencia') fim.set(a.grupo, Math.max(fim.get(a.grupo) ?? 0, a.ordem))
  for (const m of lista)
    for (const modo of ['', ...m.variantes.map((v) => v.modo)]) {
      const vistos = new Set<string>()
      for (const e of resolverMissao({ ...m, obrigatoria: false }, modo).etapas)
        for (const alvo of e.alvos) {
          const a = tipos.get(alvo)
          if (
            !a ||
            ['area', 'bloco', 'portao'].includes(a.tipo) ||
            (a.tipo === 'sequencia' && a.ordem !== fim.get(a.grupo)) ||
            vistos.has(alvo)
          )
            throw Error(
              m.nome +
                ' · ' +
                (modo || 'Padrão') +
                ' · alvo ausente, repetido ou incompatível em “' +
                e.texto +
                '”.',
            )
          vistos.add(alvo)
        }
    }
  return lista
}
export type EventoMissao = 'usar' | 'chegar' | 'atravessar' | 'sequencia' | 'placa'
const eventos: Record<string, EventoMissao> = {
  usar: 'usar',
  chegar: 'chegar',
  sequencia: 'sequencia',
  placa: 'placa',
  portal: 'atravessar',
}
export interface OpcoesMissao {
  modo?: string
  progresso?: string
}
/** Uma instância por jogador e cenário. O jogo confirma as ações físicas.
 * Somente o retorno de registrar gera novas conquistas. Retomar nunca as emite. */
export function criarMissoes(cenario: string, marcas: readonly Marca[], op: OpcoesMissao = {}) {
  const lista = catalogoMissoes(marcas)
  const tipos = new Map(marcas.map((p) => [p.id, atividadeDe(p)?.tipo]))
  const modo = op.modo ? contexto.parse(op.modo) : ''
  const tarefas = lista.map((m) => ({
    ...m,
    ...resolverMissao(m, modo),
    passo: 0,
    feitos: new Set<string>(),
  }))
  const donos = new Set<string>()
  for (const t of tarefas)
    for (const e of t.etapas)
      for (const k of e.alvos) {
        if (tipos.get(k) === 'portal') continue
        if (donos.has(k))
          throw Error(
            `Objetivo de uso único compartilhado entre missões. Escolha outro marcador em ${t.nome}.`,
          )
        donos.add(k)
      }
  const conquistadas = new Set<string>()
  const vinculados = new Set<string>()
  const ativos = new Set<string>()
  const pendentes = new Set<string>()
  const reiniciadas: string[] = []
  for (const m of lista) {
    for (const e of m.etapas) for (const k of e.alvos) vinculados.add(k)
    for (const v of m.variantes)
      for (const e of v.etapas) for (const k of e?.alvos ?? []) vinculados.add(k)
  }
  for (const t of tarefas) for (const e of t.etapas) for (const k of e.alvos) ativos.add(k)
  function atualizar() {
    pendentes.clear()
    for (const t of tarefas)
      for (const k of t.etapas[t.passo]?.alvos ?? []) if (!t.feitos.has(k)) pendentes.add(k)
  }
  // A troca de uma instrução não invalida o percurso. Mudanças nos requisitos
  // reiniciam somente a tentativa correspondente, preservando conquistas.
  const tentativas = tarefas.map((t) => ({
    id: t.id,
    versao: JSON.stringify(t.etapas.map((e) => [e.todos, e.alvos.map((a) => [a, tipos.get(a)])])),
    historico: [] as string[],
  }))
  function aplicar(i: number, alvo: string) {
    const t = tarefas[i]!,
      e = t.etapas[t.passo]
    if (!e?.alvos.includes(alvo) || t.feitos.has(alvo)) return false
    t.feitos.add(alvo)
    tentativas[i]!.historico.push(alvo)
    if (!e.todos || t.feitos.size === e.alvos.length) {
      t.feitos.clear()
      t.passo++
    }
    return true
  }
  function registrar(alvo: string, evento: EventoMissao) {
    const premios: { id: string; premio: string }[] = []
    const tipo = tipos.get(alvo)
    if (!tipo || !evento || eventos[tipo] !== evento) return premios
    if (!pendentes.has(alvo)) return premios
    for (const [i, t] of tarefas.entries()) {
      if (aplicar(i, alvo) && t.passo === t.etapas.length && !conquistadas.has(t.id)) {
        conquistadas.add(t.id)
        premios.push({ id: t.id, premio: t.premio })
      }
    }
    atualizar()
    return premios
  }
  if (op.progresso !== undefined) {
    const salvo = z
      .strictObject({
        v: z.literal(1),
        cenario: id,
        modo: z.string().max(48),
        tentativas: z
          .array(z.strictObject({ id, versao: z.string(), historico: z.array(id).max(32 * 16) }))
          .max(64),
        conquistas: z.array(id).max(64),
      })
      .parse(JSON.parse(op.progresso))
    if (salvo.cenario !== cenario) throw Error('Progresso de outro cenário.')
    for (const k of salvo.conquistas) if (lista.some((m) => m.id === k)) conquistadas.add(k)
    const porId = new Map(salvo.tentativas.map((t) => [t.id, t]))
    if (porId.size !== salvo.tentativas.length) throw Error('Tentativas duplicadas.')
    for (const [i, t] of tentativas.entries()) {
      const anterior = porId.get(t.id)
      if (!anterior) continue
      if (anterior.versao !== t.versao) {
        reiniciadas.push(tarefas[i]!.nome)
        continue
      }
      for (const k of anterior.historico) if (!aplicar(i, k)) throw Error('Progresso incompatível.')
      if (tarefas[i]!.passo === tarefas[i]!.etapas.length) conquistadas.add(t.id)
    }
  }
  atualizar()
  return {
    reiniciadas,
    registrar,
    estado: () =>
      tarefas.map((t) => ({
        id: t.id,
        nome: t.nome,
        modo: t.modo,
        passo: t.passo,
        total: t.etapas.length,
        texto: t.etapas[t.passo]?.texto ?? 'Concluída',
        pendentes: t.etapas[t.passo]?.alvos.filter((k) => !t.feitos.has(k)) ?? [],
        todos: t.etapas[t.passo]?.todos ?? false,
        conquistada: conquistadas.has(t.id),
        premio: t.premio,
      })),
    salvar: () =>
      JSON.stringify({ v: 1, cenario, modo, tentativas, conquistas: [...conquistadas] }),
    reiniciar: () => {
      for (const t of tentativas) t.historico.length = 0
      for (const t of tarefas) {
        t.passo = 0
        t.feitos.clear()
      }
      atualizar()
    },
    realizados: () => [...new Set(tentativas.flatMap((t) => t.historico))],
    visivel: (alvo: string) => !vinculados.has(alvo) || ativos.has(alvo),
    aceita: (alvo: string) => !vinculados.has(alvo) || pendentes.has(alvo),
  }
}
