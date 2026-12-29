import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { invMalhaQuadErro } from '../src/activity-games/explorador/n2'
import { arqPitagorasFala } from '../src/activity-games/explorador/q1'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import { visTrigFala } from '../src/activity-games/explorador/w2'
import { W2_AULAS } from '../src/activity-games/explorador/w2-aulas'
import { WR2_AULAS } from '../src/activity-games/explorador/wr2-aulas'
import { CASOS_WV4 } from '../src/activity-games/explorador/wv4-casos'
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
 * O caso próprio do Visionário nas aulas 16 a 19 (módulo 4 da revisão de 22/12/2026,
 * `explorador/wv4-casos.ts`), conferido no catálogo que o curso usa (`AULAS_VISIONARIO`).
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
  semAntecipar?: true
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro: readonly Lacuna[]
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol
const config = (item: AulaFaiscaMomento) => item.config as never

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

const AULAS = [16, 17, 18, 19] as const
const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ aula, m, chave: `${aula}-${m}`, item: momento(aula, m) })),
  )

// As jogadas que chegam ao fim do brinquedo, com os números do caso próprio.
const emB = 'xxxxyyy'
const prisma = { camadas: 2, despejos: 3 }
const fracao = { num: 0, den: 2 }
const VENCE: Readonly<Record<string, Patch>> = {
  '16-1': { hipotenusa: true, registro: [1225, 35] },
  '16-2': { hipotenusa: true, registro: [11] },
  '17-1': { caminho: emB, registro: [2025, 45] },
  '17-2': { caminho: emB, registro: [60] },
  '18-1': { ...prisma, registro: [126, 42] },
  '18-2': { ...prisma, registro: [18] },
  '19-1': { ...fracao, registro: [40, 4, 5] },
  '19-2': { registro: [7, 49] },
}

