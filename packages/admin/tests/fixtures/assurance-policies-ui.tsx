import { afterEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  AgeAssessmentReviewSchema,
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  type AssurancePolicyInspection,
  type CreateAssurancePolicyCommand,
  CreateAssurancePolicyCommandSchema,
  type PublishAssurancePolicyCommand,
  PublishAssurancePolicyCommandSchema,
  type RecordAgeAssessmentCommand,
  RecordAgeAssessmentCommandSchema,
} from '@sistemazero/core/assurance'
import { AgeAssuranceDecisionSchema } from '@sistemazero/core/family-identity'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const roots: { root: ReturnType<typeof createRoot>; container: HTMLDivElement }[] = []
async function render(element: import('react').ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  const rerender = async (next: import('react').ReactNode) => {
    await act(async () => {
      root.render(next)
    })
  }
  await rerender(element)
  return { rerender }
}
function labeled(text: string): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  const label = [...document.querySelectorAll('label')].find(
    (item) =>
      [...item.childNodes]
        .filter((node) => node.nodeType === 3)
        .map((node) => node.textContent)
        .join('')
        .trim() === text,
  )
  const control = label?.control
  if (
    !(
      control instanceof HTMLInputElement ||
      control instanceof HTMLSelectElement ||
      control instanceof HTMLTextAreaElement
    )
  )
    throw new Error(`Campo ausente: ${text}`)
  return control
}
function button(name: string) {
  const result = [...document.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === name,
  )
  if (!result) throw new Error(`Botão ausente: ${name}`)
  return result
}
async function click(element: HTMLElement) {
  await act(async () => {
    element.click()
  })
}
async function change(text: string, value: string) {
  const element = labeled(text)
  const prototype =
    element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : element instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  if (!setter) throw new Error('Controle sem setter nativo.')
  await act(async () => {
    setter.call(element, value)
    element.dispatchEvent(new Event('change', { bubbles: true }))
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
function alertVisible() {
  expect(document.querySelector('[role="alert"]')).not.toBeNull()
}
function versionLocked() {
  const fieldset = labeled('Identificação da versão').closest('fieldset')
  expect(fieldset?.disabled).toBe(true)
}
const { AssuranceEditorDialog } = await import(
  '../../src/app/admin/verificacao-de-idade/assurance-editor-dialog'
)
const { AssuranceInspectionDialog } = await import(
  '../../src/app/admin/verificacao-de-idade/assurance-inspection-dialog'
)
const operatorId = '22222222-2222-4222-8222-222222222222',
  policyId = '11111111-1111-4111-8111-111111111111'
const originalFetch = globalThis.fetch
afterEach(async () => {
  for (const { root, container } of roots.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  globalThis.fetch = originalFetch
})
function draft(input?: CreateAssurancePolicyCommand): AssurancePolicyDocument {
  const command =
    input ??
    CreateAssurancePolicyCommandSchema.parse({
      requestId: policyId,
      purpose: 'educational_access',
      subjectKind: 'profile',
      policyVersion: 'test-v1',
      rules: {
        methods: ['declared_age'],
        allowedAgeBands: ['under_13'],
        maxValiditySeconds: 86400,
        onInconclusive: 'deny',
        rationale: 'Regras sintéticas para a prova, sem política operacional.',
      },
    })
  return AssurancePolicyDocumentSchema.parse({
    id: command.requestId,
    purpose: command.purpose,
    subjectKind: command.subjectKind,
    policyVersion: command.policyVersion,
    rules: command.rules,
    bodySha256: 'a'.repeat(64),
    methods: command.rules.methods.map((kind, index) => ({
      id: index ? '66666666-6666-4666-8666-666666666666' : '44444444-4444-4444-8444-444444444444',
      kind,
    })),
    state: 'draft',
    publication: null,
    createdBy: operatorId,
    createdAt: '2026-11-30T12:00:00.000Z',
  })
}
async function fillEditor() {
  await change('Finalidade', 'educational_access')
  await change('Quem será avaliado', 'profile')
  await change('Identificação da versão', 'test-v1')
  await change('Prazo máximo da avaliação', '1')
  await click(labeled('Declaração de idade'))
  await click(labeled('Até 12 anos'))
  await change('Quando a avaliação for inconclusiva', 'deny')
  await change(
    'Justificativa e orientação de aplicação',
    'Regras sintéticas para a prova, sem política operacional.',
  )
}
async function editorFixture(options: { loseFirst?: boolean; wrongCreator?: boolean } = {}) {
  const commands: CreateAssurancePolicyCommand[] = [],
    created = mock((_document: AssurancePolicyDocument) => {}),
    pending = mock((_value: boolean) => {})
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof originalFetch>) {
      expect(String(input)).toBe('/api/assurance-policies?audience=kids')
      const command = CreateAssurancePolicyCommandSchema.parse(JSON.parse(String(init?.body)))
      commands.push(command)
      if (options.loseFirst && commands.length === 1)
        throw new TypeError('Resposta perdida depois da gravação.')
      return Response.json(
        options.wrongCreator ? { ...draft(command), createdBy: policyId } : draft(command),
        { status: 201 },
      )
    },
  })
  const props = {
    seed: null,
    audience: 'kids' as const,
    operatorId,
    onClose: () => {},
    onCreated: created,
    onPendingChange: pending,
  }
  const view = await render(<AssuranceEditorDialog {...props} open />)
  return { commands, created, pending, view, props }
}

test('rascunho exige regras completas e confirma a versão realmente criada', async () => {
  const f = await editorFixture()
  await fillEditor()
  await click(button('Salvar rascunho'))
  expect(f.created.mock.calls.length).toBe(1)
  expect(f.commands[0]?.rules.maxValiditySeconds).toBe(86400)
  expect(f.created.mock.calls[0]?.[0].id).toBe(f.commands[0]?.requestId)
  expect(f.pending.mock.calls.map(([value]) => value)).toEqual([true, false])
})
test('perda da resposta preserva nonce e campos bloqueados, inclusive após fechar/reabrir', async () => {
  const f = await editorFixture({ loseFirst: true })
  await fillEditor()
  await click(button('Salvar rascunho'))
  alertVisible()
  versionLocked()
  await f.view.rerender(<AssuranceEditorDialog {...f.props} open={false} />)
  await f.view.rerender(<AssuranceEditorDialog {...f.props} open />)
  await click(button('Conferir gravação'))
  expect(f.created.mock.calls.length).toBe(1)
  expect(f.commands).toHaveLength(2)
  expect(f.commands[0]).toEqual(f.commands[1])
})
test('resposta de outro operador não é confirmação de gravação', async () => {
  const f = await editorFixture({ wrongCreator: true })
  await fillEditor()
  await click(button('Salvar rascunho'))
  alertVisible()
  expect(f.created.mock.calls.length).toBe(0)
  versionLocked()
})

async function inspectionFixture(
  options: {
    loseFirst?: boolean
    conflictFirst?: boolean
    wrongReviewer?: boolean
    currentPolicyId?: string
    published?: boolean
  } = {},
) {
  const initialDocument = options.published
    ? AssurancePolicyDocumentSchema.parse({
        ...draft(),
        state: 'published',
        publication: {
          id: '55555555-5555-4555-8555-555555555555',
          requestId: '33333333-3333-4333-8333-333333333333',
          policyId,
          bodySha256: draft().bodySha256,
          reviewedBy: operatorId,
          reviewedAt: '2026-11-30T12:01:00.000Z',
          previousPolicyId: null,
        },
      })
    : draft()
  let inspection: AssurancePolicyInspection = {
    document: initialDocument,
    currentPolicyId: options.published ? policyId : (options.currentPolicyId ?? null),
  }
  const commands: PublishAssurancePolicyCommand[] = [],
    changed = mock((_message: string) => {}),
    pending = mock((_value: boolean) => {})
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof originalFetch>) {
      const path = String(input)
      if (init?.method !== 'POST') return Response.json(inspection)
      expect(path).toBe(`/api/assurance-policies/${policyId}/publish?audience=kids`)
      const command = PublishAssurancePolicyCommandSchema.parse(JSON.parse(String(init.body)))
      commands.push(command)
      if (options.conflictFirst && commands.length === 1) {
        inspection = { document: draft(), currentPolicyId: '77777777-7777-4777-8777-777777777777' }
        return Response.json({ error: { code: 'ASSURANCE_POLICY_CONFLICT' } }, { status: 409 })
      }
      const receipt = {
        id: '55555555-5555-4555-8555-555555555555',
        requestId: command.requestId,
        policyId,
        bodySha256: command.reviewedBodySha256,
        reviewedBy: options.wrongReviewer ? policyId : operatorId,
        reviewedAt: '2026-11-30T12:01:00.000Z',
        previousPolicyId: command.expectedPublishedPolicyId,
      }
      if (options.loseFirst && commands.length === 1)
        throw new TypeError('Resposta da publicação perdida.')
      inspection = {
        document: AssurancePolicyDocumentSchema.parse({
          ...draft(),
          state: 'published',
          publication: receipt,
        }),
        currentPolicyId: policyId,
      }
      return Response.json(receipt)
    },
  })
  const view = await render(
    <AssuranceInspectionDialog
      policyId={policyId}
      open
      audience="kids"
      operatorId={operatorId}
      canMutate
      onClose={() => {}}
      onChanged={changed}
      onClone={() => {}}
      onPendingChange={pending}
    />,
  )
  return { commands, changed, pending, view }
}
function reviewCheckbox() {
  const label = [...document.querySelectorAll('label')].find((item) =>
    item.textContent?.trim().startsWith('Revisei os métodos'),
  )
  const input = label?.querySelector('input[type="checkbox"]')
  if (!(input instanceof HTMLInputElement)) throw new Error('Revisão explícita ausente.')
  return input
}
async function reviewAndPublish() {
  const checkbox = reviewCheckbox()
  expect(button('Publicar regra revisada').disabled).toBe(true)
  await click(checkbox)
  await click(button('Publicar regra revisada'))
}

