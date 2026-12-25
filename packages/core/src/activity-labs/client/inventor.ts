// Casos próprios da Matemática do Inventor (11 e 12 anos), feitos no Sistema Zero. Não vêm da fonte
// informach-apps: por isso ficam fora dos arquivos do port, que continuam iguais ao original.
// Entram só no ano 8 em diante destes quatro modos; os anos menores seguem com o caso da fonte.
// Regras, controles e leitura de estado; sem avaliação.
import { z } from 'zod'
import type { ToolLaunch, ToolModule, ToolState } from './types'

const ANO_DOS_CASOS_PROPRIOS = 8

// ── Cinco amigos em ordem ──
export const PESSOAS_DA_FILA = ['Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy'] as const
type Pessoa = (typeof PESSOAS_DA_FILA)[number]
type Pista = { texto: string; vale: (lugar: Record<Pessoa, number>) => boolean }
type Fila = { tipo: 'corrida' | 'fila'; inicio: readonly Pessoa[]; pistas: readonly Pista[] }

const filas: Record<string, readonly [Fila, Fila]> = {
  'pistas-com-desenho': [
    {
      tipo: 'corrida',
      inicio: ['Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy'],
      pistas: [
        { texto: 'Dedé chegou logo depois de Debinha.', vale: (l) => l.Dedé === l.Debinha + 1 },
        { texto: 'Helena chegou em 2º lugar.', vale: (l) => l.Helena === 2 },
        { texto: 'Júlio chegou antes de Helena.', vale: (l) => l.Júlio < l.Helena },
        { texto: 'Zappy não chegou em último.', vale: (l) => l.Zappy !== 5 },
      ],
    },
    {
      tipo: 'corrida',
      inicio: ['Helena', 'Debinha', 'Zappy', 'Dedé', 'Júlio'],
      pistas: [
        { texto: 'Zappy chegou logo antes de Helena.', vale: (l) => l.Zappy === l.Helena - 1 },
        {
          texto: 'Entre Júlio e Helena chegaram dois amigos.',
          vale: (l) => Math.abs(l.Júlio - l.Helena) === 3,
        },
        { texto: 'Júlio chegou antes de Zappy.', vale: (l) => l.Júlio < l.Zappy },
        { texto: 'Dedé chegou antes de Júlio.', vale: (l) => l.Dedé < l.Júlio },
      ],
    },
  ],
  'pistas-e-eliminacao': [
    {
      tipo: 'fila',
      inicio: ['Dedé', 'Júlio', 'Debinha', 'Helena', 'Zappy'],
      pistas: [
        {
          texto: 'Debinha está em uma das pontas.',
          vale: (l) => l.Debinha === 1 || l.Debinha === 5,
        },
        { texto: 'Júlio está logo atrás de Zappy.', vale: (l) => l.Júlio === l.Zappy + 1 },
        {
          texto: 'Dedé e Helena não estão lado a lado.',
          vale: (l) => Math.abs(l.Dedé - l.Helena) > 1,
        },
        {
          texto: 'Helena está na frente de Debinha e também de Dedé.',
          vale: (l) => l.Helena < l.Debinha && l.Helena < l.Dedé,
        },
      ],
    },
    {
      tipo: 'fila',
      inicio: ['Dedé', 'Helena', 'Zappy', 'Debinha', 'Júlio'],
      pistas: [
        { texto: 'Helena está em uma das pontas.', vale: (l) => l.Helena === 1 || l.Helena === 5 },
        { texto: 'Helena está logo atrás de Zappy.', vale: (l) => l.Helena === l.Zappy + 1 },
        { texto: 'Dedé não está em nenhuma ponta.', vale: (l) => l.Dedé > 1 && l.Dedé < 5 },
        {
          texto: 'Debinha e Dedé não estão lado a lado.',
          vale: (l) => Math.abs(l.Debinha - l.Dedé) > 1,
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
    throw new Error('O mesmo nome não ocupa dois lugares.')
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
