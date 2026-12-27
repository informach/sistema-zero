/**
 * Gera as quatro provas do Construtor (o simulado do canvas do Construtor, com as 45 aulas):
 * `importacao/*.vN.json`, `*.vN.privado.json` (o gabarito editorial) e as falas do Zappy em
 * `../vozes/simulados-construtor.elevenlabs.txt`. As questões ficam em `provas/*.ts`: de escolha
 * (cinco alternativas e o branco) ou de número (o teclado da tela; a pulada vai em branco).
 *
 * Os arquivos de hoje (`importacao/<prova>.json`, gerados por `producao/simulados.py`) ficam como
 * histórico e servem de molde para os campos que não mudam (biblioteca, registro, aplicação).
 * `--check` só confere se tudo está em dia e se cada questão segue o padrão.
 *
 * Rodar da raiz: `bun docs/aulas-interativas/construtor/matematica-olimpica/simulados/gerar-simulados-construtor.ts`.
 */

import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { deriveCompletionPolicy } from '../../../../../packages/core/src/activity-attempts'
import { trechoDoTreino } from '../../../../../packages/core/src/activity-games/jogos-de-matematica'
import { ActivityInteractionFigureSchema } from '../../../../../packages/core/src/activity-interactions'
import { ActivityPublicationContentSchema } from '../../../../../packages/core/src/activity-library/content'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../../../../../packages/core/src/activity-library/learner'
import { materializeActivityManifestContent } from '../../../../../packages/core/src/activity-manifests/conversion'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests/schemas'
import { registroDoSimulado } from '../../../../aulas-interativas-tecnico/matematica-olimpica/producao/registro-simulado'
import { ADAPTADO_CANGURU_E } from './provas/adaptado-canguru-e'
import { CANGURU_P } from './provas/canguru-p'
import { MIRIM_2_FASE_1 } from './provas/mirim-2-fase-1'
import { MIRIM_2_FASE_2 } from './provas/mirim-2-fase-2'
import type {
  ProvaDoConstrutor,
  QuestaoDaProva,
  QuestaoDeEscolha,
  QuestaoDeNumero,
} from './provas/tipos'

const check = process.argv.includes('--check')
const PROVAS: readonly ProvaDoConstrutor[] = [
  MIRIM_2_FASE_1,
  MIRIM_2_FASE_2,
  CANGURU_P,
  ADAPTADO_CANGURU_E,
].filter((prova) => prova.questoes.length > 0)
const versao = (prova: ProvaDoConstrutor) => (prova.arquivo === 'mirim-2-fase-2' ? 4 : 3)
const ehNumero = (q: QuestaoDaProva): q is QuestaoDeNumero => q.tipo === 'numero'
const LETRAS = ['a', 'b', 'c', 'd', 'e'] as const
const BRANCO = 'Deixar esta questão em branco'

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

/** O padrão do canvas, conferido em cada questão. */
function conferirEscolha(q: QuestaoDeEscolha, onde: string, erros: string[]) {
  if (new Set(q.alternativas).size !== 5) erros.push(`${onde}: alternativas repetidas.`)
  for (const k of [0, 1, 2, 3, 4] as const) {
    if (k === q.certa) {
      if (q.porques[k]) erros.push(`${onde}: a certa não leva porquê.`)
    } else if (!q.porques[k]?.trim()) erros.push(`${onde}: falta o porquê da ${'ABCDE'[k]}.`)
  }
}

function conferirNumero(q: QuestaoDeNumero, onde: string, erros: string[]) {
  if (!Number.isInteger(q.resposta) || q.resposta < 0 || q.resposta > 9999)
    erros.push(
      `${onde}: a resposta precisa ser um inteiro de 0 a 9999 (o teclado tem 4 algarismos).`,
    )
  if (q.erros.length < 1 || q.erros.length > 3) erros.push(`${onde}: de 1 a 3 erros típicos.`)
  const valores = q.erros.map((e) => e.valor)
  if (new Set(valores).size !== valores.length || valores.includes(q.resposta))
    erros.push(`${onde}: erros típicos repetidos ou iguais à resposta.`)
  if (q.erros.some((e) => !e.porque.trim())) erros.push(`${onde}: erro típico sem porquê.`)
}

