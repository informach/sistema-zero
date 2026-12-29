import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import {
  faiscaAction,
  faiscaStoryTitle,
  type PensaBoardDocument,
  type PensaBoardNode,
  type PensaFaiscaStory,
  readPensaFaiscaStory,
} from '@sistemazero/core/pensa'
import { exploradorStarterBoard } from '../exploradorStarterBoard'
import { type FaiscaFigure, faiscaFigure } from '../faisca/model'
import { QUADROS, type QuadroId, quadroDoGrupo } from './nomes-dos-quadros'

/**
 * A ideia do Explorador lida como história em três quadros (24/12/2026): Começo, Acontece e Final.
 * Módulo puro. O documento é o de sempre: os três são os grupos com que o quadro nasce, e o que
 * está dentro ou logo abaixo de cada um é dele. O quadro que veio da Faísca (os cinco lugares)
 * também é lido. Quadro sem os três grupos não é história: a galeria mostra a miniatura.
 */
export interface CoisaDoQuadro {
  id: string
  lugar: FaiscaFigure | null
  figura: FaiscaFigure | null
  imagem: string | null
  /** O sinal da ação (o quadro que veio da Faísca). */
  icone: string | null
  tracos: PensaBoardNode['strokes'] | null
  texto: string
}
export interface QuadroDaIdeia {
  id: QuadroId
  coisas: readonly CoisaDoQuadro[]
}
export type QuadrosDaIdeia = readonly [QuadroDaIdeia, QuadroDaIdeia, QuadroDaIdeia]

export interface HistoriaDoExplorador {
  id: string
  arte: string
  quem: string
  onde: string
  /** O título da história, com o "O gato na praia" da plataforma. */
  titulo: string
  pergunta: string
}
/** "Mudar uma pronta": o começo já está feito, e a pergunta deixa a criança continuar. */
export const HISTORIAS_DO_EXPLORADOR: readonly HistoriaDoExplorador[] = (
  [
    ['sapo-lagoa', 'p-sapo', 'sapo', 'lagoa', 'Ele quer chegar ao outro lado. E aí?'],
    ['gato-praia', 'p-gato', 'gato', 'praia', 'Ele achou uma coisa na areia. O que é?'],
    ['foguete-noite', 'p-foguete', 'foguete', 'noite', 'A luz apagou. Quem acende?'],
    ['cachorro-floresta', 'p-cao', 'cachorro', 'floresta', 'Ele ouviu um barulho. De quem?'],
  ] as const
).map(([id, arte, quem, onde, pergunta]) => ({
  id,
  arte,
  quem,
  onde,
  pergunta,
  titulo: faiscaStoryTitle({ quem, onde }),
}))

/** O que a plataforma escreveu no quadro ainda não é resposta da criança. */
const PERGUNTAS: ReadonlySet<string> = new Set([
  ...QUADROS.map((quadro) => quadro.pergunta),
  ...HISTORIAS_DO_EXPLORADOR.map((historia) => historia.pergunta),
])

const FIGURA = 'figura:'
const ACAO = 'acao:'
const LUGAR = 'faisca:'
const DA_FAISCA: Readonly<Record<string, QuadroId>> = {
  quem: 'comeco',
  onde: 'comeco',
  primeiro: 'acontece',
  depois: 'acontece',
  final: 'final',
}

function coisaDe(node: PensaBoardNode): CoisaDoQuadro | null {
  const etiqueta = node.labels.find((label) => label.startsWith(FIGURA))
  const figura = etiqueta ? faiscaFigure(etiqueta.slice(FIGURA.length)) : null
  const texto = PERGUNTAS.has(node.text.trim()) ? '' : node.text.trim()
  const tracos = node.kind === 'drawing' && node.strokes.length ? node.strokes : null
  const acao = node.labels.find((label) => label.startsWith(ACAO))
  const feita = acao ? faiscaAction(acao.slice(ACAO.length)) : null
  if (!figura && !node.image && !tracos && !texto && !feita) return null
  return {
    id: node.id,
    lugar: figura?.kind === 'place' ? figura : null,
    figura: figura?.kind === 'char' ? figura : null,
    imagem: node.image,
    icone: feita ? CENA_ICONS[feita.icon] : null,
    tracos,
    texto: texto || (feita?.label ?? ''),
  }
}

/** Onde a coisa está no quadro: o desenho vale pelo meio dos traços, que são a posição dele. */
function posicao(node: PensaBoardNode): { x: number; y: number } {
  const pontos = node.strokes.flat()
  if (!pontos.length) return { x: node.x, y: node.y }
  const meio = (valores: number[]) => (Math.min(...valores) + Math.max(...valores)) / 2
  return { x: node.x + meio(pontos.map((p) => p.x)), y: node.y + meio(pontos.map((p) => p.y)) }
}