/** Os retornos do brinquedo (depois da previsão): a jogada e a fala exata. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '16-1': [
    [
      { hipotenusa: true },
      'A diagonal é a hipotenusa. Os quadrados: 1369 e 144. Quanto sobra para o quadrado do outro lado?',
    ],
    [
      { hipotenusa: true, registro: [25] },
      'Isso tira os lados. Aqui são os quadrados, não os lados.',
    ],
    [
      { hipotenusa: true, registro: [1513] },
      'Você somou. A hipotenusa tem o quadrado maior: tire o quadrado do lado.',
    ],
    [
      { hipotenusa: true, registro: [1000] },
      'Confira a subtração: o quadrado da diagonal menos o quadrado do lado.',
    ],
    [
      { hipotenusa: true, registro: [1225] },
      'O quadrado do outro lado tem área 1225. Que número vezes ele mesmo dá 1225?',
    ],
    [
      { hipotenusa: true, registro: [1225, 25] },
      '25 = 37 − 12 tira os lados. 25 × 25 = 625, não 1225.',
    ],
    [{ hipotenusa: true, registro: [1225, 30] }, '30 × 30 = 900: falta para 1225.'],
    [{ hipotenusa: true, registro: [1225, 40] }, 'Um cateto é menor que a hipotenusa 37.'],
  ],
  '16-2': [
    [{ hipotenusa: true }, 'A diagonal 61 é a hipotenusa. Quanto mede o outro lado?'],
    [
      { hipotenusa: true, registro: [1] },
      '61 − 60 = 1 tira os lados. O teorema tira os quadrados.',
    ],
    [
      { hipotenusa: true, registro: [60] },
      '60 é o lado que já está no retângulo. Falta o outro lado.',
    ],
    [
      { hipotenusa: true, registro: [10] },
      '10 × 10 = 100. Compare com a diferença entre os quadrados da diagonal e do lado.',
    ],
    [{ hipotenusa: true, registro: [70] }, 'Um cateto é menor que a hipotenusa 61.'],
  ],
  '17-1': [
    [{ caminho: 'xxxyyyy' }, 'O par é (x, y): primeiro 36 para a direita, depois 27 para cima.'],
    [{ caminho: 'xxxxx' }, 'Passou: x de B é 36. Use desfazer.'],
    [{ caminho: emB }, 'Chegou em B! Os lados medem 36 e 27. Some os quadrados: 1296 + 729.'],
    [{ caminho: emB, registro: [63] }, '36 + 27 soma os lados. Aqui some os quadrados dos lados.'],
    [{ caminho: emB, registro: [1296] }, 'Esse é um quadrado só. Some os dois.'],
    [{ caminho: emB, registro: [729] }, 'Esse é um quadrado só. Some os dois.'],
    [{ caminho: emB, registro: [2000] }, 'Some os números dos dois quadrados.'],
    [
      { caminho: emB, registro: [2025] },
      'Isso: AB × AB = 2025. Que número vezes ele mesmo dá 2025?',
    ],
    [{ caminho: emB, registro: [2025, 63] }, 'Pela malha são 63. AB é a reta, mais curta.'],
    [{ caminho: emB, registro: [2025, 2025] }, '2025 é AB vezes AB.'],
    [
      { caminho: emB, registro: [2025, 36] },
      '36 é só o lado de baixo. AB é a reta, mais longa que cada lado.',
    ],
    [{ caminho: emB, registro: [2025, 40] }, invMalhaQuadErro(40, 2025)],
  ],
  '17-2': [
    [{ caminho: emB }, 'Chegou em B! Os lados medem 48 e 36. Quanto mede a reta AB?'],
    [{ caminho: emB, registro: [84] }, 'Pela malha são 84. AB é a reta.'],
    [{ caminho: emB, registro: [3600] }, '3600 é AB vezes AB.'],
    [
      { caminho: emB, registro: [80] },
      '80 = 45 × 16 ÷ 9 usa o fator da área. AB é um comprimento, como os lados.',
    ],
    [{ caminho: emB, registro: [45] }, '45 é a AB de antes. Os lados agora são maiores.'],
    [{ caminho: emB, registro: [48] }, '48 é só o lado de baixo. AB é a reta de A até B.'],
    [{ caminho: emB, registro: [50] }, invMalhaQuadErro(50, 3600)],
  ],
  '18-1': [
    [{ camadas: 1 }, 'Monte o prisma de base 63 e altura 2, uma camada por vez.'],
    [{ camadas: 2 }, 'Duas camadas de 63. Complete o registro: 63 × 2 = ?'],
    [{ camadas: 2, registro: [65] }, '63 + 2 soma. O prisma tem 2 camadas iguais de 63.'],
    [{ camadas: 2, registro: [63] }, '63 é uma camada só. O prisma tem 2 camadas.'],
    [{ camadas: 2, registro: [100] }, 'Conte as camadas e os cubinhos de cada uma.'],
    [
      { camadas: 2, registro: [126] },
      'Isso: 126 cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.',
    ],
    [{ ...prisma, registro: [126] }, 'Três pirâmides encheram o prisma! Complete: 126 ÷ 3 = ?'],
    [{ ...prisma, registro: [126, 63] }, '63 é a área da base. A pirâmide é um terço do prisma.'],
    [{ ...prisma, registro: [126, 126] }, '126 é o prisma todo. A pirâmide enche um terço.'],
    [
      { ...prisma, registro: [126, 123] },
      '126 − 3 tira 3. A pirâmide é uma parte do prisma, e não o prisma menos 3.',
    ],
    [
      { ...prisma, registro: [126, 21] },
      '21 = 63 ÷ 3 usa só a base. A pirâmide é um terço do prisma inteiro, com as 2 camadas.',
    ],
    [
      { ...prisma, registro: [126, 40] },
      'Três pirâmides iguais enchem o prisma. Que parte dele é uma pirâmide?',
    ],
  ],
  '18-2': [
    [{ camadas: 1 }, 'Monte o prisma de base 27 e altura 2, uma camada por vez.'],
    [
      { camadas: 2 },
      'Duas camadas de 27: o prisma está pronto. Agora o prisma é uma caixa vazia. Despeje a pirâmide cheia de areia.',
    ],
    [{ ...prisma }, 'Três pirâmides encheram o prisma. Qual é o volume da pirâmide?'],
    [{ ...prisma, registro: [54] }, '54 é o prisma inteiro. A pirâmide enche um terço.'],
    [{ ...prisma, registro: [27] }, '27 é a área da base.'],
    [{ ...prisma, registro: [9] }, '9 = 27 ÷ 3 usa só a base. O prisma tem 2 camadas.'],
    [
      { ...prisma, registro: [20] },
      'O prisma tem 2 camadas de 27. A pirâmide enche um terço dele.',
    ],
  ],
  '19-1': [
    [{}, 'Catetos 32 e 24. Qual é o seno de θ, o ângulo oposto ao 32? Primeiro, a hipotenusa.'],
    [{ registro: [56] }, '32 + 24 soma os lados. A hipotenusa vem da soma dos quadrados.'],
    [
      { registro: [30] },
      'A hipotenusa fica de frente para o ângulo reto: é o maior lado, maior que 32.',
    ],
    [{ registro: [38] }, '38 × 38 = 1444: falta para 1600.'],
    [{ registro: [45] }, '45 × 45 = 2025: passou de 1600.'],
    [
      { registro: [40] },
      'Hipotenusa 40. Monte sen θ: arraste o lado oposto para cima e a hipotenusa para baixo.',
    ],
    [
      { ...fracao, registro: [40] },
      'sen θ = 32/40. Simplifique: divida em cima e embaixo pelo mesmo número.',
    ],
    [
      { ...fracao, registro: [40, 8] },
      '8 vem de dividir por um número pequeno demais. Use o maior número que divide 32 e 40.',
    ],
    [
      { ...fracao, registro: [40, 3] },
      'Em cima fica o oposto: é o 32 que você divide, e não o 24.',
    ],
    [{ ...fracao, registro: [40, 5] }, 'Em cima fica o oposto: é o 32 que você divide.'],
    [
      { ...fracao, registro: [40, 6] },
      'Que número divide 32 e 40 ao mesmo tempo? Use o maior deles.',
    ],
    [{ ...fracao, registro: [40, 4] }, '32 ÷ 8 = 4. E embaixo?'],
    [
      { ...fracao, registro: [40, 4, 3] },
      '3 = 24 ÷ 8 viria do adjacente. Embaixo fica a hipotenusa 40.',
    ],
    [{ ...fracao, registro: [40, 4, 2] }, 'Divida o 40 pelo mesmo número que dividiu o 32.'],
  ],
  '19-2': [
    [{}, 'Lados 14 e 14 com 30° entre eles. Qual é a área? Comece pela altura.'],
    [
      { registro: [14] },
      '14 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
    ],
    [
      { registro: [12] },
      'Perto de 12,1 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
    ],
    [{ registro: [20] }, 'A altura é cateto do triângulo pequeno: menor que a hipotenusa 14.'],
    [{ registro: [3] }, 'No triângulo pequeno: sen 30° = altura ÷ 14.'],
    [{ registro: [7] }, 'Altura 7. Agora a área do triângulo, com base 14.'],
    [{ registro: [7, 98] }, '14 × 7 = 98 é o retângulo. O triângulo é metade dele.'],
    [{ registro: [7, 21] }, '14 + 7 soma. A área do triângulo é base × altura ÷ 2.'],
    [
      { registro: [7, 50] },
      'Área do triângulo: base × altura ÷ 2, com base 14 e a altura que você achou.',
    ],
  ],
}

/**
 * As respostas de cada momento (as lacunas do registro, na ordem, e o resultado) e os dados que a
 * tela mostra antes delas (a fala do começo, o que o código da mecânica diz ao tocar o material,
 * as medidas da figura): uma dica, um retorno, a previsão ou o "No vídeo:" não podem dizer uma
 * resposta que ainda não está na tela.
 */
