import { z } from 'zod'
import { defineExplorador, xexplanation, xid, xint, xnotYet, xok, xunique } from './base'

/**
 * Faísca · experiências das AULAS do curso de matemática, grupo 3: A09–A12 (antes e depois, pistas, pode e não pode, pares).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`momento: 1 | 2`). Mesmo registro do Explorador (`./index`), mas com bolinhas da Faísca.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Referência de comportamento, falas e números: os protótipos `A09-Semente`, `A10-Pistas`,
 * `A11-Sacola` e `A12-Pares` (canvas das aulas). As contas que a tela também precisa (os dias que
 * passaram, o cesto de cada cartão, se a peça combina com a pista) ficam exportadas aqui: são
 * públicas, a criança vê tudo isso no material.
 */

type Issue = [string[], string] | null

const momento = z.union([z.literal(1), z.literal(2)])
/** Cartas de número da Faísca (bolinhas): 2 a 4 cartas, de 0 a 9. */
const opcoes = z.array(xint(0, 9)).min(2).max(4).refine(xunique).readonly()

const NUMEROS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove']
const NUMEROS_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove']
const numero = (n: number) => NUMEROS[n] ?? String(n)
const numeroF = (n: number) => NUMEROS_F[n] ?? String(n)
const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`
const minuscula = (texto: string) => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`

/** Os campos de um momento não aparecem no outro. */
function sobra(
  config: Readonly<Record<string, unknown>>,
  campos: readonly string[],
  nome: string,
): Issue {
  const campo = campos.find((key) => config[key] !== undefined)
  return campo ? [[campo], `${maiuscula(nome)} não usa este campo.`] : null
}

// ── A09 · Antes, depois e o que se repete no dia ─────────────────────────────────────────

export const SEMENTE_FIGURAS = ['plantar', 'regar', 'broto'] as const
export type SementeFigura = (typeof SEMENTE_FIGURAS)[number]
const sementeFigura = z.enum(SEMENTE_FIGURAS)

/**
 * Momento 1: as três figuras (plantar, regar, o broto) esperam embaralhadas embaixo; três lugares
 * (primeiro, depois, por último). Momento 2: a tira de dias (sóis); no dia `plantio` a semente foi
 * plantada, no dia `broto` o broto saiu. A criança marca com X os dias que passaram e responde nas
 * cartas quantos foram.
 */
const sementeConfig = z
  .strictObject({
    mechanic: z.literal('aula_semente'),
    momento,
    /** Momento 1: as figuras embaralhadas, na ordem em que esperam embaixo. */
    figuras: z.array(sementeFigura).length(3).refine(xunique).readonly().optional(),
    /** Momento 2: quantos dias tem a tira. */
    dias: xint(3, 9).optional(),
    /** Momento 2: o dia em que a semente foi plantada (o começo: não passou ainda). */
    plantio: xint(1, 9).optional(),
    /** Momento 2: o dia em que o broto apareceu (o último que passou). */
    broto: xint(1, 9).optional(),
    /** Momento 2: as cartas de “quantos dias passaram?”. */
    opcoes: opcoes.optional(),
    card: z.never().optional(),
  })
  .readonly()
const sementePlay = z
  .strictObject({
    mechanic: z.literal('aula_semente'),
    /** Momento 1: a figura em cada lugar (primeiro, depois, por último) ou ainda nada. */
    lugares: z.array(sementeFigura.nullable()).length(3).readonly().optional(),
    /** Momento 2: os dias com X. */
    marcados: z.array(xint(1, 9)).max(9).refine(xunique).readonly().optional(),
    /** Momento 2: a carta de quantos dias passaram. */
    resposta: xint(0, 9).nullable().optional(),
  })
  .readonly()
