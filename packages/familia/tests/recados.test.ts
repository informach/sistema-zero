import { describe, expect, test } from 'bun:test'
import type {
  GuardianConversationSummary,
  HelpRequestView,
} from '@sistemazero/core/support-routing'
import {
  ASSUNTOS,
  aguardaEquipe,
  assuntoDoRecado,
  aulaDoRecado,
  avancarCursor,
  cartoesDasCriancas,
  chaveDoRecado,
  codificarPedido,
  diaDoRecado,
  filtroDoEndereco,
  fraseDoPedido,
  juntarRecados,
  lerPedido,
  notaDeQuemEscreve,
  pedidoDeMais,
  pedidoDoDia,
  podeCancelar,
  previaDoRecado,
  type RecadoItem,
  type RecadosCursor,
  ROTULO_DO_ASSUNTO,
  recadosVisiveis,
  rotuloDeNovos,
} from '../src/lib/recados'
import type { TeacherThreadSummaryView } from '../src/lib/types'

/** As regras puras dos Recados (Mesa da família, lote 6): rótulos, cursor, junção, datas. */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

function adulto(n: number, when: string, extra: Partial<TeacherThreadSummaryView> = {}) {
  return {
    kind: 'adulto' as const,
    thread: {
      id: id(n),
      subject: { kind: 'account', accountId: id(900) },
      audience: 'adult',
      contextType: 'lesson_section',
      contextRef: null,
      courseId: null,
      lessonId: null,
      title: `Conversa ${n}`,
      workflowStatus: 'waiting_student',
      lastMessageSequence: 2,
      lastMessageAt: when,
      createdAt: when,
      unread: false,
      lastMessagePreview: 'Oi',
      lastMessageRole: 'teacher',
      messageCount: 2,
      ...extra,
    } as TeacherThreadSummaryView,
  }
}
function daCrianca(
  childId: string,
  n: number,
  when: string,
  extra: Partial<GuardianConversationSummary> = {},
): RecadoItem {
  return {
    kind: 'crianca',
    childId,
    conversa: {
      id: id(n),
      title: `Conversa ${n}`,
      contextType: 'general',
      owner: { kind: 'platform' },
      workflowStatus: 'waiting_student',
      lastMessageAt: when,
      createdAt: when,
      ...extra,
    },
  }
}
function guardado(childId: string, n: number, when: string): RecadoItem {
  return {
    kind: 'guardado',
    childId,
    pedido: {
      id: id(n),
      profileId: childId,
      purpose: 'general_help',
      originKind: 'lesson_section',
      title: 'O contador não para',
      state: 'route_pending',
      pendingReason: 'principal_required',
      body: 'Me ajuda',
      conversationId: null,
      version: 1,
      createdAt: when,
      updatedAt: when,
    } as HelpRequestView,
  }
}
const CRIANCAS = [
  { id: THEO, name: 'Theo', band: null },
  { id: SOFIA, name: 'Sofia', band: null },
]

describe('os assuntos', () => {
  test('seis assuntos, um rótulo cada, o mesmo para o adulto e para a criança', () => {
    expect(ASSUNTOS).toHaveLength(6)
    expect(ASSUNTOS.map((assunto) => ROTULO_DO_ASSUNTO[assunto])).toEqual([
      'Dúvida na aula',
      'Projeto enviado',
      'Jogo no Mural',
      'Ajuda do Pinta',
      'Oficina ao vivo',
      'Preciso de ajuda',
    ])
    expect(assuntoDoRecado(guardado(THEO, 1, '2026-12-15T12:00:00Z'))).toBe('lesson_section')
  })
})

describe('o cursor composto', () => {
  test('vai e volta pelo endereço; o que não é pedido vira null', () => {
    const pedido = { adulto: 'cursor-opaco', criancas: { [THEO]: 2 }, pedidos: [SOFIA] }
    const raw = codificarPedido(pedido)
    expect(raw).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(lerPedido(raw)).toEqual(pedido)
    expect(lerPedido(codificarPedido({ adulto: null }))).toEqual({ adulto: null })
    for (const torto of [
      null,
      '',
      'não é base64',
      codificarPedido({}),
      codificarPedido({ criancas: { 'nao-e-uuid': 1 } }),
      codificarPedido({ criancas: { [THEO]: -1 } }),
      codificarPedido({ extra: 1 } as never),
      'a'.repeat(4001),
    ])
      expect(lerPedido(torto)).toBeNull()
  })

  test('"Carregar mais" pede só as fontes do filtro que ainda têm página', () => {
    const cursor: RecadosCursor = { adulto: 'c1', criancas: { [THEO]: 1, [SOFIA]: null } }
    expect(pedidoDeMais(cursor, ['voce', THEO, SOFIA])).toEqual({
      adulto: 'c1',
      criancas: { [THEO]: 1 },
    })
    expect(pedidoDeMais(cursor, [SOFIA])).toBeNull()
    expect(avancarCursor(cursor, { criancas: { [THEO]: null } })).toEqual({
      adulto: 'c1',
      criancas: { [THEO]: null, [SOFIA]: null },
    })
    expect(avancarCursor(cursor, { adulto: null, criancas: {} }).adulto).toBeNull()
  })
})

