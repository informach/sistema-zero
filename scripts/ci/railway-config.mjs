import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import {
  STAGING_GATED_SERVICES,
  stagingGateState,
  stagingVariableGate,
} from '../../.railway/staging-gates.mjs'

export const railwayCliVersion = '5.62.1'
export const railwayEnvironments = {
  staging: 'f634cff6-aafb-4804-8b69-172fad4e946e',
  production: '19c212a5-85c0-493c-9630-a7a0569e8412',
}
const applicationNames = new Set([
  'admin',
  // Só no staging por enquanto (`.railway/staging-services/ai.json`).
  'ai',
  'api-gateway',
  'arquipelago-api',
  'auth',
  'catalog',
  'community',
  'community-kids',
  // App Escola (A1 do Sistema Zero Escola), só no staging (`.railway/staging-services/`). O gate
  // aceita só atualizar build/deploy, nunca criar: a IaC só declara o serviço com o id na variável
  // `ESCOLA_SERVICE_ID` (`.railway/staging-gates.mjs`), depois de ele existir no painel.
  'escola',
  'fiscal',
  'funnel',
  'helpdesk',
  'helpdesk-app',
  'hub',
  // Só no staging por enquanto (`.railway/staging-services/`).
  'institutions',
  'marketing',
  'marketing-app',
  'members',
  'live-recorder',
  'messaging',
  // Serviço Multiplayer (lote 6.1), só no staging e atrás do portão `MULTIPLAYER_SERVICE_ID`, como
  // o Escola: o gate só atualiza build/deploy do serviço que já existe no painel, nunca o cria.
  'multiplayer',
  'palco-gravacao',
  'payments',
  'referrals',
])

function validatePlanHeader(plan, environment, tree) {
  if (!Object.hasOwn(railwayEnvironments, environment)) throw new Error('Ambiente desconhecido')
  if (
    plan.kind !== 'railway.config.plan' ||
    plan.version !== 1 ||
    plan.cliVersion !== railwayCliVersion
  ) {
    throw new Error('Formato ou versão do plano inesperados')
  }
  if (plan.environmentId !== railwayEnvironments[environment])
    throw new Error('Plano de outro ambiente')
  if (!/^[a-f0-9]{40}$/.test(tree) || plan.sourceTree !== tree)
    throw new Error('Árvore .railway divergente')
  if (!plan.configEtag || !plan.changeSetHash || !Array.isArray(plan.changeSet?.changes)) {
    throw new Error('Plano incompleto')
  }
}

// Funções temporárias que não pertencem à IaC. Nunca editar o plano assinado,
// executar apply nele nem permitir que uma atualização se misture às exclusões.
const stagingQa = new Set(['service.qa-retencao-6ce6dc', 'service.kids-qa-perfis-temporarios'])

export function onlyUnmanagedStagingQa(plan, tree) {
  validatePlanHeader(plan, 'staging', tree)
  const { changes, partial } = plan.changeSet
  return (
    plan.destructive === true &&
    !partial &&
    changes.length > 0 &&
    changes.length <= stagingQa.size &&
    changes.every(
      (c) =>
        c?.kind === 'resource.delete' && c.severity === 'destructive' && stagingQa.has(c.address),
    ) &&
    new Set(changes.map((c) => c.address)).size === changes.length
  )
}

export function validatePinnedPlan(plan, environment, tree) {
  validatePlanHeader(plan, environment, tree)
  // A CLI marca claim também para a definição única do projeto, sem mudanças.
  // Partials nomeadas não fazem parte deste repositório.
  if (plan.destructive || plan.changeSet.partial)
    throw new Error('Operação não permitida no deploy automático')
  for (const change of plan.changeSet.changes) {
    const name = change.address?.replace(/^service\./, '')
    if (
      change.kind !== 'resource.update' ||
      change.severity !== 'safe' ||
      !change.address?.startsWith('service.') ||
      !applicationNames.has(name) ||
      !['build', 'deploy'].includes(change.field) ||
      !change.after
    ) {
      throw new Error(`Mudança fora do escopo automático: ${change.summary ?? change.kind}`)
    }
  }
  return plan.changeSet.changes.length
}

/**
 * Serviços do staging com portão (`.railway/staging-gates.mjs`): o estado de cada um com o ambiente
 * do processo. Id malformado recusa antes de qualquer chamada à CLI.
 */
export function stagingGates(env) {
  return Object.fromEntries(
    Object.keys(STAGING_GATED_SERVICES).map((name) => [name, stagingGateState(name, env)]),
  )
}

/**
 * O plano respeita o portão: serviço fora da IaC não aparece no plano, e serviço declarado não pede
 * criação. Roda antes do gate geral para dizer à coordenação o passo que falta (o gate geral também
 * recusaria, com uma mensagem genérica).
 *
 * Revisão da A2: as variáveis com portão (a `ESCOLA_URL` do institutions) também. Na CLI 5.62.1, o
 * nome que o painel tem e a IaC não declara vira `variable.delete`: com o portão fechado, a variável
 * foi criada antes da variável de repositório.
 */
