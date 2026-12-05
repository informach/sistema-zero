import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { stagingJourney, uuidPattern } from '../release/kids-journey-bootstrap.mjs'
import { railwayReadQuery } from './railway-read-query.mjs'
import { configuredServiceIds } from './staging-deploy-baseline.mjs'

export const NATIVE_AUTODEPLOY_GUARD_TIMEOUT_MS = 60_000
const requiredServices = ['api-gateway', 'auth', 'members', 'institutions']
const statusQuery =
  'query($p:String!,$e:String!,$s:String!){serviceInstanceAutoDeployStatus(projectId:$p,environmentId:$e,serviceId:$s){enabled}}'

export class NativeAutodeployGuardError extends Error {
  constructor(code, service) {
    super(`Autodeploy nativo de staging não comprovado: ${code}${service ? ` (${service})` : ''}`)
    this.code = code
  }
}

/**
 * O inventário vem do mesmo mapa do deploy; Institutions é posterior ao baseline histórico. O app
 * Escola (A1 do Sistema Zero Escola, só no staging) entra quando `ESCOLA_SERVICE_ID` existe, como
 * no mapa do deploy: sem a variável ele não é publicado pela onda e não há o que conferir.
 */
export function stagingNativeServiceIds(workflow, env = {}) {
  let services
  try {
    services = configuredServiceIds(workflow, env)
  } catch {
    throw new NativeAutodeployGuardError('inventario-invalido')
  }
  const institutionId = env.INSTITUTIONS_SERVICE_ID
  if (services.institutions) {
    if (institutionId && services.institutions !== institutionId)
      throw new NativeAutodeployGuardError('institutions-divergente')
  } else {
    if (!uuidPattern.test(institutionId ?? ''))
      throw new NativeAutodeployGuardError('institutions-ausente')
    services.institutions = institutionId
  }
  const escolaId = env.ESCOLA_SERVICE_ID
  if (escolaId) {
    if (!uuidPattern.test(escolaId) || services.escola)
      throw new NativeAutodeployGuardError('escola-invalido')
    services.escola = escolaId
  }
  return services
}

/** Só consulta o toggle real. Source/checkSuites não comprovam que autodeploy está desligado. */
export async function requireStagingNativeDisabled(input, options = {}) {
  const { projectId, environmentId, services, token } = input
  const entries =
    services && typeof services === 'object' && !Array.isArray(services)
      ? Object.entries(services)
      : []
  if (
    projectId !== stagingJourney.project ||
    environmentId !== stagingJourney.environment ||
    typeof token !== 'string' ||
    !token.trim() ||
    !entries.length ||
    entries.length > 32 ||
    entries.some(
      ([name, id]) =>
        !/^[a-z][a-z0-9-]{0,63}$/.test(name) || typeof id !== 'string' || !uuidPattern.test(id),
    ) ||
    new Set(entries.map(([, id]) => id)).size !== entries.length ||
    requiredServices.some((name) => !Object.hasOwn(services, name))
  )
    throw new NativeAutodeployGuardError('contexto-ou-inventario-invalido')
  const now = options.now ?? (() => performance.now())
  const deadline = now() + NATIVE_AUTODEPLOY_GUARD_TIMEOUT_MS
  if (!Number.isFinite(deadline)) throw new NativeAutodeployGuardError('prazo-invalido')
  for (const [service, serviceId] of entries) {
    if (now() >= deadline) throw new NativeAutodeployGuardError('prazo-esgotado', service)
    let data
    try {
      data = await railwayReadQuery(
        statusQuery,
        { p: projectId, e: environmentId, s: serviceId },
        {
          ...options,
          token,
          now,
          deadline,
        },
      )
    } catch {
      // Nunca propaga corpo remoto, token ou mensagem de uma exceção de transporte.
      throw new NativeAutodeployGuardError('consulta-falhou', service)
    }
    if (now() >= deadline) throw new NativeAutodeployGuardError('prazo-esgotado', service)
    if (data.serviceInstanceAutoDeployStatus?.enabled !== false)
      throw new NativeAutodeployGuardError('toggle-ativo-ou-desconhecido', service)
  }
  return { checked: entries.length }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.env.GITHUB_REF !== 'refs/heads/staging')
      throw new NativeAutodeployGuardError('ref-nao-staging')
    const services = stagingNativeServiceIds(
      readFileSync('.github/workflows/ci.yml', 'utf8'),
      process.env,
    )
    const result = await requireStagingNativeDisabled(
      {
        projectId: process.env.RAILWAY_PROJECT_ID,
        environmentId: process.env.STAGING_ENV_ID,
        token: process.env.RAILWAY_TOKEN,
        services,
      },
      { log: (event) => console.log(JSON.stringify(event)) },
    )
    console.log(
      JSON.stringify({ stage: 'staging-native-autodeploy-disabled', checked: result.checked }),
    )
  } catch (error) {
    console.error(
      `::error::${error instanceof NativeAutodeployGuardError ? error.message : 'Não foi possível conferir o autodeploy nativo de staging'}`,
    )
    process.exitCode = 1
  }
}