function conferir(prova: ProvaDoConstrutor): string[] {
  const erros: string[] = []
  const contagem = [0, 0, 0, 0, 0]
  let escolhas = 0
  prova.questoes.forEach((q: QuestaoDaProva, i) => {
    const onde = `${prova.arquivo} · questão ${i + 1}`
    if (palavras(q.enunciado) > 30) erros.push(`${onde}: enunciado com mais de 30 palavras.`)
    if (q.aula < 1 || q.aula > 45) erros.push(`${onde}: aula fora do curso (1–45).`)
    if (!q.treino) erros.push(`${onde}: falta o jogo que treina o assunto.`)
    if (ehNumero(q)) conferirNumero(q, onde, erros)
    else {
      escolhas++
      contagem[q.certa] = (contagem[q.certa] ?? 0) + 1
      conferirEscolha(q, onde, erros)
    }
    if (/\bx\b|C\(|×\s*\w+\s*=|²/.test(q.comoPensar))
      erros.push(`${onde}: "como pensar" com álgebra ou fórmula.`)
    const figura = ActivityInteractionFigureSchema.safeParse({
      kind: 'explorador',
      title: q.figura.titulo,
      description: q.figura.descricao,
      desenho: q.figura.desenho,
      valores: q.figura.valores,
    })
    if (!figura.success)
      erros.push(`${onde}: figura inválida (${figura.error.issues[0]?.message}).`)
    if (prova.arquivo.includes('canguru') && !q.pontos) erros.push(`${onde}: falta a pontuação.`)
  })
  const n = prova.questoes.length
  if (escolhas >= 5 && Math.max(...contagem) - Math.min(...contagem) > 1)
    erros.push(
      `${prova.arquivo}: a certa precisa ficar distribuída entre A e E (${contagem.join('/')}).`,
    )
  for (const p of prova.pausas)
    if (p <= 0 || p >= n) erros.push(`${prova.arquivo}: pausa fora da prova (${p}).`)
  return erros
}

function interacao(q: QuestaoDaProva) {
  if (ehNumero(q))
    return {
      kind: 'numeric',
      config: {
        answerLabel: 'Resposta',
        acceptedForms: ['integer'],
        ...(q.unidade ? { unit: { symbol: q.unidade } } : {}),
      },
      solution: {
        value: q.resposta,
        tolerance: 0,
        misreads: q.erros.map((e) => ({ value: e.valor, feedback: e.porque })),
        explanation: q.comoPensar,
      },
    }
  const feedback: Record<string, string> = { blank: 'Ficou em branco.' }
  for (const k of [0, 1, 2, 3, 4] as const) {
    const porque = q.porques[k]
    if (k !== q.certa && porque) feedback[LETRAS[k]] = porque
  }
  return {
    kind: 'choice',
    config: {
      choices: [
        ...q.alternativas.map((a, k) => ({ id: LETRAS[k], label: a })),
        { id: 'blank', label: BRANCO },
      ],
    },
    solution: {
      answerId: LETRAS[q.certa],
      feedbackByChoiceId: feedback,
      explanation: q.comoPensar,
    },
  }
}

function passo(prova: ProvaDoConstrutor, q: QuestaoDaProva, i: number) {
  const key = `questao-${nn(i + 1)}`
  return {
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
        figure: {
          kind: 'explorador',
          title: q.figura.titulo,
          description: q.figura.descricao,
          desenho: q.figura.desenho,
          valores: q.figura.valores,
        },
      },
    },
    learning: {
      skillKey: `construtor-aula-${nn(q.aula)}`,
      problemFamilyKey: `simulado-construtor:${prova.arquivo}${trechoDoTreino(q.treino)}${q.pontos ? `:${q.pontos}pts` : ''}`,
      purpose: 'assessment',
      domain: 'common',
      sourceItemId: `exam.mo.${prova.arquivo}.v${versao(prova)}.${i + 1}`,
    },
    criterionKeys: [key],
    assets: [],
  }
}

