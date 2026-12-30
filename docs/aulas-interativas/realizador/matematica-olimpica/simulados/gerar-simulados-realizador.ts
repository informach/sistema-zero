/**
 * Gera as provas do Realizador (o simulado do canvas do Realizador,
 * https://claude.ai/artifact/99DoE3pmHYyp5LNHKcXHPh): `importacao/<prova>.json`, `<prova>.privado.json`
 * (o gabarito editorial), `composicao.json`, `percursos.json` e as falas do Zappy em
 * `../vozes/simulados-realizador.elevenlabs.txt`. As questões ficam em `provas/*.ts`:
 * - a prova de base (15) e a intermediária (20), próprias do Realizador, com "Ler em partes"
 *   (`config.readingParts`) e "Onde isso aparece" (`solution.whereItAppears`) em todas;
 * - a questão aberta da intermediária (itens a, b e c), atividade à parte;
 * - a olímpica: as provas v2 do Visionário (OBMEP 3 · 1ª e 2ª fase, Canguru S) na casca do
 *   Realizador, como a versão 2 das cópias adaptadas de antes (a mesma chave: o histórico fica).
 *
 * Família `simulado-realizador:<prova>` (na olímpica, `simulado-realizador:olimpica:<prova>`, para a
 * régua do Canguru e da 2ª fase do core reconhecer a prova), seguida do jogo que treina a conta
 * (`:treino-<nível>-<jogo>`, o botão “Treinar” da correção), e `skillKey = realizador-aula-NN`. Os
 * números do que a pessoa lê vão no formato brasileiro (ponto de milhar): nas provas próprias,
 * conferido; na olímpica, convertido na saída.
 *
 * `--check` só confere se tudo está em dia e se cada questão segue o padrão.
 * Rodar da raiz: `bun docs/aulas-interativas/realizador/matematica-olimpica/simulados/gerar-simulados-realizador.ts`.
 */

import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { deriveCompletionPolicy } from '../../../../../packages/core/src/activity-attempts'
import { trechoDoTreino } from '../../../../../packages/core/src/activity-games/jogos-de-matematica'
import {
  ActivityInteractionFigureSchema,
  ActivityInvestigateSchema,
} from '../../../../../packages/core/src/activity-interactions'
import { justificationPartsAnswer } from '../../../../../packages/core/src/activity-interactions/explained-answer'
import {
  REALIZADOR_OBJECTIVE_LABELS,
  REALIZADOR_PLACEMENT_BY_OBJECTIVE,
  REALIZADOR_PLACEMENT_COMMON,
  REALIZADOR_TRACK_TEXTS,
} from '../../../../../packages/core/src/activity-learning/realizador-placement'
import { ActivityPublicationContentSchema } from '../../../../../packages/core/src/activity-library/content'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../../../../../packages/core/src/activity-library/learner'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { materializeActivityManifestContent } from '../../../../../packages/core/src/activity-manifests/conversion'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests/schemas'
import { ABERTA } from './provas/aberta'
import { BASE } from './provas/base'
import { CONSULTA_DO_REALIZADOR, DICAS_DA_SEGUNDA_VOLTA } from './provas/consulta'
import { INTERMEDIARIA } from './provas/intermediaria'
import { OLIMPICA_CANGURU_S } from './provas/olimpica-canguru-s'
import { OLIMPICA_OBMEP_3_FASE_1 } from './provas/olimpica-obmep-3-fase-1'
import { OLIMPICA_OBMEP_3_FASE_2 } from './provas/olimpica-obmep-3-fase-2'
import {
  type ESe,
  type FiguraDaQuestao,
  type ItemDeNumero,
  type ItemExplicado,
  NOTAS_DO_ITEM_C,
  type OutroCaminho,
  PONTOS_DOS_ITENS,
  type ProvaDoRealizador,
  type QuestaoDaProva,
  type QuestaoDeEscolha,
  type QuestaoDeNumero,
  type QuestaoEmItens,
  TIPO_NO_CORE,
} from './provas/tipos'

const check = process.argv.includes('--check')

/** As provas, na ordem do percurso. `olimpica` = as do Visionário na casca do Realizador. */
const PROVAS: readonly { prova: ProvaDoRealizador; olimpica: boolean; percurso: string }[] = [
  { prova: BASE, olimpica: false, percurso: 'base' },
  { prova: INTERMEDIARIA, olimpica: false, percurso: 'intermediaria' },
  { prova: ABERTA, olimpica: false, percurso: 'intermediaria' },
  { prova: OLIMPICA_OBMEP_3_FASE_1, olimpica: true, percurso: 'olimpica' },
  { prova: OLIMPICA_OBMEP_3_FASE_2, olimpica: true, percurso: 'olimpica' },
  { prova: OLIMPICA_CANGURU_S, olimpica: true, percurso: 'olimpica' },
]

const ehNumero = (q: QuestaoDaProva): q is QuestaoDeNumero => q.tipo === 'numero'
const ehItens = (q: QuestaoDaProva): q is QuestaoEmItens => q.tipo === 'itens'
const ehEscolha = (q: QuestaoDaProva): q is QuestaoDeEscolha => !ehNumero(q) && !ehItens(q)
const LETRAS = ['a', 'b', 'c', 'd', 'e'] as const
const ITENS = ['a', 'b', 'c'] as const
const BRANCO = 'Deixar esta questão em branco'
const NAMESPACE = 'sistemazero.matematica.olimpica'