describe('a lista única', () => {
  test('junta por data, troca o mesmo item e tira os guardados relidos', () => {
    const a = adulto(1, '2026-12-10T12:00:00Z')
    const b = daCrianca(THEO, 2, '2026-12-12T12:00:00Z')
    const g = guardado(SOFIA, 3, '2026-12-11T12:00:00Z')
    const lista = juntarRecados([a, g], [b])
    expect(lista.map(chaveDoRecado)).toEqual([chaveDoRecado(b), chaveDoRecado(g), chaveDoRecado(a)])
    const novo = adulto(1, '2026-12-14T12:00:00Z')
    expect(juntarRecados(lista, [novo])[0]).toBe(novo)
    expect(juntarRecados(lista, [], [SOFIA]).some((item) => item.kind === 'guardado')).toBe(false)
  })

  test('a fronteira: nada mais antigo que o já lido de uma fonte que ainda tem página', () => {
    const itens = [
      adulto(1, '2026-12-14T12:00:00Z'),
      adulto(2, '2026-12-10T12:00:00Z'),
      daCrianca(THEO, 3, '2026-12-12T12:00:00Z'),
      daCrianca(THEO, 4, '2026-10-01T12:00:00Z'),
    ]
    const cursor: RecadosCursor = { adulto: 'mais', criancas: { [THEO]: null } }
    const todos = recadosVisiveis(itens, cursor, { de: null, assunto: null }, CRIANCAS)
    // O de outubro (Theo, que acabou) espera: o adulto ainda pode ter recado de novembro.
    expect(todos.itens.map(chaveDoRecado)).toEqual([
      chaveDoRecado(itens[0] as RecadoItem),
      chaveDoRecado(itens[2] as RecadoItem),
      chaveDoRecado(itens[1] as RecadoItem),
    ])
    expect(todos.temMais).toBe(true)
    expect(todos.carregar).toEqual(['voce'])
    // Só o Theo: a fonte dele acabou, então aparece tudo e não há "Carregar mais".
    const theo = recadosVisiveis(itens, cursor, { de: THEO, assunto: null }, CRIANCAS)
    expect(theo.itens).toHaveLength(2)
    expect(theo.temMais).toBe(false)
    // O assunto filtra no navegador.
    const aula = recadosVisiveis(itens, cursor, { de: null, assunto: 'general' }, CRIANCAS)
    expect(aula.itens.every((item) => assuntoDoRecado(item) === 'general')).toBe(true)
  })

  test('o filtro do endereço aceita o ?child= dos links antigos do Kids', () => {
    const params = (query: string) => new URLSearchParams(query)
    expect(filtroDoEndereco(params(`child=${THEO.toUpperCase()}`), CRIANCAS)).toEqual({
      de: THEO,
      assunto: null,
    })
    expect(filtroDoEndereco(params('de=voce&assunto=general'), CRIANCAS)).toEqual({
      de: 'voce',
      assunto: 'general',
    })
    expect(filtroDoEndereco(params(`de=${id(77)}&assunto=x`), CRIANCAS)).toEqual({
      de: null,
      assunto: null,
    })
  })
})

