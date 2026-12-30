import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual as same } from 'node:util'
import { sharedApplicationIds, uuidPattern } from '../release/kids-journey-targets.mjs'
import { onlyUnmanagedStagingQa, validatePinnedPlan } from './railway-config.mjs'
import { reconcileStagingConfigPatch, runStagingConfigPatch } from './staging-config-patch.mjs'

const definitions = Object.freeze({
  'api-gateway': 'services',
  auth: 'services',
  members: 'services',
  catalog: 'services',
  payments: 'services',
  messaging: 'services',
  fiscal: 'services',
  marketing: 'services',
  referrals: 'services',
  helpdesk: 'services',
  ai: 'staging-services',
  institutions: 'staging-services',
})
const optionalIds = Object.freeze({
  helpdesk: { variable: 'HELPDESK_SERVICE_ID', id: '9afe3810-715b-48a8-9772-108d576293b4' },
  ai: { variable: 'AI_SERVICE_ID', id: 'f8d45a72-17da-4c04-aef5-ffa2baf2e770' },
  institutions: { variable: 'INSTITUTIONS_SERVICE_ID', id: '3c791a84-6eff-49a1-b282-8953447eab9b' },
})
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const withoutCommand = (deploy) =>
  Object.fromEntries(Object.entries(deploy).filter(([key]) => key !== 'startCommand'))
function approved(name, env) {
  const binding = optionalIds[name]
  const id = sharedApplicationIds[name] ?? env[binding.variable]
  if (binding && id !== binding.id)
    throw new Error(`ID do serviço ${name} diverge do staging conferido`)
  if (typeof id !== 'string' || !uuidPattern.test(id))
    throw new Error(`ID explícito do serviço ${name} ausente ou inválido`)
  const definition = JSON.parse(
    readFileSync(
      new URL(`../../.railway/${definitions[name]}/${name}.json`, import.meta.url),
      'utf8',
    ),
  )
  if (!object(definition.deploy) || typeof definition.deploy.startCommand !== 'string')
    throw new Error('Manifesto de partida inválido')
  return { id, deploy: definition.deploy }
}

/** Só startCommand auditado, no ambiente e árvore pinados. Nenhum apply ou deployment é disparado. */
export function launchCommandsPatch(plan, config, tree, env = process.env) {
  if (onlyUnmanagedStagingQa(plan, tree)) return { services: {} }
  validatePinnedPlan(plan, 'staging', tree)
  const services = {}
  for (const change of plan.changeSet.changes) {
    const name = change.address.slice('service.'.length)
    if (change.field !== 'deploy' || !Object.hasOwn(definitions, name)) continue
    const { id, deploy: desired } = approved(name, env),
      before = change.before,
      after = change.after,
      current = config.services?.[id]?.deploy
    if (
      !object(before) ||
      !object(after) ||
      !object(current) ||
      services[id] ||
      before.startCommand !== `bun run --filter @sistemazero/${name} start` ||
      before.startCommand === after.startCommand ||
      after.startCommand !== desired.startCommand ||
      !Array.isArray(change.details) ||
      change.details.length !== 1 ||
      typeof change.details[0] !== 'string' ||
      !change.details[0].startsWith('deploy.startCommand (') ||
      !same(current, before) ||
      ![...new Set([...Object.keys(after), ...Object.keys(desired)])]
        .filter((key) => key !== 'startCommand')
        .every((key) => same(before[key], after[key]))
    )
      throw new Error('Plano de partida não é exclusivo, aprovado ou atual')
    services[id] = { deploy: { startCommand: desired.startCommand } }
  }
  return { services }
}

export async function reconcileLaunchCommands(plan, config, tree, ports, env = process.env) {
  return reconcileStagingConfigPatch(plan, config, tree, ports, {
    patch: (p, c, t) => launchCommandsPatch(p, c, t, env),
    verify(p, actual, _tree, ids) {
      for (const id of ids) {
        const change = p.changeSet.changes.find(
          (change) =>
            change.field === 'deploy' &&
            Object.hasOwn(definitions, change.address.slice('service.'.length)) &&
            approved(change.address.slice('service.'.length), env).id === id,
        )
        const { deploy: desired } = approved(change.address.slice('service.'.length), env)
        const deployed = actual.services?.[id]?.deploy
        if (
          !object(deployed) ||
          deployed.startCommand !== desired.startCommand ||
          !same(withoutCommand(deployed), withoutCommand(change.before))
        )
          throw new Error('Partida divergiu após a confirmação do Railway')
      }
    },
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--check')
    await runStagingConfigPatch(
      process.argv[3],
      reconcileLaunchCommands,
      'comandos de partida',
      launchCommandsPatch,
    )
  else await runStagingConfigPatch(process.argv[2], reconcileLaunchCommands, 'comandos de partida')
}
