/** Os nove lotes de cada faixa: três paradas em cada nível de Computação, Matemática e Finanças. */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { type Faixa, montar, type Parada } from './missao'

export const RAIZ = resolve(import.meta.dir, '../../..')
export const AULAS_DA_FAIXA = (faixa: Faixa) => resolve(RAIZ, 'docs/aulas-interativas', faixa)
export const FAIXAS: readonly Faixa[] = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
const DIFICULDADE = ['basic', 'intermediate', 'advanced'] as const

type Intervalo = { from: number; to: number }
interface DaFaixa {
  /** O começo da chave de cada atividade. */
  chave: string
  /** Os anos escolares em Computação, Matemática e Finanças. */
  anos: [Intervalo, Intervalo, Intervalo]
  idades?: Intervalo
  minutos: number
  comeco: string
  apoios: string[]
}
const de = (from: number, to: number): Intervalo => ({ from, to })
const FAIXA: Record<Faixa, DaFaixa> = {
  faisca: {
    chave: 'fa',
    anos: [de(0, 1), de(0, 1), de(0, 1)],
    idades: de(5, 6),
    minutos: 6,
    comeco: 'Ouça o Zappy e toque no que ele pede.',
    apoios: ['Todas as falas têm voz. As respostas são figuras, sem precisar ler.'],
  },
  explorador: {
    chave: 'ex',
    anos: [de(2, 3), de(2, 3), de(2, 3)],
    idades: de(7, 8),
    minutos: 6,
    comeco: 'Ouça o Zappy e faça uma coisa de cada vez.',
    apoios: ['Falas curtas com voz, uma ação por vez e palavras prontas para tocar.'],
  },
  construtor: {
    chave: 'ct',
    anos: [de(3, 5), de(3, 5), de(4, 5)],
    idades: de(9, 10),
    minutos: 8,
    comeco: 'Siga os passos no alto do computador. No fim, toque em Conferir.',
    apoios: ['Passos à vista, dica em cada passo, voz do Zappy e o botão de desfazer.'],
  },
  inventor: {
    chave: 'iv',
    anos: [de(6, 7), de(5, 8), de(6, 7)],
    idades: de(11, 12),
    minutos: 8,
    comeco: 'Leia o pedido, escolha o programa e siga os passos. No fim, confira.',
    apoios: ['Passos à vista, dica em cada passo e o botão de desfazer.'],
  },
  arquiteto: {
    chave: 'aq',
    anos: [de(8, 9), de(9, 9), de(8, 9)],
    idades: de(13, 14),
    minutos: 10,
    comeco: 'Leia o pedido e use os programas que precisar. No fim, confira.',
    apoios: ['Passos à vista, dica em cada passo, atalhos de teclado e o botão de desfazer.'],
  },
  visionario: {
    chave: 'vs',
    anos: [de(10, 12), de(12, 12), de(10, 12)],
    idades: de(15, 17),
    minutos: 10,
    comeco: 'Leia o pedido e use os programas que precisar. No fim, confira.',
    apoios: ['Passos à vista, dica em cada passo, atalhos de teclado e o botão de desfazer.'],
  },
  realizador: {
    chave: 'rl',
    anos: [de(0, 12), de(2, 12), de(0, 12)],
    minutos: 10,
    comeco: 'Leia o pedido e use os programas que precisar. No fim, confira.',
    apoios: ['Passos à vista, dica em cada passo, atalhos de teclado e o botão de desfazer.'],
  },
}
export const daFaixa = (faixa: Faixa) => FAIXA[faixa]

/** As três matérias, na ordem do id: `lab-0` é Computação, `lab-1` Matemática e `lab-2` Finanças. */
export const MATERIAS = [
  {
    arquivo: 'computacao',
    lote: (_: Faixa, nivel: string) => `computacao/${nivel}.json`,
    areas: ['pc-dados-organizados', 'pc-dados-organizados', 'pc-dados-organizados'],
    aprendizagem: 'computacao',
    habilidades: ['organizar', 'pesquisar'],
  },
  {
    arquivo: 'matematica',
    lote: (faixa: Faixa, nivel: string) =>
      `matematica-olimpica/importacao/matematica-${faixa}-${nivel}-01.json`,
    areas: ['ma-formas-transformacoes', 'ma-dados-graficos', 'ma-dados-graficos'],
    aprendizagem: 'matematica',
    habilidades: ['raciocinar', 'testar'],
  },
  {
    arquivo: 'financas',
    lote: (faixa: Faixa, nivel: string) =>
      `educacao-financeira/importacao/educacao-financeira-${faixa}-${nivel}-parte-01.biblioteca.json`,
    areas: ['ma-tempo-dinheiro', 'ma-tempo-dinheiro', 'ma-tempo-dinheiro'],
    aprendizagem: 'matematica',
    habilidades: ['comparar', 'planejar'],
  },
] as const
export type Materias = [computacao: Parada[], matematica: Parada[], financas: Parada[]]

const BNCC_COMPUTACAO =
  'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf'
const BNCC =
  'https://cdn.mec.gov.br/basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf'

/** A versão que o Admin compara: sobe a cada mudança no texto ou nas regras já publicadas. */
export const VERSAO_DO_CONTEUDO = 5

