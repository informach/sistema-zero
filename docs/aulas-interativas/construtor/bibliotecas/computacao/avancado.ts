/** bun docs/aulas-interativas/construtor/bibliotecas/computacao/avancado.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  asks,
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-construtor/avancado/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-construtor-avancado'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'piso',
    'pc-algoritmos-sequencia',
    'Programar fileiras com repetições aninhadas e testar a parada por contagem ou pela borda.',
  ],
  [
    'vistas',
    'pc-dados-organizados',
    'Organizar valores em registro e lista e distinguir posição em matriz de caminho em grafo.',
  ],
  [
    'atendimento',
    'pc-logica-decisoes',
    'Ordenar a recepção, repetir uma condição para a fila e prever uma exceção.',
  ],
  [
    'montagem',
    'pc-algoritmos-sequencia',
    'Decompor a montagem do palco, testar o som e combinar as partes na ordem necessária.',
  ],
  [
    'mapa',
    'pc-codigos-maquinas',
    'Codificar o trajeto em bits, transmitir o desvio com setas e recuperar o caminho.',
  ],
  [
    'boato',
    'pc-dados-organizados',
    'Verificar autoria e datas e separar uma confirmação independente de um boato.',
  ],
  [
    'trabalho',
    'pc-dados-organizados',
    'Contar em quadrinhos o ganho, o risco e o impacto de uma mudança no trabalho.',
  ],
  [
    'ferramenta',
    'pc-codigos-maquinas',
    'Comparar mapas em rede e salvos e escolher a ferramenta que combina com cada tarefa.',
  ],
  [
    'guia',
    'pc-dados-organizados',
    'Consultar fontes e produzir um guia com rota sem escadas e horário atualizado.',
  ],
  [
    'revisao',
    'pc-logica-decisoes',
    'Verificar o uso de imagem, as permissões e a autoria antes da divulgação simulada.',
  ],
  [
    'apresentacao',
    'pc-dados-organizados',
    'Montar uma apresentação e um vídeo curto, escolhendo foto, som e texto para cada parte.',
  ],
  [
    'sugestao',
    'pc-dados-organizados',
    'Conferir as respostas de um ajudante de inteligência artificial na fonte oficial e com um teste.',
  ],
  [
    'visitas',
    'pc-dados-organizados',
    'Comparar duas profissões e separar o que a tecnologia facilitou do que foi preciso aprender.',
  ],
] as const
function interaction(i: number, j: number, row: string[]) {
  const [title, prompt, hint, explanation] = row
  const common = { version: 1, prompt: title + ' ' + prompt, hints: [hint] }
  function choice(goal: string, labels: Record<string, string>, question = common.prompt) {
    const choices = Object.entries(labels).map(([id, label]) => ({ id, label }))
    return {
      ...common,
      prompt: question,
      kind: 'choice',
      config: { choices },
      solution: {
        answerId: goal,
        explanation,
        feedbackByChoiceId: Object.fromEntries(
          choices.filter((o) => o.id !== goal).map((o) => [o.id, hint]),
        ),
      },
    }
  }
  const order = (labels: Record<string, string>, solution: object, question = common.prompt) => ({
    ...common,
    kind: 'ordering',
    prompt: question,
    config: { steps: Object.entries(labels).map(([id, label]) => ({ id, label })) },
    solution: { ...solution, explanation },
  })
  const exact = (labels: Record<string, string>, sequence: string[]) =>
    order(labels, { mode: 'exact', order: sequence })

  switch (i) {
    case 0:
      if (!j)
        return choice('cols-3', {
          'cols-2': 'Duas peças',
          'cols-3': 'Três peças',
          'cols-4': 'Quatro peças',
        })
      if (j === 1)
        return choice('floor-2-3-1', {
          'floor-2-3-0': 'Duas de três, ficar no fim',
          'floor-1-3-1': 'Uma de três, voltar',
          'floor-2-3-1': 'Duas de três, voltar ao início',
        })
      return choice('edge-3-0', {
        'edge-3-0': 'Três fileiras até a borda',
        'edge-3-1': 'Três fileiras de três',
        'edge-2-0': 'Duas até a borda',
      })
    case 1:
      if (!j)
        return choice('record-210', {
          'record-012': 'Sim, Arte, 8',
          'record-210': '8, Arte, Sim',
          'record-120': 'Arte, 8, Sim',
        })
      if (j === 1)
        return exact({ music: 'Música · 10h', art: 'Arte · 8h', books: 'Livros · 9h' }, [
          'art',
          'books',
          'music',
        ])
      return choice('route-3-0', {
        'route-3-1': 'B2 via Livros',
        'route-3-2': 'B2 sem parada',
        'route-2-0': 'A2 via Jardim',
        'route-3-0': 'B2 via Jardim',
      })
    case 2:
      if (!j)
        return exact({ guide: 'Indicar caminho', read: 'Ler ingresso', date: 'Verificar data' }, [
          'read',
          'date',
          'guide',
        ])
      if (j === 1)
        return choice('rule-01', {
          'rule-01': 'Cada pessoa, quem tem ingresso entra',
          'rule-11': 'Verificar só a primeira pessoa',
          'rule-02': 'Quem tem ingresso espera na fila',
          'rule-00': 'Quem tem ingresso vai ao balcão',
        })
      return choice('rule-10', {
        'rule-01': 'Qualquer ingresso, Dedé e Debinha',
        'rule-11': 'Válido, Dedé e Debinha',
        'rule-10': 'Válido, só Debinha',
      })
    case 3:
      if (!j)
        return choice('teams-120', {
          'teams-012': 'Aviso, palco, teste',
          'teams-120': 'Palco, teste, aviso',
          'teams-102': 'Palco, aviso, teste',
        })
      if (j === 1)
        return choice('tested-11', {
          'waiting-11': 'Ligar sem testar',
          'tested-11': 'Ligar e avisar após o teste',
          'tested-10': 'Avisar na montagem',
        })
      return exact({ sound: 'Testar o som', notice: 'Enviar aviso', stage: 'Montar palco' }, [
        'stage',
        'sound',
        'notice',
      ])
    case 4:
      if (!j)
        return choice('luzes-1010', {
          'luzes-1001': '1001',
          'luzes-1010': '1010',
          'luzes-0110': '0110',
        })
      if (j === 1)
        return choice('arrows-0101', {
          'arrows-1001': '→ ↓ ↓ →',
          'arrows-0110': '↓ → → ↓',
          'arrows-0101': '↓ → ↓ →',
        })
      return choice('cells-3478', {
        'cells-3478': 'Casas 4, 5, 8 e 9',
        'cells-1458': 'Casas 2, 5, 6 e 9',
        'cells-3458': 'Casas 4, 5, 6 e 9',
      })
    case 5:
      if (!j)
        return choice('news-1', {
          'news-0': 'Postagem',
          'news-1': 'Agenda',
          'news-2': 'Feira antiga',
          unread: 'Só uma fonte',
        })
      if (j === 1)
        return choice('news-0', {
          'news-0': 'Rádio',
          'news-1': 'Blog',
          'news-2': 'Vizinhos',
          unread: 'Só uma fonte',
        })
      return choice('news-10', {
        'news-00': 'Domingo, incerto',
        'news-10': 'Sábado, incerto',
        'news-11': 'Sábado, garantidos',
        unread: 'Só uma fonte',
      })
    case 6:
      if (!j)
        return choice('photo-0', {
          'photo-1': 'Ver na tela',
          'photo-0': 'Revelar filme',
          'photo-2': 'Repetir na hora',
          unread: 'Só uma resposta',
        })
      if (j === 1)
        return choice('photo-10', {
          'photo-00': 'Dispensar a cópia',
          'photo-20': 'Revelar mais rápido',
          'photo-11': 'Refazer na hora e usar um só cartão',
          'photo-10': 'Refazer na hora e fazer cópias',
          unread: 'Só uma resposta',
        })
      return choice('story', {
        incomplete: 'Sem título ou desfecho',
        story: 'Tirinha com título e consequência para a família ou equipe',
      })
    case 7:
      if (!j)
        return choice('online-21-0', {
          'online-21-1': 'O salvo recebe o aviso',
          'online-21-0': 'O mapa em rede recebe o aviso',
        })
      if (j === 1)
        return choice('offline-updated-0', {
          'offline-old-0': 'Cópia antiga',
          'offline-updated-1': 'Atualiza sozinha',
          'offline-updated-0': 'Cópia atualizada abre sem rede',
        })
      return choice('ferramenta-201', {
        'ferramenta-012': 'Contas no editor, movimento na planilha, convite no vídeo',
        'ferramenta-201': 'Convite no editor, contas na planilha, movimento no vídeo',
        'ferramenta-210': 'Convite no editor, movimento na planilha, contas no vídeo',
      })
    case 8:
      if (!j)
        return choice('visit-1', {
          'visit-0': 'A, escada',
          'visit-1': 'B, rampa',
          'visit-2': 'A ou B',
          unread: 'Só uma fonte',
        })
      if (j === 1)
        return choice('visit-01', {
          'visit-10': '9h, convite',
          'visit-00': '10h, convite',
          'visit-21': 'Falta confirmar, agenda',
          'visit-01': '10h, agenda',
          unread: 'Só uma fonte',
        })
      return choice('guide-10', {
        'guide-10': 'Rampa, 10h, apresentação escolhida',
        'guide-00': 'Escadas, 10h',
        'guide-11': 'Rampa, 9h',
        incomplete: 'Sem apresentação',
      })
    case 9:
      if (!j)
        return choice('rights-1', {
          'rights-0': 'Cartaz do Dedé',
          'rights-1': 'Rampa da Debinha',
          'rights-2': 'As duas',
          unread: 'Só uma licença',
        })
      if (j === 1)
        return choice('rights-10', {
          'rights-00': 'Manter a foto',
          'rights-20': 'Recortar a foto',
          'rights-10': 'Desenho por falta de permissão da foto',
          'rights-11': 'Desenho porque a foto ficou escura',
        })
      return choice('rights-101', {
        'rights-001': 'Foto para a feira',
        'rights-111': 'Omitir autoria',
        'rights-100': 'Só turma',
        'rights-101': 'Desenho da Debinha para a feira com crédito',
      })
    case 10:
      if (!j)
        return exact(
          {
            problema: 'Faltava água no calor',
            capa: 'Bebedouro dos pássaros',
            fim: 'Obrigado por ouvir!',
            solucao: 'Fizemos um bebedouro',
          },
          ['capa', 'problema', 'solucao', 'fim'],
        )
      if (j === 1)
        return choice('quadros-120', {
          'quadros-012': 'Foto no canto, som no dia, texto no bebedouro',
          'quadros-120': 'Som no canto, texto no dia, foto no bebedouro',
          'quadros-102': 'Som no canto, foto no dia, texto no bebedouro',
        })
      return choice('video-12', {
        'video-02': 'Legenda repetida da cena 2',
        'video-12': 'Legenda do bebedouro e canto baixo',
        'video-10': 'Legenda do bebedouro e canto alto',
        'sem-titulo': 'Sem título',
      })
    case 11:
      if (!j)
        return choice('ajuda-11', {
          'ajuda-01': '9h, da resposta do ajudante',
          'ajuda-11': '10h, porque é de quem organiza',
          'ajuda-10': '10h, porque veio mais rápido',
          unread: 'Só uma fonte',
        })
      if (j === 1)
        return choice('ajuda-20', {
          'ajuda-00': '12 bancas',
          'ajuda-20': 'Autor famoso. Tirar a frase e perguntar',
          'ajuda-21': 'Autor famoso. Deixar a frase no resumo',
          unread: 'Só uma fonte',
        })
      return choice('ajuda-02', {
        'ajuda-10': '21 reais, porque o ajudante calculou',
        'ajuda-22': '11 reais',
        'ajuda-02': '24 reais, somando 8 três vezes',
        unread: 'Só uma fonte',
      })
    case 12:
      if (!j)
        return choice('visita-12', {
          'visita-02': 'Ler as fotos ficou mais fácil',
          'visita-10': 'Precisou aprender a andar pela plantação',
          'visita-12': 'Achar as plantas ficou fácil, ler as fotos foi novo',
          unread: 'Só uma resposta',
        })
      if (j === 1)
        return choice('visita-01', {
          'visita-01': 'Achar um livro ficou fácil, cadastrar foi novo',
          'visita-11': 'Cadastrar os livros ficou mais fácil',
          'visita-00': 'Precisou aprender a ler as fichas',
          unread: 'Só uma resposta',
        })
      return choice('mudou-120', {
        'mudou-012': 'Procurar mais rápido só na plantação',
        'mudou-120': 'Fotos na plantação, cadastro na biblioteca, procurar nos dois',
        'mudou-210': 'Cadastro na plantação e fotos na biblioteca',
      })
    default:
      throw Error('Atividade sem interação')
  }
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação · Construtor · Avançado',
    description:
      'Feira em Cena para 9 e 10 anos. Programe um mosaico, organize a recepção, compare fontes e crie um guia acessível.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = asks[i]!
    return {
      sourceNamespace,
      key: key + '-' + slug,
      contentVersion: 1,
      content: {
        title: game.title,
        description: goal,
        objectives: [{ key: 'jogar', observableResult: goal, criterionKeys: criteria }],
        criteria: steps.map((_, j) => ({
          key: criteria[j],
          statement: evidence[i]![j],
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: 'interactive-response-v1',
        })),
        skillsPracticed: ['planejar', 'testar'],
        curricularReferences: game.bncc.split(' · ').map((code) => ({
          framework: 'BNCC',
          code,
          sourceDocument:
            'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
          practice: 'playing',
        })),
        startingInstructions: game.rounds[0]![1],
        playtestProcedure: [],
        homeGuide: null,
        professionalGuide: null,
        homeGuidance: [game.adult, ask],
        professionalGuidance: [goal, game.adult, ask],
        record: {
          ageBand: 'construtor',
          levels: { from: 3, to: 5 },
          suggestedAges: { from: 9, to: 10 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'construtor',
              topic: 'Computação',
              difficulty: { from: 'advanced', to: 'advanced' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: [
                'Ler instruções curtas com apoio da narração e localizar uma célula pela linha e pela coluna.',
              ],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar a mostra',
            modality: 'interactive',
            interactionPolicy: { mode: 'mastery' },
            audience: 'home',
            devices: ['desktop', 'tablet', 'phone'],
            format: 'solve',
            authorialContribution:
              'Experimentar uma escolha, observar o efeito e revisar a solução.',
            requiredChanges: [],
            baseline: null,
            solution: null,
            estimatedMinutes: 6,
            prerequisites: [],
            supports: ['Figuras e voz do Zappy.'],
            alternatives: ['Usar os controles da tela para fazer uma escolha por vez.'],
            steps: game.rounds.map((row, j) => ({
              key: criteria[j],
              title: steps[j],
              learnerDocument: null,
              workspace: { kind: 'interactive', interaction: interaction(i, j, row) },
              criterionKeys: [criteria[j]],
              assets: [],
            })),
          },
        ],
      },
    }
  }),
})
if (manifest.kind !== 'library') throw Error()
for (const item of manifest.activities) {
  const { issues } = diagnoseActivityDraft(
    materializeActivityManifestContent(item.content, randomUUID),
    manifest.library,
  )
  if (issues.length) throw Error(JSON.stringify(issues))
}
function save(name: string, value: unknown) {
  writeFileSync(join(import.meta.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n')
}
save('avancado', manifest)
save('mapa-avancado', {
  biblioteca: key,
  versao: 1,
  paradas: games.map((game, i) => ({
    numero: i + 1,
    atividade: manifest.activities[i]?.key,
    titulo: game.title,
    bncc: game.bncc.split(' · '),
    rodadas: game.rounds.map((row) => row[0]),
    evidencias: evidence[i],
  })),
})
