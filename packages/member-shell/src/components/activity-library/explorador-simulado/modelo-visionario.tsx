// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.

import { JOGOS_DO_VISIONARIO } from '@sistemazero/core/activity-games/visionario-basico'
import {
  type ActivityEstimateBand,
  type ActivityInvestigateKind,
  type ActivitySkipReason,
  JUSTIFICATION_PART_LABELS,
} from '@sistemazero/core/activity-interactions'
import type { AssessmentShareLevel } from '@sistemazero/core/activity-learning'
import {
  type Correcao,
  EM_BRANCO,
  type PartesDoArgumento,
  type Questao,
  type Simulado,
} from './modelo'
import { ehCanguru, rotulosDosPassos, textosDaAberturaDoArquiteto } from './modelo-arquiteto-telas'
import {
  CARTOES_COM_CONSULTA,
  ehDeComputacao,
  MOTIVOS_DE_COMPUTACAO,
  semEstimativaNemCalculadora,
} from './modelo-computacao'
import { duracaoDaProva, nn, unidadesDaProva } from './modelo-inventor-telas'

/**
 * O Simulado do Visionário (15 a 17 anos) em regras puras, para o player e os testes: a casca do
 * Arquiteto um degrau acima (canvas do simulado do Visionário, 18/12/2026: `gen-vis/sim.py` e
 * `discursiva.py`). A folha de consulta (os 12 cartões, a mesma nas quatro provas), a estimativa
 * antes da conta, pular com motivo e a dica da segunda volta, o plano do dia, o que o adulto vê (os
 * três níveis) e os textos do resultado e da correção. Os 25 jogos do Básico do Visionário e a
 * tabela aula → jogo moram no core (`activity-games/visionario-basico`).
 */
export {
  JOGO_DA_AULA_DO_VISIONARIO,
  JOGOS_DO_VISIONARIO,
  jogoDaAulaDoVisionario,
} from '@sistemazero/core/activity-games/visionario-basico'

/** "Treinar: jogo 12 · Equações e sistemas" */
export function rotuloDoTreinoDoVisionario(jogo: number): string {
  const titulo = JOGOS_DO_VISIONARIO[jogo]
  return `Treinar: jogo ${nn(jogo)}${titulo ? ` · ${titulo}` : ''}`
}

// ── A folha de consulta ───────────────────────────────────────────────────────────────────

export type CartaoDaConsulta = Readonly<{ id: string; titulo: string; texto: string }>

/** Fórmulas para conferir as contas do simulado de Educação Financeira. */
export const CONSULTA_DE_EDUCACAO_FINANCEIRA: readonly CartaoDaConsulta[] = [
  {
    id: 'orcamento',
    titulo: 'Orçamento',
    texto:
      'Saldo disponível = saldo inicial + entradas − saídas. Uma conta a vencer compromete o orçamento, mas ainda não saiu do caixa.',
  },
  {
    id: 'preco',
    titulo: 'Comparar preços',
    texto:
      'Compare a mesma quantidade e inclua entrega, taxas e parcelas. Divida a diferença pelo preço inicial para achar a variação percentual.',
  },
  {
    id: 'juros',
    titulo: 'Juros e prazos',
    texto:
      'Nos juros simples, a taxa incide sobre o valor inicial. Nos compostos, incide sobre o saldo atualizado. Use a taxa do mesmo período.',
  },
  {
    id: 'poder-de-compra',
    titulo: 'Poder de compra',
    texto:
      'Compare o rendimento líquido com a inflação no mesmo intervalo. Um saldo maior pode comprar menos.',
  },
  {
    id: 'risco',
    titulo: 'Risco e acesso',
    texto:
      'Confira quem deve pagar, em que data o dinheiro pode ser usado e se o valor pode variar na saída.',
  },
]