function atividade(faixa: Faixa, p: Parada, k: number, j: number, i: number, origem: string) {
  const f = FAIXA[faixa]
  const materia = MATERIAS[k]
  const nivel = DIFICULDADE[j]
  if (!materia || !nivel) throw Error(`Sem a matéria ${k} ou o nível ${j}.`)
  const chave = `${f.chave}.lab.${k}.${j}.${i}`
  const area = materia.areas[i] ?? materia.areas[0]
  const codigo = typeof p.bncc === 'string' ? p.bncc : p.bncc[j]
  if (!codigo) throw Error(`${p.nome}: sem a habilidade da BNCC no nível ${j + 1}.`)
  const missoes = p.niveis[j]
  if (!missoes) throw Error(`${p.nome}: sem o nível ${j + 1}.`)
  const rodadas = missoes.map((m, r) => montar(m, faixa, `lab-${k}-${j}-${i}-${r}`))
  const rodada = (r: number) => `rodada-${r + 1}`
  return {
    sourceNamespace: origem,
    key: chave,
    contentVersion: VERSAO_DO_CONTEUDO,
    content: {
      title: `Laboratório ${i + 1} · ${p.nome}`,
      description: p.sobre,
      objectives: [
        {
          key: 'jogar',
          observableResult: p.aprende,
          criterionKeys: rodadas.map((_, r) => rodada(r)),
        },
      ],
      criteria: rodadas.map((t, r) => ({
        key: rodada(r),
        statement: `Resolver "${t.config.title}".`,
        verification: 'interactive_check',
        scope: 'creator_action',
        requiresAuthorialChange: false,
        ruleRef: 'interactive-response-v1',
      })),
      skillsPracticed: [...materia.habilidades],
      curricularReferences: [
        {
          framework: 'BNCC',
          code: codigo,
          sourceDocument: k ? BNCC : BNCC_COMPUTACAO,
          practice: 'playing',
        },
      ],
      startingInstructions: f.comeco,
      playtestProcedure: [],
      homeGuide: null,
      professionalGuide: null,
      homeGuidance: [p.casa],
      professionalGuidance: rodadas.map(
        (t, r) => `Rodada ${r + 1}: ${t.config.title}. ${t.prompt} → ${t.solution.explanation}`,
      ),
      variants: [
        {
          key: 'jogar',
          title: 'Brincar e pensar',
          modality: 'interactive',
          interactionPolicy: { mode: 'mastery' },
          audience: 'home',
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Usar os programas do computador, conferir e tentar de novo.',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: f.minutos,
          prerequisites: [],
          supports: [...f.apoios],
          alternatives: ['Tocar em Dica ou desfazer a última ação antes de tentar de novo.'],
          steps: rodadas.map((interaction, r) => ({
            key: rodada(r),
            title: interaction.config.title,
            learnerDocument: null,
            workspace: { kind: 'interactive', interaction },
            learning: {
              skillKey: area,
              problemFamilyKey: `${f.chave}:lab:${k}-${i}`,
              purpose: 'independent-practice',
              domain: 'common',
              sourceItemId: `${chave}:${r + 1}`,
            },
            criterionKeys: [rodada(r)],
            assets: [],
          })),
        },
      ],
      record: {
        levels: f.anos[k],
        ...(f.idades ? { suggestedAges: f.idades } : {}),
        primaryArea: area,
        secondaryAreas: [],
        ageBand: faixa,
        pedagogicalClassifications: [
          {
            ageBand: faixa,
            topic: p.nome,
            difficulty: { from: nivel, to: nivel },
            status: 'reviewed',
            rationale:
              'Três rodadas no computador, com conferência e recado próprio para cada engano.',
            objective: p.aprende,
            prerequisites: [
              j
                ? 'Ter jogado a mesma parada no nível anterior.'
                : 'Nenhum: os passos mostram onde tocar.',
            ],
            supports: [...f.apoios],
            rubricVersion: 1,
          },
        ],
        learningArea: materia.aprendizagem,
      },
      learning: {
        sourceNamespace: origem,
        sourceKey: chave,
        skillKeys: [area],
        prerequisiteKeys: [],
        trackKeys: [],
        stage: 'practice',
        gradeRange: f.anos[k],
      },
    },
  }
}

type Cabecalho = { key: string; sourceNamespace: string; contentVersion: number }
/**
 * O cabeçalho da biblioteca que já existe. Ela é publicada em vários lotes, e o texto que a família
 * lê muda com o tempo: vale o do lote de maior versão.
 */
function cabecalhoDe(lote: string): Cabecalho {
  const ler = (arquivo: string) => JSON.parse(readFileSync(arquivo, 'utf8')) as Cabecalho
  const pasta = dirname(lote)
  const base = ler(lote)
  return readdirSync(pasta)
    .filter((nome) => nome.endsWith('.json'))
    .map((nome) => ler(resolve(pasta, nome)))
    .filter((x) => x.key === base.key && x.sourceNamespace === base.sourceNamespace)
    .reduce((maior, x) => (x.contentVersion > maior.contentVersion ? x : maior), base)
}

/** Os nove lotes da faixa. O cabeçalho é o da biblioteca que já existe, sem as atividades dela. */
export function bibliotecasDa(faixa: Faixa, materias: Materias) {
  return NIVEIS.flatMap((nivel, j) =>
    MATERIAS.map((materia, k) => {
      const existente = resolve(AULAS_DA_FAIXA(faixa), 'bibliotecas', materia.lote(faixa, nivel))
      const lote = cabecalhoDe(existente)
      return {
        ...lote,
        activities: (materias[k] ?? []).map((p, i) =>
          atividade(faixa, p, k, j, i, lote.sourceNamespace),
        ),
      }
    }),
  )
}
