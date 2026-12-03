import { expect, test } from 'bun:test'
import { SendMessageService } from '../../src/application/send-message/send-message.service'
import { CreateSenderService } from '../../src/application/senders/sender-admin.service'
import { Message } from '../../src/domain/message/message.aggregate'
import { Template } from '../../src/domain/template/template.aggregate'
import {
  InMemoryMessageRepository,
  InMemorySenderRepository,
  InMemorySuppressionRepository,
  InMemoryTemplateRepository,
} from '../fakes/in-memory'

const now = new Date('2026-12-03T12:00:00Z')
async function fixture() {
  const messages = new InMemoryMessageRepository(),
    templates = new InMemoryTemplateRepository(),
    senders = new InMemorySenderRepository(),
    clock = { now: () => now }
  await templates.create(
    Template.create({
      id: crypto.randomUUID(),
      key: 'weekly-report',
      channel: 'email',
      name: 'Resumo',
      subject: 'Resumo',
      body: '{{resumo}}',
      variables: ['resumo'],
      now,
    }),
  )
  await new CreateSenderService(senders, clock, () => crypto.randomUUID()).execute({
    fromEmail: 'sender@example.test',
    fromName: 'Equipe',
    isDefault: true,
  })
  const input = {
    channel: 'email' as const,
    templateKey: 'weekly-report',
    recipient: { name: 'Responsável', email: 'parent@example.test' },
    variables: { resumo: 'Fatos privados sintéticos.' },
    consumerId: 'members',
    idempotencyKey: 'weekly-report:legacy:test',
  }
  return {
    messages,
    input,
    service: new SendMessageService(
      templates,
      messages,
      senders,
      new InMemorySuppressionRepository(),
      clock,
      () => crypto.randomUUID(),
      5,
    ),
  }
}
test('envio genérico não enfileira weekly-report novo sem aceitação qualificada', async () => {
  const f = await fixture()
  let caught: unknown
  try {
    await f.service.execute(f.input)
  } catch (error) {
    caught = error
  }
  expect(caught).toMatchObject({ code: 'PARENT_REPORT_QUALIFIED_REQUIRED' })
  expect(f.messages.store.size).toBe(0)
})
test('replay genérico já aceito permanece factual sem novo efeito', async () => {
  const f = await fixture(),
    existing = Message.create({
      ...f.input,
      id: crypto.randomUUID(),
      renderedSubject: 'Original',
      renderedBody: 'Original',
      now,
    })
  await f.messages.create(existing)
  const replay = await f.service.execute(f.input)
  expect(replay.id).toBe(existing.id)
  expect(f.messages.store.size).toBe(1)
})