export function validateStagingGatedPlan(plan, gates) {
  for (const change of Array.isArray(plan?.changeSet?.changes) ? plan.changeSet.changes : []) {
    const name = change?.address?.replace(/^service\./, '')
    const variableGate =
      change?.kind === 'variable.delete' && typeof change.variable === 'string'
        ? stagingVariableGate(name, change.variable)
        : undefined
    if (variableGate && gates[variableGate] === 'inativo')
      throw new Error(
        `A variável ${change.variable} existe no ${name} do staging, mas ${STAGING_GATED_SERVICES[variableGate].repositoryVariable} está vazia: termine a ativação do serviço ${variableGate} (a variável de repositório com o id) ou apague a variável do painel`,
      )
    if (!Object.hasOwn(gates, name)) continue
    const variable = STAGING_GATED_SERVICES[name].repositoryVariable
    if (gates[name] === 'inativo')
      throw new Error(
        change.kind === 'resource.delete'
          ? `O serviço ${name} existe no staging, mas ${variable} está vazia: crie a variável de repositório com o id do serviço`
          : `Plano muda o serviço ${name}, que está fora da IaC sem ${variable}`,
      )
    if (change.kind === 'resource.create')
      throw new Error(
        `${variable} está preenchida, mas o serviço ${name} não existe no staging: crie o serviço no painel antes`,
      )
  }
}

export function runConfig(command, environment, planPath, exec = execFileSync) {
  if (
    !['plan', 'apply', 'check'].includes(command) ||
    !planPath ||
    !Object.hasOwn(railwayEnvironments, environment)
  ) {
    throw new Error(
      'Uso: node scripts/ci/railway-config.mjs <plan|apply|check> <staging|production> <plano.json>',
    )
  }
  const git = (...args) => exec('git', args, { encoding: 'utf8' }).trim()
  if (git('status', '--porcelain', '--', '.railway'))
    throw new Error('A configuração precisa estar commitada e limpa')
  const tree = git('rev-parse', 'HEAD:.railway')
  const env = { ...process.env }
  // IaC must use the explicit link below, not the application's runtime context.
  // CLI 5.62.1 clears linked.environment_name when ENVIRONMENT_ID overrides it;
  // the TypeScript evaluator then receives ctx.environment=null despite link.
  // These IDs remain in the parent for rollout ports; only this child is scoped.
  for (const key of ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID', 'RAILWAY_SERVICE_ID'])
    delete env[key]
  // O SDK usa `_` como executável para conferir a CLI. No runner ele pode
  // apontar para bash/node; sem a variável, o SDK resolve railway pelo PATH.
  delete env._
  // O secret existente é um token de conta, usado como Bearer no deploy legado.
  // A CLI chama esse tipo de credencial de RAILWAY_API_TOKEN.
  if (env.RAILWAY_API_TOKEN) delete env.RAILWAY_TOKEN
  // O `railway.ts` declara o serviço com portão só com o id (a CLI repassa o ambiente ao `node`
  // que avalia a definição). Fora do staging o portão não vale: a produção lê só `services/`.
  const gates = environment === 'staging' ? stagingGates(env) : {}
  for (const [name, gate] of Object.entries(STAGING_GATED_SERVICES))
    if (gates[name] !== 'ativo') delete env[gate.env]
  for (const [name, state] of Object.entries(gates))
    console.log(`${environment}: ${name} ${state === 'ativo' ? 'declarado' : 'fora da IaC'}`)
  const railway = (...args) => exec('railway', args, { stdio: 'inherit', env })
  railway(
    'link',
    '--project',
    '415d5a1c-5f75-432c-8445-b395d0977ce3',
    '--environment',
    railwayEnvironments[environment],
  )
  if (command === 'plan') railway('config', 'plan', '--out', planPath)
  const plan = JSON.parse(readFileSync(planPath, 'utf8'))
  validateStagingGatedPlan(plan, gates)
  if (environment === 'staging' && onlyUnmanagedStagingQa(plan, tree)) {
    console.warn(
      'staging: preservando funções temporárias de QA. Plano somente para leitura, sem apply.',
    )
    if (command !== 'plan') {
      const freshPath = `${planPath}.check`
      railway('config', 'plan', '--out', freshPath)
      const fresh = JSON.parse(readFileSync(freshPath, 'utf8'))
      if (
        !onlyUnmanagedStagingQa(fresh, tree) ||
        fresh.configEtag !== plan.configEtag ||
        fresh.changeSetHash !== plan.changeSetHash
      )
        throw new Error('Divergência na reconferência das funções temporárias de staging')
    }
    return
  }
  const changes = validatePinnedPlan(plan, environment, tree)
  if (environment === 'production' && command !== 'plan') validateProductionRolloutPlan(plan)
  console.log(`${environment}: plano validado, ${changes} alterações, árvore ${tree}`)
  if (command === 'apply' || command === 'check') {
    // Na CLI 5.62.1, claim=true ainda envia uma aplicação com changes=[].
    // O deploy de aplicações não deve reaplicar a posse de toda a infraestrutura.
    if (changes > 0 && command === 'apply') railway('config', 'apply', '--plan', planPath, '--yes')
    else console.log(`${environment}: sem alterações; conferindo o estado remoto sem apply`)
    // Inclusive no plano vazio: uma divergência surgida depois do plano bloqueia o deploy.
    railway('config', 'plan', '--detailed-exit-code')
  }
}

/** CLI config apply can deploy every changed service before the backend barrier. */
export function validateProductionRolloutPlan(plan) {
  if (
    plan.environmentId !== railwayEnvironments.production ||
    !Array.isArray(plan.changeSet?.changes)
  )
    throw new Error('Plano de produção inválido')
  if (plan.changeSet.changes.length !== 0)
    throw new Error(
      'Plano real não vazio exige onda operacional de configuração por fase; nenhum apply permitido',
    )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runConfig(...process.argv.slice(2))
}
