// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`).
import {
  type Correcao,
  EM_BRANCO,
  missaoNoResumo,
  type NotaDoItem,
  type Questao,
  quantasAlternativas,
  type Simulado,
} from './modelo'
import { ehDeComputacao, quaisFaltam, valeTreinarEmComputacao } from './modelo-computacao'
import { JOGOS_DO_INVENTOR, jogoDaAulaDoInventor } from './modelo-inventor'

/** A nota de cada passo na revisão da pessoa (`notas-da-revisao.tsx`); null = falta dar. */
type Notas = readonly (NotaDoItem | null)[]

/**
 * Os textos e as contas da casca do Inventor (canvas do simulado do Inventor, 18/12/2026: `sim.py`
 * e `discursiva.py`). Puro, para o player e para os testes. O `modelo-inventor.tsx` (os jogos do
 * Básico) fica sem dependências porque o gerador das provas o importa.
 */

export const nn = (n: number) => String(n).padStart(2, '0')

/** O que separa o "como pensar" do "em símbolos" na explicação (o gerador junta assim). */
export const SEPARADOR_DOS_SIMBOLOS = '\n\nEm símbolos: '

/** "Como pensar" e, se houver, "Em símbolos" da explicação da correção. */
export function separarSimbolos(texto: string): { comoPensar: string; simbolos: string | null } {
  const k = texto.indexOf(SEPARADOR_DOS_SIMBOLOS)
  if (k < 0) return { comoPensar: texto.trim(), simbolos: null }
  return {
    comoPensar: texto.slice(0, k).trim(),
    simbolos: texto.slice(k + SEPARADOR_DOS_SIMBOLOS.length).trim() || null,
  }
}

/** O ritmo sugerido do fim de cada trecho: 150 min em 4 trechos = 38, 75, 113 e 150. */
export function ritmoDosTrechos(minutos: number, trechos: number): number[] {
  return Array.from({ length: trechos }, (_, t) => Math.round((minutos * (t + 1)) / trechos))
}

/** "2h30", "3h", "1h40", "45 minutos". */
export function duracaoDaProva(minutos: number): string {
  if (minutos < 60) return `${minutos} minutos`
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return m ? `${h}h${nn(m)}` : `${h}h`
}

/** O jogo do Básico do Inventor da aula, com o título ("jogo 08 · O que sobra?"). */
export function jogoDaAula(aula: number | null): Readonly<{ jogo: number; titulo: string }> | null {
  const jogo = jogoDaAulaDoInventor(aula)
  return jogo ? { jogo, titulo: JOGOS_DO_INVENTOR[jogo] ?? '' } : null
}

/** "Treinar: jogo 08 · O que sobra?" */
export function rotuloDoTreinoDoInventor(jogo: number): string {
  const titulo = JOGOS_DO_INVENTOR[jogo]
  return `Treinar: jogo ${nn(jogo)}${titulo ? ` · ${titulo}` : ''}`
}

// ── As questões que a criança vê (a questão em itens é uma só) ────────────────────────────

/**
 * Uma questão da prova como a criança conta: um passo (escolha ou número) ou os três itens da
 * questão em itens (a, b e c), que contam como uma questão só.
 */
export type Unidade = Readonly<{
  /** 1, 2, 3… */
  numero: number
  /** Os índices dos passos (um, ou os três itens). */
  passos: readonly number[]
  trecho: number
  itens: boolean
}>

export function unidadesDaProva(simulado: Simulado): Unidade[] {
  const unidades: Unidade[] = []
  for (const [i, questao] of simulado.questoes.entries()) {
    const primeiro = questao.item?.primeiro
    if (primeiro !== undefined && primeiro !== i) continue
    unidades.push({
      numero: unidades.length + 1,
      passos: primeiro === undefined ? [i] : [i, i + 1, i + 2],
      trecho: questao.trecho,
      itens: primeiro !== undefined,
    })
  }
  return unidades
}

/** A questão (unidade) de cada passo, pelo índice. */
export function unidadeDoPasso(unidades: readonly Unidade[]): number[] {
  const mapa: number[] = []
  for (const [u, unidade] of unidades.entries()) for (const p of unidade.passos) mapa[p] = u
  return mapa
}

/** O tema da questão sem o "(item a)" que o critério de cada item leva. */
export const temaSemItem = (tema: string | null) =>
  tema ? tema.replace(/\s*\(item [abc]\)\s*$/, '') : null

