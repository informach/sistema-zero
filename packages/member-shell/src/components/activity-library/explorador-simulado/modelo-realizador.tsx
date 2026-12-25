// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.

import { JOGOS_DO_REALIZADOR } from '@sistemazero/core/activity-games/realizador-basico'
import type {
  ActivityEstimateBand,
  ActivitySkipReason,
} from '@sistemazero/core/activity-interactions'
import {
  ASSESSMENT_PLAN_DEFAULT,
  ASSESSMENT_PLAN_FINANCE_GOAL,
  type AssessmentShareLinkLevel,
} from '@sistemazero/core/activity-learning'
import {
  type Correcao,
  type Questao,
  quantasAlternativas,
  type Simulado,
  TITULO_DE_FINANCAS,
} from './modelo'
import { METAS, METAS_DE_FINANCAS, type Meta } from './modelo-arquiteto-telas'
import {
  CARTOES_COM_CONSULTA,
  ehDeComputacao,
  semEstimativaNemCalculadora,
} from './modelo-computacao'
import { nn, unidadesDaProva } from './modelo-inventor-telas'
import { type CartaoDaConsulta, nomeDoMotivo, type TrechosDeHoje } from './modelo-visionario'

/**
 * O Simulado do Realizador (18 anos ou mais, adultos e EJA) em regras puras, para o player e os
 * testes: a casca do Visionário um degrau acima (canvas do simulado do Realizador, 19/12/2026:
 * `gen-real/sim.py`, `discursiva.py`, `resumo.py` e `sondagem.py`). A calculadora (vírgula,
 * + − × ÷, parênteses e %), os 13 cartões da consulta, "Ler em partes", a meta opcional (sem meta é
 * o padrão), a calculadora da prova olímpica ("como na OBMEP"), as dicas da segunda volta, "Quem vê
 * o seu resumo" (só você, ou um link para quem acompanha) e os textos sem "adulto" nem
 * "responsável": o resumo é da pessoa. Os 25 jogos do Básico do Realizador, a tabela aula → jogo e
 * as ideias para o dia a dia moram no core (`activity-games/realizador-basico`).
 */
export {
  CASA_DO_JOGO_DO_REALIZADOR,
  JOGO_DA_AULA_DO_REALIZADOR,
  JOGOS_DO_REALIZADOR,
  jogoDaAulaDoRealizador,
} from '@sistemazero/core/activity-games/realizador-basico'

/** "Treinar: jogo 03 · Produtos e lotes" */
export function rotuloDoTreinoDoRealizador(jogo: number): string {
  const titulo = JOGOS_DO_REALIZADOR[jogo]
  return `Treinar: jogo ${nn(jogo)}${titulo ? ` · ${titulo}` : ''}`
}

/**
 * A prova olímpica (OBMEP 3 e Canguru S, as do Visionário na casca do Realizador): a única em que
 * a calculadora é uma escolha. Pelo título: a família das questões (`simulado-realizador:olimpica-…`)
 * não chega ao player.
 */
export const ehProvaOlimpica = (simulado: Simulado) =>
  /ol[ií]mpica|OBMEP|canguru/i.test(simulado.titulo)

// ── Os números sem quebra de linha ────────────────────────────────────────────────────────

const SEM_QUEBRA = /(R\$|\d) (?=\d|kg|g\b|mL|m²|m\b|L\b|km|min|h\b|GB|dias|%)/g
/** "R$ 6,50", "5 kg", "20 GB": o espaço vira NBSP para o número não se separar da unidade. */
export const semQuebra = (texto: string) => texto.replace(SEM_QUEBRA, '$1 ')

/** A prova com os textos da questão sem quebra entre o número e a unidade (só na tela e no Ouvir). */
export function simuladoSemQuebra(simulado: Simulado): Simulado {
  return {
    ...simulado,
    questoes: simulado.questoes.map(
      (q): Questao => ({
        ...q,
        enunciado: semQuebra(q.enunciado),
        alternativas: q.alternativas.map((a) => ({ ...a, label: semQuebra(a.label) })),
        ...(q.item
          ? {
              item: {
                ...q.item,
                contexto: semQuebra(q.item.contexto),
                pergunta: semQuebra(q.item.pergunta),
              },
            }
          : {}),
        ...(q.leitura
          ? { leitura: { sei: q.leitura.sei.map(semQuebra), pede: semQuebra(q.leitura.pede) } }
          : {}),
      }),
    ),
  }
}

