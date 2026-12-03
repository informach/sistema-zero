import { afterEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type CreateGuardianshipPolicyCommand,
  CreateGuardianshipPolicyCommandSchema,
  type GuardianshipPolicyDocument,
  GuardianshipPolicyDocumentSchema,
  type GuardianshipPolicyInspection,
  type PublishGuardianshipPolicyCommand,
  PublishGuardianshipPolicyCommandSchema,
  type WithdrawGuardianshipPolicyCommand,
  WithdrawGuardianshipPolicyCommandSchema,
} from '@sistemazero/core/guardianship'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react'),
  { createRoot } = await import('react-dom/client')
const { GuardianPolicyEditor } = await import(
  '../../src/app/admin/responsabilidade-inicial/guardian-policy-editor'
)
const { GuardianPolicyInspector } = await import(
  '../../src/app/admin/responsabilidade-inicial/guardian-policy-inspector'
)
const { GuardianPoliciesClient } = await import(
  '../../src/app/admin/responsabilidade-inicial/guardian-policies-client'
)
const { PlatformProvider } = await import('../../src/components/admin/platform-provider')
const { setPlatform } = await import('../../src/components/admin/platform-store')
const originalFetch = globalThis.fetch
const roots: { root: ReturnType<typeof createRoot>; container: HTMLDivElement }[] = []
afterEach(async () => {
  for (const { root, container } of roots.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  globalThis.fetch = originalFetch
})
async function render(element: import('react').ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  const rerender = async (next: import('react').ReactNode) => {
    await act(async () => root.render(next))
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
function button(text: string) {
  const value = [...document.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === text,
  )
  if (!value) throw new Error(`Botão ausente: ${text}`)
  return value
}
async function click(element: HTMLElement) {
  await act(async () => {
    element.click()
  })
}
async function change(text: string, value: string) {
  const control = labeled(text),
    prototype =
      control instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : control instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  if (!setter) throw new Error('Controle sem setter nativo.')
  await act(async () => {
    setter.call(control, value)
    control.dispatchEvent(new Event('change', { bubbles: true }))
    control.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
const actor = '22222222-2222-4222-8222-222222222222',
  policyId = '11111111-1111-4111-8111-111111111111'
const text =
  'Texto sintético para a prova. Nenhuma política operacional aprovada. <script>window.unsafeGuardian=true</script>'
function command(): CreateGuardianshipPolicyCommand {
  return CreateGuardianshipPolicyCommandSchema.parse({
    requestId: policyId,
    policyVersion: 'test-v1',
    textVersion: 'text-v1',
    textBody: text,
    rules: {
      declarationResult: 'accept_scoped_declaration',
      permissions: ['read_progress', 'organize_activities'],
      validitySeconds: null,
    },
  })
}
function draft(input = command()): GuardianshipPolicyDocument {
  const { requestId, ...body } = input
  return GuardianshipPolicyDocumentSchema.parse({
    ...body,
    id: requestId,
    bodySha256: 'a'.repeat(64),
    state: 'draft',
    createdBy: actor,
    createdAt: '2026-11-30T12:00:00.000Z',
    publication: null,
  })
}
function published(document = draft()): GuardianshipPolicyDocument {
  return GuardianshipPolicyDocumentSchema.parse({
    ...document,
    state: 'published',
    publication: {
      id: '44444444-4444-4444-8444-444444444444',
      requestId: '33333333-3333-4333-8333-333333333333',
      policyId: document.id,
      bodySha256: document.bodySha256,
      reviewedBy: actor,
      reviewedAt: '2026-11-30T12:01:00.000Z',
      previousPolicyId: null,
    },
  })
}
async function fillEditor() {
  await change('Versão da política', 'test-v1')
  await change('Versão do texto', 'text-v1')
  await change('Texto completo apresentado à família', text)
  await change('Tratamento da declaração', 'accept_scoped_declaration')
  await click(labeled('Acompanhar o progresso'))
  await click(labeled('Organizar atividades e administrar o perfil'))
  await change('Validade da responsabilidade aceita', 'until_withdrawn')
}
async function editorFixture(
  options: {
    loseFirst?: boolean
    wrongActor?: boolean
    terminal?: boolean
    workspace?: boolean
    seed?: GuardianshipPolicyDocument
  } = {},
) {
  const commands: CreateGuardianshipPolicyCommand[] = [],
    created = mock((_value: GuardianshipPolicyDocument) => {}),
    pending = mock((_value: boolean) => {})
  let saved: GuardianshipPolicyDocument | null = null
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof originalFetch>) {
      if (init?.method !== 'POST')
        return Response.json({ policies: saved ? [saved] : [], nextCursor: null })
      expect(String(input)).toBe('/api/guardianship-policies?audience=kids')
      const cmd = CreateGuardianshipPolicyCommandSchema.parse(JSON.parse(String(init.body)))
      commands.push(cmd)
      saved = draft(cmd)
      if (options.terminal)
        saved = GuardianshipPolicyDocumentSchema.parse({ ...published(saved), state: 'superseded' })
      if (options.loseFirst && commands.length === 1)
        throw new TypeError('Resposta perdida após gravação.')
      return Response.json(
        options.wrongActor
          ? { ...saved, createdBy: policyId }
          : {
              ...saved,
              rules: { ...saved.rules, permissions: [...saved.rules.permissions].reverse() },
            },
        { status: 201 },
      )
    },
  })
  const props = {
    audience: 'kids' as const,
    operatorId: actor,
    seed: options.seed ?? null,
    onClose: () => {},
    onCreated: created,
    onPendingChange: pending,
  }
  setPlatform('kids')
  const view = options.workspace
    ? await render(
        <PlatformProvider initialPlatform="kids">
          <GuardianPoliciesClient operatorId={actor} />
        </PlatformProvider>,
      )
    : await render(<GuardianPolicyEditor {...props} open />)
  if (options.workspace) await click(button('Nova política'))
  return { commands, created, pending, props, view }
}
test('rascunho exige texto/regras e aceita retorno canônico com permissões em outra ordem', async () => {
  const f = await editorFixture()
  await fillEditor()
  await click(button('Salvar rascunho'))
  expect(f.created.mock.calls).toHaveLength(1)
  expect(f.commands[0]).toMatchObject({
    textBody: text,
    rules: { validitySeconds: null, declarationResult: 'accept_scoped_declaration' },
  })
  expect(f.pending.mock.calls.map(([value]) => value)).toEqual([true, false])
})
test('perda de resposta conserva comando/nonce e campos mesmo após fechar e reabrir', async () => {
  const f = await editorFixture({ loseFirst: true })
  await fillEditor()
  await click(button('Salvar rascunho'))
  expect(document.querySelector('[role="alert"]')).not.toBeNull()
  expect(labeled('Versão da política').closest('fieldset')?.disabled).toBe(true)
  await f.view.rerender(<GuardianPolicyEditor {...f.props} open={false} />)
  await f.view.rerender(<GuardianPolicyEditor {...f.props} open />)
  await click(button('Conferir gravação'))
  expect(f.commands).toHaveLength(2)
  expect(f.commands[0]).toEqual(f.commands[1])
})
test('resposta de outro operador não confirma o rascunho', async () => {
  const f = await editorFixture({ wrongActor: true })
  await fillEditor()
  await click(button('Salvar rascunho'))
  expect(f.created.mock.calls).toHaveLength(0)
  expect(labeled('Versão da política').closest('fieldset')?.disabled).toBe(true)
})
test('regularização remove permissões e não concede aceite scoped por omissão', async () => {
  const f = await editorFixture()
  await fillEditor()
  await change('Tratamento da declaração', 'regularization_required')
  await click(button('Salvar rascunho'))
  expect(f.commands[0]?.rules).toMatchObject({
    declarationResult: 'regularization_required',
    permissions: [],
  })
})
test('workspace não chama replay de rascunho salvo quando a versão já foi substituída', async () => {
  const f = await editorFixture({ terminal: true, workspace: true })
  await fillEditor()
  await click(button('Salvar rascunho'))
  expect(f.commands).toHaveLength(1)
  expect(document.body.textContent).toContain('Esta versão já saiu do rascunho')
  expect(document.body.textContent).not.toContain('Rascunho salvo.')
})

async function inspectorFixture(
  options: {
    loseFirst?: boolean
    conflictFirst?: boolean
    wrongActor?: boolean
    initiallyPublished?: boolean
    failReadAfterLoss?: boolean
  } = {},
) {
  let inspection: GuardianshipPolicyInspection = {
    document: options.initiallyPublished ? published() : draft(),
    currentPolicyId: options.initiallyPublished ? policyId : null,
  }
  const publications: PublishGuardianshipPolicyCommand[] = [],
    withdrawals: WithdrawGuardianshipPolicyCommand[] = [],
    changed = mock((_message: string) => {}),
    pending = mock((_value: boolean) => {})
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof originalFetch>) {
      if (init?.method !== 'POST')
        return options.failReadAfterLoss && publications.length
          ? Response.json({ error: { code: 'UNAVAILABLE' } }, { status: 503 })
          : Response.json(inspection)
      if (String(input).includes('/publish')) {
        const cmd = PublishGuardianshipPolicyCommandSchema.parse(JSON.parse(String(init.body)))
        publications.push(cmd)
        if (options.conflictFirst && publications.length === 1) {
          inspection = {
            document: draft(),
            currentPolicyId: '55555555-5555-4555-8555-555555555555',
          }
          return Response.json({ error: { code: 'GUARDIANSHIP_POLICY_CONFLICT' } }, { status: 409 })
        }
        const receipt = {
          id: '44444444-4444-4444-8444-444444444444',
          requestId: cmd.requestId,
          policyId,
          bodySha256: cmd.reviewedBodySha256,
          reviewedBy: options.wrongActor ? policyId : actor,
          reviewedAt: '2026-11-30T12:01:00.000Z',
          previousPolicyId: cmd.expectedPublishedPolicyId,
        }
        inspection = {
          document: GuardianshipPolicyDocumentSchema.parse({
            ...draft(),
            state: 'published',
            publication: receipt,
          }),
          currentPolicyId: policyId,
        }
        if (options.loseFirst && publications.length === 1) throw new TypeError('Resposta perdida.')
        return Response.json(receipt)
      }
      const cmd = WithdrawGuardianshipPolicyCommandSchema.parse(JSON.parse(String(init.body)))
      withdrawals.push(cmd)
      inspection = {
        document: GuardianshipPolicyDocumentSchema.parse({ ...published(), state: 'withdrawn' }),
        currentPolicyId: null,
      }
      if (options.loseFirst && withdrawals.length === 1)
        throw new TypeError('Retirada com resposta perdida.')
      return Response.json(inspection.document)
    },
  })
  const props = {
    policyId,
    audience: 'kids' as const,
    operatorId: actor,
    canMutate: true,
    onClose: () => {},
    onChanged: changed,
    onClone: () => {},
    onPendingChange: pending,
  }
  const view = await render(<GuardianPolicyInspector {...props} open />)
  return { publications, withdrawals, changed, pending, props, view }
}
async function reviewAndPublish() {
  expect(button('Publicar política revisada').disabled).toBe(true)
  await click(
    labeled(
      'Li o texto completo, conferi permissões e validade e tenho autorização para publicar esta política.',
    ),
  )
  await click(button('Publicar política revisada'))
}
test('publicação exige revisão e conserva comando após resposta perdida', async () => {
  const f = await inspectorFixture({ loseFirst: true })
  await reviewAndPublish()
  expect(document.querySelector('[role="alert"]')).not.toBeNull()
  await click(button('Conferir publicação'))
  expect(f.publications).toHaveLength(2)
  expect(f.publications[0]).toEqual(f.publications[1])
  expect(f.changed.mock.calls).toHaveLength(1)
})
test('conflito exige revisão nova, novo nonce e CAS atualizado', async () => {
  const f = await inspectorFixture({ conflictFirst: true })
  await reviewAndPublish()
  expect(button('Publicar política revisada').disabled).toBe(true)
  expect(document.body.textContent).toContain('Declarações anteriores conservarão a versão aceita')
  await reviewAndPublish()
  expect(f.publications[0]?.requestId === f.publications[1]?.requestId).toBe(false)
  expect(f.publications[1]?.expectedPublishedPolicyId).toBe('55555555-5555-4555-8555-555555555555')
})
test('retirada informa impacto antes do pedido e conserva nonce na recuperação', async () => {
  const f = await inspectorFixture({ initiallyPublished: true, loseFirst: true })
  expect(document.body.textContent).toContain(
    'as provas vinculadas deixem de autorizar suas permissões',
  )
  expect(button('Retirar política').disabled).toBe(true)
  await change('Motivo da retirada', 'normative_review')
  await click(button('Retirar política'))
  await click(button('Conferir retirada'))
  expect(f.withdrawals).toHaveLength(2)
  expect(f.withdrawals[0]).toEqual(f.withdrawals[1])
})
test('conferência continua disponível sem snapshot atual depois de uma falha ambígua', async () => {
  const f = await inspectorFixture({ loseFirst: true, failReadAfterLoss: true })
  await reviewAndPublish()
  await f.view.rerender(<GuardianPolicyInspector {...f.props} open={false} />)
  await f.view.rerender(<GuardianPolicyInspector {...f.props} open />)
  expect(document.querySelector('[role="alert"]')).not.toBeNull()
  await click(button('Conferir publicação'))
  expect(f.publications).toHaveLength(2)
  expect(f.publications[0]).toEqual(f.publications[1])
})
test('recibo de outro operador não é confirmação da própria publicação', async () => {
  const f = await inspectorFixture({ wrongActor: true })
  await reviewAndPublish()
  expect(f.changed.mock.calls).toHaveLength(0)
  expect(f.pending.mock.calls.at(-1)?.[0]).toBe(true)
})

test.each([
  61, 90,
])('clonar prazo de %i segundos mantém unidade inteira e o valor enviado', async (seconds) => {
  const original = command()
  const seed = draft({ ...original, rules: { ...original.rules, validitySeconds: seconds } })
  const f = await editorFixture({ seed })
  await change('Versão da política', 'test-v2')
  await change('Versão do texto', 'text-v2')
  expect(labeled('Prazo').value).toBe(String(seconds))
  expect(labeled('Unidade do prazo').value).toBe('seconds')
  expect(labeled('Prazo').validity.stepMismatch).toBe(false)
  await click(button('Salvar rascunho'))
  expect(f.commands[0]?.rules.validitySeconds).toBe(seconds)
})