const aqui = (caminho: string) => fileURLToPath(new URL(caminho, import.meta.url))
const biome = aqui('../../../../../node_modules/@biomejs/biome/bin/biome')
function formatar(path: string, value: unknown) {
  const formatted = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (formatted.exitCode !== 0)
    throw new Error(`Não foi possível formatar: ${new TextDecoder().decode(formatted.stderr)}`)
  return new TextDecoder().decode(formatted.stdout)
}

const nn = (n: number) => String(n).padStart(2, '0')
const palavras = (s: string) => s.split(/\s+/).filter(Boolean).length

// ── O ponto de milhar ───────────────────────────────────────────────────────────────────────

/** Números de 4 algarismos ou mais sem ponto, ou com espaço nos milhares ("180 000"). */
const MILHAR_TORTO = /(?<![\d,.^/])(?:\d{1,3}(?: \d{3})+|\d{4,})(?![\d,])/u
/** "180 000" → "180.000"; "1000" → "1.000" (fora de decimal, potência e fração). */
export function milhar(texto: string): string {
  return texto
    .replace(/(?<![\d,.^/])\d{1,3}(?: \d{3})+(?![\d,])/gu, (m) => m.replaceAll(' ', '.'))
    .replace(/(?<![\d,.^/])\d{4,}(?![\d,])/gu, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, '.'))
}
/** Todos os textos da questão que a pessoa lê, convertidos (só a olímpica, vinda do Visionário). */
function comMilhar(q: QuestaoDaProva): QuestaoDaProva {
  const m = milhar
  const caminho = (o?: OutroCaminho) => o && { ...o, texto: m(o.texto) }
  // Nos valores da figura, só os textos ("R$ 1000"): um número sozinho é conta do desenho.
  const valores = Object.fromEntries(
    Object.entries(q.figura.valores).map(([k, v]) => [
      k,
      typeof v === 'string' && Number.isNaN(Number(v)) ? m(v) : v,
    ]),
  )
  const figura = {
    ...q.figura,
    titulo: m(q.figura.titulo),
    descricao: m(q.figura.descricao),
    valores,
  }
  const eSe = { pergunta: m(q.eSe.pergunta), resposta: m(q.eSe.resposta) }
  if (ehItens(q))
    return {
      ...q,
      enunciado: m(q.enunciado),
      figura,
      eSe,
      itens: [
        ...(q.itens.slice(0, 2) as ItemDeNumero[]).map((item) => ({
          ...item,
          pergunta: m(item.pergunta),
          comoPensar: m(item.comoPensar),
          erros: item.erros.map((e) => ({ ...e, porque: m(e.porque) })),
          ...(item.outroCaminho ? { outroCaminho: caminho(item.outroCaminho) } : {}),
        })),
        (() => {
          const c = q.itens[2]
          return {
            ...c,
            pergunta: m(c.pergunta),
            respostaModelo: {
              afirmacao: m(c.respostaModelo.afirmacao),
              porque: m(c.respostaModelo.porque),
              conferi: m(c.respostaModelo.conferi),
            },
            outroCaminho: caminho(c.outroCaminho) as OutroCaminho,
            comparar: {
              ...c.comparar,
              respostas: [m(c.comparar.respostas[0]), m(c.comparar.respostas[1])],
              porque: m(c.comparar.porque),
            },
          }
        })(),
      ] as unknown as QuestaoEmItens['itens'],
    }
  const comum = {
    enunciado: m(q.enunciado),
    figura,
    comoPensar: m(q.comoPensar),
    outroCaminho: caminho(q.outroCaminho) as OutroCaminho,
    eSe,
    onde: m(q.onde),
  }
  if (ehNumero(q))
    return { ...q, ...comum, erros: q.erros.map((e) => ({ ...e, porque: m(e.porque) })) }
  const alternativas = q.alternativas.map(m) as unknown as QuestaoDeEscolha['alternativas']
  return {
    ...q,
    ...comum,
    alternativas,
    porques: Object.fromEntries(Object.entries(q.porques).map(([k, v]) => [k, m(v ?? '')])),
  }
}

// ── A conferência ───────────────────────────────────────────────────────────────────────────

const caminhoDo = (outro: OutroCaminho) => ({ label: outro.rotulo, text: outro.texto })
const variacao = (eSe: ESe) => ({ prompt: eSe.pergunta, answer: eSe.resposta })
const enunciadoDoItem = (q: QuestaoEmItens, k: 0 | 1 | 2) =>
  `${q.enunciado}\n\n${ITENS[k]}) ${q.itens[k].pergunta}`

/** Os textos que a pessoa lê, para a régua do milhar (os horários "16h" passam). */
function textosDe(q: QuestaoDaProva): string[] {
  const base = [q.enunciado, q.figura.descricao, q.eSe.pergunta, q.eSe.resposta]
  if (ehItens(q))
    return [
      ...base,
      q.onde,
      ...q.itens.flatMap((item) => [item.pergunta]),
      q.itens[2].respostaModelo.afirmacao,
      q.itens[2].respostaModelo.porque,
      q.itens[2].respostaModelo.conferi,
    ]
  return [
    ...base,
    q.onde,
    q.comoPensar,
    q.outroCaminho.texto,
    ...(ehEscolha(q) ? [...q.alternativas, ...Object.values(q.porques).map(String)] : []),
    ...(ehEscolha(q) && q.lerEmPartes ? [...q.lerEmPartes.sei, q.lerEmPartes.pede] : []),
  ]
}