// ── A calculadora ─────────────────────────────────────────────────────────────────────────

export const CONFIRA_A_CONTA = 'Confira a conta'
/** O visor guarda até 40 caracteres. */
export const VISOR_MAXIMO = 40

/**
 * A conta do visor: números com vírgula, + − × ÷, parênteses e %. O % divide por 100 (`80×25%` =
 * 20), mas depois de + ou − é do valor anterior, como no celular (`200+10%` = 220). O resultado
 * vem com vírgula (e com "−" se negativo, para continuar a conta); conta incompleta, ÷ 0 ou fora do
 * alcance: "Confira a conta".
 */
export function calcularExpressao(expressao: string): string {
  const t = expressao.replace(/\s/g, '').replace(/,/g, '.')
  let i = 0
  const falhou = (): never => {
    throw new Error('conta')
  }
  const porCento = (v: number) => {
    let valor = v
    while (t[i] === '%') {
      i++
      valor /= 100
    }
    return valor
  }
  const numero = (): number => {
    if (t[i] === '(') {
      i++
      const v = soma()
      if (t[i] !== ')') falhou()
      i++
      return porCento(v)
    }
    if (t[i] === '−') {
      i++
      return -numero()
    }
    const achado = /^\d+(\.\d+)?/.exec(t.slice(i))
    if (!achado) return falhou()
    i += achado[0].length
    return porCento(Number(achado[0]))
  }
  const produto = (): number => {
    let v = numero()
    while (t[i] === '×' || t[i] === '÷') {
      const op = t[i++]
      const w = numero()
      if (op === '÷' && w === 0) falhou()
      v = op === '×' ? v * w : v / w
    }
    return v
  }
  function soma(): number {
    let v = produto()
    while (t[i] === '+' || t[i] === '−') {
      const op = t[i++]
      const inicio = i
      let w = produto()
      // "200 + 10%": o % é do valor anterior.
      if (/^\d+(\.\d+)?%$/.test(t.slice(inicio, i))) w = v * w
      v = op === '+' ? v + w : v - w
    }
    return v
  }
  try {
    if (!t) return CONFIRA_A_CONTA
    const v = soma()
    if (i !== t.length || !Number.isFinite(v)) return CONFIRA_A_CONTA
    const arredondado = Math.round(v * 1e8) / 1e8
    const texto = String(Math.abs(arredondado))
    if (/e/i.test(texto)) return CONFIRA_A_CONTA
    return `${arredondado < 0 ? '−' : ''}${texto.replace('.', ',')}`
  } catch {
    return CONFIRA_A_CONTA
  }
}

export type TeclaDaCalculadora = Readonly<{ tecla: string; aria: string }>
const ARIA_DA_TECLA: Readonly<Record<string, string>> = {
  '÷': 'dividir',
  '×': 'vezes',
  '−': 'menos',
  '+': 'mais',
  '=': 'igual',
  C: 'limpar',
  '⌫': 'apagar',
  '%': 'por cento',
  ',': 'vírgula',
}
/** O teclado, na ordem da tela: 4 colunas, o "=" na linha inteira. */
export const TECLAS_DA_CALCULADORA: readonly TeclaDaCalculadora[] = [
  '7',
  '8',
  '9',
  '÷',
  '4',
  '5',
  '6',
  '×',
  '1',
  '2',
  '3',
  '−',
  '0',
  ',',
  '%',
  '+',
  'C',
  '⌫',
  '(',
  ')',
  '=',
].map((tecla) => ({ tecla, aria: ARIA_DA_TECLA[tecla] ?? tecla }))

/** Uma tecla no visor: o visor novo e se uma conta deu certo (o "=" com resultado). */
export function teclarNaCalculadora(
  visor: string,
  tecla: string,
): Readonly<{ visor: string; calculou: boolean }> {
  const atual = visor === CONFIRA_A_CONTA ? '' : visor
  if (tecla === 'C') return { visor: '', calculou: false }
  if (tecla === '⌫') return { visor: atual.slice(0, -1), calculou: false }
  if (tecla === '=') {
    if (!atual) return { visor: '', calculou: false }
    const resultado = calcularExpressao(atual)
    return { visor: resultado, calculou: resultado !== CONFIRA_A_CONTA }
  }
  return { visor: `${atual}${tecla}`.slice(0, VISOR_MAXIMO), calculou: false }
}