export function quadrosDaIdeia(doc: PensaBoardDocument): QuadrosDaIdeia | null {
  const grupos = doc.nodes.filter((node) => node.kind === 'group')
  const doGrupo = new Map<string, QuadroId>()
  for (const grupo of grupos) {
    const lugar = grupo.labels.find((label) => label.startsWith(LUGAR))?.slice(LUGAR.length)
    const quadro = (lugar ? DA_FAISCA[lugar] : undefined) ?? quadroDoGrupo(grupo.text)
    if (quadro) doGrupo.set(grupo.id, quadro)
  }
  const presentes = new Set(doGrupo.values())
  if (!QUADROS.every((quadro) => presentes.has(quadro.id))) return null
  const caixas = grupos.filter((grupo) => doGrupo.has(grupo.id))
  const coisas: Record<QuadroId, CoisaDoQuadro[]> = { comeco: [], acontece: [], final: [] }
  for (const node of doc.nodes) {
    if (node.kind === 'group') continue
    let quadro = node.groupId ? doGrupo.get(node.groupId) : undefined
    if (!node.groupId) {
      const { x, y } = posicao(node)
      const caixa = caixas.find(
        (grupo) => x >= grupo.x - 40 && x < grupo.x + 440 && y >= grupo.y - 40 && y < grupo.y + 310,
      )
      quadro = caixa ? doGrupo.get(caixa.id) : undefined
    }
    const coisa = quadro ? coisaDe(node) : null
    if (quadro && coisa) coisas[quadro].push(coisa)
  }
  return [
    { id: 'comeco', coisas: coisas.comeco },
    { id: 'acontece', coisas: coisas.acontece },
    { id: 'final', coisas: coisas.final },
  ]
}

/** O primeiro quadro vazio (0, 1 ou 2); `null` = os três estão prontos. */
export function quadroQueFalta(quadros: QuadrosDaIdeia): number | null {
  const vazio = quadros.findIndex((quadro) => quadro.coisas.length === 0)
  return vazio < 0 ? null : vazio
}

/** Um nome para a ideia com quem e onde estão no Começo ("O sapo na lagoa"). */
export function nomesDaIdeia(quadros: QuadrosDaIdeia | null): string[] {
  const comeco = quadros?.[0].coisas ?? []
  const quem = comeco.find((coisa) => coisa.figura)?.figura?.id ?? null
  const onde = comeco.find((coisa) => coisa.lugar)?.lugar?.id ?? null
  if (!quem && !onde) return []
  const nomes = [faiscaStoryTitle({ quem, onde })]
  if (quem && onde) nomes.push(faiscaStoryTitle({ quem, onde: null }))
  return nomes
}

/** O quadro de uma ideia nova: os três quadros vazios, já com nome. */
export function ideiaNova(title: string): PensaBoardDocument {
  return { ...exploradorStarterBoard(), title }
}

/** O quadro de uma história pronta: quem e onde já no Começo, e a pergunta em Acontece. */
export function ideiaDaHistoria(historia: HistoriaDoExplorador, title: string): PensaBoardDocument {
  const base = exploradorStarterBoard()
  const comeco = base.nodes.find((node) => node.text === QUADROS[0].pergunta)
  const quem = faiscaFigure(historia.quem)
  const onde = faiscaFigure(historia.onde)
  return {
    ...base,
    title,
    nodes: base.nodes.flatMap((node) => {
      if (node === comeco)
        return [
          { ...node, x: 50, text: quem?.name ?? historia.titulo, labels: [FIGURA + historia.quem] },
          {
            ...node,
            id: crypto.randomUUID(),
            x: 285,
            text: onde?.name ?? '',
            labels: [FIGURA + historia.onde],
          },
        ]
      return node.text === QUADROS[1].pergunta ? [{ ...node, text: historia.pergunta }] : [node]
    }),
  }
}

/**
 * A história que "Fazer no Estúdio" leva: quem brinca e onde, do Começo, e os outros personagens de
 * Acontece e Final. O texto da criança fica no quadro. O quadro da Faísca segue a leitura dele.
 */
export function historiaParaOEstudio(doc: PensaBoardDocument): PensaFaiscaStory | null {
  const daFaisca = readPensaFaiscaStory(doc)
  if (daFaisca) return daFaisca
  const quadros = quadrosDaIdeia(doc)
  if (!quadros) return null
  const [comeco, acontece, final] = quadros
  const quem = comeco.coisas.find((coisa) => coisa.figura)?.figura?.id ?? null
  const onde = comeco.coisas.find((coisa) => coisa.lugar)?.lugar?.id ?? null
  const imagem = quem ? null : (comeco.coisas.find((coisa) => coisa.imagem)?.imagem ?? null)
  const tracos =
    quem || imagem ? null : (comeco.coisas.find((coisa) => coisa.tracos)?.tracos ?? null)
  const passo = (lugar: 'primeiro' | 'depois' | 'final', quadro: QuadroDaIdeia | null) => ({
    lugar,
    acao: null,
    figura: quadro?.coisas.find((coisa) => coisa.figura)?.figura?.id ?? null,
  })
  return {
    titulo: doc.title,
    quem,
    onde,
    ...(imagem ? { imagens: { quem: imagem } } : {}),
    ...(tracos ? { tracosQuem: tracos } : {}),
    ...(!quem && !imagem && !tracos && comeco.coisas.length ? { quemContado: true as const } : {}),
    passos: [passo('primeiro', acontece), passo('depois', null), passo('final', final)],
  }
}