function conferirEscolha(q: QuestaoDeEscolha, onde: string, erros: string[]) {
  if (new Set(q.alternativas).size !== 5) erros.push(`${onde}: alternativas repetidas.`)
  for (const k of [0, 1, 2, 3, 4] as const) {
    if (k === q.certa) {
      if (q.porques[k]) erros.push(`${onde}: a certa não leva porquê.`)
      if (q.tipos[k]) erros.push(`${onde}: a certa não leva tipo de engano.`)
    } else {
      if (!q.porques[k]?.trim()) erros.push(`${onde}: falta o porquê da ${'ABCDE'[k]}.`)
      if (!q.tipos[k]) erros.push(`${onde}: falta o tipo do engano da ${'ABCDE'[k]}.`)
    }
  }
  if (q.estimativa) {
    const { faixas, certa } = q.estimativa
    if (new Set(faixas).size !== 3 || faixas.some((f) => !f.trim() || f.length > 60))
      erros.push(`${onde}: três faixas da estimativa, diferentes e de até 60 caracteres.`)
    if (![0, 1, 2].includes(certa)) erros.push(`${onde}: a faixa certa é 0, 1 ou 2.`)
  }
}

function conferirCorrecao(
  q: { comoPensar: string; outroCaminho?: OutroCaminho; eSe?: ESe },
  onde: string,
  erros: string[],
) {
  if (!q.outroCaminho?.rotulo.trim() || !q.outroCaminho.texto.trim())
    erros.push(`${onde}: falta o outro caminho.`)
  else if (q.outroCaminho.texto.trim() === q.comoPensar.trim())
    erros.push(`${onde}: o outro caminho repete o primeiro.`)
  if (q.eSe && (!q.eSe.pergunta.trim() || !q.eSe.resposta.trim()))
    erros.push(`${onde}: o "E se…?" precisa da pergunta e da resposta.`)
}

function conferirNumero(
  q: Pick<QuestaoDeNumero, 'resposta' | 'erros'>,
  onde: string,
  erros: string[],
) {
  if (!Number.isInteger(q.resposta) || q.resposta < 0 || q.resposta > 9999)
    erros.push(`${onde}: a resposta precisa ser um inteiro de 0 a 9999.`)
  if (q.erros.length < 1 || q.erros.length > 3) erros.push(`${onde}: de 1 a 3 erros típicos.`)
  const valores = q.erros.map((e) => e.valor)
  if (new Set(valores).size !== valores.length || valores.includes(q.resposta))
    erros.push(`${onde}: erros típicos repetidos ou iguais à resposta.`)
  if (q.erros.some((e) => !e.porque.trim() || !e.tipo))
    erros.push(`${onde}: erro típico sem porquê ou sem tipo.`)
}

function conferirInvestigue(spec: unknown, onde: string, erros: string[]) {
  if (spec === undefined) return
  const lido = ActivityInvestigateSchema.safeParse(spec)
  if (!lido.success) erros.push(`${onde}: Investigue inválido (${lido.error.issues[0]?.message}).`)
}

function conferirFigura(figura: FiguraDaQuestao, onde: string, erros: string[]) {
  const lida = ActivityInteractionFigureSchema.safeParse(figuraDo(figura))
  if (!lida.success) erros.push(`${onde}: figura inválida (${lida.error.issues[0]?.message}).`)
}