const sementeSolution = z
  .strictObject({
    mechanic: z.literal('aula_semente'),
    /** Momento 1: a ordem certa. */
    ordem: z.array(sementeFigura).length(3).refine(xunique).readonly().optional(),
    /** Momento 2: quantos dias passaram. */
    dias: xint(0, 9).optional(),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type SementeConfig = z.infer<typeof sementeConfig>
type SementePlay = z.infer<typeof sementePlay>

/** Os dias que passaram até o broto: do dia depois de plantar até o dia do broto. */
export function sementeDiasQuePassaram(config: SementeConfig): readonly number[] {
  const plantio = config.plantio ?? 1
  const broto = config.broto ?? plantio
  return Array.from({ length: Math.max(0, broto - plantio) }, (_, i) => plantio + 1 + i)
}

// Só orientar sobre o que ainda falta. O broto pode ter sido tocado primeiro.
export function sementeProximoToque(config: SementeConfig, marcados: readonly number[]): string {
  const faltam = sementeDiasQuePassaram(config).filter((dia) => !marcados.includes(dia))
  if (faltam.length === 1 && faltam[0] === config.broto)
    return 'Agora toque no dia do broto e pare.'
  const primeiro = faltam[0]
  if (primeiro !== undefined && marcados.some((dia) => dia > primeiro))
    return faltam.length === 1
      ? 'Ficou um dia sem xis. Volte e toque nele.'
      : 'Volte e marque os dias que pulou antes do broto.'
  return 'Toque nos próximos dias até chegar ao broto.'
}

/** Um dia que não passou até o broto (o de plantar, antes dele, ou depois do broto). */
export function sementeDiaFora(config: SementeConfig, dia: number): boolean {
  return !sementeDiasQuePassaram(config).includes(dia)
}

/** Os X estão em todos os dias que passaram, e em nenhum outro: abre a pergunta. */
export function sementeMarcouTodos(config: SementeConfig, play: SementePlay): boolean {
  const marcados = play.marcados ?? []
  const certos = sementeDiasQuePassaram(config)
  return marcados.length === certos.length && certos.every((dia) => marcados.includes(dia))
}

const cheio = (play: SementePlay) =>
  (play.lugares?.length ?? 0) === 3 && (play.lugares ?? []).every((figura) => figura !== null)

const semente = defineExplorador(
  { config: sementeConfig, play: sementePlay, solution: sementeSolution },
  {
    label: 'Aula 9 · Antes, depois e os dias',
    guide: {
      skill: 'Ordem dos acontecimentos e contagem de dias',
      home: 'Contem uma história em três partes (primeiro, depois, por último). Para saber quantos dias passaram, marquem no calendário a partir do dia seguinte.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (!config.figuras) return [['figuras'], 'O momento 1 ordena as três figuras.']
        return sobra(config, ['dias', 'plantio', 'broto', 'opcoes'], 'o momento 1')
      }
      if (
        config.dias === undefined ||
        config.plantio === undefined ||
        config.broto === undefined ||
        !config.opcoes
      )
        return [['dias'], 'O momento 2 precisa da tira, do plantio, do broto e das cartas.']
      if (config.broto <= config.plantio) return [['broto'], 'O broto vem depois de plantar.']
      if (config.broto > config.dias) return [['broto'], 'O broto precisa caber na tira.']
      return sobra(config, ['figuras'], 'o momento 2')
    },
    solutionIssue(config, solution) {
      if (config.momento === 1) return solution.ordem ? null : 'Falta a ordem certa.'
      const dias = sementeDiasQuePassaram(config).length
      if (solution.dias !== dias)
        return 'Os dias que passaram vão do dia depois de plantar ao broto.'
      if (!config.opcoes?.includes(dias)) return 'A carta certa precisa estar entre as cartas.'
      return null
    },
    initialPlay(config) {
      if (config.momento === 1) return { mechanic: 'aula_semente', lugares: [null, null, null] }
      return { mechanic: 'aula_semente', marcados: [], resposta: null }
    },
    playIssue(config, play) {
      if (config.momento === 1) {
        if (!play.lugares || play.marcados !== undefined || play.resposta !== undefined)
          return 'O momento 1 só tem os lugares.'
        const postas = play.lugares.filter((figura) => figura !== null)
        if (!xunique(postas)) return 'Uma figura está em dois lugares.'
        return null
      }
      if (play.lugares !== undefined) return 'O momento 2 não tem lugares.'
      if ((play.marcados ?? []).some((dia) => dia > (config.dias ?? 0))) return 'Dia desconhecido.'
      if (play.resposta != null && !config.opcoes?.includes(play.resposta))
        return 'Carta desconhecida.'
      return null
    },
    answered(config, play) {
      if (config.momento === 1) return cheio(play)
      return (play.marcados?.length ?? 0) > 0 || play.resposta != null
    },
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const lugares = play.lugares ?? []
        const ordem = solution.ordem ?? []
        if (!cheio(play))
          return xnotYet('Coloque as três figuras nos lugares.', 'Faltam figuras.', ['etapa-1'])
        const erradas = lugares.filter((figura, i) => figura !== ordem[i])
        if (!erradas.length) return xok(solution.explanation, 'Em ordem.')
        // O broto fora do fim é o erro do vídeo; senão, plantar e regar trocaram.
        const fala =
          lugares[2] !== ordem[2]
            ? 'O broto só aparece depois de plantar e regar.'
            : 'Primeiro a semente vai para a terra. Depois a gente rega.'
        return xnotYet(
          fala,
          `Ordem ${lugares.join(', ')}.`,
          erradas.map((figura) => `figura-${figura}`),
        )
      }
      const plantio = config.plantio ?? 1
      const broto = config.broto ?? plantio
      const marcados = play.marcados ?? []
      const antes = marcados.find((dia) => dia <= plantio)
      if (antes !== undefined)
        return xnotYet(
          antes === plantio
            ? 'O dia de plantar é o começo. Deixe esse dia sem xis. Toque no dia seguinte.'
            : 'A semente ainda não tinha sido plantada. Comece no dia depois de plantar.',
          `Marcou o dia ${antes}.`,
          [`dia-${antes}`],
        )
      const depois = marcados.find((dia) => dia > broto)
      if (depois !== undefined)
        return xnotYet(
          `O broto já tinha aparecido no dia ${numero(broto)}. Pare no broto.`,
          `Marcou o dia ${depois}.`,
          [`dia-${depois}`],
        )
      if (!sementeMarcouTodos(config, play))
        return xnotYet(sementeProximoToque(config, marcados), `Marcou ${marcados.length} dias.`, [
          'etapa-1',
        ])
      const resposta = play.resposta ?? null
      if (resposta === null)
        return xnotYet(
          'Conte os xis. Toque na carta com essa quantidade de bolinhas.',
          'Marcou os dias.',
          ['etapa-2'],
        )
      const certo = solution.dias ?? 0
      if (resposta === certo) return xok(solution.explanation, `Marcou e contou ${resposta}.`)
      if (resposta === certo + 1)
        return xnotYet(
          'O dia de plantar é o começo, não passou ainda. Conte só os dias com X.',
          `Carta ${resposta}: contou o dia de plantar.`,
          ['etapa-2', `dia-${plantio}`, `carta-${resposta}`],
        )
      return xnotYet(
        resposta === certo - 1
          ? 'Faltou um. Conte de novo todos os dias com X.'
          : resposta < certo
            ? 'Faltou contar. Conte de novo todos os dias com X.'
            : 'Passou. Conte só os dias com X.',
        `Carta ${resposta}.`,
        ['etapa-2', 'xis', `carta-${resposta}`],
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.momento === 1)
        return (
          cheio(after) &&
          (!cheio(before) || JSON.stringify(before.lugares) !== JSON.stringify(after.lugares))
        )
      const antes = before.marcados ?? []
      const novos = (after.marcados ?? []).filter((dia) => !antes.includes(dia))
      // O dia errado confere na hora (o porquê); o certo só quando completa os dias.
      if (novos.some((dia) => sementeDiaFora(config, dia))) return true
      if (sementeMarcouTodos(config, after) && !sementeMarcouTodos(config, before)) return true
      return after.resposta != null && after.resposta !== before.resposta
    },
  },
)