/** Os 12 cartões da folha de consulta: fórmulas e convenções, os mesmos nas quatro provas. */
export const CONSULTA_DO_VISIONARIO: readonly CartaoDaConsulta[] = [
  { id: 'unidades', titulo: 'Unidades', texto: '1 GB = 1000 MB · 1 h = 60 min · 1 L = 1000 mL' },
  {
    id: 'crescimento',
    titulo: 'Crescer por fator',
    texto: 'Crescer p% é multiplicar por (1 + p/100). Em n períodos: (1 + p/100)ⁿ.',
  },
  {
    id: 'progressoes',
    titulo: 'Progressões',
    texto: 'PA: aₙ = a₁ + (n − 1)r; soma = (a₁ + aₙ) · n ÷ 2. PG: aₙ = a₁ · qⁿ⁻¹.',
  },
  {
    id: 'potencias',
    titulo: 'Potências e logaritmos',
    texto: '10ᵃ ÷ 10ᵇ = 10ᵃ⁻ᵇ. Como 10³ = 1000, log₁₀ 1000 = 3. O logaritmo procura o expoente.',
  },
  {
    id: 'estatistica',
    titulo: 'Média e mediana',
    texto:
      'Média = soma ÷ quantidade. Em ordem, a mediana é o valor central ou a média dos dois centrais se a quantidade for par.',
  },
  {
    id: 'probabilidade',
    titulo: 'Probabilidade',
    texto:
      'Com resultados equiprováveis, P = favoráveis ÷ possíveis. Se P(A) > 0, P(A e B) = P(A) · P(B dado A).',
  },
  {
    id: 'combinatoria',
    titulo: 'Contagem',
    texto: 'Escolhas em sequência: multiplique. C(n, k) = n! ÷ (k! (n − k)!)',
  },
  {
    id: 'area-seno',
    titulo: 'Área do triângulo',
    texto: '½ · a · b · sen θ · sen 30° = ½ · sen 90° = 1',
  },
  { id: 'volumes', titulo: 'Volumes', texto: 'Cilindro: π r² h · Cone: ⅓ π r² h' },
  { id: 'quadratica', titulo: 'Função quadrática', texto: 'a(x − h)² + k: vértice em (h, k)' },
  { id: 'trigonometria', titulo: 'Seno e cosseno', texto: 'sen e cos se repetem a cada 2π (360°)' },
  { id: 'polinomios', titulo: 'Raízes', texto: 'Se r é raiz de P, então (x − r) divide P.' },
]

export const AVISO_DA_CONSULTA =
  'Fórmulas e convenções, as mesmas para todas as questões. Consultar não tira ponto.'

// ── Pular com motivo e a segunda volta ────────────────────────────────────────────────────

/** Os motivos de pular, na ordem dos botões ("Só pular" por último). */
export const MOTIVOS_DE_PULAR: readonly (readonly [ActivitySkipReason, string])[] = [
  ['start', 'Não sei por onde começar'],
  ['long', 'A conta é longa'],
  ['think', 'Quero pensar mais'],
  ['none', 'Só pular'],
]
/** Os motivos da prova: em Computação não há conta ("O texto é longo"). */
export const motivosDaProva = (simulado: Simulado) =>
  ehDeComputacao(simulado) ? MOTIVOS_DE_COMPUTACAO : MOTIVOS_DE_PULAR
export const nomeDoMotivo = (motivo: ActivitySkipReason, motivos = MOTIVOS_DE_PULAR) =>
  motivos.find(([id]) => id === motivo)?.[1] ?? ''

/**
 * A dica da segunda volta para cada motivo (um jeito de retomar). Em "Só pular", a regra da prova:
 * na OBMEP (`obmep`) e nas provas da plataforma errar não desconta; no Canguru, a errada desconta.
 */
