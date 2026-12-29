/**
 * O jeito curto de escrever uma missão do computador das atividades. Quem escreve pensa no pedido,
 * nos passos e na resposta; `montar` devolve a interação completa que a plataforma lê.
 *
 * Exemplo de passo: `['Copiar da Nuvem', 'Arquivos', 'Abra a Nuvem…', 'Procure…', 'copiou:hoje']`.
 * Exemplo de ação: `'copiar hoje'` (a chave, um espaço e o valor).
 * As chaves de `feito` e de `confere` são as de `fatos`, em
 * `packages/core/src/activity-games/explorador/simulador/conferencia.ts`.
 */
import {
  dinheiroDo,
  type PainelDaMissao,
  painelDe,
  type SimConfig,
  totalDoCarrinho,
  valorNoPeriodo,
} from './nucleo'

export type Faixa = SimConfig['band']
export type Programa = SimConfig['apps'][number]
export type Arquivo = SimConfig['files'][number]
export type Pagina = SimConfig['pages'][number]

/** O título (até 40 letras), o programa, o que o Zappy diz, a dica e as chaves do passo feito. */
export type Passo = [
  titulo: string,
  programa: Programa | '',
  fala: string,
  dica: string,
  feito: string,
]
/** A chave, o que vale, a dica de quem não chegou e a frase de cada engano conhecido. */
export type Regra = [
  chave: string,
  vale: string | readonly string[],
  dica: string,
  enganos?: Record<string, string>,
]

export interface Pergunta {
  /** Sem id, a primeira é `fim` e as outras `p1`, `p2`. */
  id?: string
  texto: string
  opcoes: string[]
  /** A posição da resposta certa. */
  certa: number
  dica: string
  enganos?: Record<string, string>
  /** A figura de cada resposta. */
  desenhos?: string[]
  /** As respostas ficam no próprio programa: o termômetro, a loja, os lugares vazios. */
  dentro?: boolean
  /** Refaz a conta pelos dados da missão. O validador compara com a resposta certa. */
  conta?: (x: Contas) => number | string
}

export interface Missao {
  demonstracao?: string
  nome: string
  /** O pedido inteiro, para quem abre a missão. */
  fala: string
  dica: string
  /** Os programas, separados por vírgula, na ordem em que aparecem. */
  apps: string
  arquivos?: Arquivo[]
  paginas?: Pagina[]
  painel?: PainelDaMissao
  /** Faísca e Explorador: as palavras (ou figuras) da busca, prontas para tocar. */
  palavras?: { nome: string; art?: string }[]
  /** Explorador: os nomes prontos para o arquivo. */
  nomes?: string[]
  /** A missão começa com a internet desligada. */
  semInternet?: boolean
  desenho?: SimConfig['draw']
  escrever?: SimConfig['write']
  oficina?: SimConfig['workshop']
  estudo?: SimConfig['estudo']
  lab?: SimConfig['lab']
  comparacaoOrientada?: boolean
  parteDemonstracao?: 1 | 2
  treinoLivre?: string
  montagemLivre?: SimConfig['montagemLivre']
  fluxo?: SimConfig['flow']
  digitacao?: SimConfig['typing']
  slides?: SimConfig['slides']
  recado?: SimConfig['mail']
  perguntas?: Pergunta[]
  passos?: Passo[]
  /** O exemplo que resolve. As respostas das perguntas entram sozinhas no fim. */
  faz: string[]
  confere?: Regra[]
  /** O que se aprendeu, dito quando a rodada termina. */
  fim: string
}

/** Uma parada do mapa: três rodadas em cada um dos três níveis. */
export interface Parada {
  nome: string
  /** Para a equipe e a família: do que a parada trata. */
  sobre: string
  /** O que a pessoa mostra que sabe fazer ao terminar. */
  aprende: string
  /** Uma conversa para ter fora da tela. */
  casa: string
  /** As habilidades da BNCC, uma por nível ou a mesma nos três. */
  bncc: string | [string, string, string]
  niveis: [Rodadas, Rodadas, Rodadas]
}
export type Rodadas = [Missao, Missao, Missao]