test('publicação exige revisão e repete o mesmo comando após resposta perdida', async () => {
  const f = await inspectionFixture({ loseFirst: true })
  await reviewAndPublish()
  alertVisible()
  await click(button('Conferir publicação'))
  expect(f.changed.mock.calls.length).toBe(1)
  expect(f.commands).toHaveLength(2)
  expect(f.commands[0]).toEqual(f.commands[1])
})
test('conflito exige revisão nova e CAS atual, sem reaproveitar o pedido recusado', async () => {
  const f = await inspectionFixture({ conflictFirst: true })
  await reviewAndPublish()
  expect(f.commands.length).toBe(1)
  reviewCheckbox()
  expect(button('Publicar regra revisada').disabled).toBe(true)
  await reviewAndPublish()
  expect(f.changed.mock.calls.length).toBe(1)
  expect(f.commands).toHaveLength(2)
  expect(f.commands[0]?.requestId === f.commands[1]?.requestId).toBe(false)
  expect(f.commands[1]?.expectedPublishedPolicyId).toBe('77777777-7777-4777-8777-777777777777')
})
test('recibo atribuído a outro operador não confirma a revisão solicitada', async () => {
  const f = await inspectionFixture({ wrongReviewer: true })
  await reviewAndPublish()
  alertVisible()
  expect(f.changed.mock.calls.length).toBe(0)
  expect(f.pending.mock.calls.at(-1)?.[0]).toBe(true)
})