describe('o item da lista', () => {
  const agora = new Date('2026-12-16T15:00:00Z') // quarta, 12h em São Paulo

  test('a data: hoje, ontem, o dia da semana nesta semana, senão a data', () => {
    expect(diaDoRecado('2026-12-16T10:00:00Z', agora)).toBe('Hoje')
    expect(diaDoRecado('2026-12-15T23:30:00Z', agora)).toBe('Ontem')
    // 02:30 em UTC do dia 16 ainda é dia 15 em São Paulo.
    expect(diaDoRecado('2026-12-16T02:30:00Z', agora)).toBe('Ontem')
    expect(diaDoRecado('2026-12-14T12:00:00Z', agora)).toBe('Seg')
    // O dia da semana só nesta semana (de segunda a hoje); antes dela, a data (a prancha: "12/12").
    expect(diaDoRecado('2026-12-12T12:00:00Z', agora)).toBe('12/12')
    expect(diaDoRecado('2026-12-10T12:00:00Z', agora)).toBe('10/12')
    expect(diaDoRecado('2025-12-20T12:00:00Z', agora)).toBe('20/12/2025')
    expect(diaDoRecado('torto', agora)).toBe('')
    expect(pedidoDoDia('2026-12-14T12:00:00Z', agora)).toBe('Pedido de segunda')
    expect(pedidoDoDia('2026-12-16T12:00:00Z', agora)).toBe('Pedido de hoje')
    expect(pedidoDoDia('2026-11-02T12:00:00Z', agora)).toBe('Pedido de 02/11')
  })

  test('a prévia diz quem falou quando não foi a equipe', () => {
    expect(previaDoRecado(adulto(1, '2026-12-16T10:00:00Z'), 'você')).toBe('Oi')
    expect(
      previaDoRecado(
        adulto(1, '2026-12-16T10:00:00Z', {
          lastMessageRole: 'student',
          lastMessagePreview: '**Funcionou**',
        }),
        'você',
      ),
    ).toBe('Você: Funcionou')
    expect(
      previaDoRecado(
        daCrianca(THEO, 2, '2026-12-16T10:00:00Z', {
          lastMessagePreview: 'Me ajuda',
          lastMessageRole: 'student',
        }),
        'Theo',
      ),
    ).toBe('Theo: Me ajuda')
    expect(previaDoRecado(daCrianca(THEO, 2, '2026-12-16T10:00:00Z'), 'Theo')).toBeNull()
  })

  test('a aula, o selo, o cancelar e a frase do pedido, sem inventar o que não veio', () => {
    const esperando = daCrianca(SOFIA, 5, '2026-12-14T12:00:00Z', {
      workflowStatus: 'waiting_teacher',
      lessonLabel: 'aula 3',
      courseTitle: 'Desafio do Primeiro Jogo',
      withdrawable: true,
      lastMessageSequence: 1,
    })
    expect(aulaDoRecado(esperando)).toBe('Na aula 3 de Desafio do Primeiro Jogo')
    expect(aulaDoRecado(daCrianca(SOFIA, 6, '2026-12-14T12:00:00Z'))).toBeNull()
    expect(aguardaEquipe(esperando)).toBe(true)
    expect(podeCancelar(esperando)).toBe(true)
    expect(
      podeCancelar(
        daCrianca(SOFIA, 5, '2026-12-14T12:00:00Z', { workflowStatus: 'waiting_teacher' }),
      ),
    ).toBe(false)
    expect(fraseDoPedido(esperando, 'Sofia')).toBe(
      'Sofia pediu ajuda na aula 3 de Desafio do Primeiro Jogo. A equipe responde aqui e no Kids.',
    )
    expect(
      notaDeQuemEscreve(
        daCrianca(THEO, 7, '2026-12-14T12:00:00Z', {
          owner: { kind: 'institution', institutionId: id(5) },
        }),
        'Theo',
      ),
    ).toBe('Conversa de Theo com a escola. Você acompanha, só a escola e Theo escrevem.')
    expect(rotuloDeNovos(1)).toBe('1 novo')
    expect(rotuloDeNovos(3)).toBe('3 novos')
    expect(rotuloDeNovos(0)).toBeNull()
    expect(rotuloDeNovos(null)).toBeNull()
  })

  test('o cartão de cada criança: o guardado, senão o que dá para cancelar, senão o mais novo', () => {
    const recente = daCrianca(THEO, 1, '2026-12-15T12:00:00Z')
    const cancelavel = daCrianca(THEO, 2, '2026-12-14T12:00:00Z', {
      workflowStatus: 'waiting_teacher',
      withdrawable: true,
      lastMessageSequence: 0,
    })
    const g = guardado(SOFIA, 3, '2026-12-10T12:00:00Z')
    const sofia = daCrianca(SOFIA, 4, '2026-12-15T12:00:00Z')
    const cartoes = cartoesDasCriancas([recente, cancelavel, g, sofia], CRIANCAS, { de: null })
    expect(cartoes.map((cartao) => [cartao.crianca.name, chaveDoRecado(cartao.item)])).toEqual([
      ['Theo', chaveDoRecado(cancelavel)],
      ['Sofia', chaveDoRecado(g)],
    ])
    expect(cartoesDasCriancas([recente], CRIANCAS, { de: 'voce' })).toEqual([])
    expect(cartoesDasCriancas([recente], CRIANCAS, { de: SOFIA })).toEqual([])
  })
})