function conferir({ prova, olimpica }: (typeof PROVAS)[number]): string[] {
  const erros: string[] = []
  const contagem = [0, 0, 0, 0, 0]
  let escolhas = 0
  const limite = prova.arquivo === 'intermediaria' ? 35 : 30
  prova.questoes.forEach((q, i) => {
    const onde = `${prova.arquivo} · questão ${i + 1}`
    if (q.aula < 1 || q.aula > 68) erros.push(`${onde}: aula fora do curso do Realizador (1–68).`)
    if (!q.treino) erros.push(`${onde}: falta o jogo que treina a conta (o “Treinar”).`)
    if (!q.onde?.trim() || q.onde.length > 400) erros.push(`${onde}: falta o "Onde isso aparece".`)
    conferirFigura(q.figura, onde, erros)
    if (!olimpica)
      for (const texto of textosDe(q))
        if (MILHAR_TORTO.test(texto))
          erros.push(`${onde}: número sem o ponto de milhar em "${texto.slice(0, 60)}".`)
    if (ehItens(q)) {
      for (const k of [0, 1] as const) {
        conferirNumero(q.itens[k], `${onde} · item ${ITENS[k]}`, erros)
        if (palavras(enunciadoDoItem(q, k)) > 50)
          erros.push(`${onde} · item ${ITENS[k]}: contexto e item com mais de 50 palavras.`)
      }
      const c = q.itens[2]
      if (c.partes.length !== 3 || new Set(c.partes.map((p) => p.rotulo)).size !== 3)
        erros.push(`${onde} · item c: três partes com rótulos diferentes.`)
      conferirInvestigue(c.investigue, `${onde} · item c`, erros)
      conferirCorrecao(
        { comoPensar: modelo(c), outroCaminho: c.outroCaminho, eSe: q.eSe },
        `${onde} · item c`,
        erros,
      )
      return
    }
    if (palavras(q.enunciado) > limite)
      erros.push(`${onde}: enunciado com mais de ${limite} palavras.`)
    if (ehNumero(q)) conferirNumero(q, onde, erros)
    else {
      escolhas++
      contagem[q.certa] = (contagem[q.certa] ?? 0) + 1
      conferirEscolha(q, onde, erros)
      conferirInvestigue(q.investigue, onde, erros)
      if (!olimpica) {
        if (!q.lerEmPartes?.sei.length || !q.lerEmPartes.pede.trim())
          erros.push(`${onde}: falta o "Ler em partes".`)
        if (q.lerEmPartes && q.lerEmPartes.sei.length > 5)
          erros.push(`${onde}: "Ler em partes" com mais de 5 frases.`)
      }
    }
    conferirCorrecao(q, onde, erros)
    if (prova.arquivo.includes('canguru') && !q.pontos) erros.push(`${onde}: falta a pontuação.`)
  })
  if (escolhas >= 5 && Math.max(...contagem) - Math.min(...contagem) > 1)
    erros.push(`${prova.arquivo}: a certa precisa ficar distribuída (${contagem.join('/')}).`)
  for (const p of prova.pausas)
    if (p <= 0 || p >= prova.questoes.length)
      erros.push(`${prova.arquivo}: pausa fora da prova (${p}).`)
  return erros
}

// ── O conteúdo ──────────────────────────────────────────────────────────────────────────────

const rotulosDasPartes = (c: ItemExplicado) =>
  c.partes.map((parte) => ({ label: parte.rotulo, placeholder: parte.dica }))
const modelo = (c: ItemExplicado) =>
  justificationPartsAnswer(
    {
      claim: c.respostaModelo.afirmacao,
      reason: c.respostaModelo.porque,
      check: c.respostaModelo.conferi,
    },
    rotulosDasPartes(c),
  )

function interacaoDeNumero(
  q: Pick<QuestaoDeNumero, 'resposta' | 'erros' | 'unidade' | 'comoPensar'> & {
    outroCaminho?: OutroCaminho
    eSe?: ESe
    onde?: string
    lerEmPartes?: QuestaoDeNumero['lerEmPartes']
  },
) {
  return {
    kind: 'numeric',
    config: {
      answerLabel: 'Resposta',
      acceptedForms: ['integer'],
      ...(q.unidade ? { unit: { symbol: q.unidade } } : {}),
      ...(q.lerEmPartes
        ? { readingParts: { know: q.lerEmPartes.sei, asks: q.lerEmPartes.pede } }
        : {}),
    },
    solution: {
      value: q.resposta,
      tolerance: 0,
      misreads: q.erros.map((e) => ({
        value: e.valor,
        feedback: e.porque,
        kind: TIPO_NO_CORE[e.tipo],
      })),
      explanation: q.comoPensar,
      ...(q.outroCaminho ? { alternatePath: caminhoDo(q.outroCaminho) } : {}),
      ...(q.eSe ? { variation: variacao(q.eSe) } : {}),
      ...(q.onde ? { whereItAppears: q.onde } : {}),
    },
  }
}

function interacaoExplicada(c: ItemExplicado, eSe: ESe, onde: string) {
  return {
    kind: 'justification',
    config: {
      answerLabel: 'Explique do seu jeito',
      maxLength: 4000,
      partPrompts: rotulosDasPartes(c),
    },
    solution: {
      sampleResponse: modelo(c),
      rubric: [
        `${NOTAS_DO_ITEM_C[0]} pontos: ${c.rubrica.dez}`,
        `${NOTAS_DO_ITEM_C[1]} pontos: ${c.rubrica.seis}`,
        `${NOTAS_DO_ITEM_C[2]} pontos: ${c.rubrica.dois}`,
        `${NOTAS_DO_ITEM_C[3]} ponto: ${c.rubrica.zero}`,
      ],
      explanation: modelo(c),
      alternatePath: caminhoDo(c.outroCaminho),
      variation: variacao(eSe),
      comparison: {
        answers: c.comparar.respostas,
        better: c.comparar.melhor,
        why: c.comparar.porque,
      },
      ...(c.investigue ? { investigate: c.investigue } : {}),
      whereItAppears: onde,
    },
  }
}

