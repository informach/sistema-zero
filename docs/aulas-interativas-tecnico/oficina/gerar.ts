import { join } from 'node:path'
import { libraryLearnerName } from '../../../packages/core/src/activity-library/learner-names'
import { AGE_BAND_DEFINITIONS } from '../../../packages/core/src/age-bands'
import { AULAS_DA_FAIXA, daFaixa, FAIXAS } from '../computador/bibliotecas'
import { type Faixa, montar } from '../computador/missao'

const material = {
  faisca: [
    'Ouça o pedido e conte as frutas na cesta.',
    'EF01MA03',
    ['maçã,maçã', 'banana,uva', 'uva,banana,maçã'],
  ],
  explorador: [
    'Some os preços das frutas e confira as moedas disponíveis.',
    'EF02MA20',
    ['maçã,banana', 'banana,banana', 'maçã,maçã,uva'],
  ],
  construtor: [
    'Consulte a previsão do dia e compare o preço com o custo de cada copo.',
    'EF04MA25',
    ['10,3,0', '6,3,0', '14,3,0'],
  ],
  inventor: [
    'Confira o que funcionou e mude só a parte que ainda precisa melhorar.',
    'EF06CO05',
    ['1,0', '2,1', '0,2'],
  ],
  arquiteto: [
    'Some o gasto com material e o custo dos dias de trabalho.',
    'EF08MA06',
    ['1,0', '1,1', '1,2'],
  ],
  visionario: [
    'Compare a previsão de procura com o custo de preparar o lote inteiro.',
    'EM13MAT203',
    ['60,5,0', '40,5,0', '100,5,0'],
  ],
  realizador: [
    'Confira o dinheiro disponível antes da entrega e o lucro depois do pagamento.',
    'EM13MAT203',
    ['1,1', '2,2', '2,1'],
  ],
} as const
export const caminho = (f: Faixa) =>
  join(AULAS_DA_FAIXA(f), 'bibliotecas/empreendedorismo/oficina-de-ideias.json')
export function biblioteca(f: Faixa) {
  const [dica, code, respostas] = material[f]
  const faixa = daFaixa(f)
  const key = `empreendedorismo-${f}-basico`
  const learner = libraryLearnerName(key)!
  const { title, invitation: description } = learner
  const sourceNamespace = 'informach.empreendedorismo'
  const sourceKey = `${faixa.chave}.oficina.1`
  const area =
    f === 'inventor'
      ? 'pc-codigos-maquinas'
      : f === 'faisca'
        ? 'ma-dados-graficos'
        : 'ma-tempo-dinheiro'
  const levels = faixa.anos[2]
  const supports = [dica, 'Ouça a orientação e tente de novo quando precisar.']
  const sourceDocument =
    f === 'inventor'
      ? 'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf'
      : code.startsWith('EM')
        ? 'https://basenacionalcomum.mec.gov.br/images/historico/BNCC_EM/BNCC_EM_versaofinal_site.pdf'
        : 'https://cdn.mec.gov.br/basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf'
  const steps = respostas.map((valor, i) => {
    const parte = `rodada-${i + 1}`
    const interaction = montar(
      {
        nome: title,
        fala: description,
        dica,
        apps: 'Oficina de Ideias',
        oficina: { round: i + 1 },
        passos: [[title, 'Oficina de Ideias', description, dica, 'oficina']],
        faz: [`oficina ${valor}`],
        confere: [['oficina', 'sim', 'Alcance a meta e volte à atividade.']],
        fim:
          f === 'faisca'
            ? 'A cesta ficou igual ao pedido!'
            : 'Você alcançou a meta da rodada. Pense em qual escolha fez a diferença.',
      },
      f,
      `of-${faixa.chave}-${i + 1}`,
    )
    return {
      key: parte,
      title: `Rodada ${i + 1} · ${title}`,
      learnerDocument: null,
      workspace: { kind: 'interactive', interaction },
      learning: {
        skillKey: area,
        problemFamilyKey: sourceKey,
        purpose: 'independent-practice',
        domain: 'common',
        sourceItemId: `${sourceKey}:${i + 1}`,
      },
      criterionKeys: [parte],
      assets: [],
    }
  })
  return {
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace,
    key,
    contentVersion: 1,
    library: {
      slug: key,
      title: `Empreendedorismo · ${AGE_BAND_DEFINITIONS[f].defaultName} · Básico`,
      description,
      curriculumFramework: 'BNCC',
      learner,
    },
    activities: [
      {
        sourceNamespace,
        key: sourceKey,
        contentVersion: 1,
        content: {
          title,
          description,
          objectives: [
            {
              key: 'testar',
              observableResult: description,
              criterionKeys: steps.map((s) => s.key),
            },
          ],
          criteria: steps.map((s, i) => ({
            key: s.key,
            statement: `Cumprir a meta da rodada ${i + 1}.`,
            verification: 'interactive_check',
            scope: 'creator_action',
            requiresAuthorialChange: false,
            ruleRef: 'interactive-response-v1',
          })),
          skillsPracticed: ['comparar', 'testar'],
          curricularReferences: [{ framework: 'BNCC', code, sourceDocument, practice: 'playing' }],
          startingInstructions: description,
          playtestProcedure: [],
          homeGuide: null,
          professionalGuide: null,
          homeGuidance: [`Peça que a criança mostre como fez a escolha. ${dica}`],
          professionalGuidance: [`Observe como a pessoa revê a decisão após o teste. ${dica}`],
          variants: [
            {
              key: 'oficina',
              title: 'Testar uma ideia',
              modality: 'interactive',
              interactionPolicy: { mode: 'mastery' },
              audience: 'home',
              devices: ['desktop', 'tablet', 'phone'],
              format: 'solve',
              authorialContribution: description,
              requiredChanges: [],
              baseline: null,
              solution: null,
              estimatedMinutes: faixa.minutos,
              prerequisites: [],
              supports,
              alternatives: ['Ouvir a orientação e usar os botões da tela.'],
              steps,
            },
          ],
          record: {
            levels,
            suggestedAges: faixa.idades ?? null,
            primaryArea: area,
            secondaryAreas: [],
            ageBand: f,
            pedagogicalClassifications: [
              {
                ageBand: f,
                topic: title,
                difficulty: { from: 'basic', to: 'basic' },
                status: 'reviewed',
                rationale: `Três situações de prática com retorno imediato. ${description}`,
                objective: description,
                prerequisites: ['Pode começar com a orientação do Zappy.'],
                supports,
                rubricVersion: 1,
              },
            ],
            learningArea: 'empreendedorismo',
            socioSkills: ['persistir-diante-do-erro', 'rever-uma-decisao'],
          },
          learning: {
            sourceNamespace,
            sourceKey,
            skillKeys: [area],
            prerequisiteKeys: [],
            trackKeys: [],
            stage: 'practice',
            gradeRange: levels,
          },
        },
      },
    ],
  }
}
if (import.meta.main)
  for (const f of FAIXAS) await Bun.write(caminho(f), `${JSON.stringify(biblioteca(f), null, 2)}\n`)
