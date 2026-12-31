import type { Arquivo, Dados, Disco } from '../pessoal/modelo'

export type Formato = {
  bold?: boolean
  italic?: boolean
  color?: string
  background?: string
  textAlign?: 'left' | 'right' | 'center'
  number?: 'currency' | 'plain' | 'percent'
}
export type Folha = { name: string; rows: string[][]; format: Record<string, Formato> }
export type Quadro = {
  title: string
  body: string
  layout: number
  image: string
  notes: string
  theme: number
  center?: boolean
  size?: number
}
export type Pasta = {
  id: string
  name: string
  parent: string
  time: number
  star?: boolean
  trash?: boolean
}
export type Material = string | Folha[] | Quadro[] | null
export type Item = Pasta & {
  type: number
  data: Material
  note?: string
  plain?: string
  versions: { data: Material; time: number; original?: Dados }[]
}
export const tipos = [
  'Texto',
  'Planilha',
  'Slides',
  'Arquivos',
  'Calculadora',
  'Desenho',
  'Geometria',
  'Fluxograma',
] as const
export const aplicativos = tipos.slice(0, 5)
export function paragrafo(texto: string) {
  return texto
    .split('\n')
    .map(
      (l) => `<p>${l.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>`,
    )
    .join('')
}
/** O editor anterior reservava a linha zero aos cabeçalhos. A grade do
 * Realizador numera todas as linhas, inclusive a primeira. */
function linhasLegadas(grade: string[][] = []) {
  return grade.map((linha, i) =>
    linha.map((v) =>
      i && v.trim().startsWith('=')
        ? v.replace(/\b([a-z])(\d+)\b/gi, (_, coluna, n) => coluna + String(Number(n) + 1))
        : v,
    ),
  )
}
export function material(d: Dados, tipo: number): Material {
  if (tipo === 0)
    return (
      d.html ??
      [d.cabecalho, d.titulo, d.texto, d.legenda, d.tabela, d.fonte]
        .filter(Boolean)
        .map((t) => paragrafo(t!))
        .join('')
    )
  if (tipo === 1)
    return d.folhas?.length
      ? d.folhas
      : [
          { name: 'Página 1', rows: linhasLegadas(d.grade), format: {} },
          ...(d.cenario ? [{ name: 'Cenário', rows: linhasLegadas(d.cenario), format: {} }] : []),
        ]
  if (tipo === 2)
    return d.quadros?.length
      ? d.quadros
      : (d.paginas?.length ? d.paginas : [{ titulo: '', texto: '', notas: '' }]).map((p) => ({
          title: p.titulo,
          body: p.texto,
          notes: p.notas,
          image: '',
          layout: 0,
          theme: 0,
        }))
  return null
}
export function item(f: Arquivo): Item {
  const type = tipos.indexOf(f.tipo)
  return {
    type,
    id: f.id,
    parent: f.pasta,
    name: f.nome,
    time: f.data,
    trash: f.lixo ?? false,
    star: f.favorito ?? false,
    note: f.dados.comentario,
    plain: f.dados.texto,
    data: material(f.dados, type),
    versions: f.versoes.map((v) => ({
      time: v.data,
      data: material(v.dados, type),
      original: v.dados,
    })),
  }
}
export function listar(d: Disco): Item[] {
  const pastas = new Map<string, Pasta>(
    d.pastas.map((id) => [id, { id, name: id, time: 0, parent: '' }]),
  )
  for (const p of d.diretorios ?? []) pastas.set(p.id, p)
  return [
    ...d.arquivos.map(item),
    ...Array.from(pastas.values(), (p) => ({ ...p, type: 3, data: null, versions: [] })),
  ]
}
function dados(f: Item, antes: Dados): Dados {
  if (f.type === 0)
    return { ...antes, html: String(f.data), texto: f.plain ?? '', comentario: f.note }
  if (f.type === 1) {
    const folhas = f.data as Folha[]
    const grade = folhas[0]?.rows
    return { ...antes, folhas, grade: grade?.length ? grade : undefined }
  }
  if (f.type === 2) {
    const quadros = f.data as Quadro[]
    return {
      ...antes,
      quadros,
      paginas: quadros.map((s, i) => ({
        ...antes.paginas?.[i],
        titulo: s.title,
        texto: s.body,
        notas: s.notes,
      })),
    }
  }
  return antes
}
export function gravarItem(d: Disco, f: Item): Disco {
  if (f.type === 3) {
    const { id, name, parent, time, star, trash } = f
    return {
      ...d,
      diretorios: [
        { id, name, parent, time, star, trash },
        ...(d.diretorios ?? []).filter((x) => x.id !== id),
      ],
    }
  }
  const antes = d.arquivos.find((a) => a.id === f.id)
  const tipo = antes?.tipo ?? tipos[f.type]
  if (!tipo || tipo === 'Arquivos' || tipo === 'Calculadora') return d
  const arq: Arquivo = {
    tipo,
    id: f.id,
    nome: f.name,
    pasta: f.parent,
    lixo: f.trash,
    favorito: f.star,
    data: f.time,
    dados: dados(f, antes?.dados ?? {}),
    versoes: f.versions.map((v) => ({
      data: v.time,
      dados: v.original ?? dados({ ...f, data: v.data }, antes?.dados ?? {}),
    })),
  }
  return { ...d, arquivos: [arq, ...d.arquivos.filter((a) => a.id !== f.id)] }
}