// ── A consulta ────────────────────────────────────────────────────────────────────────────

/**
 * Os 13 cartões da consulta do Realizador, os mesmos em todas as questões (a prova registra se a
 * pessoa abriu, nunca qual cartão: não é dica), exatos do canvas (`gen-real/questoes.py`).
 */
export const CONSULTA_DO_REALIZADOR: readonly CartaoDaConsulta[] = [
  {
    id: 'porcentagem',
    titulo: 'Porcentagem: a base',
    texto:
      'p% de um valor = valor × p ÷ 100. Antes, pergunte: p% de quê? Aumento de p%: × (1 + p/100). Desconto de p%: × (1 − p/100).',
  },
  {
    id: 'fracoes',
    titulo: 'Frações e decimais',
    texto: '1/2 = 0,5 = 50% · 1/4 = 0,25 = 25% · 1/10 = 0,1 = 10%. "1 de cada 10" é a fração 1/10.',
  },
  {
    id: 'unidades',
    titulo: 'Unidades',
    texto:
      '1 m = 100 cm · 1 kg = 1.000 g · 1 g = 1.000 mg · 1 L = 1.000 mL · 1 h = 60 min · 1 kW = 1.000 W · kWh = kW × horas',
  },
  {
    id: 'area-volume',
    titulo: 'Área e volume',
    texto:
      'Retângulo: área = comprimento × largura (m²). Bloco: volume = comprimento × largura × altura (m³). 1 m³ = 1.000 L.',
  },
  {
    id: 'proporcao',
    titulo: 'Proporção e escala',
    texto:
      'Grandezas proporcionais crescem juntas: ache o valor de 1 unidade e multiplique. Escala 1:50: 1 cm no papel = 50 cm reais; a área muda 50 × 50.',
  },
  {
    id: 'media-mediana',
    titulo: 'Média e mediana',
    texto:
      'Média = soma ÷ quantidade. Mediana = o valor do meio, com os dados em ordem. Um valor muito alto puxa a média, não a mediana.',
  },
  {
    id: 'juros',
    titulo: 'Juros simples e compostos',
    texto:
      'Simples: o juro é sempre sobre o valor inicial. Compostos: sobre o total do mês anterior; em n meses, × (1 + i)ⁿ.',
  },
  {
    id: 'probabilidade',
    titulo: 'Probabilidade',
    texto:
      'Chance = casos favoráveis ÷ casos possíveis. Diz o que se espera num grupo grande, não o que acontece com certeza em cada caso. Para chances em etapas, imagine 1.000 casos e conte quantos caem em cada grupo.',
  },
  {
    id: 'grafico',
    titulo: 'Leitura de gráfico e de pesquisa',
    texto:
      'Confira onde o eixo começa, a escala, a unidade, a fonte e quem foi contado. Eixo cortado aumenta a diferença na figura.',
  },
  {
    id: 'equacao',
    titulo: 'Equação do 1º grau',
    texto:
      'Desfaça as operações na ordem inversa: 3x + 5 = 20 → 3x = 15 → x = 5. Confira trocando x pelo valor achado.',
  },
  {
    id: 'funcao-afim',
    titulo: 'Função afim',
    texto:
      'Custo = valor fixo + preço por unidade × quantidade. Taxa de R$ 10 e R$ 2 por item: 5 itens custam 10 + 2 × 5 = R$ 20.',
  },
  {
    id: 'pitagoras',
    titulo: 'Triângulo retângulo',
    texto:
      'Os dois lados que formam o canto reto (catetos) e o maior, em frente a ele (hipotenusa): hipotenusa² = cateto² + cateto². Exemplo: 3, 4 e 5.',
  },
  {
    id: 'calculadora',
    titulo: 'Calculadora: confira a ordem de grandeza',
    texto:
      'Antes de digitar, estime. Se o resultado sai 10 ou 1.000 vezes maior ou menor que a estimativa, procure a unidade ou a conta trocada.',
  },
]

