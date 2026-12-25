// Casos próprios da Matemática do Inventor (11 e 12 anos), feitos no Sistema Zero. Não vêm da fonte
// informach-apps: por isso ficam fora dos arquivos do port, que continuam iguais ao original.
// Entram só no ano 8 em diante destes quatro modos; os anos menores seguem com o caso da fonte.
// Regras, controles e leitura de estado; sem avaliação.
import { z } from 'zod'
import type { ToolLaunch, ToolModule, ToolState } from './types'

const ANO_DOS_CASOS_PROPRIOS = 8

// ── Cinco pessoas em ordem ──
export const PESSOAS_DA_FILA = ['Ana', 'Beto', 'Caio', 'Duda', 'Eva'] as const
type Pessoa = (typeof PESSOAS_DA_FILA)[number]
type Pista = { texto: string; vale: (lugar: Record<Pessoa, number>) => boolean }
type Fila = { tipo: 'corrida' | 'fila'; inicio: readonly Pessoa[]; pistas: readonly Pista[] }

const filas: Record<string, readonly [Fila, Fila]> = {
  'pistas-com-desenho': [
    {
      tipo: 'corrida',
      inicio: ['Ana', 'Beto', 'Caio', 'Duda', 'Eva'],
      pistas: [
        { texto: 'Beto chegou logo depois de Ana.', vale: (l) => l.Beto === l.Ana + 1 },
        { texto: 'Caio chegou em 2º lugar.', vale: (l) => l.Caio === 2 },
        { texto: 'Duda chegou antes de Caio.', vale: (l) => l.Duda < l.Caio },
        { texto: 'Eva não chegou em último.', vale: (l) => l.Eva !== 5 },
      ],
    },
    {
      tipo: 'corrida',
      inicio: ['Caio', 'Ana', 'Eva', 'Beto', 'Duda'],
      pistas: [
        { texto: 'Eva chegou logo antes de Caio.', vale: (l) => l.Eva === l.Caio - 1 },
        {
          texto: 'Entre Duda e Caio chegaram duas pessoas.',
          vale: (l) => Math.abs(l.Duda - l.Caio) === 3,
        },
        { texto: 'Duda chegou antes de Eva.', vale: (l) => l.Duda < l.Eva },
        { texto: 'Beto chegou antes de Duda.', vale: (l) => l.Beto < l.Duda },
      ],
    },
  ],
  'pistas-e-eliminacao': [
    {
      tipo: 'fila',
      inicio: ['Beto', 'Duda', 'Ana', 'Caio', 'Eva'],
      pistas: [
        { texto: 'Ana está em uma das pontas.', vale: (l) => l.Ana === 1 || l.Ana === 5 },
        { texto: 'Duda está logo atrás de Eva.', vale: (l) => l.Duda === l.Eva + 1 },
        {
          texto: 'Beto e Caio não estão lado a lado.',
          vale: (l) => Math.abs(l.Beto - l.Caio) > 1,
        },
        {
          texto: 'Caio está na frente de Ana e também de Beto.',
          vale: (l) => l.Caio < l.Ana && l.Caio < l.Beto,
        },
      ],
    },
    {
      tipo: 'fila',
      inicio: ['Beto', 'Caio', 'Eva', 'Ana', 'Duda'],
      pistas: [
        { texto: 'Caio está em uma das pontas.', vale: (l) => l.Caio === 1 || l.Caio === 5 },
        { texto: 'Caio está logo atrás de Eva.', vale: (l) => l.Caio === l.Eva + 1 },
        { texto: 'Beto não está em nenhuma ponta.', vale: (l) => l.Beto > 1 && l.Beto < 5 },
        {
          texto: 'Ana e Beto não estão lado a lado.',
          vale: (l) => Math.abs(l.Ana - l.Beto) > 1,
        },
      ],
    },
  ],
}

const filaSchema = z
  .object({ kind: z.literal('order'), order: z.array(z.enum(PESSOAS_DA_FILA)).length(5) })
  .strict()
export type EstadoDaFila = z.infer<typeof filaSchema>

/** A primeira pista que a ordem ainda não segue; `undefined` quando todas valem. */
export function pistaQueFalta(fila: Fila, ordem: readonly Pessoa[]): string | undefined {
  const lugar = Object.fromEntries(
    PESSOAS_DA_FILA.map((pessoa) => [pessoa, ordem.indexOf(pessoa) + 1]),
  ) as Record<Pessoa, number>
  return fila.pistas.find((pista) => !pista.vale(lugar))?.texto
}

