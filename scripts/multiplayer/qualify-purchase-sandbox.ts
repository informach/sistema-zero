import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'
import { EfiGatewayError } from '../../packages/payments/src/infrastructure/gateways/efi/efi.errors'
import { EfiCobrancasClient } from '../../packages/payments/src/infrastructure/gateways/efi/efi-cobrancas.client'
import {
  parseCardDetailCharge,
  parseCreatePlanResponse,
  parseCreateSubscriptionResponse,
  parseOneStepCardResponse,
  parseSubscriptionDetail,
} from '../../packages/payments/src/infrastructure/gateways/efi/efi-cobrancas.mapper'

const root = resolve(import.meta.dir, '../..')
const options = new Map<string, string>()
for (const argument of process.argv.slice(2)) {
  const match = /^--(credentials|public-config|out|amount-in-cents)=(.+)$/.exec(argument)
  const name = match?.[1]
  const value = match?.[2]
  if (!name || !value || options.has(name)) throw new Error('Argumento inválido ou repetido.')
  options.set(name, value)
}
const credentialsPath = options.get('credentials'),
  publicConfigPath = options.get('public-config'),
  outputPath = options.get('out')
if (!credentialsPath || !publicConfigPath || !outputPath)
  throw new Error(
    'Informe --credentials=<arquivo sandbox> --public-config=<arquivo> --out=<recibo novo>.',
  )
const output = resolve(outputPath)
if (
  output === resolve(credentialsPath) ||
  output === resolve(publicConfigPath) ||
  (await Bun.file(output).exists())
)
  throw new Error('O recibo precisa ser um arquivo novo e separado das configurações.')
const amount = Number(options.get('amount-in-cents') ?? 300)
if (!Number.isSafeInteger(amount) || amount < 1 || amount > 10000)
  throw new Error('Valor de ensaio fora do intervalo de 1 a 10.000 centavos.')