export function dicaDaSegundaVolta(
  motivo: ActivitySkipReason,
  canguru: boolean,
  obmep = true,
): string {
  switch (motivo) {
    case 'start':
      return 'Abra a folha de consulta ou teste um caso pequeno: o que o enunciado dá e o que pede?'
    case 'long':
      return 'Estime antes e risque as que fogem da faixa. Talvez baste a conta que decide entre as que sobram.'
    case 'think':
      return 'Tente outro caminho: uma tabela, um desenho na figura ou a conta de trás para a frente.'
    case 'none':
      return canguru
        ? 'Risque o que não faz sentido. No Canguru, a errada desconta: só arrisque se tiver descartado alternativas.'
        : `Risque o que não faz sentido e escolha entre as que sobram: ${obmep ? 'na OBMEP' : 'aqui'}, errar não desconta.`
  }
}

/** A faixa da segunda volta: "Segunda volta · você pulou: a conta é longa" e a dica. */
export function lembreteDaSegundaVolta(
  motivo: ActivitySkipReason,
  canguru: boolean,
  obmep = true,
): Readonly<{ titulo: string; dica: string }> {
  return {
    titulo:
      motivo === 'none'
        ? 'Segunda volta · você pulou esta'
        : `Segunda volta · você pulou: ${nomeDoMotivo(motivo).toLowerCase()}`,
    dica: dicaDaSegundaVolta(motivo, canguru, obmep),
  }
}

/** "3 questões ficaram para a segunda volta: 2 (a conta é longa), 5, 9." */
export function textoDaPrimeiraVoltaDoVisionario(
  simulado: Simulado,
  pendentes: readonly number[],
  motivos: readonly (ActivitySkipReason | null)[],
): string {
  const rotulos = rotulosDosPassos(simulado)
  const nomesDosMotivos = motivosDaProva(simulado)
  const nomes = pendentes.map((i) => {
    const motivo = motivos[i]
    const rotulo = rotulos[i] ?? String(i + 1)
    return motivo && motivo !== 'none'
      ? `${rotulo} (${nomeDoMotivo(motivo, nomesDosMotivos).toLowerCase()})`
      : rotulo
  })
  const n = nomes.length
  return `${n} ${n === 1 ? 'questão ficou' : 'questões ficaram'} para a segunda volta: ${nomes.join(', ')}.`
}

// ── O plano do dia ────────────────────────────────────────────────────────────────────────

export type TrechosDeHoje = 1 | 2 | null

/** O plano do dia vale nas provas objetivas: com trechos e sem a questão em itens (2ª fase). */
export function temPlanoDoDia(simulado: Simulado): boolean {
  return simulado.trechos.length > 1 && !simulado.questoes.some((q) => q.item)
}

/** "Hoje eu faço": a prova toda, 2 trechos (só com mais de 2) ou 1 trecho. */
export function escoposDoDia(simulado: Simulado): readonly (readonly [TrechosDeHoje, string])[] {
  const trechos = simulado.trechos.length
  return [
    [null, `A prova toda (${duracaoDaProva(simulado.minutos)})`],
    ...(trechos > 2 ? [[2, '2 trechos hoje'] as const] : []),
    [1, '1 trecho hoje'],
  ]
}

/** O plano de hoje está cumprido nesta pausa? (os trechos contam do começo desta sessão). */
export function planoDeHojeCumprido(
  hoje: TrechosDeHoje,
  trechoDaPausa: number,
  trechoDoComeco: number,
): boolean {
  return hoje !== null && trechoDaPausa - trechoDoComeco + 1 >= hoje
}

// ── A abertura ────────────────────────────────────────────────────────────────────────────

export const O_QUE_O_ADULTO_VE_NA_ABERTURA =
  'O que o adulto vê, você escolhe no fim e muda quando quiser.'