/** "Simulado da OBMEP, nível 1" (no celular, "Simulado da OBMEP"), "Simulado do Canguru"… */
export function tituloDaAbertura(simulado: Simulado, retrato: boolean): string {
  const obmep = /OBMEP\s*(\d)/i.exec(simulado.titulo)
  if (obmep) return retrato ? 'Simulado da OBMEP' : `Simulado da OBMEP, nível ${obmep[1]}`
  if (/canguru/i.test(simulado.titulo)) return 'Simulado do Canguru'
  return 'Hoje é dia de simulado'
}

/** A frase de cima, os cartões e o que o Zappy lê na abertura, com os números da prova. */
export function textosDaAberturaDoInventor(simulado: Simulado) {
  const unidades = unidadesDaProva(simulado)
  const total = unidades.length
  const trechos = simulado.trechos.length
  const porTrecho = simulado.trechos.map((_, t) => unidades.filter((u) => u.trecho === t).length)
  const iguais = porTrecho.every((n) => n === porTrecho[0])
  const fase = /(\dª fase)/.exec(simulado.titulo)?.[1]
  const comItens = unidades.some((u) => u.itens)
  const numeros = simulado.questoes.filter((q) => q.tipo === 'numero' && !q.item).length
  const escolhas = simulado.questoes.filter((q) => q.tipo === 'escolha').length
  const formato = comItens
    ? unidades.every((u) => u.itens)
      ? `${total} questões, cada uma com os itens a, b e c`
      : `${total} questões, algumas com os itens a, b e c`
    : numeros && escolhas
      ? `${total} questões, com ${quantasAlternativas(simulado)} alternativas ou com um número para escrever`
      : numeros
        ? `${total} questões com a resposta em número`
        : `${total} questões com ${quantasAlternativas(simulado)} alternativas`
  const computacao = simulado.materia === 'computacao'
  const abertura = computacao ? 'É a prova de Computação' : `É no formato da ${fase ?? 'prova'}`
  const subtitulo = `${abertura}: ${formato}, uma de cada vez. Ninguém diz se acertou até você entregar.`
  const cartoes: [string, string][] = [
    [
      trechos > 1
        ? `${total} questões, em ${trechos} trechos${iguais ? ` de ${porTrecho[0]}` : ''}`
        : `${total} questões`,
      trechos > 1 ? 'Entre um trecho e outro, uma pausa.' : 'Uma de cada vez, no seu tempo.',
    ],
    ['Conferi ou vou verificar?', 'Depois de responder, diga se já conferiu ou se é uma hipótese.'],
    [
      'O relógio é escolha sua',
      computacao
        ? `Leva uns ${duracaoDaProva(simulado.minutos)}. O tempo só aparece se você pedir.`
        : `A prova de verdade tem ${duracaoDaProva(simulado.minutos)}. Aqui o tempo só aparece se você pedir.`,
    ],
    [
      'A correção vem depois de entregar',
      'Até lá, dá para mudar qualquer resposta. O Zappy lê se você pedir.',
    ],
  ]
  const guardado = 'Dá para sair e continuar outro dia. Fica tudo guardado.'
  const ouvir = [
    tituloDaAbertura(simulado, false),
    subtitulo,
    ...cartoes.map(([a, b]) => `${a}${/[.?!]$/.test(a) ? '' : '.'} ${b}`),
    guardado,
  ]
  return { subtitulo, cartoes, guardado, ouvir }
}

// ── O que o Zappy lê ──────────────────────────────────────────────────────────────────────

const naFigura = (questao: Questao) =>
  questao.figura?.description ? [`Na figura: ${questao.figura.description}`] : []
const alternativasLidas = (questao: Questao) =>
  `${questao.alternativas.map((a) => `${a.letra}, ${a.label}`).join('. ')}.`

/**
 * O que o Zappy lê na questão: o enunciado, a figura descrita e as alternativas (na de número, o
 * convite ao teclado; no item, o contexto, a figura e a pergunta do item).
 */
export function leituraDaQuestaoDoInventor(questao: Questao, comFala: boolean): string[] {
  if (questao.item) {
    const convite =
      questao.tipo === 'explicacao'
        ? comFala
          ? 'Explique do seu jeito: escrevendo, desenhando ou falando.'
          : 'Explique do seu jeito: escrevendo ou desenhando.'
        : 'Escreva o número com o teclado da tela.'
    return [
      questao.item.contexto,
      ...naFigura(questao),
      `Item ${questao.item.letra}. ${questao.item.pergunta}`,
      convite,
    ]
  }
  if (questao.tipo === 'numero')
    return [questao.enunciado, ...naFigura(questao), 'Escreva o número com o teclado da tela.']
  return [questao.enunciado, ...naFigura(questao), alternativasLidas(questao)]
}

