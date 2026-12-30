import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { sharedApplicationIds } from '../release/kids-journey-targets.mjs'
import { onlyUnmanagedStagingQa, validatePinnedPlan } from './railway-config.mjs'
import {
  reconcileStagingConfigPatch,
  runStagingConfigPatch,
  waitForStagingConfigWorkflow,
} from './staging-config-patch.mjs'

// IDs fixos pertencem ao mesmo projeto e ao staging já conferido pelo pipeline.
const serviceIds = Object.fromEntries(
  ['api-gateway', 'arquipelago-api', 'admin', 'members', 'community', 'community-kids'].map(
    (name) => [`service.${name}`, sharedApplicationIds[name]],
  ),
)
const same = isDeepStrictEqual
const pathFields = ['dockerfilePath', 'watchPatterns']
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const withoutPaths = (build) =>
  Object.fromEntries(Object.entries(build).filter(([key]) => !pathFields.includes(key)))

// A CLI projeta `after` sobre o manifesto: omite campos remotos não gerenciados.
// O patch parcial preserva esses campos. Todo campo declarado no destino ou no
// manifesto continua precisando ser idêntico; nenhuma remoção é enviada.
const unchangedManagedBuild = (before, after, approved) =>
  [...new Set([...Object.keys(after), ...Object.keys(approved)])]
    .filter((key) => !pathFields.includes(key))
    .every((key) => same(before[key], after[key]))

function approvedBuild(address) {
  if (!Object.hasOwn(serviceIds, address)) throw new Error('Consumidor de build desconhecido')
  const name = address.slice('service.'.length)
  const definition = JSON.parse(
    readFileSync(new URL(`../../.railway/services/${name}.json`, import.meta.url), 'utf8'),
  )
  const build = definition.build
  if (
    !object(build) ||
    typeof build.builder !== 'string' ||
    typeof build.dockerfilePath !== 'string' ||
    !Array.isArray(build.watchPatterns) ||
    !build.watchPatterns.every((pattern) => typeof pattern === 'string')
  )
    throw new Error('Manifesto de caminhos de build inválido')
  return build
}

/** Só caminhos de build aprovados no tree pinado; nunca builder, source, segredos ou deploy. */
export function buildPathsPatch(plan, config, tree) {
  if (onlyUnmanagedStagingQa(plan, tree)) return { services: {} }
  validatePinnedPlan(plan, 'staging', tree)
  const services = {}
  for (const change of plan.changeSet.changes) {
    const id = Object.hasOwn(serviceIds, change.address) ? serviceIds[change.address] : undefined
    if (!id && !['service.auth', 'service.members'].includes(change.address)) continue
    const before = change.before
    const after = change.after
    const approved = id ? approvedBuild(change.address) : undefined
    if (
      !id ||
      change.field !== 'build' ||
      change.kind !== 'resource.update' ||
      change.severity !== 'safe' ||
      !object(before) ||
      !object(after) ||
      !Array.isArray(change.details) ||
      !Array.isArray(before.watchPatterns) ||
      !Array.isArray(after.watchPatterns) ||
      !after.watchPatterns.every((pattern) => typeof pattern === 'string') ||
      !unchangedManagedBuild(before, after, approved) ||
      !object(config.services?.[id]?.build) ||
      !same(withoutPaths(config.services[id].build), withoutPaths(before)) ||
      !same(config.services?.[id]?.build?.watchPatterns, before.watchPatterns) ||
      config.services?.[id]?.build?.builder !== before.builder ||
      config.services?.[id]?.build?.dockerfilePath !== before.dockerfilePath ||
      services[id]
    )
      throw new Error('Plano de caminhos não é exclusivo, conhecido ou atual')
    const changed = pathFields.filter((field) => !same(before[field], after[field]))
    if (
      !changed.length ||
      change.details.length !== changed.length ||
      !changed.every((field) =>
        change.details.some(
          (detail) => typeof detail === 'string' && detail.startsWith(`build.${field} (`),
        ),
      ) ||
      after.builder !== approved.builder ||
      !pathFields.every((field) => same(after[field], approved[field]))
    )
      throw new Error('Destinos dos caminhos não correspondem ao manifesto aprovado')
    services[id] = { build: Object.fromEntries(changed.map((field) => [field, after[field]])) }
  }
  return { services }
}

export async function reconcileBuildPaths(plan, config, tree, ports) {
  return reconcileStagingConfigPatch(plan, config, tree, ports, {
    patch: buildPathsPatch,
    verify(plan, actual, _tree, ids) {
      for (const serviceId of ids) {
        const address = Object.keys(serviceIds).find((key) => serviceIds[key] === serviceId)
        const approved = approvedBuild(address)
        const before = plan.changeSet.changes.find(
          (change) => change.address === address && change.field === 'build',
        ).before
        if (
          !object(actual.services?.[serviceId]?.build) ||
          !same(withoutPaths(actual.services[serviceId].build), withoutPaths(before)) ||
          !['builder', ...pathFields].every((field) =>
            same(actual.services?.[serviceId]?.build?.[field], approved[field]),
          )
        )
          throw new Error('Caminhos divergiram após a confirmação do Railway')
      }
    },
  })
}

export const waitForBuildPathWorkflow = waitForStagingConfigWorkflow

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runStagingConfigPatch(process.argv[2], reconcileBuildPaths, 'caminhos de build')
}