/** A frase de cima, os quatro cartões e o que o Zappy lê na abertura do Visionário. */
export function textosDaAberturaDoVisionario(simulado: Simulado) {
  const arquiteto = textosDaAberturaDoArquiteto(simulado)
  const comPlanoDoDia = temPlanoDoDia(simulado)
  const comItens = unidadesDaProva(simulado).some((u) => u.itens)
  const subtitulo = comPlanoDoDia
    ? arquiteto.subtitulo.replace(
        'Escolha como vai fazer',
        'Escolha como vai fazer e quanto faz hoje',
      )
    : arquiteto.subtitulo
  const cartoes: readonly (readonly [string, string])[] = ehDeComputacao(simulado)
    ? CARTOES_COM_CONSULTA
    : [
        [
          'Folha de consulta',
          'Fórmulas e convenções à mão, sem decorar. Consultar não tira ponto.',
        ],
        comItens
          ? [
              'O item c em três partes',
              'Monte o argumento em partes e revise com os critérios antes de guardar.',
            ]
          : [
              'Estime antes da conta',
              'Quanto deve dar, mais ou menos? Na correção, você vê se acertou a faixa.',
            ],
        // Na 2ª fase não há alternativa para riscar.
        comItens
          ? [
              'Pular com motivo',
              'Diga por que pulou. Na segunda volta, a questão lembra o motivo e traz uma dica.',
            ]
          : [
              'Riscar, conferir, pular com motivo',
              'Risque o que descartou, diga como conferiu e por que pulou.',
            ],
        [
          'Correção com Investigue',
          'Dois caminhos, o “E se…?” e, em algumas, um valor para mexer e ver a resposta mudar.',
        ],
      ]
  const guardado = 'Dá para sair e continuar outro dia.'
  const ouvir = [
    arquiteto.ouvir[0] ?? '',
    subtitulo,
    ...cartoes.map(([a, b]) => `${a}. ${b}`),
    guardado,
    O_QUE_O_ADULTO_VE_NA_ABERTURA,
  ]
  return {
    subtitulo,
    subtituloCurto: arquiteto.subtituloCurto,
    cartoes,
    guardado,
    adulto: O_QUE_O_ADULTO_VE_NA_ABERTURA,
    ouvir,
  }
}

export const RESPIRE_DO_VISIONARIO =
  'Uma pausa curta ajuda: água, levantar, olhar longe. Se quiser parar, pode sair: fica tudo guardado.'

// ── O que o adulto vê ─────────────────────────────────────────────────────────────────────

/** Os três níveis do acompanhamento combinado: o nome e o que o adulto vê. */
export const NIVEIS_DO_ADULTO: readonly (readonly [AssessmentShareLevel, string, string])[] = [
  [
    'done',
    'Só que fiz a prova',
    'O adulto vê só que você entregou e quando. Acertos e o resto ficam com você.',
  ],
  [
    'scores',
    'Acertos e tempo',
    'O adulto vê os acertos, o tempo de cada trecho, o que os enganos indicam e o que treinar. Como você conferiu, as estimativas, a consulta e os motivos de pular ficam com você.',
  ],
  [
    'process',
    'Também o processo',
    'O adulto vê também como você conferiu, as estimativas, em quais questões abriu a consulta e por que pulou.',
  ],
]
/** O nível que vale: o escolhido; sem a escolha, "Acertos e tempo". */
export const nivelQueVale = (
  nivel: AssessmentShareLevel | null | undefined,
): AssessmentShareLevel => nivel ?? 'scores'
/** A frase da privacidade, que segue o nível. */
export function textoDoNivel(
  nivel: AssessmentShareLevel | null | undefined,
  computacao = false,
): string {
  const texto = NIVEIS_DO_ADULTO.find(([id]) => id === nivelQueVale(nivel))?.[2] ?? ''
  return `${computacao ? semEstimativaNemCalculadora(texto) : texto} Dá para mudar depois.`
}

// ── O resultado ───────────────────────────────────────────────────────────────────────────

const respondida = (corr: Correcao | undefined) => !!corr?.escolha && corr.escolha !== EM_BRANCO

/**
 * As linhas do Visionário em "Como você conferiu": as estimativas na faixa certa (só nas provas
 * com estimativa) e em quantas questões abriu a folha de consulta.
 */
export function estimativasEConsulta(
  simulado: Simulado,
  correcao: readonly Correcao[],
  estimativas: readonly (ActivityEstimateBand | null)[],
  consultadas: readonly boolean[],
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
  const n = consultadas.filter(Boolean).length
  linhas.push(
    n
      ? `Abriu a folha de consulta em ${n} ${n === 1 ? 'questão' : 'questões'}.`
      : 'Não abriu a folha de consulta.',
  )
  return linhas
}