/**
 * O que o Zappy lê na correção: o enunciado, a certa, a sua (com o porquê) e o "Como pensar".
 * Nada do que a criança escreveu.
 */
export function leituraDaCorrecaoDoInventor(questao: Questao, corr: Correcao): string[] {
  const { comoPensar } = separarSimbolos(corr.comoPensar)
  const enunciado = questao.item
    ? [`Item ${questao.item.letra}. ${questao.item.pergunta}`]
    : [questao.enunciado]
  if (questao.tipo === 'explicacao')
    return [
      ...enunciado,
      ...(corr.respostaModelo ? [`Um jeito de resolver: ${corr.respostaModelo}`] : []),
    ]
  const branco = !corr.escolha || corr.escolha === EM_BRANCO
  const certa =
    questao.tipo === 'numero'
      ? corr.certaTexto
        ? [`A resposta: ${corr.certaTexto}.`]
        : []
      : (() => {
          const a = questao.alternativas.find((x) => x.id === corr.certa)
          return a ? [`A certa é a ${a.letra}: ${a.label}.`] : []
        })()
  const sua = branco
    ? []
    : corr.acertou
      ? ['Você acertou.']
      : [
          questao.tipo === 'numero'
            ? `Você escreveu ${corr.escolha}. ${corr.porque}`.trim()
            : `Você marcou ${questao.alternativas.find((a) => a.id === corr.escolha)?.letra ?? ''}. ${corr.porque}`.trim(),
        ]
  return [...enunciado, ...certa, ...sua, ...(comoPensar ? [`Como pensar: ${comoPensar}`] : [])]
}

// ── Entrega, pausa e resultado ────────────────────────────────────────────────────────────

/**
 * "Faltam 3 questões e 2 ficaram para verificar. Quer entregar mesmo assim?" (na questão em
 * itens, conta os itens).
 */
export function avisoDeEntregaDoInventor(
  simulado: Simulado,
  resp: readonly (string | null)[],
  verificar: number,
): string {
  const semResposta = simulado.questoes.flatMap((q, i) => (resp[i] ? [] : [q]))
  const itens = semResposta.filter((q) => q.item).length
  const questoes = semResposta.length - itens
  const nomes = [
    questoes ? `${questoes} ${questoes === 1 ? 'questão' : 'questões'}` : '',
    itens ? `${itens} ${itens === 1 ? 'item' : 'itens'}` : '',
  ]
    .filter(Boolean)
    .join(' e ')
  const falta = questoes + itens
  const partes = [
    falta
      ? ehDeComputacao(simulado)
        ? quaisFaltam(resp)
        : `${falta === 1 ? 'Falta' : 'Faltam'} ${nomes}`
      : '',
    verificar ? `${verificar} ${verificar === 1 ? 'ficou' : 'ficaram'} para verificar` : '',
  ].filter(Boolean)
  return `${partes.join(' e ')}. Quer entregar mesmo assim?`
}

/** "1 resposta ficou para verificar." / "Nenhuma resposta marcada para verificar." */
export function verificarNaPausa(n: number): string {
  return n
    ? `${n} ${n === 1 ? 'resposta ficou' : 'respostas ficaram'} para verificar.`
    : 'Nenhuma resposta marcada para verificar.'
}

/** "O que você conferiu e o que supôs": os acertos entre as conferidas e entre as supostas. */
export function conferiuESupos(
  simulado: Simulado,
  correcao: readonly Correcao[],
  conferidas: readonly boolean[],
  marcadas: readonly boolean[],
): [string, string] {
  const corrigiveis = simulado.questoes.flatMap((q, i) =>
    q.tipo === 'explicacao' || !correcao[i]?.escolha ? [] : [i],
  )
  const conferiu = corrigiveis.filter((i) => conferidas[i])
  const supos = corrigiveis.filter((i) => marcadas[i])
  const acertos = (lista: number[]) => lista.filter((i) => correcao[i]?.acertou).length
  return [
    conferiu.length
      ? `Das que você conferiu, acertou ${acertos(conferiu)} de ${conferiu.length}.`
      : 'Você não marcou nenhuma como conferida.',
    supos.length
      ? `Das que ficaram para verificar, acertou ${acertos(supos)} de ${supos.length}.`
      : 'Nenhuma ficou para verificar.',
  ]
}

