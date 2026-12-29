import type {
  GuardianConversation,
  GuardianConversationSummary,
  HelpRequestView,
} from '@sistemazero/core/support-routing'
import {
  type CriancaDosRecados,
  type RecadoItem,
  type RecadosLeitura,
  SEM_FALHAS,
} from '../../src/lib/recados'
import type { TeacherThreadSummaryView, TeacherThreadView } from '../../src/lib/types'

/**
 * Os Recados como `readRecados` entrega (Mesa da família, lote 6), com os nomes e as frases da
 * prancha `Recados.dc.html`: Mariana (a pessoa), Theo e Sofia. Serve aos testes de componente
 * (`recados-context-filter`, `support-routing`) e às provas de navegador (`mesa-recados-browser`,
 * `help-routing-browser`). Só exemplo.
 */
export const CONTA = '66666666-aaaa-4666-8666-666666666666'
export const THEO = '44444444-aaaa-4444-8444-444444444444'
export const SOFIA = '55555555-aaaa-4555-8555-555555555555'
export const LIDO_EM = '2026-12-16T15:00:00.000Z'
export const CURSO = 'Desafio do Primeiro Jogo'

export const FAROL = '10000000-0000-4000-8000-000000000001'
export const MATERIAL = '10000000-0000-4000-8000-000000000002'
export const NOITE = '20000000-0000-4000-8000-000000000001'
export const CONTADOR = '20000000-0000-4000-8000-000000000002'
export const PINTA = '20000000-0000-4000-8000-000000000003'
export const GUARDADO = '30000000-0000-4000-8000-000000000001'
export const AULA = '40000000-0000-4000-8000-000000000002'
export const SECAO = '40000000-0000-4000-8000-000000000003'

export const CRIANCAS: CriancaDosRecados[] = [
  { id: THEO, name: 'Theo', band: 'construtor' },
  { id: SOFIA, name: 'Sofia', band: 'inventor' },
]

export function threadDoAdulto(
  id: string,
  extra: Partial<TeacherThreadSummaryView> = {},
): TeacherThreadSummaryView {
  return {
    id,
    subject: { kind: 'account', accountId: CONTA },
    audience: 'adult',
    contextType: 'lesson_section',
    contextRef: null,
    courseId: null,
    lessonId: null,
    title: 'Sobre a aula do farol',
    workflowStatus: 'waiting_student',
    lastMessageSequence: 2,
    lastMessageAt: '2026-12-16T13:12:00.000Z',
    createdAt: '2026-12-11T22:40:00.000Z',
    unread: false,
    lastMessagePreview: 'Você pode testar a chave antes de publicar o jogo.',
    lastMessageRole: 'teacher',
    messageCount: 2,
    ...extra,
  } as TeacherThreadSummaryView
}

export function conversaDaCrianca(
  id: string,
  extra: Partial<GuardianConversationSummary> = {},
): GuardianConversationSummary {
  return {
    id,
    title: 'Noite no farol, versão 2',
    contextType: 'studio_submission',
    owner: { kind: 'platform' },
    workflowStatus: 'waiting_student',
    lastMessageAt: '2026-12-15T18:20:00.000Z',
    createdAt: '2026-12-15T12:00:00.000Z',
    lastMessagePreview:
      'Gostei de como a luz do farol pisca. Experimente deixar a chave num lugar mais escondido.',
    lastMessageRole: 'teacher',
    courseTitle: null,
    lessonLabel: null,
    lastMessageSequence: 2,
    withdrawable: false,
    ...extra,
  }
}

export function pedidoGuardado(extra: Partial<HelpRequestView> = {}): HelpRequestView {
  return {
    id: GUARDADO,
    profileId: SOFIA,
    purpose: 'general_help',
    originKind: 'general',
    title: 'Preciso de ajuda',
    state: 'route_pending',
    pendingReason: 'principal_required',
    body: 'Como eu faço o personagem pular mais alto no meu jogo de plataforma?',
    conversationId: null,
    version: 1,
    createdAt: '2026-12-16T11:00:00.000Z',
    updatedAt: '2026-12-16T11:00:00.000Z',
    ...extra,
  } as HelpRequestView
}

/** Os cinco recados da prancha, na ordem dela. */
export function recadosDaPrancha(): RecadoItem[] {
  return [
    { kind: 'adulto', thread: threadDoAdulto(FAROL, { unread: true }) },
    { kind: 'crianca', childId: THEO, conversa: conversaDaCrianca(NOITE) },
    {
      kind: 'crianca',
      childId: SOFIA,
      conversa: conversaDaCrianca(CONTADOR, {
        title: 'O contador não para',
        contextType: 'general',
        workflowStatus: 'waiting_teacher',
        lastMessageAt: '2026-12-14T19:30:00.000Z',
        createdAt: '2026-12-14T19:30:00.000Z',
        lastMessagePreview: 'Pedido de ajuda na aula 3.',
        courseTitle: CURSO,
        lessonLabel: 'aula 3',
        lastMessageSequence: 1,
        withdrawable: true,
      }),
    },
    {
      kind: 'adulto',
      thread: threadDoAdulto(MATERIAL, {
        contextType: 'workshop_occurrence',
        title: 'Material do encontro',
        lastMessageAt: '2026-12-12T21:00:00.000Z',
        createdAt: '2026-12-12T21:00:00.000Z',
        lastMessagePreview: 'O material do último encontro está na aula.',
      }),
    },
    {
      kind: 'crianca',
      childId: THEO,
      conversa: conversaDaCrianca(PINTA, {
        title: 'Como apagar só uma parte',
        contextType: 'pinta_recovery',
        lastMessageAt: '2026-12-10T17:00:00.000Z',
        createdAt: '2026-12-10T16:00:00.000Z',
        lastMessagePreview: 'A equipe mandou um passo a passo.',
      }),
    },
  ]
}