function interacao(q: QuestaoDeEscolha | QuestaoDeNumero) {
  if (ehNumero(q)) return interacaoDeNumero(q)
  const feedback: Record<string, string> = { blank: 'Ficou em branco.' }
  const tipos: Record<string, string> = {}
  for (const k of [0, 1, 2, 3, 4] as const) {
    const porque = q.porques[k]
    const tipo = q.tipos[k]
    if (k !== q.certa && porque) feedback[LETRAS[k]] = porque
    if (k !== q.certa && tipo) tipos[LETRAS[k]] = TIPO_NO_CORE[tipo]
  }
  return {
    kind: 'choice',
    config: {
      choices: [
        ...q.alternativas.map((a, k) => ({ id: LETRAS[k], label: a })),
        { id: 'blank', label: BRANCO },
      ],
      ...(q.estimativa ? { estimate: { bands: q.estimativa.faixas } } : {}),
      ...(q.lerEmPartes
        ? { readingParts: { know: q.lerEmPartes.sei, asks: q.lerEmPartes.pede } }
        : {}),
    },
    solution: {
      answerId: LETRAS[q.certa],
      feedbackByChoiceId: feedback,
      explanation: q.comoPensar,
      errorKindByChoiceId: tipos,
      alternatePath: caminhoDo(q.outroCaminho),
      variation: variacao(q.eSe),
      ...(q.estimativa ? { estimateBand: q.estimativa.certa } : {}),
      ...(q.investigue ? { investigate: q.investigue } : {}),
      whereItAppears: q.onde,
    },
  }
}

const figuraDo = (figura: FiguraDaQuestao) => ({
  kind: 'explorador',
  title: figura.titulo,
  description: figura.descricao,
  desenho: figura.desenho,
  valores: figura.valores,
})

/** A família das questões: `simulado-realizador:<prova>`; na olímpica, `…:olimpica:<prova>`. */
const familia = (arquivo: string) =>
  `simulado-realizador:${arquivo.replace(/^olimpica-/, 'olimpica:')}`

type Passo = { key: string; tema: string; passo: Record<string, unknown> }

function passos(prova: ProvaDoRealizador): Passo[] {
  const lista: Passo[] = []
  prova.questoes.forEach((q, i) => {
    const learning = (sufixo: string, item: string) => ({
      skillKey: `realizador-aula-${nn(q.aula)}`,
      problemFamilyKey: `${familia(prova.arquivo)}${trechoDoTreino(q.treino)}${sufixo}`,
      purpose: 'assessment',
      domain: 'common',
      sourceItemId: `exam.mo.realizador.${prova.arquivo}.${i + 1}${item}`,
    })
    if (ehItens(q)) {
      for (const k of [0, 1, 2] as const) {
        const key = `questao-${nn(i + 1)}-${ITENS[k]}`
        const item = q.itens[k]
        lista.push({
          key,
          tema: `${q.tema} (item ${ITENS[k]})`,
          passo: {
            key,
            title: `Questão ${i + 1} · item ${ITENS[k]}`,
            learnerDocument: null,
            workspace: {
              kind: 'interactive',
              interaction: {
                version: 1,
                prompt: enunciadoDoItem(q, k),
                hints: [],
                ...(k === 2
                  ? interacaoExplicada(item as ItemExplicado, q.eSe, q.onde)
                  : interacaoDeNumero({ ...(item as ItemDeNumero), onde: q.onde })),
                figure: figuraDo(q.figura),
              },
            },
            learning: learning(`:q${i + 1}:${ITENS[k]}`, ITENS[k]),
            criterionKeys: [key],
            assets: [],
          },
        })
      }
      return
    }
    const key = `questao-${nn(i + 1)}`
    lista.push({
      key,
      tema: q.tema,
      passo: {
        key,
        title: `Questão ${i + 1}`,
        learnerDocument: null,
        workspace: {
          kind: 'interactive',
          interaction: {
            version: 1,
            prompt: q.enunciado,
            hints: [],
            ...interacao(q),
            figure: figuraDo(q.figura),
          },
        },
        learning: learning(q.pontos ? `:${q.pontos}pts` : '', ''),
        criterionKeys: [key],
        assets: [],
      },
    })
  })
  return lista
}

type Molde = {
  library: Record<string, unknown>
  key: string
  activities: [
    {
      key: string
      contentVersion: number
      content: Record<string, unknown> & {
        criteria: Record<string, unknown>[]
        objectives: (Record<string, unknown> & { criterionKeys: string[] })[]
        variants: (Record<string, unknown> & { steps: unknown[] })[]
        learning: Record<string, unknown>
        record: Record<string, unknown> & {
          pedagogicalClassifications?: Record<string, unknown>[]
        }
      }
    },
  ]
}

/** A identidade de cada prova: a olímpica é a versão 2 da cópia adaptada (a mesma chave). */
function identidade(arquivo: string, olimpica: boolean) {
  if (olimpica) {
    const prova = arquivo.replace(/^olimpica-/, '')
    const molde = JSON.parse(
      readFileSync(aqui(`importacao/adaptado-${prova}.json`), 'utf8'),
    ) as Molde
    return { molde, versao: 2, adaptado: `adaptado-${prova}.json` }
  }
  const molde = JSON.parse(
    readFileSync(aqui('importacao/adaptado-obmep-3-fase-1.json'), 'utf8'),
  ) as Molde
  const slug = `avaliacao-realizador-${arquivo}`
  return {
    molde: {
      ...molde,
      key: slug,
      // O nome que a pessoa lê é o da prova, e não o do molde.
      library: { ...molde.library, slug, learner: libraryLearnerName(slug) },
      activities: [{ ...molde.activities[0], key: `exam.mo.realizador.${arquivo}` }],
    } as Molde,
    versao: 1,
    adaptado: null,
  }
}