test('substituir regra informa a necessidade de regularização antes da confirmação', async () => {
  const f = await inspectionFixture({ currentPolicyId: '77777777-7777-4777-8777-777777777777' })
  expect(document.body.textContent).toContain(
    'As avaliações feitas pela regra anterior precisarão de regularização.',
  )
  expect(button('Publicar regra revisada').disabled).toBe(true)
  expect(f.commands).toHaveLength(0)
})

test('retirar regra informa o efeito nas avaliações antes de habilitar a ação', async () => {
  await inspectionFixture({ published: true })
  expect(document.body.textContent).toContain(
    'As avaliações vinculadas a esta regra deixarão de qualificar novas ações.',
  )
  expect(button('Retirar regra').disabled).toBe(true)
})

test('seletores têm rótulos próprios sem incorporar o texto das opções', async () => {
  const f = await editorFixture()
  for (const title of ['Finalidade', 'Quem será avaliado', 'Quando a avaliação for inconclusiva'])
    expect(labeled(title).labels?.[0]?.textContent?.trim()).toBe(title)
  expect(f.commands).toHaveLength(0)
})

const { AgeAssessmentEntry } = await import(
  '../../src/app/admin/verificacao-de-idade/age-assessment-entry'
)
const subject = { kind: 'profile' as const, profileId: '99999999-9999-4999-8999-999999999999' }
async function manualFixture(
  options: {
    loseFirst?: boolean
    wrongSubject?: boolean
    failRead?: boolean
    withdrawPolicyAfterLoss?: boolean
  } = {},
) {
  const commands: RecordAgeAssessmentCommand[] = []
  const command = CreateAssurancePolicyCommandSchema.parse({
    requestId: policyId,
    purpose: 'educational_access',
    subjectKind: 'profile',
    policyVersion: 'test-v1',
    rules: {
      methods: ['manual_age_review'],
      allowedAgeBands: ['under_13'],
      maxValiditySeconds: 86400,
      onInconclusive: 'deny',
      rationale: 'Regra sintética aprovada somente para esta prova de comportamento.',
    },
  })
  const policy = AssurancePolicyDocumentSchema.parse({
    ...draft(command),
    state: 'published',
    publication: {
      id: '55555555-5555-4555-8555-555555555555',
      requestId: '33333333-3333-4333-8333-333333333333',
      policyId,
      bodySha256: draft(command).bodySha256,
      reviewedBy: operatorId,
      reviewedAt: '2026-11-30T12:01:00.000Z',
      previousPolicyId: null,
    },
  })
  let review = AgeAssessmentReviewSchema.parse({
    subject,
    purpose: 'educational_access',
    label: 'Criança sintética',
    readAt: '2026-11-30T12:02:00.000Z',
    profileAgeVersion: 1,
    declaredAgeBand: 'under_13',
    policy,
    qualification: { status: 'regularization_required', reason: 'missing' },
    latest: null,
  })
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof originalFetch>) {
      const path = String(input)
      if (init?.method !== 'POST') {
        expect(path).toContain(`subjectId=${subject.profileId}`)
        return options.failRead
          ? Response.json({ error: { code: 'UNAVAILABLE' } }, { status: 503 })
          : Response.json(review)
      }
      expect(path).toBe('/api/age-assessments?audience=kids')
      const cmd = RecordAgeAssessmentCommandSchema.parse(JSON.parse(String(init.body)))
      commands.push(cmd)
      if (options.withdrawPolicyAfterLoss && commands.length > 1)
        return Response.json({ error: { code: 'AGE_ASSESSMENT_CONFLICT' } }, { status: 409 })
      const assessment = AgeAssuranceDecisionSchema.parse({
        id: '88888888-8888-4888-8888-888888888888',
        subject: cmd.subject,
        purpose: 'educational_access',
        methodRef: cmd.methodRef,
        evidenceRef: '77777777-7777-4777-8777-777777777777',
        policyVersion: 'test-v1',
        state: cmd.outcome === 'verified' ? 'confirmed' : 'inconclusive',
        confidence: cmd.outcome === 'verified' ? 'sufficient' : 'insufficient',
        ageBand: cmd.ageBand,
        assessedAt: review.readAt,
        expiresAt: cmd.expiresAt,
        guardianAuthorityDecisionRef: null,
      })
      review = AgeAssessmentReviewSchema.parse({
        ...review,
        qualification:
          cmd.outcome === 'verified'
            ? { status: 'confirmed', assessment, validUntil: '2026-11-30T12:02:02.000Z' }
            : { status: 'regularization_required', reason: 'inconclusive' },
        latest: {
          assessment,
          policyId,
          profileAgeVersion: 1,
          recordedBy: operatorId,
          requestId: cmd.requestId,
        },
      })
      if (options.loseFirst && commands.length === 1) {
        if (options.withdrawPolicyAfterLoss)
          review = AgeAssessmentReviewSchema.parse({
            ...review,
            policy: null,
            latest: null,
            qualification: { status: 'temporarily_unavailable', reason: 'policy_unavailable' },
          })
        throw new TypeError('Resposta perdida após persistência.')
      }
      return Response.json(
        options.wrongSubject
          ? { ...assessment, subject: { kind: 'profile', profileId: operatorId } }
          : assessment,
        { status: 201 },
      )
    },
  })
  const view = await render(<AgeAssessmentEntry subject={subject} operatorId={operatorId} />)
  await click(button('Verificar idade'))
  await change('Finalidade da avaliação', 'educational_access')
  return { commands, view }
}
async function fillManual() {
  await change('Resultado da revisão', 'verified')
  await change('Validade em minutos', '10')
  await change(
    'Resumo privado da revisão',
    'Revisão humana sintética, sem documento real nesta prova.',
  )
  await click(
    labeled('Conferi a pessoa, a finalidade e a regra vigente e realizei a revisão descrita.'),
  )
}