/** "Pulou (a conta é longa): 3, 7; acertou 1 depois." por motivo (sem o "Só pular"). */
export function puladasPorMotivo(
  simulado: Simulado,
  correcao: readonly Correcao[],
  motivos: readonly (ActivitySkipReason | null)[],
): string[] {
  const rotulos = rotulosDosPassos(simulado)
  return motivosDaProva(simulado).flatMap(([id, nome]) => {
    if (id === 'none') return []
    const daqui = simulado.questoes.flatMap((_, i) => (motivos[i] === id ? [i] : []))
    if (!daqui.length) return []
    const acertou = daqui.filter((i) => respondida(correcao[i]) && correcao[i]?.acertou).length
    return [
      `Pulou (${nome.toLowerCase()}): ${daqui.map((i) => rotulos[i]).join(', ')}; acertou ${acertou} depois.`,
    ]
  })
}

// ── A correção ────────────────────────────────────────────────────────────────────────────

/**
 * A estimativa na correção: "Sua estimativa: «…», na faixa certa." / "… A resposta estava em
 * «…»." / "Você não estimou nesta. …". Null sem as faixas ou sem a faixa certa.
 */
export function estimativaNaCorrecao(
  questao: Questao,
  corr: Correcao,
  sua: ActivityEstimateBand | null,
): string | null {
  const faixas = questao.estimativa
  if (!faixas || corr.faixaCerta === undefined) return null
  const certa = faixas[corr.faixaCerta]
  if (sua === null) return `Você não estimou nesta. A resposta estava em “${certa}”.`
  if (sua === corr.faixaCerta) return `Sua estimativa: “${faixas[sua]}”, na faixa certa.`
  return `Sua estimativa: “${faixas[sua]}”. A resposta estava em “${certa}”.`
}

/**
 * O título do Investigue pelo tipo (o do modelo e dos dados é o da 2ª fase; o dos dois planos
 * lineares, o da questão aberta do Realizador).
 */
export function tituloDoInvestigue(tipo: ActivityInvestigateKind): string {
  return tipo === 'model-vs-data'
    ? 'Investigue: a previsão, os dados e um modelo com teto'
    : tipo === 'linear-vs-linear'
      ? 'Investigue: mexa no uso do mês'
      : 'Investigue: mexa e veja a resposta mudar'
}

// ── O item c em partes ────────────────────────────────────────────────────────────────────

/** Os três critérios da revisão do item c do Visionário (a mesma régua para as seis questões). */
export const CRITERIOS_DO_VISIONARIO = [
  'Respondi o que a pergunta pede, com a conta?',
  'Expliquei o porquê, e não só o resultado?',
  'Conferi ou propus um ajuste?',
] as const

/** Os rótulos das partes: os da questão (`partPrompts`) ou os do Arquiteto. */
export function rotulosDasPartes(questao: Questao): readonly string[] {
  return questao.partes?.map((p) => p.label) ?? Object.values(JUSTIFICATION_PART_LABELS)
}

/** "Ainda em branco: o que eu mudaria. Dá para guardar assim e voltar depois." (null sem vazia). */
export function partesEmBranco(
  questao: Questao,
  partes: PartesDoArgumento | undefined,
): string | null {
  const rotulos = rotulosDasPartes(questao)
  const chaves = ['claim', 'reason', 'check'] as const
  const vazias = chaves.flatMap((chave, k) =>
    (partes?.[chave] ?? '').trim() ? [] : [(rotulos[k] ?? '').toLowerCase()],
  )
  if (!vazias.length) return null
  return `Ainda em branco: ${vazias.join(', ')}. Dá para guardar assim e voltar depois.`
}

/** A questão é do Canguru (o "Só pular" lembra que a errada desconta)? */
export { ehCanguru }
