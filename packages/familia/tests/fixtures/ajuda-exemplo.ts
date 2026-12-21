import type { HelpCollectionView, HelpTutorialEntry } from '@sistemazero/core/help'
import { normalizeHelpText } from '@sistemazero/core/help'
import type { CustomerTicketView } from '@sistemazero/member-shell/lib/customer-helpdesk'
import type { AjudaLeitura, SuporteDaCrianca } from '../../src/lib/ajuda'
import { CRIANCAS, SOFIA, THEO } from './recados-exemplo'

/**
 * A Ajuda como `readAjuda` entrega (Mesa da família, lote 6), com os nomes e as frases da prancha
 * `Ajuda.dc.html`: as oito coleções do Como fazer adulto (`docs/como-fazer-adulto`), os passo a
 * passo da busca "limite", dois chamados e o Theo e a Sofia. Serve à prova `mesa-ajuda-browser`.
 * Só exemplo.
 */
export const LIDO_EM = '2026-12-16T15:00:00.000Z'
export const CHAMADO = '70000000-0000-4000-8000-000000000001'

const COLECOES: [string, string, HelpCollectionView['tone'], number][] = [
  ['primeiros-passos', 'Primeiros passos', 'marca', 9],
  ['aulas', 'Aulas e cursos', 'marca', 8],
  ['estudio', 'Estúdio', 'estudio', 12],
  ['pinta', 'Pinta', 'pinta', 7],
  ['pensa', 'Pensa', 'pensa', 6],
  ['molda', 'Molda', 'molda', 7],
  ['comunidade', 'Comunidade e oficinas', 'marca', 9],
  ['conta', 'Conta e acesso', 'marca', 9],
]

export function colecoes(): HelpCollectionView[] {
  return COLECOES.map(([slug, title, tone, publishedCount], index) => ({
    id: `80000000-0000-4000-8000-00000000000${index + 1}`,
    slug,
    title,
    description: '',
    icon: 'compass',
    tone,
    position: index + 1,
    status: 'active',
    publishedCount,
  }))
}

function tutorial(
  n: number,
  collectionSlug: string,
  title: string,
  summary: string,
  kind: HelpTutorialEntry['kind'] = 'passo_a_passo',
): HelpTutorialEntry {
  const colecao = colecoes().find((item) => item.slug === collectionSlug)
  return {
    id: `90000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    slug: `tutorial-${n}`,
    collectionId: colecao?.id ?? '',
    collectionSlug,
    title,
    summary,
    keywords: [],
    toolRef: null,
    kind,
    searchText: normalizeHelpText(`${title} ${summary}`),
    position: n,
    updatedAt: LIDO_EM,
  }
}

export function tutoriais(): HelpTutorialEntry[] {
  return [
    tutorial(
      1,
      'primeiros-passos',
      'Definir o limite de tempo por dia',
      'Escolha quanto tempo a criança usa por dia.',
    ),
    tutorial(
      2,
      'conta',
      'O que acontece quando o tempo acaba',
      'O aviso aparece e o limite de tempo fecha o Kids.',
    ),
    tutorial(
      3,
      'conta',
      'Posso dar mais tempo só hoje?',
      'Um limite de tempo a mais, só hoje.',
      'pergunta',
    ),
    tutorial(4, 'estudio', 'Publicar um jogo no Mural', 'Do Estúdio ao Mural dos Criadores.'),
    tutorial(5, 'aulas', 'Retomar uma aula de onde parou', 'O curso guarda o seu lugar.'),
  ]
}

function chamado(
  id: string,
  subject: string,
  status: CustomerTicketView['status'],
  createdAt: string,
): CustomerTicketView {
  return {
    handlingMode: 'human',
    assistantState: 'human',
    handoffMessage: null,
    id,
    version: 1,
    source: 'portal',
    subject,
    status,
    category: 'curso_acesso',
    purpose: 'support',
    queue: 'acesso_conta_compra',
    lastMessageAt: createdAt,
    messageCount: 2,
    createdAt,
  }
}

export function chamados(): CustomerTicketView[] {
  return [
    chamado(
      CHAMADO,
      'Não consigo autorizar o tablet do Theo',
      'waiting',
      '2026-12-15T13:00:00.000Z',
    ),
    chamado(
      '70000000-0000-4000-8000-000000000002',
      'Cobrança de novembro',
      'resolved',
      '2026-11-28T13:00:00.000Z',
    ),
  ]
}

const theo = CRIANCAS.find((item) => item.id === THEO)
const sofia = CRIANCAS.find((item) => item.id === SOFIA)

export function suporteDaPrancha(): SuporteDaCrianca[] {
  if (!theo || !sofia) return []
  return [
    { crianca: theo, estado: 'desligado', ultimaVisita: null },
    { crianca: sofia, estado: 'desligado', ultimaVisita: null },
  ]
}

export function leituraDaAjuda(extra: Partial<AjudaLeitura> = {}): AjudaLeitura {
  return {
    lidoEm: LIDO_EM,
    chamados: {
      state: 'ok',
      value: { items: chamados(), total: 2, hasMore: false, nextCursor: null } as never,
    },
    colecoes: { state: 'ok', value: colecoes() },
    tutoriais: { state: 'ok', value: tutoriais() },
    criancas: { state: 'ok', value: suporteDaPrancha() },
    ...extra,
  }
}