/** O nome do botão e da folha: com a calculadora, ou só a consulta (a olímpica "como na OBMEP"). */
export const nomeDaConsulta = (comCalculadora: boolean) =>
  comCalculadora ? 'Calculadora e consulta' : 'Consulta'
export const avisoDaConsultaDoRealizador = (comCalculadora: boolean) =>
  comCalculadora
    ? 'Use à vontade: a calculadora e a consulta não tiram ponto.'
    : 'Use à vontade: a consulta não tira ponto.'
/** Na questão em itens, a folha por cima do enunciado. */
export const avisoDaConsultaSobre = (comCalculadora: boolean) =>
  comCalculadora
    ? 'A mesma das outras questões. Usar não tira ponto.'
    : 'A mesma das outras questões. Consultar não tira ponto.'
export function falaDaConsulta(abrir: boolean, comCalculadora: boolean): string {
  if (comCalculadora)
    return abrir
      ? 'A calculadora e a consulta: usar não tira ponto.'
      : 'Fechei. A calculadora e a consulta continuam no topo.'
  return abrir ? 'A consulta: usar não tira ponto.' : 'Fechei. A consulta continua no topo.'
}

// ── A calculadora na prova olímpica ───────────────────────────────────────────────────────

export type EscolhaDaCalculadora = 'on' | 'off'
export const ESCOLHAS_DA_CALCULADORA: readonly (readonly [EscolhaDaCalculadora, string])[] = [
  ['on', 'Com calculadora'],
  ['off', 'Como na OBMEP, sem calculadora'],
]
export const falaDaEscolhaDaCalculadora = (escolha: EscolhaDaCalculadora) =>
  escolha === 'off'
    ? 'Como na OBMEP: sem calculadora. A consulta continua à mão.'
    : 'Com calculadora: ela fica junto da consulta.'

// ── Ler em partes ─────────────────────────────────────────────────────────────────────────

export const LER_EM_PARTES = 'Ler em partes'
export const VER_A_FIGURA = 'Ver a figura'
export const falaDasPartes = (abrir: boolean) =>
  abrir ? 'O enunciado em partes: o que você sabe e o que a pergunta pede.' : 'Voltei à figura.'

/** O que o Zappy lê com as partes abertas: o que você sabe, o que a pergunta pede e as alternativas. */
export function leituraDasPartes(questao: Questao): string[] {
  const leitura = questao.leitura
  if (!leitura) return []
  const alternativas = questao.alternativas.length
    ? [`${questao.alternativas.map((a) => `${a.letra}: ${a.label}`).join('. ')}.`]
    : ['Escreva o número com o teclado da tela.']
  return [
    `O que você sabe: ${leitura.sei.join(' ')}`,
    `O que a pergunta pede: ${leitura.pede}`,
    ...alternativas,
  ]
}

// ── O plano: meta opcional, sem a duração da prova ────────────────────────────────────────

/** As metas do Realizador: sem meta (o padrão), 30 ou 45 minutos por trecho. */
export const METAS_DO_REALIZADOR: readonly Meta[] = [0, 30, 45]
/** A prova de Educação financeira (a mesma do Arquiteto ao Realizador). */
export const ehDeFinancas = (simulado: Readonly<{ titulo: string }>) =>
  simulado.titulo === TITULO_DE_FINANCAS
/** As metas que a prova oferece e a de quem ainda não escolheu. */
export function metasDaProva(
  prova: Readonly<{ realizador: boolean; financas: boolean }>,
): Readonly<{ metas: readonly Meta[]; padrao: Meta }> {
  if (prova.realizador)
    return { metas: prova.financas ? [0, ...METAS_DE_FINANCAS] : METAS_DO_REALIZADOR, padrao: 0 }
  return prova.financas
    ? { metas: METAS_DE_FINANCAS, padrao: ASSESSMENT_PLAN_FINANCE_GOAL }
    : { metas: METAS, padrao: ASSESSMENT_PLAN_DEFAULT.goalMinutes }
}
export const rotuloDaMeta = (meta: Meta) => (meta ? `${meta} min` : 'Sem meta')
/** A meta lida do servidor, na régua da prova (fora dela, a de quem ainda não escolheu). */
export const metaNaProva = (
  { metas, padrao }: ReturnType<typeof metasDaProva>,
  meta: number | null | undefined,
): Meta => metas.find((m) => m === meta) ?? padrao
export const falaDaMeta = (meta: Meta) =>
  meta ? `Meta de ${meta} minutos por trecho.` : 'Sem meta de tempo: o tempo é seu.'