const MINUTOS: Readonly<Record<string, number>> = {
  base: 60,
  intermediaria: 90,
  aberta: 30,
  'olimpica-obmep-3-fase-1': 150,
  'olimpica-obmep-3-fase-2': 180,
  'olimpica-canguru-s': 100,
}
const NIVEIS: Readonly<Record<string, { from: number; to: number }>> = {
  base: { from: 5, to: 9 },
  intermediaria: { from: 8, to: 12 },
  aberta: { from: 8, to: 12 },
}

function textos(prova: ProvaDoRealizador, olimpica: boolean) {
  const n = prova.questoes.length
  const trechos = prova.pausas.length + 1
  const canguru = prova.arquivo.includes('canguru')
  const nota = 'Simulado autoral da plataforma. Não é prova oficial nem tem nota de corte.'
  if (prova.arquivo === 'aberta')
    return {
      titulo: prova.titulo,
      descricao: `A questão aberta da prova intermediária: uma decisão com números, em itens a e b (resposta em número) e c (a recomendação em três partes, com o que ainda falta saber), escrita, desenhada ou falada. Calculadora e consulta à mão. ${nota}`,
      instrucoes:
        'Nos itens a e b a resposta é um número, no teclado da tela. No item c, monte a resposta nas três partes que a questão pede, do seu jeito, e revise com os critérios antes de guardar. A calculadora e a consulta ficam no topo. O Zappy lê cada item. A correção aparece depois de entregar. Sem pressa: o tempo não entra no resultado.',
    }
  const base = `${n} questões${canguru ? ' em 3 blocos' : prova.questoes.some(ehItens) ? ' com itens a, b e c' : ` em ${trechos} trechos`}, com figura, calculadora e consulta, "Antes da calculadora: quanto deve dar?"${olimpica ? '' : ', "Ler em partes"'}, plano da prova e do dia, duas voltas e leitura pelo Zappy. A correção traz dois caminhos, o que cada engano indica, um "E se…?" e onde a conta aparece na vida.`
  const descricao =
    prova.arquivo === 'base'
      ? `A prova de base do Realizador: contas do dia a dia (troco, porcentagem, frações, medidas, horários e tabelas). ${base} ${nota}`
      : prova.arquivo === 'intermediaria'
        ? `A prova intermediária do Realizador: comparar e decidir (custos, escalas, gráficos, chances e crescimento). ${base} ${nota}`
        : `A prova olímpica do Realizador, no formato da ${prova.titulo}. ${base} Na abertura, a pessoa escolhe com calculadora ou como na prova de verdade, sem. ${canguru ? 'Os pontos do Canguru ficam no resumo. ' : ''}${nota}`
  const instrucoes = `São ${n} questões${canguru ? ', em 3 blocos' : `, em ${trechos} trechos`} com uma pausa entre eles. Antes de começar, escolha o seu plano: na ordem ou em duas voltas, se quer uma meta de tempo (sem meta é o padrão) e quanto fazer hoje.${olimpica ? ' Escolha também se usa a calculadora.' : ''} A calculadora e a consulta ficam no topo e usar não tira ponto.${olimpica ? '' : ' "Ler em partes" separa o que você sabe do que a pergunta pede.'} Estime antes da calculadora, risque as alternativas que descartar e diga como conferiu; se pular, diga por quê. Sem pressa: o tempo não entra no resultado. O resumo é seu: no fim, você decide se gera um link para alguém.`
  return { titulo: prova.titulo, descricao, instrucoes }
}

function manifesto(entrada: (typeof PROVAS)[number]) {
  const { prova, olimpica } = entrada
  const { molde, versao } = identidade(prova.arquivo, olimpica)
  const atividade = molde.activities[0]
  const minutos = MINUTOS[prova.arquivo] ?? 90
  const aulas = [...new Set(prova.questoes.map((q) => `realizador-aula-${nn(q.aula)}`))].sort()
  const criterio = atividade.content.criteria[0] ?? {}
  const variante = atividade.content.variants[0] ?? { steps: [] }
  const todos = passos(prova)
  const { titulo, descricao, instrucoes } = textos(prova, olimpica)
  const classificacoes = (atividade.content.record.pedagogicalClassifications ?? []).map(
    (classificacao) => ({
      ...classificacao,
      rationale:
        'Prova própria do Realizador (adultos, 18 anos ou mais); dificuldade ainda sem calibração com estudantes.',
    }),
  )
  return {
    ...molde,
    contentVersion: versao,
    library: {
      ...molde.library,
      title: `Avaliação reservada · ${titulo} · Realizador`,
      description: descricao,
    },
    activities: [
      {
        ...atividade,
        contentVersion: versao,
        content: {
          ...atividade.content,
          title: `Simulado · ${titulo}`,
          description: descricao,
          startingInstructions: instrucoes,
          criteria: todos.map((p) => {
            const numero = Number(p.key.slice(8, 10))
            return { ...criterio, key: p.key, statement: `Questão ${numero}: ${p.tema}.` }
          }),
          objectives: atividade.content.objectives.map((o) => ({
            ...o,
            criterionKeys: todos.map((p) => p.key),
          })),
          record: {
            ...atividade.content.record,
            ...(NIVEIS[prova.arquivo] ? { levels: NIVEIS[prova.arquivo] } : {}),
            pedagogicalClassifications: classificacoes,
          },
          learning: {
            ...atividade.content.learning,
            sourceKey: atividade.key,
            skillKeys: aulas,
          },
          variants: [
            {
              ...variante,
              title: titulo,
              estimatedMinutes: minutos,
              steps: todos.map((p) => p.passo),
            },
          ],
        },
      },
    ],
  }
}