// ── A10 · O que as pistas deixam escolher ────────────────────────────────────────────────

export const PISTAS_FORMAS = ['triangulo', 'quadrado', 'circulo'] as const
export type PistasForma = (typeof PISTAS_FORMAS)[number]
export const PISTAS_PISTAS = ['tres_lados', 'dentro'] as const
export type PistasPista = (typeof PISTAS_PISTAS)[number]

/**
 * As placas de pista (desenhadas: três tracinhos = “tem três lados”; a caixa com a bolinha =
 * “está dentro da caixa”) e as peças. Com a pista `dentro`, cada peça diz se está na caixa.
 */
const pistasPeca = z
  .strictObject({
    id: xid,
    forma: z.enum(PISTAS_FORMAS),
    /** Com a pista “dentro da caixa”: a peça está na caixa aberta. */
    dentro: z.boolean().optional(),
  })
  .readonly()
const pistasConfig = z
  .strictObject({
    mechanic: z.literal('aula_pistas'),
    momento,
    pistas: z.array(z.enum(PISTAS_PISTAS)).min(1).max(2).refine(xunique).readonly(),
    pecas: z
      .array(pistasPeca)
      .min(2)
      .max(6)
      .refine((pecas) => xunique(pecas.map((peca) => peca.id)))
      .readonly(),
    card: z.never().optional(),
  })
  .readonly()