test('revisão manual usa referências reais do caso e exige conferência explícita', async () => {
  const f = await manualFixture()
  expect(button('Registrar avaliação').disabled).toBe(true)
  await fillManual()
  await click(button('Registrar avaliação'))
  expect(f.commands).toHaveLength(1)
  expect(f.commands[0]).toMatchObject({
    subject,
    expectedProfileAgeVersion: 1,
    policyId,
    methodRef: '44444444-4444-4444-8444-444444444444',
    expiresAt: '2026-11-30T12:12:00.000Z',
    outcome: 'verified',
  })
  expect(document.body.textContent).toContain('Registro confirmado.')
})

test('resposta perdida mantém o comando manual ao repetir a confirmação', async () => {
  const f = await manualFixture({ loseFirst: true })
  await fillManual()
  await click(button('Registrar avaliação'))
  alertVisible()
  expect(labeled('Resultado da revisão').closest('fieldset')?.disabled).toBe(true)
  await click(button('Conferir registro'))
  expect(f.commands).toHaveLength(2)
  expect(f.commands[0]).toEqual(f.commands[1])
})

test('fechar e trocar a criança conserva o caso pendente original, recuperado por consulta', async () => {
  const f = await manualFixture({ loseFirst: true })
  await fillManual()
  await click(button('Registrar avaliação'))
  alertVisible()
  await click(button('Fechar'))
  await f.view.rerender(
    <AgeAssessmentEntry
      subject={{ kind: 'profile', profileId: operatorId }}
      operatorId={operatorId}
    />,
  )
  await click(button('Conferir avaliação pendente'))
  expect(document.body.textContent).toContain('Criança sintética')
  expect(document.body.textContent).toContain('O registro foi localizado.')
  expect(f.commands).toHaveLength(1)
})