const RESPOSTAS: Readonly<
  Record<string, Readonly<{ lacunas: readonly number[]; fim: number; dados: readonly number[] }>>
> = {
  // O código da mecânica e a tela dizem os quadrados da diagonal e do lado.
  '16-1': { lacunas: [1225, 35], fim: 35, dados: [12, 37, 1369, 144] },
  '16-2': { lacunas: [11], fim: 11, dados: [60, 61, 3721, 3600] },
  // O código da mecânica diz os lados e os quadrados dos lados ao chegar em B.
  '17-1': { lacunas: [2025, 45], fim: 45, dados: [0, 36, 27, 9, 1296, 729] },
  '17-2': { lacunas: [60], fim: 60, dados: [0, 12, 48, 36] },
  '18-1': { lacunas: [126, 42], fim: 42, dados: [63, 2, 9, 7] },
  '18-2': { lacunas: [18], fim: 18, dados: [9, 3, 27, 2] },
  // A tela mostra os quadrados dos catetos e a soma deles.
  '19-1': { lacunas: [40, 4, 5], fim: 5, dados: [32, 24, 1024, 576, 1600] },
  '19-2': { lacunas: [7, 49], fim: 49, dados: [14, 30] },
}
const diz = (texto: string, n: number) =>
  new RegExp(`(?<![\\d.,])${n}(?![\\d]|[.,]\\d)`).test(texto)