const pistasPlay = z
  .strictObject({
    mechanic: z.literal('aula_pistas'),
    /** A peça tocada. */
    escolha: xid.nullable(),
  })
  .readonly()
const pistasSolution = z
  .strictObject({
    mechanic: z.literal('aula_pistas'),
    /** A peça que combina com todas as pistas. */
    peca: xid,
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type PistasConfig = z.infer<typeof pistasConfig>
type PistasPeca = z.infer<typeof pistasPeca>

/** Quantos lados retos a forma tem (o círculo, nenhum). */
export function pistasLados(forma: PistasForma): number {
  return forma === 'triangulo' ? 3 : forma === 'quadrado' ? 4 : 0
}

/** A peça combina com a pista. */
export function pistasCombina(pista: PistasPista, peca: PistasPeca): boolean {
  return pista === 'tres_lados' ? pistasLados(peca.forma) === 3 : peca.dentro === true
}

/** O que a pista diz (o Zappy lê ao tocar na placa). */
export function pistasFala(pista: PistasPista): string {
  return pista === 'tres_lados'
    ? 'A pista diz: tem três lados.'
    : 'A pista diz: está dentro da caixa.'
}

export const PISTAS_NOME_FORMA: Readonly<Record<PistasForma, string>> = {
  triangulo: 'triângulo',
  quadrado: 'quadrado',
  circulo: 'círculo',
}

const ladosFrase = (forma: PistasForma) =>
  pistasLados(forma) === 0 ? 'não tem lado reto' : `tem ${numero(pistasLados(forma))} lados`

/** O porquê da peça errada: o que ela tem e o que a pista pede. */
function pistasPorque(config: PistasConfig, peca: PistasPeca): string {
  const tres = pistasCombina('tres_lados', peca)
  if (!config.pistas.includes('dentro')) {
    if (peca.forma === 'circulo') return 'O círculo não tem lado reto. A pista pede três lados.'
    return `Conte os lados do ${PISTAS_NOME_FORMA[peca.forma]}: ${numero(pistasLados(peca.forma))}. A pista pede três.`
  }
  if (!config.pistas.includes('tres_lados'))
    return 'Está fora da caixa. A pista pede dentro da caixa.'
  if (peca.dentro) return `Está na caixa, mas ${ladosFrase(peca.forma)}.`
  if (tres) return 'Tem três lados, mas está fora da caixa.'
  return `Está fora da caixa e ${ladosFrase(peca.forma)}.`
}

const pistas = defineExplorador(
  { config: pistasConfig, play: pistasPlay, solution: pistasSolution },
  {
    label: 'Aula 10 · O que as pistas deixam escolher',
    guide: {
      skill: 'Usar pistas (uma e duas ao mesmo tempo) para escolher',
      home: 'Escondam um objeto e deem pistas: “é redondo”, “está na cozinha”. Confiram uma pista, depois a outra: o objeto precisa combinar com as duas.',
    },
    configIssue(config) {
      if (
        config.pistas.includes('dentro') &&
        config.pecas.some((peca) => peca.dentro === undefined)
      )
        return [['pecas'], 'Com a pista da caixa, cada peça diz se está dentro.']
      const combinam = config.pecas.filter((peca) =>
        config.pistas.every((pista) => pistasCombina(pista, peca)),
      )
      if (combinam.length !== 1) return [['pecas'], 'Só uma peça pode combinar com as pistas.']
      return null
    },
    solutionIssue(config, solution) {
      const peca = config.pecas.find((item) => item.id === solution.peca)
      if (!peca) return 'A peça certa não existe.'
      if (!config.pistas.every((pista) => pistasCombina(pista, peca)))
        return 'A peça certa precisa combinar com todas as pistas.'
      return null
    },
    initialPlay: () => ({ mechanic: 'aula_pistas', escolha: null }),
    playIssue(config, play) {
      if (play.escolha !== null && !config.pecas.some((peca) => peca.id === play.escolha))
        return 'Peça desconhecida.'
      return null
    },
    answered: (_config, play) => play.escolha !== null,
    evaluate(config, solution, play) {
      const peca = config.pecas.find((item) => item.id === play.escolha)
      if (!peca) return xnotYet('Toque na peça que combina.', 'Sem peça.')
      if (peca.id === solution.peca) return xok(solution.explanation, `Peça ${peca.id}.`)
      // A placa que não combina fica vermelha; a que combina, verde; os lados piscam contados.
      const placas = config.pistas.map(
        (pista, i) => `pista-${i}-${pistasCombina(pista, peca) ? 'sim' : 'nao'}`,
      )
      return xnotYet(pistasPorque(config, peca), `Peça ${peca.id}.`, [
        `peca-${peca.id}`,
        ...placas,
        ...(pistasLados(peca.forma) > 0 && !pistasCombina('tres_lados', peca) ? ['contar'] : []),
      ])
    },
    hasCheckButton: () => false,
    decides: (_config, before, after) => after.escolha !== null && after.escolha !== before.escolha,
  },
)

// ── A11 · Pode, não pode, vai acontecer ──────────────────────────────────────────────────

export const SACOLA_FIGURAS = ['estrela', 'lua', 'redonda', 'quadrada'] as const
export type SacolaFigura = (typeof SACOLA_FIGURAS)[number]
export const SACOLA_CESTOS = ['vai', 'pode', 'nao'] as const
export type SacolaCesto = (typeof SACOLA_CESTOS)[number]
const sacolaFigura = z.enum(SACOLA_FIGURAS)
const sacolaCesto = z.enum(SACOLA_CESTOS)

/**
 * Momento 1: a sacola transparente (`sacola`), um cartão por peça que poderia sair e os cestos
 * “pode sair” e “não pode sair”; no fim o Zappy tira uma peça sem olhar (`tirada`). Momento 2:
 * cada cartão é uma cena (a caixa e a peça a tirar), para os cestos “vai acontecer”, “pode
 * acontecer” e “não pode acontecer”.
 */
const sacolaItem = z
  .strictObject({
    id: xid,
    /** A peça que sai (o desenho do cartão; na cena, ao lado da caixa). */
    tira: sacolaFigura,
    /** Momento 2: a caixa da cena, com o que tem dentro. */
    caixa: z.array(sacolaFigura).min(1).max(6).readonly().optional(),
  })
  .readonly()
const sacolaConfig = z
  .strictObject({
    mechanic: z.literal('aula_sacola'),
    momento,
    /** Como os cestos falam: “pode sair / não pode sair” ou “vai, pode, não pode acontecer”. */
    verbo: z.enum(['sair', 'acontecer']),
    /** Momento 1: o que tem na sacola transparente. */
    sacola: z.array(sacolaFigura).min(1).max(6).readonly().optional(),
    /** Momento 1: a peça que o Zappy tira no fim (está na sacola). */
    tirada: sacolaFigura.optional(),
    itens: z
      .array(sacolaItem)
      .min(2)
      .max(4)
      .refine((itens) => xunique(itens.map((item) => item.id)))
      .readonly(),
    cestos: z.array(sacolaCesto).min(2).max(3).refine(xunique).readonly(),
    card: z.never().optional(),
  })
  .readonly()
const sacolaPosto = z.strictObject({ id: xid, cesto: sacolaCesto }).readonly()
const sacolaPlay = z
  .strictObject({
    mechanic: z.literal('aula_sacola'),
    /** Os cartões já postos num cesto. */
    postos: z
      .array(sacolaPosto)
      .max(4)
      .refine((postos) => xunique(postos.map((posto) => posto.id)))
      .readonly(),
    /** Momento 1: o Zappy já tirou a peça (o passo final, guiado pela tela). */
    tirou: z.boolean().optional(),
  })
  .readonly()
const sacolaSolution = z
  .strictObject({
    mechanic: z.literal('aula_sacola'),
    /** O cesto certo de cada cartão. */
    cestos: z.array(sacolaPosto).min(2).max(4).readonly(),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type SacolaConfig = z.infer<typeof sacolaConfig>
type SacolaItem = z.infer<typeof sacolaItem>
type SacolaPlay = z.infer<typeof sacolaPlay>

/** De onde a peça sai: a caixa da cena ou a sacola. */
export function sacolaDentro(config: SacolaConfig, item: SacolaItem): readonly SacolaFigura[] {
  return item.caixa ?? config.sacola ?? []
}

/**
 * O cesto certo (público: está no material). Não tem → não pode; só tem dela → vai (se houver o
 * cesto “vai”; senão, pode); tem dela e de outra → pode.
 */
export function sacolaCestoCerto(config: SacolaConfig, item: SacolaItem): SacolaCesto {
  const dentro = sacolaDentro(config, item)
  const tem = dentro.filter((figura) => figura === item.tira).length
  if (tem === 0) return 'nao'
  if (tem === dentro.length && config.cestos.includes('vai')) return 'vai'
  return 'pode'
}

/** O cartão está no cesto certo. */
export function sacolaPostoCerto(
  config: SacolaConfig,
  posto: Readonly<{ id: string; cesto: SacolaCesto }>,
): boolean {
  const item = config.itens.find((entry) => entry.id === posto.id)
  return item !== undefined && sacolaCestoCerto(config, item) === posto.cesto
}

/** Todos os cartões nos cestos certos. */
export function sacolaCompleta(config: SacolaConfig, play: SacolaPlay): boolean {
  return (
    play.postos.length === config.itens.length &&
    play.postos.every((posto) => sacolaPostoCerto(config, posto))
  )
}

export const SACOLA_NOME: Readonly<Record<SacolaFigura, readonly [string, string]>> = {
  estrela: ['estrela', 'estrelas'],
  lua: ['lua', 'luas'],
  redonda: ['redonda', 'redondas'],
  quadrada: ['quadrada', 'quadradas'],
}

/** O porquê do cesto errado: olhar o que tem dentro. */
function sacolaPorque(config: SacolaConfig, item: SacolaItem, cesto: SacolaCesto): string {
  const certo = sacolaCestoCerto(config, item)
  const dentro = sacolaDentro(config, item)
  const onde = item.caixa ? 'caixa' : 'sacola'
  const [nome, plural] = SACOLA_NOME[item.tira]
  if (certo === 'nao') return `Olhe a ${onde}: tem alguma ${nome}? Não tem.`
  if (certo === 'vai') {
    if (cesto === 'nao') return `Tem ${plural} na ${onde}: vai sair ${nome}.`
    return `Na ${onde} só tem ${plural}: é certeza. Vai acontecer.`
  }
  if (cesto === 'vai') {
    const outra = dentro.find((figura) => figura !== item.tira) ?? item.tira
    return `Na ${onde} tem ${SACOLA_NOME[outra][1]} também: pode sair ${nome}, mas não é certeza.`
  }
  if (onde === 'sacola') return `Olhe a sacola: tem ${plural}. Pode sair ${nome}!`
  return `Tem ${plural} na caixa: pode sair ${nome}.`
}

const sacola = defineExplorador(
  { config: sacolaConfig, play: sacolaPlay, solution: sacolaSolution },
  {
    label: 'Aula 11 · Pode, não pode, vai acontecer',
    guide: {
      skill: 'Possível, impossível e certo, olhando o que tem dentro',
      home: 'Ponham objetos num saco transparente e perguntem: pode sair isto? Vai sair com certeza? Olhem dentro antes de responder.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (!config.sacola || !config.tirada)
          return [['sacola'], 'O momento 1 tem a sacola e a peça que o Zappy tira.']
        if (!config.sacola.includes(config.tirada))
          return [['tirada'], 'A peça tirada precisa estar na sacola.']
        if (config.itens.some((item) => item.caixa))
          return [['itens'], 'No momento 1 os cartões saem da sacola.']
      } else {
        if (config.sacola || config.tirada)
          return [['sacola'], 'No momento 2 cada cena tem a sua caixa.']
        if (config.itens.some((item) => !item.caixa))
          return [['itens'], 'No momento 2 cada cena tem a sua caixa.']
      }
      if ((config.verbo === 'sair') === config.cestos.includes('vai'))
        return [['cestos'], 'O cesto “vai acontecer” só com o verbo acontecer.']
      if (config.itens.some((item) => !config.cestos.includes(sacolaCestoCerto(config, item))))
        return [['cestos'], 'Falta o cesto certo de algum cartão.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.cestos.length !== config.itens.length) return 'Um cesto para cada cartão.'
      for (const item of config.itens) {
        const resposta = solution.cestos.find((posto) => posto.id === item.id)
        if (!resposta) return 'Falta o cesto de um cartão.'
        if (resposta.cesto !== sacolaCestoCerto(config, item))
          return 'O cesto certo depende do que tem dentro.'
      }
      return null
    },
    initialPlay: (config) =>
      config.tirada
        ? { mechanic: 'aula_sacola', postos: [], tirou: false }
        : { mechanic: 'aula_sacola', postos: [] },
    playIssue(config, play) {
      if (play.postos.some((posto) => !config.itens.some((item) => item.id === posto.id)))
        return 'Cartão desconhecido.'
      if (play.postos.some((posto) => !config.cestos.includes(posto.cesto)))
        return 'Cesto desconhecido.'
      if (play.tirou && !config.tirada) return 'Aqui o Zappy não tira peça.'
      return null
    },
    answered: (_config, play) => play.postos.length > 0,
    evaluate(config, solution, play) {
      for (const posto of play.postos) {
        const item = config.itens.find((entry) => entry.id === posto.id)
        const certo = solution.cestos.find((entry) => entry.id === posto.id)?.cesto
        if (item && posto.cesto !== certo)
          return xnotYet(
            sacolaPorque(config, item, posto.cesto),
            `${posto.id} em ${posto.cesto}.`,
            [`item-${posto.id}`, `cesto-${posto.cesto}`],
          )
      }
      if (play.postos.length < config.itens.length)
        return xnotYet(
          'Isso! Leve os outros cartões para os cestos.',
          `${play.postos.length} cartões.`,
          ['etapa-1'],
        )
      if (config.tirada && !play.tirou)
        return xnotYet('Agora vou tirar uma peça sem olhar.', 'Classificou; falta tirar.', [
          'etapa-2',
        ])
      return xok(solution.explanation, 'Todos nos cestos certos.')
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      const novos = after.postos.filter(
        (posto) =>
          !before.postos.some((antes) => antes.id === posto.id && antes.cesto === posto.cesto),
      )
      // O cesto errado confere na hora (o porquê); o certo, quando todos estão postos.
      if (novos.some((posto) => !sacolaPostoCerto(config, posto))) return true
      if (sacolaCompleta(config, after) && !sacolaCompleta(config, before)) return true
      return Boolean(after.tirou) && !before.tirou
    },
  },
)

// ── A12 · Mostre como você descobriu ─────────────────────────────────────────────────────

/**
 * Momento 1: `cima` peças numa fila comprida e bem espaçada, `baixo` juntinhas e espalhadas; a
 * criança liga pares (uma de cima, uma de baixo). Momento 2: um montinho de `monte` peças e duas
 * bandejas (em fila, com `casas` casas, e espalhada); a criança deixa as duas iguais (pelo menos
 * `minimo` em cada) e toca em Conferir: os pares aparecem e a que sobrou pisca.
 */
const paresConfig = z
  .strictObject({
    mechanic: z.literal('aula_pares'),
    momento,
    /** Momento 1: as peças da fila comprida (em cima). */
    cima: xint(2, 9).optional(),
    /** Momento 1: as peças juntinhas e espalhadas (embaixo). */
    baixo: xint(2, 9).optional(),
    /** Momento 2: as peças do montinho. */
    monte: xint(4, 9).optional(),
    /** Momento 2: as casas da bandeja em fila. */
    casas: xint(2, 6).optional(),
    /** Momento 2: o mínimo de peças em cada bandeja. */
    minimo: xint(1, 4).optional(),
    card: z.never().optional(),
  })
  .readonly()
const paresPlay = z
  .strictObject({
    mechanic: z.literal('aula_pares'),
    /** Momento 1: os pares ligados [de cima, de baixo]. */
    pares: z
      .array(z.tuple([xint(0, 8), xint(0, 8)]).readonly())
      .max(9)
      .readonly()
      .optional(),
    /** Momento 2: quantas peças estão na bandeja em fila. */
    fila: xint(0, 9).optional(),
    /** Momento 2: quantas peças estão na bandeja espalhada. */
    espalhada: xint(0, 9).optional(),
  })
  .readonly()
const paresSolution = z
  .strictObject({
    mechanic: z.literal('aula_pares'),
    /** A fala da festa (no momento 2, depois de “Três e três:”). */
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type ParesPlay = z.infer<typeof paresPlay>

const ligados = (play: ParesPlay) => play.pares?.length ?? 0

/** O número de peças, como o Zappy fala (“Três e três”). */
export function paresPalavra(n: number): string {
  return numeroF(n)
}

const pares = defineExplorador(
  { config: paresConfig, play: paresPlay, solution: paresSolution },
  {
    label: 'Aula 12 · Mostre com pares',
    guide: {
      skill: 'Comparar quantidades fazendo pares (sem confiar no comprimento)',
      home: 'Façam uma fila comprida de tampinhas e outra juntinha com o mesmo tanto. Liguem uma de cada fila: se nenhuma sobra, são iguais.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (config.cima === undefined || config.baixo === undefined)
          return [['cima'], 'O momento 1 tem a fila de cima e as de baixo.']
        if (config.cima !== config.baixo)
          return [['baixo'], 'Os dois grupos têm o mesmo tanto: a fila só parece ter mais.']
        return sobra(config, ['monte', 'casas', 'minimo'], 'o momento 1')
      }
      if (config.monte === undefined || config.casas === undefined || config.minimo === undefined)
        return [['monte'], 'O momento 2 tem o montinho, as casas da fila e o mínimo.']
      if (config.minimo > config.casas) return [['minimo'], 'A fila precisa caber o mínimo.']
      if (config.minimo * 2 > config.monte)
        return [['monte'], 'O montinho precisa dar para as duas bandejas.']
      return sobra(config, ['cima', 'baixo'], 'o momento 2')
    },
    initialPlay: (config) =>
      config.momento === 1
        ? { mechanic: 'aula_pares', pares: [] }
        : { mechanic: 'aula_pares', fila: 0, espalhada: 0 },
    playIssue(config, play) {
      if (config.momento === 1) {
        if (!play.pares || play.fila !== undefined || play.espalhada !== undefined)
          return 'O momento 1 só tem os pares.'
        if (play.pares.some(([a, b]) => a >= (config.cima ?? 0) || b >= (config.baixo ?? 0)))
          return 'Peça desconhecida.'
        if (!xunique(play.pares.map(([a]) => a)) || !xunique(play.pares.map(([, b]) => b)))
          return 'Uma peça está em dois pares.'
        return null
      }
      if (play.pares !== undefined) return 'O momento 2 não liga pares à mão.'
      const fila = play.fila ?? 0
      if (fila > (config.casas ?? 0)) return 'A fila tem menos casas.'
      if (fila + (play.espalhada ?? 0) > (config.monte ?? 0)) return 'Mais peças do que o montinho.'
      return null
    },
    answered(config, play) {
      if (config.momento === 1) return ligados(play) > 0
      return (play.fila ?? 0) + (play.espalhada ?? 0) > 0
    },
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const n = ligados(play)
        const total = config.cima ?? 0
        if (n < total)
          return xnotYet(
            n === 0
              ? 'Toque numa flor e numa borboleta.'
              : `${maiuscula(numero(n))} ${n === 1 ? 'par' : 'pares'}. Faça mais pares.`,
            `${n} pares.`,
            ['etapa-1'],
          )
        return xok(solution.explanation, `${n} pares, nenhuma sobrou.`)
      }
      const fila = play.fila ?? 0
      const espalhada = play.espalhada ?? 0
      const minimo = config.minimo ?? 1
      if (fila < minimo || espalhada < minimo)
        return xnotYet(
          `Ponha pelo menos ${numeroF(minimo)} bolachas em cada bandeja.`,
          `${fila} e ${espalhada}.`,
          ['bandejas'],
        )
      if (fila !== espalhada) {
        const resto = Math.abs(fila - espalhada)
        return xnotYet(
          resto === 1
            ? 'Sobrou uma sem par. Ainda não é o mesmo tanto.'
            : `Sobraram ${numeroF(resto)} sem par. Ainda não é o mesmo tanto.`,
          `${fila} e ${espalhada}.`,
          ['pares', 'sobra'],
        )
      }
      return xok(
        `${maiuscula(numeroF(fila))} e ${numeroF(fila)}: ${minuscula(solution.explanation)}`,
        `${fila} e ${espalhada}.`,
      )
    },
    hasCheckButton: (config) => config.momento === 2,
    decides(config, before, after) {
      if (config.momento === 2) return false
      const total = config.cima ?? 0
      return ligados(after) >= total && ligados(before) < total
    },
  },
)

export const A3_MECHANICS = ['aula_semente', 'aula_pistas', 'aula_sacola', 'aula_pares'] as const
export const A3_CONFIGS = [sementeConfig, pistasConfig, sacolaConfig, paresConfig] as const
export const A3_PLAYS = [sementePlay, pistasPlay, sacolaPlay, paresPlay] as const
export const A3_SOLUTIONS = [
  sementeSolution,
  pistasSolution,
  sacolaSolution,
  paresSolution,
] as const
export const A3_LOGICA = {
  aula_semente: semente,
  aula_pistas: pistas,
  aula_sacola: sacola,
  aula_pares: pares,
} as const
