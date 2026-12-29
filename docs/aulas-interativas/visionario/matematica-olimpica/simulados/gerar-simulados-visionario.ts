/**
 * Gera as quatro provas do Visionário na versão 2 (o simulado do canvas do Visionário,
 * https://claude.ai/artifact/Q4SV2Rc4w4FNisEGpLpxb8): `importacao/*.v2.json`, `*.v2.privado.json`
 * (o gabarito editorial) e as falas do Zappy em `../vozes/simulados-visionario.elevenlabs.txt`. As
 * questões ficam em `provas/*.ts`: de escolha (cinco alternativas e o branco), de número (o teclado
 * da tela) ou, na 2ª fase da OBMEP, em itens (a e b de número; c um argumento ou um limite em três
 * partes com os rótulos da questão, com a nota que a pessoa se dá), cada item um passo, agrupados
 * pela família `simulado-visionario:<prova>:treino-<nível>-<jogo>:qN:a|b|c`, em que o trecho do treino diz
 * o jogo que o botão “Treinar” da correção abre.
 *
 * Toda questão leva, na correção: o porquê e o TIPO de cada errada (`errorKindByChoiceId`, os erros
 * típicos com `kind`), dois caminhos (`explanation` pelo caso e `alternatePath`), o "E se…?"
 * (`variation`) e, no item c, duas respostas para comparar (`comparison`). O Visionário acrescenta
 * as três faixas da estimativa (`config.estimate`, com a certa em `solution.estimateBand`), o
 * Investigue (`solution.investigate`, só os tipos do core) e os rótulos das partes do item c
 * (`config.partPrompts`).
 *
 * Os arquivos de hoje (`importacao/<prova>.json`) ficam como histórico e servem de molde para os
 * campos que não mudam (biblioteca, registro, aplicação). `--check` só confere se tudo está em dia
 * e se cada questão segue o padrão.
 *
 * Rodar da raiz: `bun docs/aulas-interativas/visionario/matematica-olimpica/simulados/gerar-simulados-visionario.ts`.
 */

import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { deriveCompletionPolicy } from '../../../../../packages/core/src/activity-attempts'
import { trechoDoTreino } from '../../../../../packages/core/src/activity-games/jogos-de-matematica'
import { JOGO_DA_AULA_DO_VISIONARIO } from '../../../../../packages/core/src/activity-games/visionario-basico'
import {
  ActivityInteractionFigureSchema,
  ActivityInvestigateSchema,
} from '../../../../../packages/core/src/activity-interactions'
import { justificationPartsAnswer } from '../../../../../packages/core/src/activity-interactions/explained-answer'
import { ActivityPublicationContentSchema } from '../../../../../packages/core/src/activity-library/content'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../../../../../packages/core/src/activity-library/learner'
import { materializeActivityManifestContent } from '../../../../../packages/core/src/activity-manifests/conversion'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests/schemas'
import {
  type ESe,
  type FiguraDaQuestao,
  type ItemDeNumero,
  type ItemExplicado,
  NOTAS_DO_ITEM_C,
  type OutroCaminho,
  PONTOS_DOS_ITENS,
  type ProvaDoVisionario,
  type QuestaoDaProva,
  type QuestaoDeEscolha,
  type QuestaoDeNumero,
  type QuestaoEmItens,
  TIPO_NO_CORE,
} from './provas/tipos'