export const falaDoTempoDoRealizador = (ligado: boolean) =>
  ligado
    ? 'Mostrando o tempo. Ele não entra no resultado.'
    : 'Escondi o tempo. O tempo de cada trecho fica só no seu resumo.'

/** "Hoje eu faço": a prova toda (sem a duração: o tempo é da pessoa), 2 trechos ou 1 trecho. */
export function escoposDoDiaDoRealizador(
  simulado: Simulado,
): readonly (readonly [TrechosDeHoje, string])[] {
  const trechos = simulado.trechos.length
  return [
    [null, 'A prova toda'],
    ...(trechos > 2 ? [[2, '2 trechos hoje'] as const] : []),
    [1, '1 trecho hoje'],
  ]
}

// ── A abertura ────────────────────────────────────────────────────────────────────────────

export const QUEM_VE_NA_ABERTURA = 'Quem vê o seu resumo, você escolhe no fim e muda quando quiser.'
export const SEM_PRESSA = 'Sem pressa: o tempo não entra no resultado.'

/** "Prova intermediária: antes de começar, o seu plano" (no celular, "Antes de começar: o seu plano"). */
export function tituloDaAberturaDoRealizador(simulado: Simulado, retrato: boolean): string {
  return retrato
    ? 'Antes de começar: o seu plano'
    : `${simulado.titulo}: antes de começar, o seu plano`
}

/** A frase de cima (computador e celular), os quatro cartões e o que o Zappy lê na abertura. */
export function textosDaAberturaDoRealizador(simulado: Simulado, comPlanoDoDia: boolean) {
  const unidades = unidadesDaProva(simulado)
  const total = unidades.length
  const trechos = simulado.trechos.length
  const porTrecho = simulado.trechos.map((_, t) => unidades.filter((u) => u.trecho === t).length)
  const iguais = porTrecho.every((n) => n === porTrecho[0])
  const comItens = unidades.some((u) => u.itens)
  const olimpica = ehProvaOlimpica(simulado)
  const escolhas = simulado.questoes.filter((q) => q.tipo === 'escolha').length
  const formato = comItens
    ? `${total} ${total === 1 ? 'questão' : 'questões'} com os itens a, b e c`
    : escolhas === simulado.questoes.length
      ? `${total} questões com ${quantasAlternativas(simulado)} alternativas`
      : `${total} questões`
  const emTrechos =
    trechos > 1 ? `em ${trechos} trechos${iguais ? ` de ${porTrecho[0]}` : ''}` : 'num trecho só'
  const subtitulo = `${formato}, ${emTrechos}. ${SEM_PRESSA} ${
    comPlanoDoDia
      ? 'Escolha como vai fazer e quanto faz hoje; dá para parar e continuar outro dia.'
      : 'Escolha como vai fazer; dá para parar e continuar outro dia.'
  }`
  const curto = comItens ? formato : `${total} questões ${emTrechos}`
  // Na olímpica, a calculadora é uma escolha (logo abaixo).
  // A prova de Computação não tem conta: nem calculadora, nem estimativa.
  const computacao = ehDeComputacao(simulado)
  const subtituloCurto = `${curto}. ${SEM_PRESSA}${olimpica || computacao ? '' : ' Calculadora permitida.'}`
  const cartoes: readonly (readonly [string, string])[] = computacao
    ? CARTOES_COM_CONSULTA
    : [
        [
          'Calculadora e consulta',
          'A calculadora e as fórmulas à mão, sem decorar. Usar não tira ponto.',
        ],
        comItens
          ? [
              'O item c em três partes',
              'Monte a resposta em partes e revise com os critérios antes de guardar.',
            ]
          : [
              'Antes da calculadora',
              'Quanto deve dar, mais ou menos? Estimar ajuda a conferir a conta.',
            ],
        simulado.questoes.some((q) => q.leitura)
          ? ['Ler em partes', 'O enunciado separado em “o que eu sei” e “o que pede”, e o Ouvir.']
          : ['Sem pressa', 'O tempo não entra no resultado. Dá para parar e continuar outro dia.'],
        [
          'Correção com o porquê',
          'Dois caminhos, por que as outras não, onde a conta aparece e, em algumas, um valor para mexer.',
        ],
      ]
  const guardado = 'Dá para sair e continuar outro dia.'
  const ouvir = [
    tituloDaAberturaDoRealizador(simulado, false),
    subtitulo,
    ...cartoes.map(([a, b]) => `${a}. ${b}`),
    guardado,
    QUEM_VE_NA_ABERTURA,
  ]
  return {
    subtitulo,
    subtituloCurto,
    cartoes,
    guardado,
    adulto: QUEM_VE_NA_ABERTURA,
    ouvir,
  }
}