/** As contas da missão, para conferir a resposta a partir dos dados que aparecem na tela. */
export interface Contas {
  /** O laboratório inteiro. */
  painel: PainelDaMissao | null
  largura: number
  altura: number
  area: number
  volta: number
  /** Dias do clima. */
  min(dia: number): number
  max(dia: number): number
  variou(dia: number): number
  /** Quantos votos cada opção tem no fim, e todos juntos. */
  votos(opcao: number): number
  todos: number
  /** O total de um carrinho com tantas unidades. */
  carrinho(loja: number, quantidade?: number): number
  /** O valor depois de `n` períodos. */
  periodo(n: number, composto?: boolean): number
  /** Uma célula da tabela: linha e coluna de números, a partir do zero. */
  celula(linha: number, coluna?: number): number
  coluna(coluna?: number): number[]
  soma(coluna?: number): number
  /** O caixa depois de todos os momentos do investimento, e o valor de cada um. */
  caixa: number
  momentos: number[]
  /** O número da manchete de uma edição e o do texto dela. */
  taxa(edicao: number): number
  preco(edicao: number): number
  /** Os formatos da lista "Já testei", na ordem em que entraram, com o lado maior primeiro. */
  testados: { largura: number; altura: number; area: number; volta: number }[]
  saldo: number
}

export function contasDe(c: SimConfig, feito: Record<string, string>): Contas {
  const p = painelDe(c)
  const e = <T extends PainelDaMissao['tipo']>(tipo: T) => {
    if (p?.tipo !== tipo) throw Error(`A conta usa ${tipo}, e a missão "${c.title}" não tem.`)
    return p as Extract<PainelDaMissao, { tipo: T }>
  }
  const dia = (i: number) => {
    const d = e('clima').dias[i]
    if (d?.min === undefined || d.max === undefined) throw Error(`Sem o dia ${i} em "${c.title}".`)
    return { min: d.min, max: d.max }
  }
  const coluna = (n = 0) => e('tabela').linhas.map((l) => l.valores[n] ?? Number.NaN)
  const votos = (i: number) => {
    const v = e('votos')
    return (v.ja[i] ?? 0) + v.fila.filter((x) => x.opcao === i).length
  }
  const [largura, altura] = [Number(feito.lado ?? 1), Number(feito.altura ?? 1)]
  return {
    painel: p,
    largura,
    altura,
    area: largura * altura,
    volta: 2 * (largura + altura),
    min: (i) => dia(i).min,
    max: (i) => dia(i).max,
    variou: (i) => dinheiroDo(dia(i).max - dia(i).min),
    votos,
    get todos() {
      return e('votos').opcoes.reduce((t, _, i) => t + votos(i), 0)
    },
    carrinho: (loja, quantidade = 1) => totalDoCarrinho(e('carrinhos'), loja, quantidade),
    periodo: (n, composto) => valorNoPeriodo(e('periodos'), n, composto),
    celula: (linha, n = 0) => coluna(n)[linha] ?? Number.NaN,
    coluna,
    soma: (n = 0) => dinheiroDo(coluna(n).reduce((t, x) => t + x, 0)),
    get caixa() {
      return dinheiroDo(e('momentos').itens.reduce((t, x) => t + x.valor, 0))
    },
    get momentos() {
      return e('momentos').itens.map((x) => x.valor)
    },
    taxa: (i) => numeroDe(e('jornal').edicoes[i]?.manchete),
    preco: (i) => numeroDe(e('jornal').edicoes[i]?.texto),
    testados: Object.keys(feito)
      .filter((k) => k.startsWith('testou:'))
      .map((k) => {
        const [a = 0, b = 0] = k.slice(7).split('x').map(Number)
        return { largura: a, altura: b, area: a * b, volta: 2 * (a + b) }
      }),
    get saldo() {
      return e('pix').saldo
    },
  }
}