// ── Uma escolha de cada lista, com uma condição ──
const camisetas = ['azul', 'verde', 'rosa', 'amarela', 'branca']
const bones = ['liso', 'listrado', 'preto', 'branco', 'xadrez']
type Lista = { contagem: string; primeira: string; segunda: string; tamanhos: [number, number] }
const listas: Record<string, readonly [Lista, Lista]> = {
  'combinacoes-visuais': [
    { contagem: 'conjuntos', primeira: 'Camisetas', segunda: 'Bonés', tamanhos: [2, 3] },
    { contagem: 'conjuntos', primeira: 'Camisetas', segunda: 'Bonés', tamanhos: [3, 4] },
  ],
  'listar-sem-repetir': [
    { contagem: 'compras', primeira: 'Chaveiros', segunda: 'Adesivos', tamanhos: [3, 4] },
    { contagem: 'compras', primeira: 'Chaveiros', segunda: 'Adesivos', tamanhos: [4, 5] },
  ],
}
const listaSchema = z
  .object({
    kind: z.literal('tree'),
    first: z.number().int().min(2).max(5),
    second: z.number().int().min(2).max(5),
    selected: z.array(z.string().max(12)).max(30),
  })
  .strict()
export type EstadoDaLista = z.infer<typeof listaSchema>

/** A condição escrita com os tamanhos da montagem. */
export function condicaoDaLista(launch: ToolLaunch, estado: EstadoDaLista): string {
  if (launch.mode === 'listar-sem-repetir')
    return `Há chaveiros de 1 a ${estado.first} moedas e adesivos de 1 a ${estado.second} moedas. Você tem ${estado.second + 1} moedas.`
  return launch.variant === 1
    ? 'O boné listrado não combina com a camiseta azul. O boné preto não combina com a rosa.'
    : 'O boné listrado não combina com a camiseta azul.'
}

/** Todos os pares, na ordem da lista. `allowed` diz se o par segue a condição. */
export function paresDaLista(launch: ToolLaunch, estado: EstadoDaLista) {
  const compra = launch.mode === 'listar-sem-repetir'
  return Array.from({ length: estado.first }, (_, i) =>
    Array.from({ length: estado.second }, (_, j) => {
      const a = i + 1
      const b = j + 1
      const id = `${a},${b}`
      return {
        id,
        label: compra
          ? `Chaveiro de ${a} + adesivo de ${b}`
          : `Camiseta ${camisetas[i]} + boné ${bones[j]}`,
        allowed: compra
          ? a + b <= estado.second + 1
          : id !== '1,2' && (launch.variant === 0 || id !== '3,3'),
      }
    }),
  ).flat()
}

// ── Entrada ──
export type CasoDoInventor = ({ kind: 'order' } & Fila) | ({ kind: 'tree' } & Lista)

export function casoDoInventor(launch: ToolLaunch): CasoDoInventor | undefined {
  if (launch.grade < ANO_DOS_CASOS_PROPRIOS) return undefined
  const fila = launch.family === 'L15' ? filas[launch.mode]?.[launch.variant] : undefined
  if (fila) return { kind: 'order', ...fila }
  const lista = launch.family === 'L12' ? listas[launch.mode]?.[launch.variant] : undefined
  return lista && { kind: 'tree', ...lista }
}

export function parseFila(raw: unknown): EstadoDaFila {
  const estado = filaSchema.parse(raw)
  if (new Set(estado.order).size !== PESSOAS_DA_FILA.length)
    throw new Error('A mesma pessoa não ocupa dois lugares.')
  return estado
}

export function parseLista(launch: ToolLaunch, raw: unknown): EstadoDaLista {
  const estado = listaSchema.parse(raw)
  const pares = paresDaLista(launch, estado)
  if (
    new Set(estado.selected).size !== estado.selected.length ||
    estado.selected.some((id) => !pares.some((par) => par.id === id))
  )
    throw new Error('A lista contém um par inexistente ou repetido.')
  return estado
}

/** Acrescenta a leitura dos casos próprios à ferramenta da fonte, sem mudar os outros anos. */
export function comCasosDoInventor(ferramenta: ToolModule): ToolModule {
  return {
    ...ferramenta,
    parse: (launch, raw): ToolState => {
      const caso = casoDoInventor(launch)
      if (!caso) return ferramenta.parse(launch, raw)
      return caso.kind === 'order' ? parseFila(raw) : parseLista(launch, raw)
    },
  }
}
