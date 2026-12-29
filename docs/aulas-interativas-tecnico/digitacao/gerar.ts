import { join } from 'node:path'
import { libraryLearnerName } from '../../../packages/core/src/activity-library/learner-names'
import { AULAS_DA_FAIXA, daFaixa, FAIXAS } from '../computador/bibliotecas'
import { type Faixa, montar } from '../computador/missao'
import { type Aula, cursos, type Pratica } from './conteudo'

const niveis = [
  ['basico', 'Básico', 'basic'],
  ['intermediario', 'Intermediário', 'intermediate'],
  ['avancado', 'Avançado', 'advanced'],
  ['desafio-final', 'Desafio final', 'advanced'],
] as const
const sourceNamespace = 'informach.digitacao'
const competencias = ['persistir-diante-do-erro', 'rever-uma-decisao']
const area = 'pc-codigos-maquinas'
const chaveRodada = (r: number) => `rodada-${r + 1}`
const instrucao = (f: Faixa) =>
  f === 'faisca'
    ? 'Toque na tecla igual. Volte e confira.'
    : 'Copie o modelo e toque em Voltar à atividade. Depois, confira.'
function rodadas(f: Faixa, p: Pratica, nivel: number, id: string, textos: Pratica['textos']) {
  return textos.map((phrase, i) =>
    montar(
      {
        nome: p.titulo,
        fala: instrucao(f),
        dica: p.dica,
        apps: 'Digitação',
        digitacao: { level: nivel + 1, round: i + 1, phrase },
        passos: [
          [
            typeof p.pista === 'string' ? p.pista : p.pista[i]!,
            'Digitação',
            instrucao(f),
            p.dica,
            'digitou',
          ],
        ],
        faz: [`digitar ${phrase}`],
        confere: [['digitou', 'sim', 'Complete a sequência e volte à atividade.']],
        fim:
          i === 2 && p.conclusao
            ? p.conclusao
            : f === 'faisca'
              ? 'Você tocou nas teclas na ordem certa!'
              : `Você digitou “${phrase}” na ordem certa.`,
      },
      f,
      `dg-${daFaixa(f).chave}-${id}-${i + 1}`,
    ),
  )
}
function aula(f: Faixa, courseSlug: string, p: Aula, nivel: number, n: number) {
  const primeira = p.treino[0]
  const modelo = f === 'faisca' ? primeira.toUpperCase() : primeira
  const ajuda =
    n === 1
      ? 'Você pode usar o teclado físico ou o da tela.'
      : 'Ative Dicas para ver a próxima tecla. Pause para rever a orientação.'
  const titulo = 'Digitação'
  const orientar =
    f === 'faisca'
      ? 'Toque na tecla igual. Conclua a rodada e confira.'
      : 'Copie o modelo, toque em Concluir rodada e depois em Conferir.'
  const pratica = rodadas(f, p, nivel, `a-${n}`, p.treino)
  const momentos = pratica.map((interaction, i) => ({
    key: chaveRodada(i),
    title: ['Para começar', 'Outra sequência', 'Última rodada'][i],
    rever: p.dica,
    interaction: { ...interaction, prompt: orientar },
  }))
  const exemplo =
    f === 'faisca' ? `Vamos começar com ${modelo}.` : `Comece com “${modelo}”. ${ajuda}`
  // A orientação e o caderno apoiam a prática. Só as três rodadas são critérios de conclusão.
  const blocks = [
    {
      key: 'video-1',
      plannedVideo: `Título: ${p.titulo}. ${p.objetivo} Mostre o bloco Faça você. ${p.dica} Demonstre “${modelo}” no teclado e mostre como concluir a rodada e conferir.`,
    },
    {
      key: 'orientacao',
      content: { kind: 'dialogue', pose: 'speaking', text: `${p.dica} ${exemplo}` },
    },
    ...(n === 1
      ? [
          {
            key: 'caderno',
            content: {
              kind: 'materials',
              title: 'Passo a passo do projeto · Digitação',
              bookPreview: false,
              items: [],
            },
          },
        ]
      : []),
    {
      key: 'faca-voce',
      content: {
        kind: 'interactive',
        title: titulo,
        instructions: orientar,
        hints: [],
        required: true,
        activity: { type: 'faisca-game', momentos },
      },
    },
  ]
  return {
    version: 5,
    courseSlug,
    lessonSlug: `${courseSlug}-aula-${n}`,
    title: p.titulo,
    blocks,
    sections: [
      {
        key: 'faca-voce',
        title: titulo,
        objective: p.objetivo,
        intent: 'application',
        blockKeys: blocks.map((b) => b.key),
        workspaceKey: null,
        externalTool: null,
        pendingMedia: [],
        completion: { version: 1, blockIds: ['faca-voce'] },
      },
    ],
  }
}
function atividade(f: Faixa, p: Pratica, j: number, i: number) {
  const faixa = daFaixa(f)
  const key = `${faixa.chave}.digitacao.${j + 1}.${i + 1}`
  const desafio = j === 3
  const difficulty = niveis[j]![2]
  const series = rodadas(f, p, j, `b-${j + 1}-${i + 1}`, p.textos)
  const supports = [
    'Ative Dicas para destacar a próxima tecla. Pause para rever a orientação.',
    p.dica,
  ]
  const levels = faixa.anos[0]
  const medio = ['realizador', 'visionario'].includes(f)
  return {
    sourceNamespace,
    key,
    contentVersion: 3,
    content: {
      title: p.titulo,
      description: p.objetivo,
      objectives: [
        {
          key: 'digitar',
          observableResult: p.objetivo,
          criterionKeys: series.map((_, r) => chaveRodada(r)),
        },
      ],
      criteria: series.map((_, r) => ({
        key: chaveRodada(r),
        statement: `Digitar a sequência ${r + 1} na ordem apresentada.`,
        verification: 'interactive_check',
        scope: 'creator_action',
        requiresAuthorialChange: false,
        ruleRef: 'interactive-response-v1',
      })),
      skillsPracticed: ['comparar', 'testar'],
      curricularReferences: [
        {
          framework: 'BNCC',
          code: cursos[f].bncc,
          sourceDocument: medio
            ? 'https://basenacionalcomum.mec.gov.br/images/historico/BNCC_EM/BNCC_EM_versaofinal_site.pdf'
            : 'https://cdn.mec.gov.br/basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf',
          practice: 'playing',
        },
      ],
      startingInstructions: instrucao(f),
      playtestProcedure: [],
      homeGuide: null,
      professionalGuide: null,
      homeGuidance: [
        `Peça uma demonstração da primeira sequência. Dê tempo para tentar de novo. ${p.dica}`,
      ],
      professionalGuidance: [
        `Observe a ordem dos toques nas três rodadas. ${p.dica}`,
        'Permita novas tentativas e pausas. O critério é terminar os modelos corretamente, sem limite de tempo.',
      ],
      variants: [
        {
          key: 'digitar',
          title: desafio ? 'Desafio final' : 'Praticar no teclado',
          modality: 'interactive',
          interactionPolicy: { mode: 'mastery' },
          audience: 'home',
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Digitar cada sequência, conferir e corrigir quando necessário.',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: faixa.minutos,
          prerequisites: [],
          supports,
          alternatives: ['Usar o teclado físico ou tocar nas teclas indicadas na tela.'],
          steps: series.map((interaction, r) => ({
            key: chaveRodada(r),
            title: `Parte ${r + 1} · ${p.titulo}`,
            learnerDocument: null,
            workspace: { kind: 'interactive', interaction },
            learning: {
              skillKey: area,
              problemFamilyKey: key,
              purpose: desafio ? 'assessment' : 'independent-practice',
              domain: 'common',
              sourceItemId: `${key}:${r + 1}`,
            },
            criterionKeys: [chaveRodada(r)],
            assets: [],
          })),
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
            topic: p.titulo,
            difficulty: { from: difficulty, to: difficulty },
            status: 'reviewed',
            rationale: `Prática em três rodadas com indicação visual e correção por tecla. ${p.objetivo}`,
            objective: p.objetivo,
            prerequisites: [
              j
                ? `Ter praticado o nível ${niveis[j - 1]![1]}.`
                : 'Pode começar com as indicações do teclado.',
            ],
            supports,
            rubricVersion: 1,
          },
        ],
        learningArea: 'digitacao',
        socioSkills: competencias,
      },
      learning: {
        sourceNamespace,
        sourceKey: key,
        skillKeys: [area],
        prerequisiteKeys: [],
        trackKeys: [`digitacao-${f}`],
        stage: desafio ? 'challenge' : 'practice',
        gradeRange: levels,
      },
    },
  }
}
export function arquivos(f: Faixa) {
  const curso = cursos[f]
  const slug = `digitacao-${f}`
  const titulo = `Digitação · ${curso.nome}`
  const bibliotecas = niveis.map(([id]) => `${slug}-${id}`)
  const saida = new Map<string, unknown>()
  const lessonFiles: string[] = []
  const metas = curso.metas
  const convites = bibliotecas.map((b) => libraryLearnerName(b)!.invitation)
  const objetivo = convites.join(' ')
  const md = [
    `# ${titulo}`,
    `**Título do curso:** ${titulo}`,
    `**Descrição curta:** ${convites[0]} ${convites[1]}`,
    `**Descrição longa:** ${objetivo} São nove aulas com prática de digitação. Pratique no seu ritmo, com ajuda para encontrar as teclas.`,
  ]
  for (const [j, [id, nivel]] of niveis.entries()) {
    const key = bibliotecas[j]!
    const learner = libraryLearnerName(key)
    if (!learner) throw Error(key)
    const modulo = curso.modulos[j]
    let praticas: Pratica[]
    if (modulo) {
      const [nome, ...aulas] = modulo
      md.push(
        `## Módulo ${j + 1} · ${nome}`,
        `**Resumo:** ${aulas.map((a) => a.objetivo).join(' ')}`,
      )
      for (const p of aulas) {
        const n = lessonFiles.length + 1
        const arquivo = `aula-${n}.manifesto.json`
        lessonFiles.push(arquivo)
        md.push(`### Aula ${n}. ${p.titulo}`, p.objetivo)
        saida.set(`digitacao/nativo/${arquivo}`, aula(f, slug, p, j, n))
      }
      praticas = aulas
    } else praticas = [{ ...curso.final, titulo: learner.title }]
    saida.set(modulo ? `bibliotecas/digitacao/${id}.json` : `digitacao/avaliacoes/${key}.json`, {
      schemaVersion: 1,
      kind: 'library',
      sourceNamespace,
      key,
      contentVersion: 3,
      library: {
        slug: key,
        title: `${titulo} · ${nivel}`,
        description: learner.invitation,
        curriculumFramework: 'BNCC',
        learner,
      },
      activities: praticas.map((p, i) => atividade(f, p, j, i)),
    })
  }
  saida.set('digitacao/nativo/curso.json', {
    schemaVersion: 1,
    courseSlug: slug,
    learner: 'child',
    lessonFiles,
  })
  saida.set('digitacao/nativo/modulos.md', `${md.join('\n\n')}\n`)
  saida.set('digitacao/nativo/blocos.json', [])
  saida.set('digitacao/trilha.json', {
    versao: 1,
    publico: 'kids',
    faixa: f,
    area: 'digitacao',
    nome: 'Digitação',
    objetivo,
    metas: [...metas, curso.final.objetivo],
    cursos: [{ slug, titulo, bncc: [curso.bncc], competencias }],
    bibliotecas,
  })
  return saida
}
if (import.meta.main) {
  const json: string[] = []
  for (const f of FAIXAS)
    for (const [nome, dados] of arquivos(f)) {
      const path = join(AULAS_DA_FAIXA(f), nome)
      if (typeof dados === 'string') await Bun.write(path, dados)
      else {
        await Bun.write(path, `${JSON.stringify(dados, null, 2)}\n`)
        json.push(path)
      }
    }
  const biome = Bun.resolveSync('@biomejs/biome/bin/biome', import.meta.dir)
  const resultado = Bun.spawnSync([process.execPath, biome, 'format', '--write', ...json], {
    stderr: 'inherit',
  })
  if (resultado.exitCode) throw Error('Falha ao formatar os manifestos.')
}