type Molde = {
  library: Record<string, unknown>
  activities: [{ contentVersion: number; content: Record<string, unknown> & Molde['content'] }]
  content: {
    record: Record<string, unknown>
    criteria: Record<string, unknown>[]
    objectives: (Record<string, unknown> & { criterionKeys: string[] })[]
    variants: (Record<string, unknown> & { steps: unknown[] })[]
    learning: Record<string, unknown>
  }
}

function manifesto(prova: ProvaDoConstrutor) {
  const molde = JSON.parse(readFileSync(aqui(`importacao/${prova.arquivo}.json`), 'utf8')) as Molde
  const atividade = molde.activities[0]
  const n = prova.questoes.length
  const canguru = prova.arquivo.includes('canguru')
  const minutos = canguru ? 75 : 60
  const numericas = prova.questoes.some(ehNumero)
  const aulas = [...new Set(prova.questoes.map((q) => `construtor-aula-${nn(q.aula)}`))].sort()
  const criterio = atividade.content.criteria[0] ?? {}
  const variante = atividade.content.variants[0] ?? { steps: [] }
  const descricao = canguru
    ? `Simulado autoral no formato do ${prova.titulo}, na linguagem do Construtor: ${n} questões em 3 blocos, com figura, plano da prova e leitura pelo Zappy. Os pontos e a regra do Canguru ficam só no relatório do adulto. Não é prova oficial nem tem nota de corte.`
    : `Simulado autoral no formato da prova ${prova.titulo}: ${n} questões com figura${numericas ? ' e resposta em número' : ''}, em 3 trechos com pausa, plano da prova e leitura pelo Zappy. Não é prova oficial nem tem nota de corte.`
  return {
    ...molde,
    contentVersion: versao(prova),
    library: { ...molde.library, description: descricao },
    activities: [
      {
        ...atividade,
        contentVersion: versao(prova),
        content: {
          ...atividade.content,
          record: registroDoSimulado(atividade.content.record, 'construtor'),
          description: descricao,
          startingInstructions: `São ${n} questões, em ${prova.pausas.length + 1} trechos com uma pausa entre eles. O Zappy lê cada questão. Dá para marcar para revisar, pular e voltar antes de entregar.${numericas ? ' A resposta é um número, escrito no teclado da tela.' : ''} A correção aparece depois de entregar. Não tem relógio: leva uns ${minutos} minutos, com as pausas.`,
          criteria: prova.questoes.map((q, i) => ({
            ...criterio,
            key: `questao-${nn(i + 1)}`,
            statement: `Questão ${i + 1}: ${q.tema}.`,
          })),
          objectives: atividade.content.objectives.map((o) => ({
            ...o,
            criterionKeys: prova.questoes.map((_, i) => `questao-${nn(i + 1)}`),
          })),
          learning: { ...atividade.content.learning, skillKeys: aulas },
          variants: [
            {
              ...variante,
              estimatedMinutes: minutos,
              steps: prova.questoes.map((q, i) => passo(prova, q, i)),
            },
          ],
        },
      },
    ],
  }
}

function privado(prova: ProvaDoConstrutor) {
  return {
    id: prova.arquivo,
    titulo: prova.titulo,
    band: 'construtor',
    versao: versao(prova),
    questoes: prova.questoes.length,
    pausas: prova.pausas,
    items: prova.questoes.map((q, i) => ({
      numero: i + 1,
      tema: q.tema,
      aula: q.aula,
      ...(q.treino ? { treino: q.treino } : {}),
      prompt: q.enunciado,
      ...(ehNumero(q)
        ? { answer: String(q.resposta), ...(q.unidade ? { unit: q.unidade } : {}) }
        : { correctChoice: 'ABCDE'[q.certa], answer: q.alternativas[q.certa] }),
      ...(q.pontos ? { points: q.pontos } : {}),
    })),
  }
}