/** As respostas que este texto não pode dizer, sabendo quantas lacunas já foram preenchidas. */
function proibidas(chave: string, preenchidas: number) {
  const r = RESPOSTAS[chave]
  if (!r) throw new Error(`Sem respostas: ${chave}`)
  const ditas = new Set([...r.dados, ...r.lacunas.slice(0, preenchidas)])
  return [...new Set([...r.lacunas.slice(preenchidas), r.fim])].filter((n) => !ditas.has(n))
}
function semResposta(chave: string, preenchidas: number, textos: readonly string[], onde: string) {
  for (const texto of textos)
    for (const n of proibidas(chave, preenchidas))
      expect({ onde, texto, diz: diz(texto, n) }).toEqual({ onde, texto, diz: false })
}

/** O caso de um momento: a config sem o que é só da faixa ou da tela. */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'porque',
  'momento',
  'semAntecipar',
  'situacao',
])
const casoDe = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(item.config as unknown as Record<string, unknown>).filter(
        ([k]) => !SO_DA_FAIXA.has(k),
      ),
    ),
  )
const OUTRAS: Readonly<Record<string, Readonly<Record<number, readonly unknown[]>>>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  realizador: AULAS_REALIZADOR,
  visionario: AULAS_VISIONARIO,
}
/** Os momentos com o mesmo caso: outras faixas, outras aulas do Visionário e o outro momento. */
const iguais = (aula: number, m: number, item: AulaFaiscaMomento) =>
  Object.entries(OUTRAS).flatMap(([faixa, aulas]) =>
    Object.entries(aulas).flatMap(([a, momentos]) =>
      (momentos as AulaFaiscaMomento[])
        .map((outro, i) =>
          faixa === 'visionario' && Number(a) === aula && i === m - 1
            ? null
            : casoDe(outro) === casoDe(item)
              ? `${faixa}/${a}/${i + 1}`
              : null,
        )
        .filter((x): x is string => x !== null),
    ),
  )