await mkdir(dirname(output), { recursive: true })
function entry(text: string, name: string) {
  const raw = text.match(new RegExp(`^${name}\\s*=\\s*([^\\r\\n]+)$`, 'm'))?.[1]?.trim()
  return raw?.replace(/^(['"])(.*)\1$/, '$2')
}
const paymentConfig = await readFile(resolve(credentialsPath), 'utf8')
const funnelConfig = await readFile(resolve(publicConfigPath), 'utf8')
if (!['true', '1'].includes(entry(paymentConfig, 'EFI_SANDBOX') ?? ''))
  throw new Error('Sandbox explícito obrigatório.')
const clientId =
  entry(paymentConfig, 'EFI_COBRANCAS_CLIENT_ID') ?? entry(paymentConfig, 'EFI_CLIENT_ID')
const clientSecret =
  entry(paymentConfig, 'EFI_COBRANCAS_CLIENT_SECRET') ?? entry(paymentConfig, 'EFI_CLIENT_SECRET')
const accountIdentifier = entry(funnelConfig, 'PUBLIC_EFI_ACCOUNT_IDENTIFIER')
if (!clientId || !clientSecret || !accountIdentifier)
  throw new Error('Configuração de homologação ausente.')
const client = new EfiCobrancasClient({
  clientId,
  clientSecret,
  sandbox: true,
  maxRetries: 0,
  requestTimeoutMs: 12000,
  totalBudgetMs: 15000,
})
const build = await Bun.build({
  entrypoints: [resolve(root, 'packages/multiplayer/tests/fixtures/efi-sandbox-tokenizer.ts')],
  target: 'browser',
  format: 'iife',
  minify: false,
})
const [artifact] = build.outputs
if (!build.success || !artifact || build.outputs.length !== 1)
  throw new Error('Falha ao preparar tokenizador real.')
const js = await artifact.text()
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch(request) {
    return new URL(request.url).pathname === '/tokenizer.js'
      ? new Response(js, { headers: { 'content-type': 'application/javascript' } })
      : new Response(
          '<!doctype html><html lang="pt-BR"><title>Homologação local Efí</title><body><p>Dados sintéticos de sandbox.</p><script src="/tokenizer.js"></script></body></html>',
          { headers: { 'content-type': 'text/html;charset=utf-8' } },
        )
  },
})
let subscriptionId: string | undefined
const receipt: {
  scope: string
  environment: string
  startedAt: string
  steps: unknown[]
  passed: boolean
  failureStage?: string
} = {
  scope: 'provider-contract-only',
  environment: 'efi-sandbox',
  startedAt: new Date().toISOString(),
  steps: [],
  passed: false,
}
let stage = 'browser'
const advance = async (next: string) => {
  stage = next
  await writeFile(
    `${output}.progress.json`,
    `${JSON.stringify({ ...receipt, currentStage: stage }, null, 2)}\n`,
  )
  console.log(`sandbox-stage:${stage}`)
}
try {
  const tokenize = async (reuse: boolean) => {
    const node = Bun.which('node')
    if (!node) throw new Error('Node da ferramenta de navegador não está disponível.')
    const child = Bun.spawn(
      [node, resolve(root, 'packages/multiplayer/tests/fixtures/efi-sandbox-tokenizer.mjs')],
      { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' },
    )
    child.stdin.write(JSON.stringify({ url: server.url.href, accountIdentifier, reuse }))
    child.stdin.end()
    const [stdout, stderr, exit] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    if (exit !== 0) {
      console.error(`Falha no tokenizador Node: ${stderr.trim()}`)
      throw new Error('Tokenização não concluída.')
    }
    return z
      .object({ payment_token: z.string().regex(/^[a-fA-F0-9]{40}$/), card_mask: z.string() })
      .parse(JSON.parse(stdout))
  }
  const payment = (token: string, recurring = false) => ({
    credit_card: {
      payment_token: token,
      ...(recurring ? {} : { installments: 1 }),
      billing_address: {
        street: 'Avenida Juscelino Kubitschek',
        number: '909',
        neighborhood: 'Bauxita',
        zipcode: '35400000',
        city: 'Ouro Preto',
        state: 'MG',
      },
      customer: {
        name: 'Gorbadoc Oldbuck',
        email: 'mp12-sandbox@example.invalid',
        cpf: '94271564656',
        birth: '1977-01-15',
        phone_number: '5144916523',
      },
    },
  })
  await advance('card-token')
  const card = await tokenize(false)
  receipt.steps.push({ stage, passed: true, tokenPrinted: false })
  await advance('card-create')
  const raw = await client.createOneStepCharge({
    items: [{ name: `MP12 sandbox ${randomUUID()}`, value: amount, amount: 1 }],
    payment: payment(card.payment_token),
    metadata: { custom_id: `mp12-${randomUUID()}` },
  })
  const created = parseOneStepCardResponse(raw)
  receipt.steps.push({
    stage,
    chargeId: created.chargeId,
    status: created.status,
    totalInCents: created.totalInCents.toString(),
  })
  if (created.status !== 'PAID' || created.totalInCents !== BigInt(amount))
    throw new Error('A criação do cartão não confirmou o cenário aprovado.')
  await advance('card-detail')
  const detail = parseCardDetailCharge(
    await client.detailCharge(created.chargeId),
    created.chargeId,
  )
  receipt.steps.push({
    stage,
    chargeId: detail.providerPaymentId,
    status: detail.status,
    amountInCents: detail.amountInCents.toString(),
    paidAt: detail.paidAt?.toISOString() ?? null,
  })
  if (detail.status !== 'PAID' || detail.amountInCents !== BigInt(amount))
    throw new Error('Detalhe divergente da cobrança criada.')
  await advance('subscription-token')
  const recurring = await tokenize(true)
  await advance('plan-create')
  const plan = parseCreatePlanResponse(
    await client.createPlan({ name: `MP12 sandbox ${randomUUID()}`, interval: 1, repeats: 2 }),
  )
  receipt.steps.push({ stage, planId: plan.planId })
  await advance('subscription-create')
  const subscription = parseCreateSubscriptionResponse(
    await client.createOneStepSubscription(plan.planId, {
      items: [{ name: 'MP12 sandbox assinatura', value: amount, amount: 1 }],
      payment: payment(recurring.payment_token, true),
      metadata: { custom_id: `mp12-${randomUUID()}` },
    }),
  )
  subscriptionId = subscription.subscriptionId
  receipt.steps.push({ stage, ...subscription })
  await advance('subscription-detail')
  const current = parseSubscriptionDetail(
    await client.detailSubscription(subscriptionId),
    subscriptionId,
  )
  receipt.steps.push({
    stage,
    subscriptionId: current.providerSubscriptionId,
    status: current.status,
    charges: current.charges?.map((c) => ({
      chargeId: c.chargeId,
      status: c.status,
      createdAt: c.createdAt?.toISOString() ?? null,
    })),
  })
  if (subscription.status !== 'ACTIVE' || current.status !== 'ACTIVE')
    throw new Error('Assinatura de homologação não ativada.')
  receipt.passed = true
} catch (error) {
  receipt.failureStage = stage
  if (error instanceof EfiGatewayError) {
    const parsed = z
      .object({
        error_description: z
          .union([
            z.string(),
            z.object({ property: z.string().optional(), message: z.string().optional() }),
          ])
          .optional(),
      })
      .safeParse(error.cause)
    const description = parsed.success ? parsed.data.error_description : undefined
    const safe = (value: string | undefined) =>
      value?.replace(/[a-fA-F0-9]{32,}/g, '[redacted]').slice(0, 250)
    console.error(
      JSON.stringify({
        stage,
        status: error.status,
        providerCode: error.providerCode,
        property: typeof description === 'object' ? safe(description.property) : undefined,
        message: typeof description === 'string' ? safe(description) : safe(description?.message),
      }),
    )
  }
  console.error(
    'Homologação não aprovada na etapa ' +
      stage +
      ': ' +
      (error instanceof Error ? error.name : 'UnknownError'),
  )
  process.exitCode = 1
} finally {
  if (subscriptionId) {
    try {
      await client.cancelSubscription(subscriptionId)
      const canceled = parseSubscriptionDetail(
        await client.detailSubscription(subscriptionId),
        subscriptionId,
      )
      const confirmed = canceled.status === 'CANCELED'
      receipt.steps.push({
        stage: 'subscription-cancel',
        subscriptionId,
        status: canceled.status,
        passed: confirmed,
      })
      if (!confirmed) {
        receipt.passed = false
        receipt.failureStage ??= 'subscription-cancel'
        process.exitCode = 1
        console.error('O provedor não confirmou o cancelamento da assinatura de sandbox.')
      }
    } catch (error) {
      receipt.passed = false
      receipt.failureStage ??= 'subscription-cancel'
      process.exitCode = 1
      console.error(
        'Falha ao cancelar a assinatura de sandbox: ' +
          (error instanceof Error ? error.name : 'UnknownError'),
      )
    }
  }
  await server.stop(true)
  await writeFile(output, `${JSON.stringify(receipt, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
  console.log(JSON.stringify(receipt, null, 2))
}
