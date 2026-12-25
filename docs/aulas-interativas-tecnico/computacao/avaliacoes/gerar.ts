import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { ActivityManifestSchema } from '../../../../packages/core/src/activity-manifests'
import { AGE_BAND_DEFINITIONS } from '../../../../packages/core/src/age-bands'
import { bnccSkillAppliesToBand, findBnccSkill } from '../../../../packages/core/src/bncc'
import { formatarJson } from '../../qa/formatar-json'
import { questoes } from './questoes'

const namespace = 'sistemazero.computacao.avaliacoes'
const documento =
  'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf'
const eixos = ['Pensamento Computacional', 'Mundo Digital', 'Cultura Digital'] as const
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
  construtor: [0, 3, 1, 0, 2, 1, 3, 0, 2],
  inventor: [3, 1, 0, 2, 1, 2, 3, 0, 1],
  arquiteto: [1, 0, 2, 3, 2, 0, 1, 2, 3],
  visionario: [2, 3, 1, 0, 3, 1, 0, 3, 2],
  realizador: [0, 2, 3, 1, 0, 3, 2, 1, 0],
} as const

// Quantas questões cada eixo tem, na ordem de `eixos`. O Explorador tem uma por habilidade do ano.
const porEixo = {
  faisca: [2, 2, 2],
  explorador: [6, 4, 5],
} as const

const cenas = [
  ['Fazer um buraco', 'Colocar a semente', 'Cobrir com terra'],
  ['Palma', 'Pé', 'Palma', 'Pé', 'Palma', '?'],
  ['Visor aceso', 'Botão de desligar', 'Visor apagado'],
  ['Sino na tela', 'Toque ou tecla marcada'],
  ['Foto em grupo', 'Pedido: guardar a foto'],
  ['Olhos cansados', 'Hora de escolher'],
]
/** As faixas com conteúdo revisto depois da primeira importação, que sobem de versão. */
const revistas = new Set<string>(['explorador', 'construtor', 'arquiteto', 'visionario'])
const check = process.argv.includes('--check')

for (const band of Object.keys(niveis) as (keyof typeof niveis)[]) {
  const faisca = band === 'faisca'
  const partes = band === 'faisca' || band === 'explorador' ? porEixo[band] : [3, 3, 3]
  const eixoDa = eixos.flatMap((eixo, i) => Array<string>(partes[i]!).fill(eixo))
  const contentVersion = revistas.has(band) ? 2 : 1
  const nome = AGE_BAND_DEFINITIONS[band].defaultName
  const slug = 'computacao-' + band + (faisca ? '-desafio-final' : '-simulado-final')
  const title = faisca ? 'Desafio final de Computação' : 'Simulado final de Computação'
  const objective = faisca
    ? 'Resolver situações de passos, aparelhos e cuidado no uso de telas.'
    : 'Aplicar conceitos de Computação a situações dos três eixos da BNCC.'
  const supports = faisca
    ? ['Ouvir e apontar a escolha. Um adulto pode tocar na opção indicada pela criança.']
    : ['Leia ou ouça cada enunciado. Você pode pausar e retomar.']
  const expected = questoes[band].length
  if (expected !== eixoDa.length) throw Error('Quantidade incorreta em ' + band)
  const { minAge, maxAge } = AGE_BAND_DEFINITIONS[band]
  const [from, to] = niveis[band]
  const criteria = questoes[band].map(([code], i) => ({
    key: 'q-' + (i + 1),
    statement: eixoDa[i] + ' · ' + code,
    verification: 'interactive_check',
    scope: 'creator_action',
    requiresAuthorialChange: false,
    ruleRef: 'interactive-response-v1',
  }))
  const steps = questoes[band].map(([code, prompt, correct, distractors, explanation], i) => {
    const skill = findBnccSkill(code)
    if (
      !skill ||
      skill.document !== 'computacao' ||
      (band === 'realizador' ? !skill.years.includes('em') : !bnccSkillAppliesToBand(skill, band))
    ) {
      throw Error('Referência fora da faixa: ' + code + ' / ' + band)
    }
    if (new Set([correct, ...distractors]).size !== (faisca ? 3 : 4))
      throw Error('Alternativas repetidas ou ausentes: ' + code)
    const options = [...distractors]
    const position = posicoes[band][i]!
    options.splice(position, 0, correct)
    const answerId = 'opcao-' + (position + 1)
    const choices = options.map((label, index) => ({ id: 'opcao-' + (index + 1), label }))
    if (!faisca) choices.push({ id: 'blank', label: 'Deixar em branco' })
    const feedbackByChoiceId = Object.fromEntries(
      choices
        .filter(({ id }) => id !== answerId)
        .map(({ id }) => [id, id === 'blank' ? 'Ficou em branco.' : explanation]),
    )
    const scene = faisca ? cenas[i] : undefined
    return {
      key: criteria[i]!.key,
      title: (faisca ? 'Situação ' : 'Questão ') + (i + 1),
      learnerDocument: null,
      workspace: {
        kind: 'interactive',
        interaction: {
          version: 1,
          kind: 'choice',
          prompt,
          hints: [],
          ...(scene
            ? {
                figure: {
                  kind: 'illustration',
                  width: 400,
                  height: 240,
                  title: 'Cartões da situação',
                  description: scene.join('. ') + '.',
                  elements: scene.flatMap((text, index) => [
                    {
                      shape: 'rect',
                      origin: [12, 8 + index * 38],
                      width: 376,
                      height: 33,
                      color: index % 2 === 0 ? 'teal' : 'blue',
                      outline: true,
                    },
                    { shape: 'text', origin: [28, 31 + index * 38], text, size: 23, color: 'ink' },
                  ]),
                },
              }
            : {}),
          config: { choices },
          solution: { answerId, explanation, feedbackByChoiceId },
        },
      },
      criterionKeys: [criteria[i]!.key],
      assets: [],
      learning: {
        skillKey: code,
        problemFamilyKey: (faisca ? slug : 'simulado-' + band + ':computacao') + ':q-' + (i + 1),
        purpose: faisca ? 'guided-practice' : 'assessment',
        domain: 'common',
        sourceItemId: slug + ':q-' + (i + 1),
      },
    }
  })
  const codes = [...new Set(questoes[band].map(([code]) => code))]
  const manifest = ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: namespace,
    key: slug,
    contentVersion,
    library: {
      slug,
      title: 'Computação · ' + nome + ' · ' + (faisca ? 'Desafio final' : 'Simulado final'),
      description: objective,
      curriculumFramework: 'BNCC',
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
            ? 'Ouça uma história de cada vez, veja os cartões e mostre sua escolha. Você pode tentar de novo.'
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
          variants: (['home', 'professional'] as const).map((audience) => ({
            key: audience === 'home' ? 'familia' : 'educador',
            title,
            modality: 'interactive',
            interactionPolicy: { mode: faisca ? 'practice' : 'assessment' },
            audience,
            devices: ['desktop', 'tablet', 'phone'],
            format: 'solve',
            authorialContribution: 'Interpretar a situação e tomar uma decisão própria.',
            requiredChanges: [],
            baseline: null,
            solution: null,
            estimatedMinutes: faisca ? 15 : band === 'explorador' ? 45 : 35,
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