/** O primeiro número do texto, com o ponto do milhar e a vírgula dos centavos: "R$ 1.000", "665,50". */
const numeroDe = (texto = '') => {
  const achou = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/.exec(texto)
  if (!achou) throw Error(`Sem número em "${texto}".`)
  return Number(achou[0].replaceAll('.', '').replace(',', '.'))
}

const dois = (acao: string): [string, string] => {
  const corte = acao.indexOf(' ')
  if (corte < 0) return [acao, '']
  // A chave leva o destino ("salvar:pc"); o resto da frase é o valor, com os espaços dela.
  return [acao.slice(0, corte), acao.slice(corte + 1)]
}
const feitos = (texto: string) =>
  texto.split(' + ').map((x) => {
    const corte = x.indexOf('=')
    return corte < 0 ? { key: x } : { key: x.slice(0, corte), is: x.slice(corte + 1) }
  })
const enganos = (e?: Record<string, string>) =>
  e ? { when: Object.entries(e).map(([is, say]) => ({ is, say })) } : {}

export interface Interacao {
  version: 1
  kind: 'faisca_game'
  prompt: string
  hints: string[]
  config: Record<string, unknown> & { id: string; title: string; help: string }
  solution: Record<string, unknown> & { id: string; explanation: string }
}

/** A interação completa, com o id da rodada. */
export function montar(m: Missao, faixa: Faixa, id: string): Interacao {
  const perguntas = (m.perguntas ?? []).map((p, i) => ({ ...p, id: p.id ?? (i ? `p${i}` : 'fim') }))
  const certa = (p: Pergunta) => {
    const texto = p.opcoes[p.certa]
    if (texto === undefined) throw Error(`"${m.nome}": a pergunta não tem a resposta ${p.certa}.`)
    return texto
  }
  const respondidas = m.faz.filter((x) => x.startsWith('campo:')).map((x) => dois(x)[0].slice(6))
  const config = {
    mechanic: 'simulador',
    version: 1,
    id,
    band: faixa,
    title: m.nome,
    goal: m.fala,
    help: m.dica,
    apps: m.apps.split(',').map((x) => x.trim()),
    model: m.paginas && !m.painel ? 'pesquisa' : 'desktop',
    data: [],
    labels: [],
    files: m.arquivos ?? [],
    pages: m.paginas ?? [],
    fields: perguntas.map((p) => ({
      id: p.id,
      label: p.texto,
      choices: p.opcoes,
      ...(p.desenhos ? { art: p.desenhos } : {}),
      ...(p.dentro ? { inside: true } : {}),
    })),
    ...(m.passos
      ? {
          steps: m.passos.map(([title, app, say, tip, done]) => ({
            title,
            ...(app ? { app } : {}),
            say,
            tip,
            done: feitos(done),
          })),
        }
      : {}),
    ...(m.painel ? { panel: m.painel } : {}),
    ...(m.palavras ? { words: m.palavras } : {}),
    ...(m.nomes ? { names: m.nomes } : {}),
    ...(m.semInternet ? { offline: true } : {}),
    ...(m.desenho ? { draw: m.desenho } : {}),
    ...(m.treinoLivre ? { treinoLivre: m.treinoLivre } : {}),
    ...(m.montagemLivre ? { montagemLivre: m.montagemLivre } : {}),
    ...(m.estudo ? { estudo: m.estudo } : {}),
    ...(m.lab ? { lab: m.lab } : {}),
    ...(m.comparacaoOrientada ? { comparacaoOrientada: true } : {}),
    ...(m.oficina ? { workshop: m.oficina } : {}),
    ...(m.fluxo ? { flow: m.fluxo } : {}),
    ...(m.digitacao ? { typing: m.digitacao } : {}),
    ...(m.escrever ? { write: m.escrever } : {}),
    ...(m.slides ? { slides: m.slides } : {}),
    ...(m.recado ? { mail: m.recado } : {}),
  }
  const solution = {
    mechanic: 'simulador',
    id,
    rules: [
      ...(m.confere ?? []).map(([key, vale, hint, e]) => ({
        key,
        accept: typeof vale === 'string' ? [vale] : [...vale],
        hint,
        ...enganos(e),
      })),
      ...perguntas.map((p) => ({
        key: `campo:${p.id}`,
        accept: [certa(p)],
        hint: p.dica,
        ...enganos(p.enganos),
      })),
    ],
    example: [
      ...m.faz.map(dois),
      ...perguntas
        .filter((p) => !respondidas.includes(p.id))
        .map((p) => [`campo:${p.id}`, certa(p)]),
    ],
    explanation: m.fim,
  }
  return { version: 1, kind: 'faisca_game', prompt: m.fala, hints: [m.dica], config, solution }
}

