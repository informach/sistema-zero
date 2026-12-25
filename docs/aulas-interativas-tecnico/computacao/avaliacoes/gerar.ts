import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { libraryLearnerName } from '../../../../packages/core/src/activity-library/learner-names'
import { ActivityManifestSchema } from '../../../../packages/core/src/activity-manifests'
import { AGE_BAND_DEFINITIONS } from '../../../../packages/core/src/age-bands'
import { bnccSkillAppliesToBand, findBnccSkill } from '../../../../packages/core/src/bncc'
import { formatarJson } from '../../qa/formatar-json'
import { rodadaDoDesafio } from './desafio-faisca'
import { type Questao, questoes } from './questoes'
import { segundaProva } from './segunda-prova'

const namespace = 'sistemazero.computacao.avaliacoes'
const documento =
  'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf'
const niveis = {
  faisca: [0, 1],
  explorador: [2, 3],
  construtor: [4, 5],
  inventor: [6, 7],
  arquiteto: [8, 9],
  visionario: [10, 12],
  realizador: [0, 12],
} as const

const posicoes = {
  faisca: [1, 2, 0, 2, 1, 0],
  explorador: [2, 0, 1, 3, 0, 2, 3, 1, 0, 2, 1, 3, 0, 2, 1],
  construtor: [0, 3, 1, 0, 2, 1, 3, 0, 2, 3, 1, 2, 0, 3, 2, 1, 0, 2, 3, 1],
  inventor: [3, 1, 0, 2, 1, 2, 3, 0, 1, 2, 0, 3, 1, 0, 3, 2, 0, 1, 2, 3],
  arquiteto: [1, 0, 2, 3, 2, 0, 1, 2, 3, 0, 3, 1, 0, 2, 1, 3, 0, 1, 3, 2],
  visionario: [2, 3, 1, 0, 3, 1, 0, 3, 2, 1, 0, 2, 3, 1, 0, 2, 0, 3, 1, 2],
  realizador: [0, 3, 1, 2, 0, 3, 1, 2, 0, 3, 2, 1, 0, 3, 1, 2, 1, 3, 0, 2],
} as const

/** A segunda prova tem as certas em outros lugares. */
const posicoesDaSegunda: Readonly<Record<keyof typeof segundaProva, readonly number[]>> = {
  construtor: [2, 0, 3, 1, 0, 3, 1, 2, 1, 2, 3, 0, 2, 1, 3, 0, 1, 3, 2, 0],
  inventor: [1, 3, 2, 0, 3, 0, 1, 2, 0, 3, 2, 1, 3, 2, 1, 0, 3, 2, 0, 1],
  arquiteto: [3, 1, 0, 2, 0, 3, 2, 1, 0, 1, 2, 3, 0, 3, 1, 2, 0, 2, 3, 1],
  visionario: [0, 1, 3, 2, 1, 0, 3, 2, 0, 3, 2, 1, 0, 2, 3, 1, 2, 1, 3, 0],
  realizador: [1, 2, 0, 1, 3, 1, 2, 3, 2, 0, 1, 2, 3, 0, 2, 3, 0, 1, 3, 0],
}
const temSegundaProva = (band: string): band is keyof typeof segundaProva => band in segundaProva

/** Quantas questões cada encerramento tem. Vinte questões são quatro trechos de cinco. */
const quantidades = {
  faisca: 6,
  explorador: 15,
  construtor: 20,
  inventor: 20,
  arquiteto: 20,
  visionario: 20,
  realizador: 20,
} as Readonly<Record<string, number>>
const minutos = {
  faisca: 15,
  explorador: 45,
  construtor: 50,
  inventor: 50,
  arquiteto: 50,
  visionario: 50,
  realizador: 50,
} as Readonly<Record<string, number>>

/** As faixas com conteúdo revisto depois da primeira importação, que sobem de versão. */
const revistas = new Set<string>(['explorador', 'construtor', 'arquiteto', 'visionario'])
const check = process.argv.includes('--check')

