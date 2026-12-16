import { describe, expect, test } from 'bun:test'
import {
  CUSTOMER_TICKET_QUEUE_CATEGORIES,
  CUSTOMER_TICKET_QUEUE_HINT,
  CUSTOMER_TICKET_QUEUE_LABEL,
  CUSTOMER_TICKET_QUEUES,
  customerTicketQueueConditions,
  customerTicketQueueTarget,
  isCustomerTicketQueue,
  queueOfTicket,
  TICKET_CATEGORIES,
  TICKET_PURPOSES,
} from '../src/index'

describe('filas do cliente (Mesa da família, lote 6)', () => {
  test('rótulos e frases são os da prancha Ajuda', () => {
    expect(CUSTOMER_TICKET_QUEUE_LABEL).toEqual({
      acesso_conta_compra: 'Acesso, conta e compra',
      denuncia_comunidade: 'Denúncia na comunidade',
      incidente_tecnico: 'Incidente técnico ou de dados',
    })
    expect(CUSTOMER_TICKET_QUEUE_HINT.acesso_conta_compra).toBe(
      'Entrar, cobrança, assinatura, aparelhos',
    )
    expect(CUSTOMER_TICKET_QUEUE_HINT.denuncia_comunidade).toBe('Algo que fere os combinados')
    expect(CUSTOMER_TICKET_QUEUE_HINT.incidente_tecnico).toBe(
      'Algo quebrou ou um dado parece errado',
    )
    for (const text of [
      ...Object.values(CUSTOMER_TICKET_QUEUE_LABEL),
      ...Object.values(CUSTOMER_TICKET_QUEUE_HINT),
    ]) {
      expect(text.includes('—')).toBe(false)
    }
  })

  test('fila sem categoria vai para o par padrão', () => {
    expect(customerTicketQueueTarget('acesso_conta_compra')).toEqual({
      purpose: 'support',
      category: 'curso_acesso',
    })
    expect(customerTicketQueueTarget('denuncia_comunidade')).toEqual({
      purpose: 'safety',
      category: null,
    })
    expect(customerTicketQueueTarget('incidente_tecnico')).toEqual({
      purpose: 'support',
      category: 'problema_tecnico',
    })
  })

  test('acesso com a categoria de pagamento vira cobrança (financial)', () => {
    expect(customerTicketQueueTarget('acesso_conta_compra', 'pagamento_reembolso')).toEqual({
      purpose: 'financial',
      category: 'pagamento_reembolso',
    })
  })

  test('categoria fora da fila é recusada', () => {
    expect(customerTicketQueueTarget('acesso_conta_compra', 'problema_tecnico')).toBeNull()
    expect(customerTicketQueueTarget('incidente_tecnico', 'pagamento_reembolso')).toBeNull()
    expect(customerTicketQueueTarget('denuncia_comunidade', 'outro')).toBeNull()
    expect(customerTicketQueueTarget('incidente_tecnico', 'outro')).toBeNull()
  })

  test('ida e volta: toda fila e categoria aceita volta para a mesma fila', () => {
    for (const queue of CUSTOMER_TICKET_QUEUES) {
      const categories = [undefined, ...CUSTOMER_TICKET_QUEUE_CATEGORIES[queue]]
      for (const category of categories) {
        const target = customerTicketQueueTarget(queue, category)
        expect(target).not.toBeNull()
        expect(queueOfTicket(target!)).toBe(queue)
      }
    }
  })

  test('chamado existente: privacidade e atendimento fora das filas ficam sem fila', () => {
    expect(queueOfTicket({ purpose: 'privacy', category: null })).toBeNull()
    expect(queueOfTicket({ purpose: 'privacy', category: 'curso_acesso' })).toBeNull()
    expect(queueOfTicket({ purpose: 'support', category: null })).toBeNull()
    expect(queueOfTicket({ purpose: 'support', category: 'outro' })).toBeNull()
    expect(queueOfTicket({ purpose: 'support', category: 'parceria_comercial' })).toBeNull()
    expect(queueOfTicket({ purpose: 'financial', category: null })).toBe('acesso_conta_compra')
    expect(queueOfTicket({ purpose: 'safety', category: 'outro' })).toBe('denuncia_comunidade')
    expect(queueOfTicket({ purpose: 'support', category: 'pagamento_reembolso' })).toBe(
      'acesso_conta_compra',
    )
  })

  test('as condições do filtro concordam com queueOfTicket em todo par possível', () => {
    for (const purpose of TICKET_PURPOSES) {
      for (const category of [null, ...TICKET_CATEGORIES]) {
        for (const queue of CUSTOMER_TICKET_QUEUES) {
          const matches = customerTicketQueueConditions(queue).some(
            (condition) =>
              condition.purpose === purpose &&
              (condition.categories === null ||
                (category !== null && condition.categories.includes(category))),
          )
          expect(matches).toBe(queueOfTicket({ purpose, category }) === queue)
        }
      }
    }
  })

  test('isCustomerTicketQueue', () => {
    expect(isCustomerTicketQueue('incidente_tecnico')).toBe(true)
    expect(isCustomerTicketQueue('privacy')).toBe(false)
    expect(isCustomerTicketQueue(undefined)).toBe(false)
  })
})