/** O lembrete da ficha no lugar das escolhas do plano. */
export const PLANO_NA_FICHA_DO_REALIZADOR =
  'Ao começar, você escolhe o seu plano: na ordem ou em duas voltas, uma meta de tempo se quiser e quanto faz hoje.'

// ── Pular com motivo: a dica da segunda volta ─────────────────────────────────────────────

/** A dica da segunda volta para cada motivo (um jeito de retomar). */
export function dicaDaSegundaVoltaDoRealizador(
  motivo: ActivitySkipReason,
  canguru: boolean,
): string {
  switch (motivo) {
    case 'start':
      return 'Abra a consulta ou teste um caso pequeno: o que o enunciado dá e o que pede?'
    case 'long':
      return 'Estime antes e risque as que fogem da faixa. Talvez baste a conta que decide entre as que sobram.'
    case 'think':
      return 'Tente outro caminho: uma tabela, um desenho na figura ou a conta de trás para a frente.'
    case 'none':
      return canguru
        ? 'Risque o que não faz sentido. No Canguru, a errada desconta: só arrisque se tiver descartado alternativas.'
        : 'Risque o que não faz sentido e escolha entre as que sobram: aqui, errar não desconta.'
  }
}

export function lembreteDaSegundaVoltaDoRealizador(
  motivo: ActivitySkipReason,
  canguru: boolean,
): Readonly<{ titulo: string; dica: string }> {
  return {
    titulo:
      motivo === 'none'
        ? 'Segunda volta · você pulou esta'
        : `Segunda volta · você pulou: ${nomeDoMotivo(motivo).toLowerCase()}`,
    dica: dicaDaSegundaVoltaDoRealizador(motivo, canguru),
  }
}

// ── Quem vê o seu resumo ──────────────────────────────────────────────────────────────────

/** "Só você" (o padrão: nada é criado) ou um link para quem acompanha, com ou sem o processo. */
export type NivelDoResumo = 'me' | AssessmentShareLinkLevel
export const NIVEIS_DO_RESUMO: readonly (readonly [NivelDoResumo, string, string])[] = [
  ['me', 'Só você', 'O resumo fica só com você.'],
  [
    'scores',
    'Um resumo para quem acompanha',
    'Você gera um link com os acertos, o tempo de cada trecho e o que treinar, para mandar a quem acompanha (a escola, a turma da EJA, um mentor). Como você conferiu, a calculadora e a consulta ficam com você.',
  ],
  [
    'process',
    'O resumo com o processo',
    'O link leva também como você conferiu, as estimativas, a calculadora, a consulta e por que pulou.',
  ],
]
export function textoDoNivelDoResumo(nivel: NivelDoResumo, computacao = false): string {
  const texto = NIVEIS_DO_RESUMO.find(([id]) => id === nivel)?.[2] ?? ''
  return `${computacao ? semEstimativaNemCalculadora(texto) : texto} Dá para mudar depois.`
}
export const SEM_LINK_AGORA = 'Não deu para gerar o link agora. Tente de novo.'
export const SEM_DESFAZER_AGORA = 'Não deu para desfazer o link agora. Tente de novo.'
export const LINKS_DEMAIS = 'Você já tem 5 links ativos. Desfaça um para gerar outro.'