const check = process.argv.includes('--check')
/** `SIMULADOS_SO=obmep-2-fase-1,…` confere só essas provas (para escrever uma prova de cada vez). */
const so = process.env.SIMULADOS_SO?.split(',').filter(Boolean)
/** As quatro provas, na ordem do percurso; a que ainda não foi escrita fica de fora. */
const ARQUIVOS = [
  ['obmep-3-fase-1', 'OBMEP_3_FASE_1'],
  ['obmep-3-fase-2', 'OBMEP_3_FASE_2'],
  ['canguru-j', 'CANGURU_J'],
  ['canguru-s', 'CANGURU_S'],
] as const
const carregadas: ProvaDoVisionario[] = []
for (const [arquivo, nome] of ARQUIVOS) {
  const fonte = new URL(`./provas/${arquivo}.ts`, import.meta.url)
  if (!existsSync(fonte)) continue
  const modulo = (await import(fonte.href)) as Record<string, ProvaDoVisionario>
  const prova = modulo[nome]
  if (!prova) throw new Error(`provas/${arquivo}.ts não exporta ${nome}.`)
  carregadas.push(prova)
}
const PROVAS: readonly ProvaDoVisionario[] = carregadas.filter(
  (prova) => prova.questoes.length > 0 && (!so || so.includes(prova.arquivo)),
)
const ehNumero = (q: QuestaoDaProva): q is QuestaoDeNumero => q.tipo === 'numero'
const ehItens = (q: QuestaoDaProva): q is QuestaoEmItens => q.tipo === 'itens'
const ehEscolha = (q: QuestaoDaProva): q is QuestaoDeEscolha => !ehNumero(q) && !ehItens(q)
const LETRAS = ['a', 'b', 'c', 'd', 'e'] as const
const ITENS = ['a', 'b', 'c'] as const
const BRANCO = 'Deixar esta questão em branco'

const aqui = (caminho: string) => fileURLToPath(new URL(caminho, import.meta.url))
const biome = aqui('../../../../../node_modules/@biomejs/biome/bin/biome')
/** "409 600" não se parte no fim da linha: o espaço do milhar não quebra. */
const milharJunto = (texto: string) => texto.replace(/(?<=\d) (?=\d{3}(?!\d))/g, '\u00a0')
function formatar(path: string, value: unknown) {
  const texto = milharJunto(`${JSON.stringify(value, null, 2)}\n`)
  const formatted = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(texto),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (formatted.exitCode !== 0)
    throw new Error(`Não foi possível formatar: ${new TextDecoder().decode(formatted.stderr)}`)
  return new TextDecoder().decode(formatted.stdout)
}

const nn = (n: number) => String(n).padStart(2, '0')
const palavras = (s: string) => s.split(/\s+/).filter(Boolean).length
const caminho = (outro: OutroCaminho) => ({ label: outro.rotulo, text: outro.texto })
const variacao = (eSe: ESe) => ({ prompt: eSe.pergunta, answer: eSe.resposta })
/** O enunciado de um item da 2ª fase: o contexto e a pergunta do item ("a) …"). */
const enunciadoDoItem = (q: QuestaoEmItens, k: 0 | 1 | 2) =>
  `${q.enunciado}\n\n${ITENS[k]}) ${q.itens[k].pergunta}`

/** O padrão do canvas, conferido em cada questão. */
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
}

/** Os dois caminhos e o "E se…?" da correção, em toda questão. */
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
    erros.push(
      `${onde}: a resposta precisa ser um inteiro de 0 a 9999 (o teclado tem 4 algarismos).`,
    )
  if (q.erros.length < 1 || q.erros.length > 3) erros.push(`${onde}: de 1 a 3 erros típicos.`)
  const valores = q.erros.map((e) => e.valor)
  if (new Set(valores).size !== valores.length || valores.includes(q.resposta))
    erros.push(`${onde}: erros típicos repetidos ou iguais à resposta.`)
  if (q.erros.some((e) => !e.porque.trim())) erros.push(`${onde}: erro típico sem porquê.`)
  if (q.erros.some((e) => !e.tipo)) erros.push(`${onde}: erro típico sem tipo.`)
}

