import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR, AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { aulaConPistasFora } from '../src/activity-games/explorador/k3'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import { RR3_AULAS } from '../src/activity-games/explorador/rr3-aulas'
import { CASOS_RV8 } from '../src/activity-games/explorador/rv8-casos'
import {
  visTabelaDaSoma,
  visTabelaFaces,
  visTabelaFala,
  visTabelaNomes,
} from '../src/activity-games/explorador/w4'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * O módulo 8 da Matemática do Realizador (aulas 43 a 47), como o curso usa (`AULAS_REALIZADOR`,
 * revisão de 22/12/2026): o caso próprio de cada momento (`rv8-casos.ts`), com a resposta
 * recalculada pela mecânica, os retornos que apontam o que conferir sem dar a resposta, a previsão
 * e a situação nova. O protótipo (`AULAS_REALIZADOR_BASE`) continua o mesmo. Duas mecânicas
 * cresceram só por acréscimo, e as outras faixas não mudam: a tabela das moedas com `eventos`
 * (`w4.ts`) e as pistas com o cartão de outra forma no momento 1 (`k3.ts`, `aulaConPistasFora`).
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const raw = (v: unknown) => v as Record<string, unknown>

const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

const AULAS = [43, 44, 45, 46, 47] as const
const MECANICA: Readonly<Record<number, string>> = {
  43: 'aula_inv_malha',
  44: 'aula_vis_trigonometria',
  45: 'aula_vis_tabela_casos',
  46: 'aula_con_pistas',
  47: 'aula_inv_invariante',
}
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
  if (!item) throw new Error(`Sem momento: ${aula}-${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ chave: `${aula}-${m}`, aula, m, item: momento(aula, m) })),
  )

/** O caso de cada momento: os campos da config que mudaram e as respostas. */
const CASO: Readonly<Record<string, Readonly<{ config: Patch; respostas: readonly unknown[] }>>> = {
  '43-1': { config: { unidade: 11, alvo: [4, 3] }, respostas: [3025, 55] },
  '43-2': { config: { unidade: 19, alvo: [4, 3] }, respostas: [95] },
  '44-1': { config: { oposto: 45, adjacente: 24 }, respostas: [51, 15, 17] },
  '44-2': { config: { lado: 18 }, respostas: [9, 81] },
  '45-1': {
    config: {
      objeto: 'moedas',
      eventos: { nomes: ['1º cliente', '2º cliente'], faces: ['Pix', 'cartão'] },
    },
    respostas: [4, 3],
  },
  '45-2': {
    config: { objeto: 'dados', soma: 5, plano: ['Todos os pares', 'Marcar soma 5', 'A chance'] },
    respostas: [9],
  },
  '46-1': {
    config: { regra: { forma: 'quadrado', pintura: 'listrado' }, cartao: 'triangulo' },
    respostas: ['nao'],
  },
  '46-2': { config: { regra: { forma: 'circulo', pintura: 'liso' } }, respostas: ['nao'] },
  '47-1': { config: { montes: [3, 14], alvo: [6, 12], jogadas: 3 }, respostas: [17, 18] },
  '47-2': {
    config: { montes: [7], alvo: [18], jogadas: 4, sobraNoDesenho: true, semAntecipar: true },
    respostas: [1],
  },
}

const TODAS = Array.from({ length: 36 }, (_, i) => i)
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
const MALHA = { caminho: 'xxxxyyy' }
const TRIG = { num: 0, den: 2 }
const CLIENTES = { casas: [0, 1, 3, 2] }
const SOMA5 = [3, 8, 13, 18]
const DADOS = { casas: TODAS, marcadas: SOMA5 }
const PISTAS = { leu: true, olhou: true }
const CONTRA = [cartao('circulo', 'listrado'), cartao('quadrado', 'liso')]
/** A jogada que chega ao fim do brinquedo. */
const VENCE: Readonly<Record<string, Patch>> = {
  '43-1': { ...MALHA, registro: [3025, 55] },
  '43-2': { ...MALHA, registro: [95] },
  '44-1': { ...TRIG, registro: [51, 15, 17] },
  '44-2': { registro: [9, 81] },
  '45-1': { ...CLIENTES, registro: [4, 3] },
  '45-2': { ...DADOS, registro: [9] },
  '46-1': { ...PISTAS, conclusao: 'nao' },
  '46-2': { cartoes: CONTRA, resposta: 'nao' },
  '47-1': { jogadas: [1, 1, 1], registro: [17, 18] },
  '47-2': { jogadas: [1, 1, -1, 1], registro: [1] },
}

/** Os erros típicos do brinquedo: a jogada e a fala exata. */
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '43-1': [
    [{ ...MALHA, registro: [77] }, '44 + 33 soma os lados. Aqui some os quadrados dos lados.'],
    [{ ...MALHA, registro: [1936] }, 'Esse é um quadrado só, o do lado de baixo. Some os dois.'],
    [{ ...MALHA, registro: [1089] }, 'Esse é um quadrado só, o do lado em pé. Some os dois.'],
    [{ ...MALHA, registro: [2000] }, 'Some os números dos dois quadrados: o de 44 e o de 33.'],
    [
      { ...MALHA, registro: [3025, 77] },
      'Pela malha são 77. AB é a reta, mais curta que o caminho.',
    ],
    [{ ...MALHA, registro: [3025, 3025] }, 'Esse número é AB vezes AB. Falta achar AB.'],
    [
      { ...MALHA, registro: [3025, 44] },
      '44 é só o lado de baixo. AB é a reta, mais longa que cada lado.',
    ],
    [{ ...MALHA, registro: [3025, 50] }, '50 × 50 = 2500. Ainda falta para 3025.'],
    [{ caminho: 'xxxyyyy' }, 'O par é (x, y): primeiro 44 para a direita, depois 33 para cima.'],
  ],
  '43-2': [
    [{ ...MALHA, registro: [133] }, 'Pela malha são 133. AB é a reta.'],
    [{ ...MALHA, registro: [9025] }, 'Esse número é AB vezes AB. Falta achar AB.'],
    [
      { ...MALHA, registro: [55] },
      '55 é a AB de antes, com quadrados de 11. Agora cada um vale 19.',
    ],
    [{ ...MALHA, registro: [76] }, '76 é só o lado de baixo. AB é a reta de A até B.'],
    [{ ...MALHA, registro: [99] }, '99 × 99 = 9801. Passou de 9025.'],
  ],
  '44-1': [
    [{ registro: [69] }, '45 + 24 soma os lados. A hipotenusa sai dos quadrados dos catetos.'],
    [
      { registro: [40] },
      'A hipotenusa fica de frente para o ângulo reto: é o maior lado, maior que 45.',
    ],
    [{ registro: [50] }, '50 × 50 = 2500: falta para 2601.'],
    [
      { ...TRIG, registro: [51, 45] },
      'Ainda dá para simplificar: há um número que divide 45 e 51 ao mesmo tempo.',
    ],
    [{ ...TRIG, registro: [51, 8] }, '8 vem do 24, o adjacente. Em cima fica o oposto, o 45.'],
    [
      { ...TRIG, registro: [51, 9] },
      '9 vem de dividir por 5, e o 51 não se divide por 5. Use um divisor dos dois.',
    ],
    [
      { ...TRIG, registro: [51, 5] },
      'Que número divide 45 e 51 ao mesmo tempo? Divida o 45 por ele.',
    ],
    [{ ...TRIG, registro: [51, 15, 51] }, 'Divida o 51 pelo mesmo número que dividiu o 45.'],
    [
      { ...TRIG, registro: [51, 15, 8] },
      '8 = 24 ÷ 3 viria do adjacente. Embaixo fica a hipotenusa 51.',
    ],
  ],
  '44-2': [
    [
      { registro: [18] },
      '18 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
    ],
    [
      { registro: [16] },
      'Perto de 15,6 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
    ],
    [{ registro: [20] }, 'A altura é cateto do triângulo pequeno: menor que a hipotenusa 18.'],
    [{ registro: [6] }, 'No triângulo pequeno: sen 30° = altura ÷ 18.'],
    [{ registro: [9, 27] }, '18 + 9 soma. A área do triângulo é base × altura ÷ 2.'],
    [{ registro: [9, 18] }, 'Essa é a base. A área usa a base e a altura: base × altura ÷ 2.'],
    [
      { registro: [9, 40] },
      'Área do triângulo: base × altura ÷ 2, com base 18 e a altura que você achou.',
    ],
  ],
  '45-1': [
    [
      { ...CLIENTES, registro: [3] },
      'Esse total conta 2 Pix, 1 Pix e nenhum Pix. Mas Pix e cartão, e cartão e Pix, são 2 casas.',
    ],
    [
      { ...CLIENTES, registro: [2] },
      '2 são os clientes. Conte as casas da tabela: uma para cada par de resultados.',
    ],
    [
      { ...CLIENTES, registro: [5] },
      'Conte as casas da tabela: cada linha é um resultado do 1º cliente.',
    ],
    [
      { ...CLIENTES, registro: [4, 4] },
      'Esse total conta também cartão e cartão, que não tem Pix.',
    ],
    [{ ...CLIENTES, registro: [4, 0] }, 'Conte as casas que têm pelo menos um Pix.'],
  ],
  '45-2': [
    [
      { ...DADOS, registro: [4] },
      '4 são as casas marcadas. A chance compara essas casas com todas, em fração simplificada.',
    ],
    [
      { ...DADOS, registro: [36] },
      '36 são todos os pares. A chance compara as casas marcadas com as 36.',
    ],
    [
      { ...DADOS, registro: [5] },
      '5 é a soma pedida. A chance vem das casas marcadas, entre as 36.',
    ],
    [
      { ...DADOS, registro: [11] },
      'Há 11 somas possíveis, mas não valem igual: cada soma ocupa um número diferente de casas.',
    ],
    [
      { ...DADOS, registro: [18] },
      '18 seria com 2 casas, como se 1 + 4 e 4 + 1 fossem uma só. Conte as casas marcadas.',
    ],
    [
      { ...DADOS, registro: [12] },
      'Confira: as casas marcadas sobre todas as casas, simplificado até o 1 em cima.',
    ],
  ],
  '46-1': [
    [
      { ...PISTAS, conclusao: 'listrado' },
      'Listrado pode ser, mas confira: de que forma a regra fala? E o cartão, que forma tem?',
    ],
    [
      { ...PISTAS, conclusao: 'liso' },
      'Liso pode ser, mas confira: a regra fala de quadrados, e o cartão é um triângulo.',
    ],
  ],
  '46-2': [
    [{ cartoes: [cartao('circulo', 'listrado')] }, 'Quebra a regra: todo círculo é liso.'],
    [
      {
        cartoes: [
          cartao('circulo', 'listrado'),
          cartao('circulo', 'liso'),
          cartao('triangulo', 'listrado'),
        ],
      },
      'Respeita a regra: ela só fala de círculos. Monte um cartão liso de outra forma.',
    ],
    [
      { cartoes: CONTRA, resposta: 'sim' },
      'Olhe a tabela: os cartões lisos que a regra aceita são todos círculos?',
    ],
  ],
  '47-1': [
    [{ jogadas: [1, 1, 1], registro: [42, null] }, 'Aqui é somar, não multiplicar.'],
    [{ jogadas: [1, 1, 1], registro: [11, null] }, 'Aqui é somar, não subtrair.'],
    [
      { jogadas: [1, 1, 1], registro: [20, null] },
      'Some as duas quantidades da 1ª dupla do histórico.',
    ],
    [
      { jogadas: [1, 1, 1], registro: [17, 17] },
      'Essa é a soma do começo. Agora some os dois números do alvo.',
    ],
    [{ jogadas: [1, 1, 1], registro: [17, 72] }, 'Aqui é somar, não multiplicar.'],
    [{ jogadas: [1, 1, 1], registro: [17, 6] }, 'Aqui é somar, não subtrair.'],
    [{ jogadas: [1, 1, 1], registro: [17, 19] }, 'Confira: some os dois números do alvo.'],
  ],
  '47-2': [
    [
      { jogadas: [1, 1, -1, 1], registro: [0] },
      '+2 ou −2 entra ou sai em par: a peça sem par do desenho não sai.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [2] },
      '2 é o que a jogada põe ou tira. A sobra é o que fica sem par.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [3] },
      '3 são os pares do desenho. A sobra é a peça que fica sem par.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [5] },
      'Confira no desenho a peça sem par: alguma jogada mexe nela?',
    ],
  ],
}

/** A previsão (pergunta e a opção que acontece), o caminho certo e a razão certa. */
const PASSO: Readonly<
  Record<string, Readonly<{ prever: string; previsao: number; metodo: number; certa: number }>>
> = {
  '43-1': {
    prever: 'A em (0, 0) e B em (44, 33). A reta AB mede mais ou menos que 44 + 33?',
    previsao: 1,
    metodo: 1,
    certa: 0,
  },
  '43-2': {
    prever: 'O quadrado passou de 11 para 19. AB muda na mesma razão que os lados?',
    previsao: 0,
    metodo: 0,
    certa: 1,
  },
  '44-1': {
    prever: 'Catetos 45 e 24. A hipotenusa fica mais perto de 45 ou de 45 + 24?',
    previsao: 0,
    metodo: 0,
    certa: 1,
  },
  '44-2': {
    prever: 'Lados 18 e 18 com 30° entre eles, sem ângulo reto. A área dá 18 × 18 ÷ 2?',
    previsao: 1,
    metodo: 1,
    certa: 1,
  },
  '45-1': {
    prever: 'Dois clientes, Pix ou cartão: nenhum, 1 ou 2 no Pix têm a mesma chance?',
    previsao: 1,
    metodo: 0,
    certa: 1,
  },
  '45-2': {
    prever: 'Agora 2 dados. A soma 5 e a soma 8: qual sai mais?',
    previsao: 2,
    metodo: 0,
    certa: 0,
  },
  '46-1': {
    prever: 'A regra diz “todo quadrado é listrado”. Pode existir um triângulo liso?',
    previsao: 0,
    metodo: 1,
    certa: 0,
  },
  '46-2': {
    prever: 'A regra diz “todo círculo é liso”. Então todo cartão liso é círculo?',
    previsao: 1,
    metodo: 0,
    certa: 2,
  },
  '47-1': {
    prever: 'De (3, 14), passando 1 de b para a, dá para chegar a (6, 12)?',
    previsao: 1,
    metodo: 0,
    certa: 1,
  },
  '47-2': {
    prever: 'Agora um monte de 7 e jogadas de +2 ou −2. Dá para chegar a 18?',
    previsao: 1,
    metodo: 2,
    certa: 0,
  },
}

/**
 * As falas fixas da mecânica (com a previsão feita): a jogada, a fala e a primeira lacuna ainda
 * vazia. Nenhuma diz a resposta dela nem a das seguintes.
 */
const FIXAS: Readonly<Record<string, readonly (readonly [Patch, string, number])[]>> = {
  '43-1': [
    [{}, 'Leve o ponto até B = (44, 33). Primeiro x, para a direita; depois y, para cima.', 0],
    [MALHA, 'Chegou em B! Os lados medem 44 e 33. Some os quadrados: 1936 + 1089.', 0],
    [
      { ...MALHA, registro: [3025] },
      'Isso: AB × AB = 3025. Que número vezes ele mesmo dá 3025?',
      1,
    ],
  ],
  '43-2': [[MALHA, 'Chegou em B! Os lados medem 76 e 57. Quanto mede a reta AB?', 0]],
  '44-1': [
    [{}, 'Catetos 45 e 24. Qual é o seno de θ, o ângulo oposto ao 45? Primeiro, a hipotenusa.', 0],
    [
      { registro: [51] },
      'Hipotenusa 51. Monte sen θ: arraste o lado oposto para cima e a hipotenusa para baixo.',
      1,
    ],
    [
      { ...TRIG, registro: [51] },
      'sen θ = 45/51. Simplifique: divida em cima e embaixo pelo mesmo número.',
      1,
    ],
    [{ ...TRIG, registro: [51, 15] }, '45 ÷ 3 = 15. E embaixo?', 2],
  ],
  '44-2': [
    [{}, 'Lados 18 e 18 com 30° entre eles. Qual é a área? Comece pela altura.', 0],
    [{ registro: [9] }, 'Altura 9. Agora a área do triângulo, com base 18.', 1],
  ],
  '45-1': [
    [{}, 'Toque num resultado do 1º cliente: a linha ganha os do 2º cliente.', 0],
    [CLIENTES, 'Tabela pronta. Registro: quantos casos há ao todo, com cartão e cartão?', 0],
    [
      { ...CLIENTES, registro: [4] },
      'Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem Pix.',
      1,
    ],
  ],
  '45-2': [
    [{ casas: TODAS }, 'Tabela pronta. Agora toque nas casas com soma 5.', 0],
    [DADOS, '4 casas com soma 5, entre 36. A chance é 1 em quantas?', 0],
  ],
  '47-1': [
    [
      { jogadas: [1, 1, 1] },
      'O a passou por 6, mas o b estava em 11, não em 12. Some a 1ª dupla: 3 + 14.',
      0,
    ],
    [
      { jogadas: [1, 1, 1], registro: [17, null] },
      'Isso: 17. Veja o histórico: toda dupla soma 17. E o alvo, 6 + 12?',
      1,
    ],
  ],
  '47-2': [
    [
      { jogadas: [1, 1, -1, 1] },
      'Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?',
      0,
    ],
  ],
}

/**
 * O "No vídeo:" que os vídeos do módulo 8 dão a cada momento (fonte: `realizador_video/m8.py`,
 * copiado para o core pelo `rever_no_core.py` do coordenador).
 */
const REVER: Readonly<Record<number, readonly [string, string]>> = {
  43: [
    'No vídeo: a distância entre dois pontos sai das diferenças das coordenadas, não da posição da origem.',
    'No vídeo: se os dois lados crescem na mesma razão, a reta entre os pontos cresce nessa razão.',
  ],
  44: [
    'No vídeo: seno é o lado oposto dividido pela hipotenusa, com o ângulo escolhido antes.',
    'No vídeo: a altura é o lado inclinado vezes o seno do ângulo.',
  ],
  45: [
    'No vídeo: os casos com pelo menos um e o caso com nenhum dividem a tabela inteira.',
    'No vídeo: somas diferentes podem ocupar números diferentes de casas.',
  ],
  46: [
    'No vídeo: uma regra sobre todos de um grupo não diz nada sobre quem está fora dele.',
    'No vídeo: a volta de uma regra precisa ser conferida, e um caso basta para derrubá-la.',
  ],
  47: [
    'No vídeo: quem confere precisa ver o que a jogada não muda e o alvo comparado com isso.',
    'No vídeo: tentar e não chegar não convence ninguém. Convence o que nunca muda.',
  ],
}

/** O número `n` aparece no texto por inteiro (não como pedaço de outro número ou de uma fração). */
const dizNumero = (texto: string, n: number) =>
  new RegExp(`(?<![\\d/,])${n}(?![\\d/,])`).test(texto)

/** As lacunas da solução, na ordem em que a tela as abre. */
const lacunasDe = (item: AulaFaiscaMomento): readonly Lacuna[] =>
  ((raw(item.solution).registro ?? []) as Lacuna[]).slice()

/** As outras faixas e os protótipos (de onde as faixas partem). */
const OUTRAS = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
  visionario: AULAS_VISIONARIO,
  'visionario-prototipo': AULAS_VISIONARIO_BASE,
  'realizador-prototipo': AULAS_REALIZADOR_BASE,
}
const SO_DA_FAIXA = [
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'situacao',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
  'semAntecipar',
]
/** A config sem o que não é o caso: o passo da faixa, o tema, o plano e as falas sem antecipar. */
const casoDe = (config: unknown) =>
  estavel(Object.fromEntries(Object.entries(raw(config)).filter(([k]) => !SO_DA_FAIXA.includes(k))))
/** JSON com as chaves em ordem, em todos os níveis (campo indefinido fica de fora, como no JSON). */
const estavel = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(estavel).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v)
          .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${estavel((v as Record<string, unknown>)[k])}`)
          .join(',')}}`
      : JSON.stringify(v)

describe('Matemática do Realizador, módulo 8 (aulas 43 a 47): o caso próprio', () => {
  test('as cinco aulas têm caso em rv8-casos, com a mecânica de cada uma', () => {
    expect(Object.keys(CASOS_RV8).map(Number)).toEqual([...AULAS])
    for (const { chave, aula, item } of todos()) {
      expect(item.config.mechanic, chave).toBe(MECANICA[aula] as never)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
      expect(item.config).toMatchObject(CASO[chave]?.config ?? {})
    }
    // A aula 46, momento 2, responde por Sim / Não (sem a resposta por razão).
    expect(raw(momento(46, 2).config).respostaPorRazao).toBeUndefined()
    expect(aulaConPistasFora(momento(46, 1).config as never)).toBe(true)
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    for (const aula of [43, 44, 45, 47])
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR3_AULAS[aula] as never)
    expect(AULAS_REALIZADOR_BASE[46]).toBe(RR1_AULAS[46] as never)
    const b = (aula: number, m: number) => raw(AULAS_REALIZADOR_BASE[aula]?.[m]?.config)
    expect(b(43, 0).unidade).toBe(4)
    expect(b(43, 1).unidade).toBe(8)
    expect(b(44, 0)).toMatchObject({ oposto: 15, adjacente: 20 })
    expect(b(44, 1).lado).toBe(8)
    expect(b(45, 0)).not.toHaveProperty('eventos')
    expect(b(45, 1).soma).toBe(7)
    expect(b(46, 0)).toMatchObject({
      regra: { forma: 'triangulo', pintura: 'listrado' },
      cartao: 'triangulo',
    })
    expect(b(46, 1)).toMatchObject({ respostaPorRazao: true })
    expect(b(47, 0).montes).toEqual([3, 9])
    expect(b(47, 1).montes).toEqual([5])
    expect(b(47, 1)).not.toHaveProperty('semAntecipar')
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.safeParse(item.config)
      expect(config.error?.issues, chave).toBeUndefined()
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      if (!config.success) continue
      expect(faiscaGameSolutionIssue(config.data, solution), chave).toBeNull()
      const start = createFaiscaGameState(config.data)
      expect(parseFaiscaGameState(config.data, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config.data, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config.data)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      const learner = JSON.stringify(
        toLearnerActivityInteraction(
          ActivityInteractionDefinitionSchema.parse({
            version: ACTIVITY_INTERACTION_VERSION,
            kind: 'faisca_game',
            prompt: item.prompt,
            hints: item.hints,
            config: item.config,
            solution: item.solution,
          }),
        ),
      )
      expect(learner).not.toContain('"solution"')
      expect(learner).not.toContain('falasMetodos')
      expect(learner).not.toContain('explanation')
      expect(learner).not.toContain('"registro":[{')
      expect(learner).not.toContain('"conclusao"')
      const emJson = (texto: string) => JSON.stringify(texto).slice(1, -1)
      expect(learner).toContain(emJson(cfg(item).situacao.contexto))
      expect(learner).toContain(emJson(cfg(item).previsao.pergunta))
    }
  })

  test('as respostas são as da mecânica; a jogada certa passa pela previsão e pela situação', () => {
    // As casas da soma 5: 1 + 4, 2 + 3, 3 + 2 e 4 + 1.
    expect(visTabelaDaSoma({ objeto: 'dados', soma: 5 })).toEqual(SOMA5)
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave] ?? {}
      const passo = PASSO[chave]
      if (!passo) throw new Error(`Sem passo: ${chave}`)
      const lacunas = lacunasDe(item)
      if (lacunas.length)
        expect(
          lacunas.map((l) => l.certo),
          chave,
        ).toEqual(CASO[chave]?.respostas as never)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, vence)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const jogada = { ...vence, previsao: passo.previsao }
      expect(check(item, jogada), chave).toMatchObject({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = passo.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra })).toMatchObject({
        marks: ['situacao', 'previsao-diferente'],
      })
      const { situacao } = sol(item)
      for (const [metodo, fala] of situacao.falasMetodos.entries()) {
        if (metodo === situacao.metodo) continue
        expect(check(item, { ...jogada, situacaoMetodo: metodo }), chave).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['situacao', `situacao-metodo-${metodo}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, { ...jogada, situacaoMetodo: metodo })).toBe(true)
      }
      const achou = { ...jogada, situacaoMetodo: situacao.metodo }
      expect(check(item, achou), chave).toMatchObject({
        result: 'not_yet',
        feedback: situacao.falasMetodos[situacao.metodo] as never,
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2]) {
        if (i === situacao.certa) continue
        expect(check(item, { ...achou, situacaoRazao: i }), chave).toMatchObject({
          result: 'not_yet',
          feedback: situacao.falas[i] as never,
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, { ...achou, situacaoRazao: i })).toBe(true)
      }
      expect(check(item, { ...achou, situacaoRazao: situacao.certa }), chave).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      // A razão certa sem o brinquedo pronto não passa.
      expect(
        check(item, {
          previsao: passo.previsao,
          situacaoMetodo: situacao.metodo,
          situacaoRazao: situacao.certa,
        }).result,
      ).toBe('not_yet')
    }
  })

  test('a previsão e a situação têm a forma certa', () => {
    for (const { chave, item } of todos()) {
      const passo = PASSO[chave]
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao.pergunta, chave).toBe(passo?.prever as never)
      expect(solution.previsao).toBe(passo?.previsao as never)
      expect(solution.previsao).toBeLessThan(config.previsao.opcoes.length)
      expect(solution.situacao.metodo, chave).toBe(passo?.metodo as never)
      expect(solution.situacao.certa, chave).toBe(passo?.certa as never)
      expect(config.situacao.metodos).toHaveLength(3)
      expect(config.situacao.razoes).toHaveLength(3)
      expect(solution.situacao.falasMetodos).toHaveLength(3)
      // O caminho certo usa a mesma matemática (ou a mesma lógica) da aula; os outros, não.
      for (const [i, fala] of solution.situacao.falasMetodos.entries())
        if (i === solution.situacao.metodo)
          expect(fala, chave).toMatch(/^É a mesma (matemática|lógica) da aula/)
        else expect(fala, chave).not.toMatch(/^É a mesma/)
      // A fala da razão certa é a da festa; as três são diferentes.
      expect(solution.situacao.falas[solution.situacao.certa]).toBe(solution.explanation)
      expect(new Set(solution.situacao.falas).size).toBe(3)
    }
  })

  test('as contas das situações novas batem', () => {
    // 43, momento 1: a farmácia em (3, 1) e o mercado em (9, 9): diferenças 6 e 8, reta 10.
    expect(6 * 6 + 8 * 8).toBe(10 * 10)
    // 43, momento 2: a diagonal de 10 m com os lados × 1,5 vai a 15 m; a área cresce × 2,25.
    expect(10 * 1.5).toBe(15)
    expect(1.5 * 1.5).toBe(2.25)
    // 44, momento 2: lados 40 e 26 com 30°: altura 13, área 260; o atalho dá o dobro, 520;
    // 30% de 40 × 26 dá 312.
    expect(26 / 2).toBe(13)
    expect((40 * 13) / 2).toBe(260)
    expect((40 * 26) / 2).toBe(2 * 260)
    expect((40 * 26 * 30) / 100).toBe(312)
    // 45, momento 2: as somas 2 e 12 ocupam uma casa cada entre as 36: 2/36 = 1/18.
    const casas = (soma: number) => visTabelaDaSoma({ objeto: 'dados', soma }).length
    expect(casas(2) + casas(12)).toBe(2)
    expect(casas(7)).toBe(6)
    expect(2 / 36).toBe(1 / 18)
    const s44 = sol(momento(44, 2)).situacao
    expect(s44.falasMetodos[s44.metodo]).toContain('260 m²')
    expect(s44.falasMetodos[s44.metodo]).not.toMatch(/\b30\b/)
  })

  test('os erros típicos do brinquedo dão a fala exata (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado, chave).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks ?? []).not.toContain('situacao')
      }
    }
  })

  test('nenhuma dica, retorno, previsão ou fala fixa diz uma resposta ainda não preenchida', () => {
    for (const { chave, item } of todos()) {
      const respostas = CASO[chave]?.respostas ?? []
      const antes = [item.prompt, ...item.hints, cfg(item).previsao.pergunta]
      if (item.config.mechanic === 'aula_con_pistas') {
        const s = raw(item.solution)
        const retornos = [
          ...((s.conclusao as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
          ...((s.resposta as { erros?: { fala: string }[] } | undefined)?.erros ?? []),
        ].map((e) => e.fala)
        const falas = s.falas as string[]
        const dica = typeof s.dica === 'string' ? [s.dica] : []
        for (const texto of [...antes, ...retornos, ...falas, ...dica]) {
          expect(texto, chave).not.toMatch(/não dá para saber/i)
          expect(texto, chave).not.toMatch(/não precisa/i)
        }
        continue
      }
      for (const texto of antes)
        for (const r of respostas)
          expect(dizNumero(texto, r as number), `${chave}: ${texto}`).toBe(false)
      for (const [i, lacuna] of lacunasDe(item).entries()) {
        const retornos = [
          ...(lacuna.erros ?? []).map((e) => e.fala),
          ...(lacuna.outro ? [lacuna.outro] : []),
        ]
        // A lacuna i ainda vazia: nenhum retorno dela diz a resposta dela nem a das seguintes.
        for (const texto of retornos)
          for (const r of respostas.slice(i))
            expect(dizNumero(texto, r as number), `${chave}: ${texto}`).toBe(false)
      }
      for (const [jogada, fala, vazias] of FIXAS[chave] ?? []) {
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado, chave).toMatchObject({ result: 'not_yet', feedback: fala })
        for (const r of respostas.slice(vazias))
          expect(dizNumero(fala, r as number), `${chave}: ${fala}`).toBe(false)
        expect(fala).not.toMatch(/(pares|ímpares)!/)
      }
    }
  })

  test('a tabela com eventos: as falas do dia a dia; sem o campo, as moedas de antes', () => {
    const r45 = momento(45, 1)
    const config = r45.config as never
    expect(visTabelaFaces(config)).toEqual(['Pix', 'cartão'])
    expect(visTabelaNomes(config)).toEqual(['1º cliente', '2º cliente'])
    expect(visTabelaFala.casa(config, 0, 1)).toBe('Pix e cartão.')
    expect(visTabelaFala.casa(config, 1, 1)).toBe(
      'cartão e cartão: nenhum Pix. É um caso possível, mas fica fora da conta.',
    )
    expect(visTabelaFala.linha(config, 0, 0)).toBe(
      'Com Pix no 1º cliente, o 2º cliente pode ter Pix ou cartão. Agora a outra linha.',
    )
    // O Visionário 20 (as moedas, sem o campo) continua com as falas de antes.
    const v20 = AULAS_VISIONARIO[20]?.[0]
    if (!v20) throw new Error('Sem o Visionário 20')
    const moedas = v20.config as never
    expect(v20.config).not.toHaveProperty('eventos')
    expect(visTabelaFaces(moedas)).toEqual(['cara', 'coroa'])
    expect(visTabelaFala.semAlvo(moedas)).toBe(visTabelaFala.semCara)
    expect(visTabelaFala.casa(moedas, 1, 1)).toBe(visTabelaFala.semCara)
    expect(visTabelaFala.comeco(moedas)).toBe(
      'Duas moedas. Toque numa face da 1ª moeda para testar as faces da 2ª.',
    )
    expect(visTabelaFala.linha(moedas, 0, 0)).toBe(
      'A 1ª deu cara: a 2ª pode dar cara ou coroa. Agora a outra face.',
    )
    expect(check(v20, { casas: [0, 1, 3, 2], previsao: 0 }).feedback).toBe(
      'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?',
    )
    expect(check(v20, { casas: [0, 1, 3, 2], registro: [4], previsao: 0 }).feedback).toBe(
      'Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem cara.',
    )
    // Os eventos são só das moedas, com faces e nomes diferentes.
    const eventos = { nomes: ['1º cliente', '2º cliente'], faces: ['Pix', 'cartão'] }
    const dados = raw(momento(45, 2).config)
    expect(FaiscaGameConfigSchema.safeParse({ ...dados, eventos }).success).toBe(false)
    const repetidas = { ...eventos, faces: ['Pix', 'Pix'] }
    expect(FaiscaGameConfigSchema.safeParse({ ...raw(config), eventos: repetidas }).success).toBe(
      false,
    )
  })

  test('as pistas com o cartão de outra forma; com o da forma da regra, como antes', () => {
    const r46 = momento(46, 1)
    const config = FaiscaGameConfigSchema.parse(r46.config)
    const solution = raw(r46.solution)
    expect(solution.desenho).toBeUndefined()
    expect(solution.falas).toHaveLength(3)
    // Pedir o desenho, a conclusão “listrado” ou uma 4ª fala é erro editorial.
    const editorial = (troca: Patch) =>
      faiscaGameSolutionIssue(config, FaiscaGameSolutionSchema.parse({ ...solution, ...troca }))
    expect(editorial({ desenho: { certa: 'listrado', erros: [] } })).not.toBeNull()
    expect(editorial({ conclusao: { certa: 'listrado', erros: [] } })).not.toBeNull()
    expect(
      editorial({ falas: [...(solution.falas as string[]), 'Complete o registro.'] }),
    ).not.toBe(null)
    // Com o cartão de outra forma não há registro: a jogada com desenho é recusada.
    expect(() =>
      parseFaiscaGameState(
        r46.config,
        stateOf(r46, { ...PISTAS, conclusao: 'nao', desenho: 'listrado' }),
      ),
    ).toThrow()
    // O Construtor 12 (o cartão da forma da regra) continua pedindo o desenho depois da conclusão.
    const c12 = AULAS_CONSTRUTOR[12]?.[0]
    if (!c12) throw new Error('Sem o Construtor 12')
    expect(aulaConPistasFora(c12.config as never)).toBe(false)
    expect(check(c12, { ...PISTAS, conclusao: 'listrado' })).toMatchObject({
      result: 'not_yet',
      marks: ['etapa-4'],
    })
    expect(check(c12, { ...PISTAS, conclusao: 'listrado', desenho: 'listrado' }).result).toBe(
      'passed',
    )
  })

  test('semAntecipar no monte de 7: com o campo, a fala nova; sem ele, a de antes', () => {
    const r47 = momento(47, 2)
    const { semAntecipar: _a, ...sem } = raw(r47.config)
    const jogou = { jogadas: [1, 1, -1, 1], previsao: 0 }
    expect(check({ ...r47, config: sem as never }, jogou).feedback).toBe(
      'Todos ímpares, e 18 é par! Com +2 ou −2, que sobra fica no monte?',
    )
    expect(check(r47, jogou).feedback).toBe(
      'Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?',
    )
  })

  test('o caso não repete o de nenhuma outra faixa, protótipo nem outra aula do Realizador', () => {
    for (const { chave, aula, item } of todos()) {
      const meu = casoDe(item.config)
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(OUTRAS))
        for (const [a, par] of Object.entries(catalogo))
          (par as readonly AulaFaiscaMomento[]).forEach((outro, i) => {
            if (outro.config.mechanic === item.config.mechanic && casoDe(outro.config) === meu)
              iguais.push(`${faixa}/${a}/${i + 1}`)
          })
      for (const [a, par] of Object.entries(AULAS_REALIZADOR))
        if (Number(a) !== aula)
          par.forEach((outro, i) => {
            if (outro.config.mechanic === item.config.mechanic && casoDe(outro.config) === meu)
              iguais.push(`realizador/${a}/${i + 1}`)
          })
      expect(iguais, chave).toEqual([])
    }
    for (const aula of AULAS)
      expect(casoDe(momento(aula, 1).config)).not.toBe(casoDe(momento(aula, 2).config))
  })

  test('o "No vídeo:" é o dos vídeos do módulo, sem resposta (depois do rever_no_core.py)', () => {
    for (const aula of AULAS) {
      const [r1, r2] = REVER[aula] ?? ['', '']
      expect(r1).not.toBe(r2)
      for (const [m, rever] of [r1, r2].entries()) {
        expect(rever.startsWith('No vídeo: ')).toBe(true)
        expect(rever).not.toMatch(/\d/)
        expect(rever).not.toMatch(/não dá para saber|não precisa/i)
        for (const r of CASO[`${aula}-${m + 1}`]?.respostas ?? [])
          if (typeof r === 'number') expect(dizNumero(rever, r)).toBe(false)
      }
      // Enquanto o coordenador não copia a fonte para o core, o momento fica com o do protótipo.
      const noCore = REVER_DO_REALIZADOR[aula]
      if (noCore) {
        expect(noCore).toEqual([r1, r2])
        expect(momento(aula, 1).rever).toBe(r1)
        expect(momento(aula, 2).rever).toBe(r2)
      }
    }
  })
})
