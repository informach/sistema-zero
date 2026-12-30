import { join } from 'node:path'
import {
  diaDaOficina,
  frutas,
  praticaDaOficina,
  resolveuOficina,
} from '../../../packages/core/src/activity-games/oficina'
import { libraryLearnerName } from '../../../packages/core/src/activity-library/learner-names'
import { AULAS_DA_FAIXA, daFaixa, FAIXAS } from '../computador/bibliotecas'
import { type Faixa, montar } from '../computador/missao'
import { ensino, pistaOficina } from '../oficinas-aplicadas/ensino'
import { iniciativa, referencias } from '../oficinas-aplicadas/progressao'
import { type Aula, cursos } from './conteudo'
import { explicacoes } from './explicacoes'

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
    ? 'Olhe o pedido. Toque nos desenhos e depois em Conferir.'
    : 'Faça suas escolhas e toque em Conferir. Dá para mudar e tentar de novo.'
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

  return [0, 1, 2].map((i) => {
    const base = { round: i + 1, ...(scenario ? { scenario } : {}) }
    const guiada = { ...base, pratica: true as const }
    const tarefa = praticaDaOficina(f, diaDaOficina(guiada))
    const fala = tarefa?.pedido ?? instrucao(f)
    const valor =
      tarefa?.meta.join() ?? [...planos(f)].find((v) => resolveuOficina(f, i, v, scenario))
    if (!valor) throw Error(`Sem solução: ${f}/${serie}/${i}`)
    const dica = tarefa?.dica ?? pistaOficina(f, i, p.dica, serie * 3 + i)
    const nome = naAula ? p.titulo : p.parada
    return montar(
      {
        nome,
        fala,
        dica,
        apps: app,
        oficina: tarefa ? guiada : base,
        passos: [[nome, app, fala, dica, 'oficina']],
        faz: [`oficina ${valor}`],
        confere: [['oficina', 'sim', dica]],
        fim: tarefa?.efeito ?? 'Você conferiu o pedido e alcançou a meta!',
      },
      f,
      serie ? `of-${daFaixa(f).chave}-s${serie}-${i + 1}` : `of-${daFaixa(f).chave}-${i + 1}`,
    )
  })
}
function aula(f: Faixa, courseSlug: string, p: Aula, n: number) {
  const titulo = app
  const pratica = rodadas(f, p, n, true)
  const orientar = instrucao(f)
  const exemplo = explicacoes[f][n - 1]
  if (!exemplo) throw Error('Falta explicação em ' + f + '/' + n)
  const { plano, aplicar } = ensino('empreendedorismo', f, n)
  const momentos = pratica.map((interaction, i) => ({
    key: chaveRodada(i),
    title: ['Entenda o pedido', 'Teste uma escolha', 'Confira o resultado'][i]!,
    rever: interaction.config.help,
    interaction,
  }))
  if (aplicar) momentos.push(aplicar)
  const fechamento = aplicar
    ? ' Depois, abra Texto, complete o registro, salve e responda à pergunta.'
    : ''
  const blocks = [
    {
      key: 'video-1',
      plannedVideo: `Título: ${p.titulo}. ${p.objetivo} ${plano} Explique com este exemplo antes de pedir a tentativa. ${exemplo} Demonstre os gestos nesta ordem, com outros dados. ${pratica.map((r) => r.prompt).join(' ')}`,
    },
    {
      key: 'orientacao',
      content: {
        kind: 'dialogue',
        pose: 'speaking',
        text: exemplo,
      },
    },
    ...(n === 1
      ? [
          {
            key: 'caderno',
            content: {
              kind: 'materials',
              title: 'Caderno do aluno',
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
        instructions: orientar + fechamento,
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
function atividade(f: Faixa, p: Aula, j: number, i: number) {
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
  const [, evidencia, apoio] = iniciativa[f][Math.min(j, 2)]!
  const difficulty = niveis[j]![2]
  const series = rodadas(f, p, n === 1 ? 0 : n + 8)
  const supports = [...new Set(series.map((s) => s.config.help))]
  const levels = faixa.anos[2]
  const medio = ['realizador', 'visionario'].includes(f)
  return {
    sourceNamespace,
    key,
    contentVersion: 4,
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
      criteria: series.map((rodada, r) => ({
        key: chaveRodada(r),
        statement: rodada.prompt === instrucao(f) ? p.objetivo : rodada.prompt,
        verification: 'interactive_check',
        scope: 'creator_action',
        requiresAuthorialChange: false,
        ruleRef: 'interactive-response-v1',
      })),
      skillsPracticed: ['comparar', 'testar'],
      curricularReferences: [
        ...referencias('empreendedorismo', f, j),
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
      homeGuidance: [apoio],
      professionalGuidance: [
        evidencia,
        apoio,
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
        const trecho = ensino('empreendedorismo', f, n)
        md.push(
          `### Aula ${n}. ${p.titulo}`,
          p.objetivo,
          trecho.historia,
          explicacoes[f][n - 1]!,
          ...rodadas(f, p, n, true).map((r, i) => i + 1 + '. ' + r.prompt + ' ' + r.config.help),
        )
        if (trecho.aplicar)
          md.push(`**Produção no computador** — ${trecho.aplicar.interaction.prompt}`)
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
        contentVersion: 4,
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
