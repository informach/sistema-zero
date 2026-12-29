import { join } from 'node:path'
import { frutas, resolveuOficina } from '../../../packages/core/src/activity-games/oficina'
import { libraryLearnerName } from '../../../packages/core/src/activity-library/learner-names'
import { AULAS_DA_FAIXA, daFaixa, FAIXAS } from '../computador/bibliotecas'
import { type Faixa, montar } from '../computador/missao'
import { type Aula, cursos } from './conteudo'

const niveis = [
  ['basico', 'Básico', 'basic'],
  ['intermediario', 'Intermediário', 'intermediate'],
  ['avancado', 'Avançado', 'advanced'],
  ['desafio-final', 'Desafio final', 'advanced'],
] as const
const sourceNamespace = 'informach.empreendedorismo'
const competencias = ['persistir-diante-do-erro', 'rever-uma-decisao']
const chaveRodada = (r: number) => `rodada-${r + 1}`
const app = 'Oficina de Ideias'
const instrucao = (f: Faixa) =>
  f === 'faisca'
    ? 'Monte a cesta. Entregue e confira.'
    : 'Alcance a meta e use Voltar à atividade. Depois, toque em Conferir.'
// O exemplo fica na solução privada da interação. A avaliação aceita qualquer plano viável.
function* planos(f: Faixa) {
  if (f === 'faisca' || f === 'explorador') {
    for (const x of frutas) {
      yield x
      for (const y of frutas) {
        yield [x, y].join(',')
        for (const z of frutas) yield [x, y, z].join(',')
      }
    }
  } else if (f === 'construtor' || f === 'visionario') {
    const v = f === 'visionario'
    for (const preco of v ? [5, 4, 6, 3, 7, 8] : [3, 2, 4, 5, 6, 1])
      for (const divulgar of v ? [0, 1] : [0])
        for (let n = 1; n <= (v ? 18 : 20); n++) yield [n * (v ? 10 : 1), preco, divulgar].join(',')
  } else for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) yield [i, j].join(',')
}
function rodadas(f: Faixa, p: Aula, serie: number, naAula = false) {
  const scenario = serie || undefined
  const fala = naAula
    ? f === 'faisca'
      ? 'Entregue a cesta. Conclua a rodada e confira.'
      : 'Alcance a meta, toque em Concluir rodada e depois em Conferir.'
    : instrucao(f)
  return [0, 1, 2].map((i) => {
    const valor = [...planos(f)].find((v) => resolveuOficina(f, i, v, scenario))
    if (!valor) throw Error(`Sem solução: ${f}/${serie}/${i}`)
    const nome = naAula ? p.titulo : p.parada
    return montar(
      {
        nome,
        fala,
        dica: p.dica,
        apps: app,
        oficina: { round: i + 1, ...(scenario ? { scenario } : {}) },
        passos: [[nome, app, fala, p.dica, 'oficina']],
        faz: [`oficina ${valor}`],
        confere: [['oficina', 'sim', 'Alcance a meta da rodada e confira.']],
        fim:
          f === 'faisca'
            ? 'Você entregou a cesta certa!'
            : i === 2
              ? 'Você cumpriu as três metas! Que escolha fez a diferença?'
              : 'Meta atingida! Pense no que funcionou antes de seguir.',
      },
      f,
      serie ? `of-${daFaixa(f).chave}-s${serie}-${i + 1}` : `of-${daFaixa(f).chave}-${i + 1}`,
    )
  })
}
function aula(f: Faixa, courseSlug: string, p: Aula, n: number) {
  const titulo = app
  const pratica = rodadas(f, p, n, true)
  const orientar = pratica[0]!.prompt
  const momentos = pratica.map((interaction, i) => ({
    key: chaveRodada(i),
    title: ['Para começar', 'Outro pedido', 'Última rodada'][i],
    rever: p.dica,
    interaction,
  }))
  const blocks = [
    {
      key: 'video-1',
      plannedVideo: `Título: ${p.titulo}. ${p.objetivo} Mostre o bloco Faça você. ${p.dica} Mostre uma escolha na Oficina de Ideias e como usar a resposta do teste para decidir o que mudar.`,
    },
    {
      key: 'orientacao',
      content: { kind: 'dialogue', pose: 'speaking', text: p.dica },
    },
    ...(n === 1
      ? [
          {
            key: 'caderno',
            content: {
              kind: 'materials',
              title: 'Passo a passo do projeto · Empreendedorismo',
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
// A primeira parada mantém os pedidos da Oficina original, diferentes da aula de abertura.
const dicasDaPartida = {
  faisca: 'Ouça o pedido e conte as frutas na cesta.',
  explorador: 'Some os preços das frutas e confira as moedas disponíveis.',
  construtor: 'Consulte a previsão do dia e compare o preço com o custo de cada copo.',
  inventor: 'Confira o que funcionou e mude só a parte que ainda precisa melhorar.',
  arquiteto: 'Some o gasto com material e o custo dos dias de trabalho.',
  visionario: 'Compare a previsão de procura com o custo de preparar o lote inteiro.',
  realizador: 'Confira o dinheiro disponível antes da entrega e o lucro depois do pagamento.',
}
function atividade(f: Faixa, roteiro: Aula, j: number, i: number) {
  const p =
    j === 0 && i === 0
      ? {
          ...roteiro,
          dica: dicasDaPartida[f],
          objetivo: libraryLearnerName(`empreendedorismo-${f}-basico`)!.invitation,
        }
      : roteiro
  const area =
    f === 'inventor'
      ? 'pc-codigos-maquinas'
      : f === 'faisca'
        ? 'ma-dados-graficos'
        : 'ma-tempo-dinheiro'
  const n = j * 3 + i + 1
  const faixa = daFaixa(f)
  const key = `${faixa.chave}.oficina.${n}`
  const desafio = j === 3
  const difficulty = niveis[j]![2]
  const series = rodadas(f, p, n === 1 ? 0 : n + 8)
  const supports = ['Ouça a orientação e teste outra ideia quando precisar.', p.dica]
  const levels = faixa.anos[2]
  const medio = ['realizador', 'visionario'].includes(f)
  return {
    sourceNamespace,
    key,
    contentVersion: 2,
    content: {
      title: p.parada,
      description: p.objetivo,
      objectives: [
        {
          key: 'oficina',
          observableResult: p.objetivo,
          criterionKeys: series.map((_, r) => chaveRodada(r)),
        },
      ],
      criteria: series.map((_, r) => ({
        key: chaveRodada(r),
        statement: `Cumprir a meta da rodada ${r + 1} na Oficina de Ideias.`,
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
          sourceDocument:
            f === 'inventor'
              ? 'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf'
              : medio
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
        `Peça que mostre a primeira escolha e explique como conferiu o resultado. ${p.dica}`,
      ],
      professionalGuidance: [
        `Compare as estratégias usadas nas três rodadas. ${p.dica}`,
        'Permita novas tentativas e pausas. Observe se a pessoa revê a decisão após o teste.',
      ],
      variants: [
        {
          key: 'oficina',
          title: desafio ? 'Desafio final' : 'Testar uma ideia',
          modality: 'interactive',
          interactionPolicy: { mode: 'mastery' },
          audience: 'home',
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Escolher uma solução, testar e ajustar conforme o resultado.',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: faixa.minutos,
          prerequisites: [],
          supports,
          alternatives: ['Ouvir o pedido e usar os botões da tela.'],
          steps: series.map((interaction, r) => ({
            key: chaveRodada(r),
            title: `Parte ${r + 1} · ${p.parada}`,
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
            topic: p.parada,
            difficulty: { from: difficulty, to: difficulty },
            status: 'reviewed',
            rationale: `Prática em três rodadas com decisões e retorno imediato. ${p.objetivo}`,
            objective: p.objetivo,
            prerequisites: [
              j
                ? `Ter praticado o nível ${niveis[j - 1]![1]}.`
                : 'Pode começar com as orientações do Zappy.',
            ],
            supports,
            rubricVersion: 1,
          },
        ],
        learningArea: 'empreendedorismo',
        socioSkills: competencias,
      },
      learning: {
        sourceNamespace,
        sourceKey: key,
        skillKeys: [area],
        prerequisiteKeys: [],
        trackKeys: [`empreendedorismo-${f}`],
        stage: desafio ? 'challenge' : 'practice',
        gradeRange: levels,
      },
    },
  }
}
export function arquivos(f: Faixa) {
  const curso = cursos[f]
  const slug = `empreendedorismo-${f}`
  const titulo = `Empreendedorismo · ${curso.nome}`
  const bibliotecas = niveis.map(([id]) => `${slug}-${id}`)
  const saida = new Map<string, unknown>()
  const lessonFiles: string[] = []
  const metas = curso.modulos.map(([, a, b, c]) => [a, b, c].map((p) => p.objetivo).join(' '))
  const convites = bibliotecas.map((b) => libraryLearnerName(b)!.invitation)
  const objetivo = convites.join(' ')
  const md = [
    `# ${titulo}`,
    `**Título do curso:** ${titulo}`,
    `**Descrição curta:** ${convites[0]} ${convites[1]}`,
    `**Descrição longa:** ${objetivo} Teste suas decisões na Oficina de Ideias em nove aulas.`,
  ]
  for (const [j, [id, nivel]] of niveis.entries()) {
    const key = bibliotecas[j]!
    const learner = libraryLearnerName(key)
    if (!learner) throw Error(key)
    const modulo = curso.modulos[j]
    let praticas: Aula[]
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
        saida.set(`empreendedorismo/nativo/${arquivo}`, aula(f, slug, p, n))
      }
      praticas = aulas
    } else
      praticas = [
        {
          titulo: learner.title,
          parada: learner.title,
          dica: curso.revisao,
          objetivo: learner.invitation,
        },
      ]
    saida.set(
      modulo
        ? `bibliotecas/empreendedorismo/${id}.json`
        : `empreendedorismo/avaliacoes/${key}.json`,
      {
        schemaVersion: 1,
        kind: 'library',
        sourceNamespace,
        key,
        contentVersion: 2,
        library: {
          slug: key,
          title: `${titulo} · ${nivel}`,
          description: learner.invitation,
          curriculumFramework: 'BNCC',
          learner,
        },
        activities: praticas.map((p, i) => atividade(f, p, j, i)),
      },
    )
  }
  saida.set('empreendedorismo/nativo/curso.json', {
    schemaVersion: 1,
    courseSlug: slug,
    learner: 'child',
    lessonFiles,
  })
  saida.set('empreendedorismo/nativo/modulos.md', `${md.join('\n\n')}\n`)
  saida.set('empreendedorismo/nativo/blocos.json', [])
  saida.set('empreendedorismo/trilha.json', {
    versao: 1,
    publico: 'kids',
    faixa: f,
    area: 'empreendedorismo',
    nome: 'Empreendedorismo',
    objetivo,
    metas: [...metas, convites[3]!],
    cursos: [{ slug, titulo, bncc: [curso.bncc], competencias }],
    bibliotecas,
  })
  return saida
}
export const caminho = (f: Faixa) =>
  join(AULAS_DA_FAIXA(f), 'bibliotecas/empreendedorismo/basico.json')
export const biblioteca = (f: Faixa) => arquivos(f).get('bibliotecas/empreendedorismo/basico.json')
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