function privado(entrada: (typeof PROVAS)[number]) {
  const { prova } = entrada
  return {
    id: prova.arquivo,
    titulo: prova.titulo,
    band: 'realizador',
    versao: entrada.olimpica ? 2 : 1,
    questoes: prova.questoes.length,
    pausas: prova.pausas,
    items: prova.questoes.map((q, i) => ({
      numero: i + 1,
      tema: q.tema,
      aula: q.aula,
      treino: q.treino,
      prompt: q.enunciado,
      onde: q.onde,
      ...(ehItens(q)
        ? {
            itens: q.itens.map((item, k) => ({
              item: ITENS[k],
              pontos: PONTOS_DOS_ITENS[k],
              pergunta: item.pergunta,
              ...('resposta' in item
                ? { answer: String(item.resposta), ...(item.unidade ? { unit: item.unidade } : {}) }
                : { sampleResponse: modelo(item) }),
            })),
          }
        : ehNumero(q)
          ? { answer: String(q.resposta), ...(q.unidade ? { unit: q.unidade } : {}) }
          : { correctChoice: 'ABCDE'[q.certa], answer: q.alternativas[q.certa] }),
      ...(!ehItens(q) && q.pontos ? { points: q.pontos } : {}),
    })),
  }
}

/** O que o Zappy lê: as questões, a consulta, as dicas e a sondagem. */
function falas(provas: readonly ProvaDoRealizador[]) {
  const linhas: string[] = []
  const voz = '[warm, calm adult voice]'
  for (const prova of provas)
    for (const q of prova.questoes) {
      linhas.push(`${voz} ${q.enunciado}`)
      linhas.push(`${voz} Na figura: ${q.figura.descricao}`)
      if (ehItens(q)) {
        q.itens.forEach((item, k) => {
          linhas.push(`${voz} Item ${ITENS[k]}. ${item.pergunta}`)
        })
        continue
      }
      if (ehEscolha(q)) {
        linhas.push(`${voz} ${q.alternativas.map((a, k) => `${'ABCDE'[k]}, ${a}`).join('. ')}.`)
        if (q.estimativa)
          linhas.push(
            `${voz} Antes da calculadora: quanto deve dar? ${q.estimativa.faixas.join('; ')}.`,
          )
        if (q.lerEmPartes)
          linhas.push(
            `${voz} O que você sabe: ${q.lerEmPartes.sei.join(' ')} O que a pergunta pede: ${q.lerEmPartes.pede}`,
          )
      }
    }
  for (const cartao of CONSULTA_DO_REALIZADOR)
    linhas.push(`${voz} ${cartao.titulo}. ${cartao.texto}`)
  for (const dica of Object.values(DICAS_DA_SEGUNDA_VOLTA)) linhas.push(`${voz} ${dica}`)
  linhas.push(
    `${voz} O que você quer com a Matemática agora? ${Object.values(REALIZADOR_OBJECTIVE_LABELS).join('. ')}.`,
  )
  for (const item of [
    ...REALIZADOR_PLACEMENT_COMMON,
    ...Object.values(REALIZADOR_PLACEMENT_BY_OBJECTIVE),
  ])
    linhas.push(`${voz} ${item.question} ${item.options.join('. ')}. Ou: não sei ainda.`)
  for (const percurso of Object.values(REALIZADOR_TRACK_TEXTS))
    linhas.push(`${voz} ${percurso.title}. ${percurso.text}`)
  return `${linhas.join('\n\n')}\n`
}