function conferirItens(q: QuestaoEmItens, onde: string, erros: string[]) {
  for (const k of [0, 1] as const) {
    const item = q.itens[k]
    conferirNumero(item, `${onde} · item ${ITENS[k]}`, erros)
    if (palavras(enunciadoDoItem(q, k)) > 45)
      erros.push(`${onde} · item ${ITENS[k]}: contexto e item com mais de 45 palavras.`)
  }
  const c = q.itens[2]
  if (palavras(enunciadoDoItem(q, 2)) > 45)
    erros.push(`${onde} · item c: contexto e item com mais de 45 palavras.`)
  for (const parte of ['afirmacao', 'porque', 'conferi'] as const)
    if (!c.respostaModelo[parte]?.trim())
      erros.push(`${onde} · item c: falta a parte "${parte}" da resposta-modelo.`)
  for (const nivel of ['dez', 'seis', 'dois', 'zero'] as const)
    if (!c.rubrica[nivel]?.trim()) erros.push(`${onde} · item c: falta o nível "${nivel}".`)
  if (c.comparar.respostas.some((r) => !r.trim()) || !c.comparar.porque.trim())
    erros.push(`${onde} · item c: faltam as duas respostas para comparar e o porquê.`)
  if (c.comparar.respostas[0].trim() === c.comparar.respostas[1].trim())
    erros.push(`${onde} · item c: as duas respostas para comparar são iguais.`)
  if (
    c.partes.length !== 3 ||
    new Set(c.partes.map((parte) => parte.rotulo)).size !== 3 ||
    c.partes.some(
      (parte) =>
        !parte.rotulo.trim() ||
        parte.rotulo.length > 60 ||
        !parte.dica.trim() ||
        parte.dica.length > 160,
    )
  )
    erros.push(`${onde} · item c: três partes com rótulos diferentes (até 60) e dicas (até 160).`)
  if (modelo(c).length > 4000) erros.push(`${onde} · item c: a resposta-modelo passa de 4000.`)
  conferirInvestigue(c.investigue, `${onde} · item c`, erros)
  conferirCorrecao(
    { comoPensar: modelo(c), outroCaminho: c.outroCaminho, eSe: q.eSe },
    `${onde} · item c`,
    erros,
  )
}

/** Os rótulos das partes do item c, como o core os lê (`partPrompts`). */
const rotulosDasPartes = (c: ItemExplicado) =>
  c.partes.map((parte) => ({ label: parte.rotulo, placeholder: parte.dica }))

/** A resposta-modelo do item c, nas três partes com os rótulos da questão. */
const modelo = (c: ItemExplicado) =>
  justificationPartsAnswer(
    {
      claim: c.respostaModelo.afirmacao,
      reason: c.respostaModelo.porque,
      check: c.respostaModelo.conferi,
    },
    rotulosDasPartes(c),
  )

/** O Investigue precisa ser um dos tipos do core, com o valor da questão dentro do controle. */
function conferirInvestigue(spec: unknown, onde: string, erros: string[]) {
  if (spec === undefined) return
  const lido = ActivityInvestigateSchema.safeParse(spec)
  if (!lido.success) erros.push(`${onde}: Investigue inválido (${lido.error.issues[0]?.message}).`)
}

/**
 * O "como pensar" começa pelo caso: fórmulas só no outro caminho. De 15 a 17 anos o enunciado já
 * fala em f(x), x e y quando a questão pede, então a letra da própria questão pode aparecer no
 * caminho pelo caso; a potência escrita (`^`) e a combinação (`C(`) não.
 */
