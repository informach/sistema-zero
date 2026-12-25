// Avaliação dos casos próprios da Matemática do Inventor. As regras estão em `client/inventor.ts`.
import {
  casoDoInventor,
  condicaoDaLista,
  PESSOAS_DA_FILA,
  paresDaLista,
  parseFila,
  parseLista,
  pistaQueFalta,
} from '../client/inventor'
import { activity, choiceAssessment, numberAssessment } from './reasoning/common'
import type { ToolActivity, ToolAssessment, ToolLaunch, ToolModule } from './types'

function atividade(launch: ToolLaunch, title: string): ToolActivity | undefined {
  const caso = casoDoInventor(launch)
  if (!caso) return undefined
  if (caso.kind === 'order')
    return activity({
      title,
      prompt:
        caso.tipo === 'corrida'
          ? 'Cinco pessoas correram. Troque os lugares até a chegada seguir as 4 pistas. Quem chegou em 3º lugar?'
          : 'Cinco pessoas estão numa fila. Troque os lugares até a fila seguir as 4 pistas. Quem está no meio?',
      initialState: { kind: 'order', order: [...caso.inicio] },
      answerLabel: caso.tipo === 'corrida' ? 'Quem chegou em 3º lugar' : 'Quem está no meio',
      choices: [...PESSOAS_DA_FILA],
      rubric: [
        'Seguir as quatro pistas ao mesmo tempo',
        'Usar cada pista para tirar lugares',
        'Mostrar que só uma ordem serve',
      ],
    })
  const [first, second] = caso.tamanhos
  const inicio = { kind: 'tree' as const, first, second, selected: [] }
  const condicao = condicaoDaLista(launch, inicio)
  return activity({
    title,
    prompt:
      launch.mode === 'listar-sem-repetir'
        ? `${condicao} Você compra um de cada. Marque as compras que dá para pagar. Quantas são?`
        : `Cada conjunto tem uma camiseta e um boné. ${condicao} Marque os conjuntos que podem. Quantos são?`,
    initialState: inicio,
    answerLabel: `Quantidade de ${caso.contagem}`,
    rubric: [
      'Listar em ordem, sem repetir',
      'Tirar só os pares que não seguem a condição',
      'Conferir a contagem de outro jeito',
    ],
  })
}

function resumo(launch: ToolLaunch, raw: unknown): string | undefined {
  const caso = casoDoInventor(launch)
  if (!caso) return undefined
  if (caso.kind === 'order')
    return `Pistas: ${caso.pistas.map((pista) => pista.texto).join(' ')} Ordem: ${parseFila(raw).order.join(', ')}.`
  const estado = parseLista(launch, raw)
  return `${condicaoDaLista(launch, estado)} ${paresDaLista(launch, estado).length} pares na tela; ${estado.selected.length} marcados.`
}

function avaliacao(launch: ToolLaunch, raw: unknown, resposta: string): ToolAssessment | undefined {
  const caso = casoDoInventor(launch)
  const summary = resumo(launch, raw)
  if (!caso || summary === undefined) return undefined
  if (caso.kind === 'order') {
    const { order } = parseFila(raw)
    const falta = pistaQueFalta(caso, order)
    if (falta)
      return { correct: false, message: `A ordem ainda não segue esta pista: “${falta}”`, summary }
    return choiceAssessment(
      resposta,
      order[2] ?? '',
      summary,
      `A ordem ${order.join(', ')} segue as quatro pistas.`,
    )
  }
  const estado = parseLista(launch, raw)
  const podem = paresDaLista(launch, estado).filter((par) => par.allowed)
  const marcou =
    estado.selected.length === podem.length &&
    podem.every((par) => estado.selected.includes(par.id))
  if (!marcou)
    return {
      correct: false,
      message: 'A lista ainda tem um par que não pode ou deixa de fora um que pode.',
      summary,
    }
  return numberAssessment(
    resposta,
    podem.length,
    summary,
    `São ${podem.length} pares que seguem a condição.`,
  )
}

/** Acrescenta os casos próprios à ferramenta da fonte, sem mudar os outros anos. */
export function comCasosDoInventor(ferramenta: ToolModule): ToolModule {
  return {
    ...ferramenta,
    activity: (launch) => {
      const daFonte = ferramenta.activity(launch)
      return atividade(launch, daFonte.title) ?? daFonte
    },
    parse: (launch, raw) => {
      const caso = casoDoInventor(launch)
      if (!caso) return ferramenta.parse(launch, raw)
      return caso.kind === 'order' ? parseFila(raw) : parseLista(launch, raw)
    },
    summarize: (launch, raw) => resumo(launch, raw) ?? ferramenta.summarize(launch, raw),
    assess: (launch, raw, resposta) =>
      avaliacao(launch, raw, resposta) ?? ferramenta.assess(launch, raw, resposta),
  }
}