/** Como o importador e o player vão ler: avaliação, sem apoio nem gabarito para a pessoa. */
function conferirImportacao(prova: ProvaDoRealizador, valor: unknown): string[] {
  const parsed = ActivityManifestSchema.safeParse(valor)
  if (!parsed.success)
    return [`${prova.arquivo}: manifesto inválido (${JSON.stringify(parsed.error.issues[0])}).`]
  if (parsed.data.kind !== 'library' || parsed.data.activities.length !== 1)
    return [`${prova.arquivo}: a prova inteira precisa ser uma atividade só.`]
  const atividade = parsed.data.activities[0]
  if (!atividade) return [`${prova.arquivo}: sem atividade.`]
  const content = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(atividade.content, () => randomUUID()),
  )
  const variante = content.variants[0]
  if (!variante) return [`${prova.arquivo}: sem variante.`]
  const erros: string[] = []
  if (deriveCompletionPolicy(content, variante.id)?.interactionMode !== 'assessment')
    erros.push(`${prova.arquivo}: a política não é de avaliação.`)
  if (content.record?.ageBand !== 'realizador')
    erros.push(`${prova.arquivo}: a ficha não é da faixa do Realizador.`)
  const pessoa = toLearnerActivityContent(content, variante.id)
  const total = passos(prova).length
  if (pessoa?.steps.length !== total) erros.push(`${prova.arquivo}: o número de passos não bate.`)
  const texto = JSON.stringify(pessoa)
  for (const q of prova.questoes)
    if (texto.includes(JSON.stringify(q.onde).slice(1, -1)))
      erros.push(`${prova.arquivo}: o "Onde isso aparece" chegou à pessoa antes da correção.`)
  for (const step of pessoa?.steps ?? []) {
    if (step.workspace.kind !== 'interactive') {
      erros.push(`${prova.arquivo}: passo que não é interativo.`)
      continue
    }
    const interacao = step.workspace.interaction
    if (interacao.hints.length || 'solution' in interacao)
      erros.push(`${prova.arquivo}: a projeção da pessoa revelou apoio ou solução.`)
    if (
      interacao.kind === 'choice' &&
      !interacao.config.choices.some((choice) => choice.id === 'blank')
    )
      erros.push(`${prova.arquivo}: falta a opção em branco.`)
  }
  const correcao = toActivityAssessmentReview(content, variante.id)
  if (correcao.length !== total)
    erros.push(`${prova.arquivo}: a correção não cobre todos os passos.`)
  for (const [i, passo] of correcao.entries()) {
    const onde = `${prova.arquivo} · passo ${i + 1}`
    if (!passo.whereItAppears) erros.push(`${onde}: a correção não leva o "Onde isso aparece".`)
    if (passo.answerId !== null && (!passo.errorKindByChoiceId || !passo.feedbackByChoiceId))
      erros.push(`${onde}: a correção não leva o porquê e o tipo de cada errada.`)
    if (passo.answerId !== null && (!passo.alternatePath || !passo.variation))
      erros.push(`${onde}: a correção não leva os dois caminhos e o "E se…?".`)
  }
  return erros
}

// ── A saída ─────────────────────────────────────────────────────────────────────────────────

const prontas = PROVAS.map((entrada) =>
  entrada.olimpica
    ? { ...entrada, prova: { ...entrada.prova, questoes: entrada.prova.questoes.map(comMilhar) } }
    : entrada,
)
const erros = prontas.flatMap(conferir)
if (erros.length) {
  console.error(erros.join('\n'))
  process.exit(1)
}

const saidas: [string, string][] = []
const composicao: unknown[] = []
for (const entrada of prontas) {
  const { prova, olimpica } = entrada
  const valor = manifesto(entrada)
  const problemas = conferirImportacao(prova, valor)
  if (problemas.length) {
    console.error(problemas.join('\n'))
    process.exit(1)
  }
  const alvo = aqui(`importacao/${prova.arquivo}.json`)
  saidas.push([alvo, formatar(alvo, valor)])
  const priv = aqui(`${prova.arquivo}.privado.json`)
  saidas.push([priv, formatar(priv, privado(entrada))])
  const { molde, versao, adaptado } = identidade(prova.arquivo, olimpica)
  composicao.push({
    id: molde.library.slug,
    faixa: 'realizador',
    percurso: entrada.percurso,
    versaoDoConteudo: versao,
    arquivos: [`${prova.arquivo}.json`],
    substitui: adaptado ? [adaptado] : [],
    atividades: [{ namespace: NAMESPACE, key: molde.activities[0].key }],
  })
}
saidas.push([
  aqui('../vozes/simulados-realizador.elevenlabs.txt'),
  falas(prontas.map((e) => e.prova)),
])
const caminhoComposicao = aqui('composicao.json')
saidas.push([caminhoComposicao, formatar(caminhoComposicao, composicao)])

/** O percurso da trilha: só as provas do Realizador (as cópias das crianças saíram dela). */
const caminhoPercursos = aqui('percursos.json')
saidas.push([
  caminhoPercursos,
  formatar(
    caminhoPercursos,
    prontas.map(({ prova, olimpica, percurso }) => {
      const { molde } = identidade(prova.arquivo, olimpica)
      return {
        id: prova.arquivo,
        titulo: prova.titulo,
        band: 'realizador',
        percurso,
        questoes: prova.questoes.length,
        minutos: MINUTOS[prova.arquivo],
        discursivo: prova.questoes.some(ehItens),
        nota: 'Simulado autoral da plataforma. Não é prova oficial nem tem nota de corte.',
        regra: prova.arquivo.includes('canguru')
          ? 'Canguru: cada erro desconta 25% dos pontos da questão; branco vale zero; acrescentam-se 30 pontos.'
          : prova.questoes.some(ehItens)
            ? 'Itens a e b corrigidos na hora; no c, a nota que a pessoa se dá pela rubrica.'
            : 'Cada questão objetiva vale um ponto. Errar não desconta.',
        atividadeNativa: molde.activities[0].key,
      }
    }),
  ),
])

let desatualizados = 0
for (const [alvo, conteudo] of saidas) {
  const atual = await readFile(alvo, 'utf8').catch(() => '')
  if (atual === conteudo) continue
  if (check) {
    console.error(`Desatualizado: ${alvo}`)
    desatualizados++
  } else await writeFile(alvo, conteudo)
}
if (check && desatualizados) process.exit(1)
console.log(
  check
    ? `Simulados do Realizador em dia (${prontas.map((e) => e.prova.arquivo).join(', ')}).`
    : `Gerados ${saidas.length} arquivos (${prontas.map((e) => e.prova.arquivo).join(', ')}).`,
)