/**
 * O "Vale treinar" do resultado: "3. Porcentagem · jogo 04", até `limite`, e "e mais N: veja na
 * correção"; acertou todas: "Nada. Você acertou todas!". Na prova com item c, a lista é a do Arquiteto
 * (`valeTreinarNoArquiteto`, com a nota que a pessoa se deu), depois do `conviteAComparar`.
 */
export function valeTreinarNoInventor(
  simulado: Simulado,
  correcao: readonly Correcao[],
  limite: number,
): string[] {
  if (ehDeComputacao(simulado)) return valeTreinarEmComputacao(simulado, correcao, limite)
  const unidades = unidadesDaProva(simulado)
  const daUnidade = unidadeDoPasso(unidades)
  const erradas = simulado.questoes.flatMap((questao, i) => {
    const c = correcao[i]
    if (questao.tipo === 'explicacao' || c?.acertou) return []
    const numero = unidades[daUnidade[i] ?? 0]?.numero ?? questao.numero
    const rotulo = questao.item ? `${numero}${questao.item.letra}` : `${numero}`
    const tema = temaSemItem(questao.tema) ?? `Questão ${numero}`
    const jogo = jogoDaAulaDoInventor(c?.aula)
    const treino = c?.jogo?.curto ?? (jogo ? `jogo ${nn(jogo)}` : null)
    return [`${rotulo}. ${tema}${treino ? ` · ${treino}` : missaoNoResumo(c)}`]
  })
  if (!erradas.length) return ['Nada. Você acertou todas!']
  const mais = erradas.length - limite
  return [...erradas.slice(0, limite), ...(mais > 0 ? [`e mais ${mais}: veja na correção`] : [])]
}

/**
 * Na 2ª fase, com os itens a e b todos certos e nenhuma nota dada no c: "Você acertou os 12 itens de
 * conta. Agora compare as suas 6 explicações." (null: há o que treinar ou a comparação já começou).
 */
export function conviteAComparar(
  simulado: Simulado,
  correcao: readonly Correcao[],
  notas: Notas,
): string | null {
  const passos = simulado.questoes.map((_, i) => i)
  const contas = passos.filter((i) => simulado.questoes[i]?.tipo !== 'explicacao')
  const explicadas = passos.filter((i) => simulado.questoes[i]?.tipo === 'explicacao')
  if (!explicadas.length || explicadas.some((i) => (notas[i] ?? null) !== null)) return null
  if (contas.some((i) => !correcao[i]?.acertou)) return null
  const acertou = contas.length === 1 ? 'o item de conta' : `os ${contas.length} itens de conta`
  const compare =
    explicadas.length === 1 ? 'a sua explicação' : `as suas ${explicadas.length} explicações`
  return `Você acertou ${acertou}. Agora compare ${compare}.`
}

/** A soma da 2ª fase: "106 de 120 pontos" (a vale 4, b vale 6 e c, a nota que a pessoa se deu). */
export function somaDaSegundaFase(
  simulado: Simulado,
  correcao: readonly Correcao[],
  notas: Notas,
): string {
  let pontos = 0
  let total = 0
  for (const [i, { item, tipo }] of simulado.questoes.entries()) {
    if (!item) continue
    const vale = PONTOS_DO_ITEM[item.letra]
    total += vale
    if (tipo === 'explicacao') pontos += notas[i] ?? 0
    else if (correcao[i]?.acertou) pontos += vale
  }
  return `${pontos} de ${total} pontos`
}

/** A rubrica do item c em níveis: "10 pontos: …" → { pontos: '10 pts', texto: '…' }. */
export function rubricaEmNiveis(rubrica: readonly string[]) {
  return rubrica.map((linha) => {
    const achado = /^(\d+)\s*pontos?\s*:\s*([\s\S]+)$/i.exec(linha.trim())
    return achado
      ? {
          pontos: achado[1] === '0' ? '0' : `${achado[1]} pts`,
          texto: (achado[2] as string).trim(),
        }
      : { pontos: '', texto: linha.trim() }
  })
}

/** Os pontos de cada item da 2ª fase (a, b e c), como a prova conta. */
export const PONTOS_DO_ITEM = { a: 4, b: 6, c: 10 } as const