describe('Visionário, módulo 4 (aulas 16 a 19): o caso próprio de cada momento', () => {
  test('as quatro aulas têm caso nos dois momentos, e o protótipo continua o mesmo', () => {
    expect(Object.keys(CASOS_WV4).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) for (const caso of CASOS_WV4[aula] ?? []) expect(caso).not.toBeNull()
    // O protótipo, de onde o Realizador parte, não muda.
    for (const aula of [16, 17, 18])
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR2_AULAS[aula] as never)
    expect(AULAS_VISIONARIO_BASE[19]).toBe(W2_AULAS[19] as never)
    const base = (aula: number, m: number) =>
      AULAS_VISIONARIO_BASE[aula]?.[m]?.config as unknown as Record<string, unknown>
    expect(base(16, 0)).toMatchObject({ lado: 10, diagonal: 26 })
    expect(base(16, 1)).toMatchObject({ lado: 20, diagonal: 52 })
    expect(base(17, 0)).toMatchObject({ unidade: 4, alvo: [3, 4] })
    expect(base(17, 1)).toMatchObject({ unidade: 8, alvo: [3, 4] })
    expect(base(18, 0)).toMatchObject({ largura: 6, profundidade: 5, altura: 2 })
    expect(base(18, 1)).toMatchObject({ largura: 8, profundidade: 6, altura: 2 })
    expect(base(19, 0)).toMatchObject({ oposto: 15, adjacente: 20 })
    expect(base(19, 1)).toMatchObject({ lado: 8 })
    for (const aula of AULAS)
      for (const m of [0, 1]) expect(base(aula, m)).not.toHaveProperty('semAntecipar')
  })

  test('cada momento é válido, com a fala do começo da mecânica e a solução fora da tela do aluno', () => {
    for (const { item, m } of todos()) {
      const c = FaiscaGameConfigSchema.parse(item.config)
      const s = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(c, s)).toBeNull()
      expect(cfg(item).momento).toBe(m)
      const fala = (() => {
        switch (cfg(item).mechanic) {
          case 'aula_arq_pitagoras':
            return arqPitagorasFala.comeco(config(item))
          case 'aula_vis_trigonometria':
            return visTrigFala.comeco(config(item))
          default:
            return item.prompt
        }
      })()
      expect(item.prompt).toBe(fala)
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: item.prompt,
        hints: item.hints,
        config: item.config,
        solution: item.solution,
      })
      const learner = JSON.stringify(toLearnerActivityInteraction(definition))
      expect(learner).not.toContain('"solution"')
      for (const privado of ['explanation', 'falas', 'falasCasos', 'registro', 'certa', 'caso'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of sol(item).fronteira.falasCasos) expect(learner).not.toContain(fala)
      expect(learner).toContain(cfg(item).fronteira.afirmacao)
    }
  })

  test('a previsão e a fronteira têm a forma do passo do Visionário', () => {
    for (const { item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(c.previsao.opcoes.length).toBeGreaterThanOrEqual(2)
      expect(s.previsao).toBeGreaterThanOrEqual(0)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.fronteira.casos).toHaveLength(3)
      expect(c.fronteira.condicoes).toHaveLength(3)
      expect(s.fronteira.falasCasos).toHaveLength(3)
      expect(s.fronteira.falas).toHaveLength(3)
      expect(s.fronteira.caso).toBeLessThan(3)
      expect(s.fronteira.certa).toBeLessThan(3)
      // O caso que testa de verdade diz que a afirmação cai; os outros, não.
      for (const [i, fala] of s.fronteira.falasCasos.entries())
        expect(fala.includes('A afirmação cai!')).toBe(i === s.fronteira.caso)
      expect(s.fronteira.falas[s.fronteira.certa]).toBe(s.explanation)
      for (const [i, fala] of s.fronteira.falas.entries())
        if (i !== s.fronteira.certa) expect(fala.length).toBeGreaterThan(0)
      expect(c.plano.length).toBeGreaterThanOrEqual(2)
    }
  })

  test('a jogada certa, com a previsão, pede a fronteira; o caso certo e a condição certa passam com a festa', () => {
    for (const { chave, item } of todos()) {
      const vence = VENCE[chave]
      if (!vence) throw new Error(`Sem jogada: ${chave}`)
      const s = sol(item)
      // Sem a previsão, não passa.
      expect(check(item, {}).marks).toEqual(['previsao'])
      expect(check(item, vence).marks).toEqual(['previsao'])
      const jogada = { ...vence, previsao: s.previsao }
      expect(check(item, jogada)).toEqual({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        summary: expect.any(String),
        marks: ['fronteira', 'previsao-certa'],
      })
      const outra = s.previsao === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'fronteira',
        'previsao-diferente',
      ])
      for (const i of [0, 1, 2]) {
        expect(decides(item, jogada, { ...jogada, fronteiraCaso: i })).toBe(true)
        const caso = check(item, { ...jogada, fronteiraCaso: i })
        expect(caso).toMatchObject({ result: 'not_yet', feedback: s.fronteira.falasCasos[i] })
        expect(caso.marks).toEqual(
          i === s.fronteira.caso
            ? ['fronteira', 'fronteira-condicao', 'previsao-certa']
            : ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        )
      }
      const achou = { ...jogada, fronteiraCaso: s.fronteira.caso }
      for (const i of [0, 1, 2]) {
        expect(decides(item, achou, { ...achou, fronteiraCondicao: i })).toBe(true)
        const resultado = check(item, { ...achou, fronteiraCondicao: i })
        if (i === s.fronteira.certa)
          expect(resultado).toMatchObject({ result: 'passed', feedback: s.explanation })
        else expect(resultado).toMatchObject({ result: 'not_yet', feedback: s.fronteira.falas[i] })
      }
      expect(
        isFaiscaGameAnswered(
          item.config,
          stateOf(item, { ...achou, fronteiraCondicao: s.fronteira.certa }),
        ),
      ).toBe(true)
      // Antes do brinquedo certo, tocar na fronteira não adianta.
      expect(
        check(item, {
          previsao: s.previsao,
          fronteiraCaso: s.fronteira.caso,
          fronteiraCondicao: s.fronteira.certa,
        }).result,
      ).toBe('not_yet')
    }
  })

  test('os erros típicos devolvem a fala exata, sem abrir a fronteira', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const resultado = check(item, { ...patch, previsao: sol(item).previsao })
        expect({ patch, feedback: resultado.feedback }).toEqual({ patch, feedback: fala })
        expect(resultado.result).toBe('not_yet')
        expect(resultado.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('nenhuma dica, retorno, previsão ou "No vídeo:" diz uma resposta ainda não preenchida', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      semResposta(chave, 0, item.hints, `${chave} dica`)
      semResposta(chave, 0, [c.previsao.pergunta, ...c.previsao.opcoes], `${chave} previsão`)
      semResposta(chave, 0, [item.prompt], `${chave} começo`)
      for (const [k, lacuna] of s.registro.entries())
        semResposta(
          chave,
          k,
          [
            ...(lacuna.erros ?? []).map((erro) => erro.fala),
            ...(lacuna.outro ? [lacuna.outro] : []),
          ],
          `${chave} lacuna ${k + 1}`,
        )
      // Os retornos que vêm do código da mecânica, antes de cada lacuna ser preenchida.
      for (const [patch, fala] of ERROS[chave] ?? []) {
        const registro = (patch.registro as readonly number[] | undefined) ?? []
        const certas = registro.filter((v, i) => v === s.registro[i]?.certo).length
        semResposta(chave, certas, [fala], `${chave} retorno ${JSON.stringify(patch)}`)
      }
      // O "No vídeo:" vem dos vídeos do Visionário quando o coordenador o copia para o core.
      if (REVER_DO_VISIONARIO[aula]) {
        expect(item.rever).toBe(REVER_DO_VISIONARIO[aula]?.[m - 1] as string)
        expect(item.rever).not.toMatch(/\d/)
        semResposta(chave, 0, [item.rever], `${chave} rever`)
      }
    }
  })

  test('o caso é diferente do de qualquer outra faixa, de outra aula do Visionário e do protótipo', () => {
    for (const { aula, m, item } of todos()) {
      expect({ aula, m, iguais: iguais(aula, m, item) }).toEqual({ aula, m, iguais: [] })
      expect(casoDe(item)).not.toBe(
        casoDe(AULAS_VISIONARIO_BASE[aula]?.[m - 1] as AulaFaiscaMomento),
      )
    }
    // A aula 18 e a aula 26 usam o mesmo brinquedo: aqui a base tem área ímpar.
    for (const m of [1, 2] as const) {
      const c = cfg(momento(18, m)) as unknown as { largura: number; profundidade: number }
      expect((c.largura * c.profundidade) % 2).toBe(1)
    }
  })

  test('`semAntecipar` na aula 16 (Pitágoras): ligado no curso, ausente no protótipo', () => {
    for (const m of [1, 2] as const) expect(cfg(momento(16, m)).semAntecipar).toBe(true)
    for (const m of [0, 1])
      expect(AULAS_VISIONARIO_BASE[16]?.[m]?.config as unknown as Patch).not.toHaveProperty(
        'semAntecipar',
      )
  })
})