/* ── atalhos para escrever ── */

/** Um arquivo: `arquivo('texto', 'mapa', 'Mapa de hoje', 'Trilha azul', { folder: 'nuvem' })`. */
export const arquivo = (
  kind: Arquivo['kind'],
  id: string,
  name: string,
  body: string,
  resto: Partial<Arquivo> = {},
): Arquivo => ({ id, name, body, folder: 'pc', kind, ...resto })
export const pasta = (id: string, name: string, resto: Partial<Arquivo> = {}): Arquivo => ({
  id,
  name,
  body: '',
  folder: 'pc',
  kind: 'pasta',
  ...resto,
})
/** A folha do Desenho, uma fileira por linha: 0 é o branco e os outros são as cores, na ordem delas. */
export const folha = (...linhas: string[]) => linhas.join('')
/** As ações que levam da folha do começo ao desenho pronto. */
export const pintar = (comeco: string, pronto: string) =>
  [...pronto].flatMap((cor, i) =>
    cor === comeco[i] ? [] : [`traco ${i.toString(16).padStart(2, '0')}${cor}`],
  )
/** Os votos na ordem em que chegam, com quem votou quando a faixa mostra. */
export const fila = (opcoes: readonly number[], quem?: string) => {
  const nomes = quem?.split(' ')
  return opcoes.map((opcao, i) => (nomes?.[i] ? { quem: nomes[i], opcao } : { opcao }))
}
/** "R$ 1.234,50". */
export const reais = (n: number) =>
  `${n < 0 ? '- ' : ''}R$ ${Math.abs(n).toLocaleString('pt-BR', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  })}`

/** Uma página do acervo. Os fatos aparecem lado a lado quando a pessoa compara as fontes. */
export const pagina = (
  id: string,
  title: string,
  [author, date]: [quem: string, quando: string],
  body: string,
  fonte: string,
  tags: string,
  resto: Partial<Pagina> = {},
): Pagina => ({ id, title, author, date, body, source: fonte, tags, ...resto })
/** Os pares "Quando", "Viu o lugar?" de uma página. */
export const dados = (fatos: Record<string, string>) => ({
  facts: Object.entries(fatos).map(([label, value]) => ({ label, value })),
})
/**
 * As duas fontes que valem. `porque` explica o engano de cada uma das outras, e a frase aparece
 * sempre que ela está entre as citadas.
 */
export function fontesCertas(
  certas: [string, string],
  falta: string,
  porque: Record<string, string>,
): Regra {
  const boas = [...certas].sort()
  const outras = Object.keys(porque)
  const juntas: Record<string, string> = {}
  for (const x of outras)
    for (const y of ['', ...boas, ...outras]) {
      const par = (y ? [x, y] : [x]).sort().join(',')
      if (y !== x) juntas[par] ??= porque[x] ?? ''
    }
  return ['citar', boas.join(','), falta, juntas]
}
/** A mesma missão com mais uma pergunta no fim. */
export function comPergunta(m: Missao, ...outras: Pergunta[]): Missao {
  const perguntas = [...(m.perguntas ?? []), ...outras]
  return {
    ...m,
    perguntas,
    passos: m.passos?.map((p) =>
      p[4] === 'respondeu'
        ? [
            p[0],
            p[1],
            `Responda às ${POR_EXTENSO[perguntas.length]} perguntas, uma de cada vez.`,
            p[3],
            p[4],
          ]
        : p,
    ),
  }
}
const POR_EXTENSO: Record<number, string> = { 2: 'duas', 3: 'três' }