const DATA_CURTA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
/** "18/01/2027" (no fuso de São Paulo). */
export function dataCurta(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : DATA_CURTA.format(d)
}
/** "vale até 18/01/2027" */
export const valeAte = (iso: string) => `vale até ${dataCurta(iso)}`
/** O endereço do link: `<origem do Kids>/resumo/<token>`. */
export const enderecoDoResumo = (origem: string, token: string) =>
  `${origem.replace(/\/+$/, '')}/resumo/${token}`

// ── O resultado ───────────────────────────────────────────────────────────────────────────

/**
 * As linhas do Realizador em "Como você conferiu": as estimativas na faixa certa (só nas provas com
 * estimativa), a calculadora (só quando ela está na prova) e a consulta.
 */
export function calculadoraEConsulta(
  simulado: Simulado,
  correcao: readonly Correcao[],
  estimativas: readonly (ActivityEstimateBand | null)[],
  consultadas: readonly boolean[],
  calculadoras: readonly boolean[],
  comCalculadora: boolean,
): string[] {
  const linhas: string[] = []
  if (simulado.questoes.some((q) => q.estimativa)) {
    const estimadas = simulado.questoes.flatMap((q, i) =>
      q.estimativa && estimativas[i] !== null && estimativas[i] !== undefined ? [i] : [],
    )
    const naFaixa = estimadas.filter((i) => estimativas[i] === correcao[i]?.faixaCerta).length
    linhas.push(
      estimadas.length
        ? `Estimativas: na faixa certa em ${naFaixa} de ${estimadas.length}.`
        : 'Você não estimou antes da conta.',
    )
  }
  const questoes = (n: number) => `${n} ${n === 1 ? 'questão' : 'questões'}`
  if (comCalculadora) {
    const n = calculadoras.filter(Boolean).length
    linhas.push(n ? `Usou a calculadora em ${questoes(n)}.` : 'Não usou a calculadora.')
  }
  const n = consultadas.filter(Boolean).length
  linhas.push(n ? `Abriu a consulta em ${questoes(n)}.` : 'Não abriu a consulta.')
  return linhas
}

/** A questão aberta no resultado: quem confere é a própria pessoa, pela rubrica. */
export function itemCNoResultado(explicadas: number): string | null {
  if (!explicadas) return null
  return explicadas === 1
    ? 'O item c você confere pela rubrica, na correção.'
    : `Os ${explicadas} itens c você confere pela rubrica, na correção.`
}

/** "em 47 min" (sem a duração da prova: o tempo não entra no resultado). */
export const tempoFinalDoRealizador = (minutos: number) => `em ${minutos} min`

// ── A questão aberta ──────────────────────────────────────────────────────────────────────

/**
 * Os três critérios da revisão da questão aberta do Realizador (uma decisão com os números): os do
 * canvas (`discursiva.py`) na forma que serve a qualquer decisão. A olímpica (a 2ª fase do
 * Visionário) usa os do Visionário.
 */
export const CRITERIOS_DO_REALIZADOR = [
  'Mostrei com números o que eles dizem?',
  'A minha conclusão segue dos números?',
  'Disse o que ainda falta saber?',
] as const

export const falaDaNotaDoRealizador = (nota: number) =>
  `Anotado: você se deu ${nota}. Depois de entregar, compare com a rubrica e a resposta-modelo.`
export const QUEM_ACOMPANHA_DEU = 'Quem acompanha deu'
export const SO_SE_COMPARTILHAR = 'só se você compartilhar'
export const RUBRICA_E_SUA =
  'A rubrica é sua: compare a sua resposta com a resposta-modelo. Se você compartilhar o resumo, quem acompanha pode dar a nota também.'
export const GRAVACAO_SO_SUA = 'A gravação fica só com você, até você decidir compartilhar.'

// ── O resumo ──────────────────────────────────────────────────────────────────────────────

export const NAO_E_PROVA_OFICIAL =
  'Simulado autoral da plataforma. Não é prova oficial nem tem nota de corte.'
export type VistaDoResumo = 'tudo' | 'link' | 'fora'
export const VISTAS_DO_RESUMO: readonly (readonly [VistaDoResumo, string])[] = [
  ['tudo', 'Você (tudo)'],
  ['link', 'O link para quem acompanha'],
  ['fora', 'O que o link não leva'],
]