const ALGEBRA = /C\(|\^/u

function conferirFigura(figura: FiguraDaQuestao, onde: string, erros: string[]) {
  const lida = ActivityInteractionFigureSchema.safeParse({
    kind: 'explorador',
    title: figura.titulo,
    description: figura.descricao,
    desenho: figura.desenho,
    valores: figura.valores,
  })
  if (!lida.success) erros.push(`${onde}: figura inválida (${lida.error.issues[0]?.message}).`)
}

function conferirEstimativa(q: QuestaoDeEscolha, onde: string, erros: string[]) {
  if (!q.estimativa) return
  const { faixas, certa } = q.estimativa
  if (faixas.length !== 3 || new Set(faixas).size !== 3)
    erros.push(`${onde}: três faixas da estimativa, diferentes.`)
  if (faixas.some((faixa) => !faixa.trim() || faixa.length > 60))
    erros.push(`${onde}: faixa da estimativa vazia ou com mais de 60 caracteres.`)
  if (![0, 1, 2].includes(certa)) erros.push(`${onde}: a faixa certa é 0, 1 ou 2.`)
}

function conferir(prova: ProvaDoVisionario): string[] {
  const erros: string[] = []
  const contagem = [0, 0, 0, 0, 0]
  let escolhas = 0
  prova.questoes.forEach((q: QuestaoDaProva, i) => {
    const onde = `${prova.arquivo} · questão ${i + 1}`
    if (q.aula < 1 || q.aula > 42 || !JOGO_DA_AULA_DO_VISIONARIO[q.aula])
      erros.push(`${onde}: aula fora do curso (1–42).`)
    conferirFigura(q.figura, onde, erros)
    if (ehItens(q)) {
      conferirItens(q, onde, erros)
      for (const item of q.itens.slice(0, 2) as ItemDeNumero[])
        if (ALGEBRA.test(item.comoPensar))
          erros.push(`${onde}: "como pensar" com álgebra (use o outro caminho).`)
      return
    }
    if (palavras(q.enunciado) > 30) erros.push(`${onde}: enunciado com mais de 30 palavras.`)
    if (ehNumero(q)) conferirNumero(q, onde, erros)
    else {
      escolhas++
      contagem[q.certa] = (contagem[q.certa] ?? 0) + 1
      conferirEscolha(q, onde, erros)
      conferirEstimativa(q, onde, erros)
      conferirInvestigue(q.investigue, onde, erros)
    }
    if (ALGEBRA.test(q.comoPensar))
      erros.push(`${onde}: "como pensar" com álgebra ou fórmula (use o outro caminho).`)
    conferirCorrecao(q, onde, erros)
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

function interacaoDeNumero(
  q: Pick<QuestaoDeNumero, 'resposta' | 'erros' | 'unidade' | 'comoPensar'> & {
    outroCaminho?: OutroCaminho
    eSe?: ESe
  },
) {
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
      misreads: q.erros.map((e) => ({
        value: e.valor,
        feedback: e.porque,
        kind: TIPO_NO_CORE[e.tipo],
      })),
      explanation: q.comoPensar,
      ...(q.outroCaminho ? { alternatePath: caminho(q.outroCaminho) } : {}),
      ...(q.eSe ? { variation: variacao(q.eSe) } : {}),
    },
  }
}

function interacaoExplicada(c: ItemExplicado, eSe: ESe) {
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
      alternatePath: caminho(c.outroCaminho),
      variation: variacao(eSe),
      comparison: {
        answers: c.comparar.respostas,
        better: c.comparar.melhor,
        why: c.comparar.porque,
      },
      ...(c.investigue ? { investigate: c.investigue } : {}),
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
    },
    solution: {
      answerId: LETRAS[q.certa],
      feedbackByChoiceId: feedback,
      explanation: q.comoPensar,
      errorKindByChoiceId: tipos,
      alternatePath: caminho(q.outroCaminho),
      variation: variacao(q.eSe),
      ...(q.estimativa ? { estimateBand: q.estimativa.certa } : {}),
      ...(q.investigue ? { investigate: q.investigue } : {}),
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

type Passo = { key: string; tema: string; passo: Record<string, unknown> }

/** Os passos da prova: um por questão; na questão em itens, um por item (a, b e c). */
function passos(prova: ProvaDoVisionario): Passo[] {
  const lista: Passo[] = []
  prova.questoes.forEach((q, i) => {
    const learning = (sufixo: string, item: string) => ({
      skillKey: `visionario-aula-${nn(q.aula)}`,
      problemFamilyKey: `simulado-visionario:${prova.arquivo}${trechoDoTreino(q.treino)}${sufixo}`,
      purpose: 'assessment',
      domain: 'common',
      sourceItemId: `exam.mo.${prova.arquivo}.v2.${i + 1}${item}`,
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
                  ? interacaoExplicada(item as ItemExplicado, q.eSe)
                  : interacaoDeNumero(item as ItemDeNumero)),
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
  activities: [{ contentVersion: number; content: Record<string, unknown> & Molde['content'] }]
  content: {
    criteria: Record<string, unknown>[]
    objectives: (Record<string, unknown> & { criterionKeys: string[] })[]
    variants: (Record<string, unknown> & { steps: unknown[] })[]
    learning: Record<string, unknown>
  }
}

function manifesto(prova: ProvaDoVisionario) {
  const molde = JSON.parse(readFileSync(aqui(`importacao/${prova.arquivo}.json`), 'utf8')) as Molde
  const atividade = molde.activities[0]
  const n = prova.questoes.length
  const canguru = prova.arquivo.includes('canguru')
  const emItens = prova.questoes.some(ehItens)
  const minutos = canguru ? 100 : emItens ? 180 : 150
  const numericas = prova.questoes.some(ehNumero)
  const aulas = [...new Set(prova.questoes.map((q) => `visionario-aula-${nn(q.aula)}`))].sort()
  const criterio = atividade.content.criteria[0] ?? {}
  const variante = atividade.content.variants[0] ?? { steps: [] }
  const todos = passos(prova)
  const trechos = prova.pausas.length + 1
  const descricao = canguru
    ? `Simulado autoral no formato do ${prova.titulo}, na linguagem do Visionário: ${n} questões em 3 blocos, com figura, folha de consulta, estimativa antes da conta, plano da prova e do dia, duas voltas e leitura pelo Zappy. Os pontos e o desconto do Canguru ficam só no relatório. Não é prova oficial nem tem nota de corte.`
    : emItens
      ? `Simulado autoral no formato da prova ${prova.titulo}: ${n} questões com figura, cada uma com os itens a e b (resposta em número) e c (um argumento ou um limite em três partes, escrito, desenhado ou falado, revisado pela própria pessoa com os critérios), com a folha de consulta à mão. Até 20 pontos por questão. Não é prova oficial nem tem nota de corte.`
      : `Simulado autoral no formato da prova ${prova.titulo}: ${n} questões com figura${numericas ? ' e resposta em número' : ''}, em ${trechos} trechos com pausa, folha de consulta, estimativa antes da conta, plano da prova e do dia, duas voltas e leitura pelo Zappy. A correção traz dois caminhos, o que cada engano indica, um "E se…?" e, em algumas, um valor para mexer. Não é prova oficial nem tem nota de corte.`
  const instrucoes = emItens
    ? `São ${n} questões, cada uma com os itens a, b e c, em trechos com pausa. Nos itens a e b a resposta é um número, no teclado da tela. No item c, monte a resposta nas três partes que a questão pede, do seu jeito: escrevendo, desenhando ou falando, e revise com os critérios antes de guardar. A folha de consulta fica no topo e consultar não tira ponto. O Zappy lê cada item. A correção aparece depois de entregar. A prova de verdade tem ${minutos / 60} horas.`
    : `São ${n} questões, em ${trechos} trechos com uma pausa entre eles. Antes de começar, escolha o seu plano: na ordem ou em duas voltas, a meta de tempo por trecho e quanto fazer hoje. A folha de consulta fica no topo e consultar não tira ponto. Estime antes da conta, risque as alternativas que descartar e diga como conferiu cada resposta; se pular, diga por quê.${numericas ? ' A resposta em número vai no teclado da tela.' : ''} No fim, você escolhe o que o adulto vê. A correção aparece depois de entregar. A prova de verdade tem ${minutos} minutos.`
  return {
    ...molde,
    contentVersion: 2,
    library: { ...molde.library, description: descricao },
    activities: [
      {
        ...atividade,
        contentVersion: 2,
        content: {
          ...atividade.content,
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
          learning: { ...atividade.content.learning, skillKeys: aulas },
          variants: [{ ...variante, estimatedMinutes: minutos, steps: todos.map((p) => p.passo) }],
        },
      },
    ],
  }
}

function privado(prova: ProvaDoVisionario) {
  return {
    id: prova.arquivo,
    titulo: prova.titulo,
    band: 'visionario',
    versao: 2,
    questoes: prova.questoes.length,
    pausas: prova.pausas,
    items: prova.questoes.map((q, i) => ({
      numero: i + 1,
      tema: q.tema,
      aula: q.aula,
      jogo: JOGO_DA_AULA_DO_VISIONARIO[q.aula],
      ...(q.treino ? { treino: q.treino } : {}),
      prompt: q.enunciado,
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

/** O que o Zappy lê: o enunciado, a figura e as alternativas (ou o item) de cada questão. */
function falas() {
  const linhas: string[] = []
  for (const prova of PROVAS)
    for (const q of prova.questoes) {
      if (ehItens(q)) {
        linhas.push(`[warm, playful voice] ${q.enunciado}`)
        linhas.push(`[warm, clear voice] Na figura: ${q.figura.descricao}`)
        q.itens.forEach((item, k) => {
          linhas.push(`[warm, clear voice] Item ${ITENS[k]}. ${item.pergunta}`)
        })
        linhas.push(
          `[warm, clear voice] No item c, responda em três partes: ${q.itens[2].partes.map((parte) => parte.rotulo).join('; ')}.`,
        )
        continue
      }
      linhas.push(`[warm, playful voice] ${q.enunciado}`)
      linhas.push(`[warm, clear voice] Na figura: ${q.figura.descricao}`)
      if (ehEscolha(q))
        linhas.push(
          `[warm, clear voice, reading options slowly] ${q.alternativas.map((a, k) => `${'ABCDE'[k]}, ${a}`).join('. ')}.`,
        )
      if (ehEscolha(q) && q.estimativa)
        linhas.push(
          `[warm, clear voice] Antes da conta: quanto deve dar? ${q.estimativa.faixas.join('; ')}.`,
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
function conferirImportacao(prova: ProvaDoVisionario, valor: unknown): string[] {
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
  const total = passos(prova).length
  if (crianca?.steps.length !== total) erros.push(`${prova.arquivo}: o número de passos não bate.`)
  for (const step of crianca?.steps ?? []) {
    const tipo = step.workspace.kind === 'interactive' ? step.workspace.interaction.kind : null
    if (
      step.workspace.kind !== 'interactive' ||
      (tipo !== 'choice' && tipo !== 'numeric' && tipo !== 'justification')
    ) {
      erros.push(`${prova.arquivo}: passo que não é de escolha, número nem explicação.`)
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
  const correcao = toActivityAssessmentReview(content, variante.id)
  if (correcao.length !== total)
    erros.push(`${prova.arquivo}: a correção não cobre todos os passos.`)
  for (const [i, passo] of correcao.entries()) {
    const onde = `${prova.arquivo} · passo ${i + 1}`
    if (passo.answerId !== null && (!passo.errorKindByChoiceId || !passo.feedbackByChoiceId))
      erros.push(`${onde}: a correção não leva o porquê e o tipo de cada errada.`)
    if (passo.answerId !== null && (!passo.alternatePath || !passo.variation))
      erros.push(`${onde}: a correção não leva os dois caminhos e o "E se…?".`)
    if (passo.rubric && (!passo.comparison || !passo.alternatePath || !passo.variation))
      erros.push(`${onde}: o item c não leva a comparação, o outro caminho e o "E se…?".`)
  }
  // A faixa certa da estimativa só sai na correção; as faixas, na questão.
  const comFaixas = (crianca?.steps ?? []).filter(
    (step) =>
      step.workspace.kind === 'interactive' &&
      step.workspace.interaction.kind === 'choice' &&
      step.workspace.interaction.config.estimate,
  ).length
  if (comFaixas !== correcao.filter((passo) => passo.estimateBand !== undefined).length)
    erros.push(`${prova.arquivo}: as faixas da estimativa e as faixas certas não batem.`)
  return erros
}

const saidas: [string, string][] = []
for (const prova of PROVAS) {
  const alvo = aqui(`importacao/${prova.arquivo}.v2.json`)
  const valor = manifesto(prova)
  const problemas = conferirImportacao(prova, valor)
  if (problemas.length) {
    console.error(problemas.join('\n'))
    process.exit(1)
  }
  saidas.push([alvo, formatar(alvo, valor)])
  const priv = aqui(`${prova.arquivo}.v2.privado.json`)
  saidas.push([priv, formatar(priv, privado(prova))])
}
saidas.push([aqui('../vozes/simulados-visionario.elevenlabs.txt'), falas()])

/** As provas v2 na composição vigente: o cadastro (`producao/preparar-cadastro.py`) lê só estes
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
        faixa: 'visionario',
        versaoDoConteudo: 2,
        arquivos: [`${prova.arquivo}.v2.json`],
        substitui: [`${prova.arquivo}.json`],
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
console.log(
  check
    ? `Simulados do Visionário em dia (${PROVAS.map((prova) => prova.arquivo).join(', ')}).`
    : `Gerados ${saidas.length} arquivos (${PROVAS.map((prova) => prova.arquivo).join(', ')}).`,
)