for (const band of Object.keys(niveis) as (keyof typeof niveis)[]) {
  const faisca = band === 'faisca'
  const daFaixa: readonly Questao[] = questoes[band]
  // A segunda prova é a segunda forma da mesma atividade: a trilha conta a atividade com uma delas.
  const segunda = temSegundaProva(band)
    ? { questoes: segundaProva[band] as readonly Questao[], lugares: posicoesDaSegunda[band] }
    : null
  const contentVersion = revistas.has(band) ? 2 : 1
  const nome = AGE_BAND_DEFINITIONS[band].defaultName
  const slug = 'computacao-' + band + (faisca ? '-desafio-final' : '-simulado-final')
  const nomeDaProva = faisca ? 'Desafio final' : 'Simulado final'
  const title = nomeDaProva + ' de Computação'
  const objective = faisca
    ? 'Resolver situações de passos, aparelhos, segredos e cuidado no uso de telas.'
    : 'Aplicar conceitos de Computação a situações dos três eixos da BNCC.'
  const supports = faisca
    ? ['O Zappy lê a pergunta, cada carta e a dica. A criança toca na carta e já sabe se acertou.']
    : ['Leia ou ouça cada enunciado. Você pode pausar e retomar.']
  for (const prova of segunda ? [daFaixa, segunda.questoes] : [daFaixa])
    if (prova.length !== (quantidades[band] ?? 9)) throw Error('Quantidade incorreta em ' + band)
  // O tema e o código são da atividade e valem para as duas provas.
  if (
    segunda?.questoes.some((q, i) => q.tema !== daFaixa[i]!.tema || q.codigo !== daFaixa[i]!.codigo)
  )
    throw Error('A segunda prova tem outro tema ou outra habilidade em ' + band)
  const { minAge, maxAge } = AGE_BAND_DEFINITIONS[band]
  const [from, to] = niveis[band]
  const criteria = daFaixa.map(({ codigo, tema }, i) => ({
    key: 'q-' + (i + 1),
    // A tela mostra só o tema; o código, no fim, é do adulto e diz a faixa da prova.
    statement: tema + ' · ' + codigo,
    verification: 'interactive_check',
    scope: 'creator_action',
    requiresAuthorialChange: false,
    ruleRef: 'interactive-response-v1',
  }))
  const passosDe = (prova: readonly Questao[], lugares: readonly number[], daSegunda = false) =>
    prova.map((questao, i) => {
      const { codigo, enunciado, certa, erradas, comoPensar } = questao
      for (const code of [codigo, ...(questao.outras ?? [])]) {
        const skill = findBnccSkill(code)
        if (
          skill?.document !== 'computacao' ||
          (band === 'realizador'
            ? !skill.years.includes('em')
            : !bnccSkillAppliesToBand(skill, band))
        ) {
          throw Error('Referência fora da faixa: ' + code + ' / ' + band)
        }
      }
      if (new Set([certa, ...erradas.map(([texto]) => texto)]).size !== (faisca ? 3 : 4))
        throw Error('Alternativas repetidas ou ausentes: ' + codigo)
      const options = erradas.map(([texto]) => texto)
      const position = lugares[i]!
      options.splice(position, 0, certa)
      const answerId = 'opcao-' + (position + 1)
      const choices = options.map((label, index) => ({ id: 'opcao-' + (index + 1), label }))
      if (!faisca) choices.push({ id: 'blank', label: 'Deixar em branco' })
      const feedbackByChoiceId = Object.fromEntries(
        choices
          .filter(({ id }) => id !== answerId)
          .map(({ id, label }) => [
            id,
            id === 'blank' ? 'Ficou em branco.' : erradas.find(([texto]) => texto === label)![1],
          ]),
      )
      return {
        key: criteria[i]!.key,
        title: (faisca ? 'Situação ' : 'Questão ') + (i + 1),
        learnerDocument: null,
        workspace: {
          kind: 'interactive',
          interaction: faisca
            ? rodadaDoDesafio(i, position)
            : {
                version: 1,
                kind: 'choice',
                prompt: enunciado,
                hints: [],
                ...(questao.desenho ? { figure: questao.desenho } : {}),
                config: { choices },
                solution: { answerId, explanation: comoPensar, feedbackByChoiceId },
              },
        },
        criterionKeys: [criteria[i]!.key],
        assets: [],
        learning: {
          skillKey: codigo,
          problemFamilyKey:
            // Sempre com ":computacao:": é por ele que a correção e o relatório conhecem a matéria.
            (faisca ? slug : 'simulado-' + band + ':computacao' + (daSegunda ? ':segunda' : '')) +
            ':q-' +
            (i + 1),
          purpose: faisca ? 'guided-practice' : 'assessment',
          domain: 'common',
          sourceItemId: slug + (daSegunda ? ':segunda' : '') + ':q-' + (i + 1),
        },
      }
    })
  const steps = passosDe(daFaixa, posicoes[band])
  const formas = [
    { key: 'familia', audience: 'home', title, steps },
    ...(segunda
      ? [
          {
            key: 'familia-segunda',
            audience: 'home',
            title: 'Segunda prova de Computação',
            steps: passosDe(segunda.questoes, segunda.lugares, true),
          },
        ]
      : []),
    { key: 'educador', audience: 'professional', title, steps },
  ]
  const codes = [
    ...new Set([
      ...daFaixa.map(({ codigo }) => codigo),
      ...daFaixa.flatMap(({ outras }) => outras ?? []),
    ]),
  ]
  const manifest = ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: namespace,
    key: slug,
    contentVersion,
    library: {
      slug,
      title: 'Computação · ' + nome + ' · ' + nomeDaProva,
      description: objective,
      curriculumFramework: 'BNCC',
      learner: libraryLearnerName(slug),
    },
    activities: [
      {
        sourceNamespace: namespace,
        key: slug,
        contentVersion,
        content: {
          title,
          description: objective,
          objectives: [
            {
              key: 'resolver',
              observableResult: objective,
              criterionKeys: criteria.map((item) => item.key),
            },
          ],
          criteria,
          skillsPracticed: ['planejar', 'testar'],
          curricularReferences: codes.map((code) => ({
            framework: 'BNCC',
            code,
            sourceDocument: documento,
          })),
          startingInstructions: faisca
            ? 'São seis histórias, uma de cada vez. Ouça, olhe o desenho e toque numa carta. Pode tentar quantas vezes quiser.'
            : 'Escolha uma resposta ou marque “Deixar em branco”. Você pode rever suas escolhas antes de entregar. Confira as explicações depois da entrega.',
          playtestProcedure: [],
          homeGuide: null,
          professionalGuide: null,
          homeGuidance: supports,
          professionalGuidance: faisca
            ? ['Prática sem nota e sem cronômetro. Convide a criança a mostrar como pensou.']
            : [
                'A prova é uma amostra das referências curriculares. Observe também a execução, a criação e a colaboração em projetos.',
              ],
          record: {
            levels: { from, to },
            ageBand: band,
            suggestedAges: maxAge === null ? null : { from: minAge, to: maxAge },
            primaryArea: 'pc-algoritmos-sequencia',
            secondaryAreas: ['pc-logica-decisoes', 'pc-dados-organizados'],
            learningArea: 'computacao',
          },
          learning: {
            sourceNamespace: namespace,
            sourceKey: slug,
            sourceKind: faisca ? 'mission' : 'assessment-bank',
            skillKeys: codes,
            prerequisiteKeys: [],
            trackKeys: [],
            stage: faisca ? 'practice' : 'assessment',
          },
          variants: formas.map(({ key, audience, title, steps }) => ({
            key,
            title,
            modality: 'interactive',
            interactionPolicy: { mode: faisca ? 'mastery' : 'assessment' },
            audience,
            devices: ['desktop', 'tablet', 'phone'],
            format: 'solve',
            authorialContribution: 'Interpretar a situação e tomar uma decisão própria.',
            requiredChanges: [],
            baseline: null,
            solution: null,
            estimatedMinutes: minutos[band] ?? 35,
            prerequisites: [],
            supports,
            alternatives: ['Fazer uma pausa e voltar depois.'],
            steps,
          })),
        },
      },
    ],
  })
  const path = resolve(
    import.meta.dir,
    '../../../aulas-interativas',
    band,
    'computacao/avaliacoes',
    slug + '.json',
  )
  const text = formatarJson(manifest)
  if (check) {
    if (readFileSync(path, 'utf8') !== text) throw Error('Manifesto divergente: ' + path)
  } else {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
}