test('resposta de outra pessoa não confirma revisão manual', async () => {
  await manualFixture({ wrongSubject: true })
  await fillManual()
  await click(button('Registrar avaliação'))
  alertVisible()
  expect(button('Conferir registro').disabled).toBe(false)
  expect(labeled('Resultado da revisão').closest('fieldset')?.disabled).toBe(true)
})

test('falha de leitura não cria formulário manual nem finge ausência de avaliações', async () => {
  const f = await manualFixture({ failRead: true })
  alertVisible()
  expect(document.body.textContent).not.toContain('Sem avaliação registrada')
  expect(
    [...document.querySelectorAll('button')].some(
      (value) => value.textContent?.trim() === 'Registrar avaliação',
    ),
  ).toBe(false)
  expect(f.commands).toHaveLength(0)
})

test('regra retirada não impede conferir o comando pendente original até receber conflito conclusivo', async () => {
  const f = await manualFixture({ loseFirst: true, withdrawPolicyAfterLoss: true })
  await fillManual()
  await click(button('Registrar avaliação'))
  alertVisible()
  await click(button('Fechar'))
  await click(button('Conferir avaliação pendente'))
  expect(document.body.textContent).toContain('Sem regra vigente para esta finalidade')
  await click(button('Conferir registro'))
  expect(f.commands).toHaveLength(2)
  expect(f.commands[0]).toEqual(f.commands[1])
  expect(document.body.textContent).not.toContain('Registro confirmado.')
  expect(button('Verificar idade').disabled).toBe(false)
})