/** O que o Zappy lê: o enunciado e as alternativas de cada questão. */
function falas() {
  const linhas: string[] = []
  for (const prova of PROVAS)
    for (const q of prova.questoes) {
      linhas.push(`[warm, playful voice] ${q.enunciado}`)
      if (!ehNumero(q))
        linhas.push(
          `[warm, clear voice, reading options slowly] ${q.alternativas.map((a, k) => `${'ABCDE'[k]}, ${a}`).join('. ')}.`,
        )
    }
  return `${linhas.join('\n\n')}\n`
}

const erros = PROVAS.flatMap(conferir)
if (erros.length) {
  console.error(erros.join('\n'))
  process.exit(1)
}

/** Como o importador e o player vão ler: uma tentativa só, em modo avaliação, sem apoio nem
 * gabarito para a criança, com o branco disponível e a correção de cada questão depois. */
function conferirImportacao(prova: ProvaDoConstrutor, valor: unknown): string[] {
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
  const crianca = toLearnerActivityContent(content, variante.id)
  if (crianca?.steps.length !== prova.questoes.length)
    erros.push(`${prova.arquivo}: o número de questões não bate.`)
  for (const step of crianca?.steps ?? []) {
    const tipo = step.workspace.kind === 'interactive' ? step.workspace.interaction.kind : null
    if (step.workspace.kind !== 'interactive' || (tipo !== 'choice' && tipo !== 'numeric')) {
      erros.push(`${prova.arquivo}: questão que não é de escolha nem de número.`)
      continue
    }
    const interacao = step.workspace.interaction
    if (interacao.hints.length || 'solution' in interacao)
      erros.push(`${prova.arquivo}: a projeção da criança revelou apoio ou solução.`)
    if (
      interacao.kind === 'choice' &&
      !interacao.config.choices.some((choice) => choice.id === 'blank')
    )
      erros.push(`${prova.arquivo}: falta a opção em branco.`)
  }
  if (toActivityAssessmentReview(content, variante.id).length !== prova.questoes.length)
    erros.push(`${prova.arquivo}: a correção não cobre todas as questões.`)
  return erros
}

const saidas: [string, string][] = []
for (const prova of PROVAS) {
  const alvo = aqui(`importacao/${prova.arquivo}.v${versao(prova)}.json`)
  const valor = manifesto(prova)
  const problemas = conferirImportacao(prova, valor)
  if (problemas.length) {
    console.error(problemas.join('\n'))
    process.exit(1)
  }
  saidas.push([alvo, formatar(alvo, valor)])
  const priv = aqui(`${prova.arquivo}.v${versao(prova)}.privado.json`)
  saidas.push([priv, formatar(priv, privado(prova))])
}
saidas.push([aqui('../vozes/simulados-construtor.elevenlabs.txt'), falas()])

/** As provas na composição vigente: o cadastro (`producao/preparar-cadastro.py`) lê só estes
 * arquivos; os de hoje ficam como histórico. */
const composicao = aqui('composicao.json')
saidas.push([
  composicao,
  formatar(
    composicao,
    PROVAS.map((prova) => {
      const molde = JSON.parse(readFileSync(aqui(`importacao/${prova.arquivo}.json`), 'utf8')) as {
        library: { slug: string }
        activities: { sourceNamespace: string; key: string }[]
      }
      return {
        id: molde.library.slug,
        faixa: 'construtor',
        versaoDoConteudo: versao(prova),
        arquivos: [`${prova.arquivo}.v${versao(prova)}.json`],
        substitui: [
          `${prova.arquivo}.json`,
          ...Array.from({ length: versao(prova) - 2 }, (_, i) => `${prova.arquivo}.v${i + 2}.json`),
        ],
        atividades: molde.activities.map(({ sourceNamespace, key }) => ({
          namespace: sourceNamespace,
          key,
        })),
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
console.log(check ? 'Simulados do Construtor em dia.' : `Gerados ${saidas.length} arquivos.`)