export function leituraDosRecados(extra: Partial<RecadosLeitura> = {}): RecadosLeitura {
  return {
    lidoEm: LIDO_EM,
    criancas: CRIANCAS,
    novos: 1,
    itens: recadosDaPrancha(),
    // O Theo ainda tem página ("Carregar mais recados"); a fronteira é o recado mais antigo dele.
    cursor: { adulto: null, criancas: { [THEO]: 1, [SOFIA]: null } },
    falhas: SEM_FALHAS,
    ...extra,
  }
}

/** A conversa do Theo aberta (só para ler), com a fala da criança gravada por voz. */
export function conversaDoTheo(extra: Partial<GuardianConversation> = {}): GuardianConversation {
  return {
    conversation: conversaDaCrianca(NOITE, { courseTitle: CURSO, lessonLabel: 'aula 4' }),
    messages: [
      {
        id: '50000000-0000-4000-8000-000000000001',
        authorRole: 'student',
        authorName: null,
        body: 'Mandei a versão 2 do farol, agora a luz pisca.',
        spoken: true,
        createdAt: '2026-12-15T12:00:00.000Z',
      },
      {
        id: '50000000-0000-4000-8000-000000000002',
        authorRole: 'teacher',
        authorName: 'Equipe Sistema Zero',
        body: 'Gostei de como a luz do farol pisca. Experimente deixar a chave num lugar mais escondido.',
        spoken: false,
        createdAt: '2026-12-15T18:20:00.000Z',
      },
    ],
    hasMore: true,
    nextCursor: 'antes-do-farol',
    ...extra,
  }
}

/** A conversa do adulto aberta (prancha: "Sobre a aula do farol"). */
export function conversaDaMariana(): TeacherThreadView {
  const {
    lastMessagePreview: _previa,
    lastMessageRole: _papel,
    messageCount: _total,
    ...resumo
  } = threadDoAdulto(FAROL)
  return {
    ...resumo,
    courseTitle: CURSO,
    lessonId: AULA,
    lessonLabel: 'aula 2',
    lessonTitle: 'A Chave do Farol',
    studentLastReadAt: '2026-12-16T13:12:00.000Z',
    nextCursor: 'antes-da-chave',
    messages: [
      {
        id: '60000000-0000-4000-8000-000000000001',
        threadId: FAROL,
        authorRole: 'student',
        authorId: CONTA,
        authorName: 'Mariana',
        body: 'Na aula 2, a chave só aparece depois que eu publico o jogo. É assim mesmo?',
        spoken: false,
        createdAt: '2026-12-11T22:40:00.000Z',
        helpContext: {
          courseSlug: 'desafio-do-primeiro-jogo',
          lessonId: AULA,
          sectionId: SECAO,
          sectionTitle: 'A chave',
          revision: null,
          pending: [],
        },
      },
      {
        id: '60000000-0000-4000-8000-000000000002',
        threadId: FAROL,
        authorRole: 'teacher',
        authorId: null,
        authorName: 'Equipe Sistema Zero',
        body: 'Oi, Mariana. Você pode testar a chave antes de publicar: use o botão **Testar**, no alto do Estúdio. Publicar só deixa o jogo visível para outras pessoas.',
        spoken: false,
        createdAt: '2026-12-16T13:12:00.000Z',
        helpContext: null,
      },
    ],
  }
}

/** Conversas fictícias de adultos que estudam sem perfil infantil. */
export function estudoDoAdulto(vivi: boolean) {
  const id = vivi ? '10000000-0000-4000-8000-000000000008' : '10000000-0000-4000-8000-000000000009'
  const title = vivi
    ? 'Como avisar que a brincadeira vai acabar?'
    : 'E quando falta só mais uma fase?'
  const courseTitle = vivi
    ? 'Como ajudar seu filho autista a lidar com frustrações e evitar crises'
    : 'Transformando o vilão em aliado'
  const pergunta = vivi
    ? 'Quero experimentar uma sequência de desenhos. Por onde começo?'
    : 'Na hora de desligar, a gente sempre acaba negociando mais uma fase. Como combinar isso antes?'
  const resposta = vivi
    ? 'Experimente desenhar duas cenas da rotina. Que tal começar com guardar os blocos e depois escolher um livro?'
    : 'Antes de começar, perguntem quanto dura uma fase. Escolham juntos um momento de parar e combinem o que fazer se a fase ainda estiver em andamento.'
  const conversa = conversaDaMariana()
  const atual = {
    id,
    title,
    courseTitle,
    lessonLabel: 'aula 2',
    lessonTitle: null,
    lessonId: AULA,
    unread: true,
  }
  const thread = threadDoAdulto(id, { ...atual, lastMessagePreview: resposta })
  const detalhe: TeacherThreadView = {
    ...conversa,
    ...atual,
    nextCursor: null,
    messages: conversa.messages.map((m) => ({
      ...m,
      threadId: id,
      body: m.authorRole === 'student' ? pergunta : resposta,
      helpContext: m.helpContext
        ? {
            ...m.helpContext,
            courseSlug: vivi
              ? 'como-ajudar-seu-filho-autista-nas-frustracoes'
              : 'transformando-o-vilao-em-aliado',
            sectionTitle: title,
          }
        : null,
    })),
  }
  return { thread, detalhe }
}
