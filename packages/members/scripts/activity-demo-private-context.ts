import { sha256Hex } from '@sistemazero/core/security'

/** Operator deployment attestation, never authority supplied by a browser. */
export function demoPrivateInitializationContext(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
) {
  const required = [
    'project',
    'environment',
    'environment-id',
    'app-env',
    'members-service',
    'members-deployment',
    'members-sha',
    'family-service',
    'family-deployment',
    'family-sha',
    'old-demo-writers',
    'evidence-sha256',
  ] as const
  const entries = new Map<string, string>()
  for (const argument of argv) {
    const match = /^--([a-z0-9-]+)=(.+)$/.exec(argument)
    if (
      !match?.[1] ||
      !match[2] ||
      entries.has(match[1]) ||
      !required.some((key) => key === match[1])
    )
      throw new Error('Argumento de corte ausente, repetido ou desconhecido.')
    entries.set(match[1], match[2])
  }
  for (const name of required) if (!entries.get(name)?.trim()) throw new Error(`Informe --${name}.`)
  if (
    entries.get('old-demo-writers') !== 'verified-stopped' ||
    !/^[a-f0-9]{40}$/.test(entries.get('members-sha') ?? '') ||
    !/^[a-f0-9]{40}$/.test(entries.get('family-sha') ?? '') ||
    !/^[a-f0-9]{64}$/.test(entries.get('evidence-sha256') ?? '')
  )
    throw new Error('O corte exige deployments/SHA verificados e ausência de writers antigos.')
  const identities = [
    ['project', 'RAILWAY_PROJECT_ID'],
    ['environment', 'RAILWAY_ENVIRONMENT_NAME'],
    ['environment-id', 'RAILWAY_ENVIRONMENT_ID'],
    ['app-env', 'APP_ENV'],
    ['members-service', 'RAILWAY_SERVICE_ID'],
    ['members-deployment', 'RAILWAY_DEPLOYMENT_ID'],
    ['members-sha', 'RAILWAY_GIT_COMMIT_SHA'],
  ] as const
  for (const [argument, runtime] of identities) {
    if (!env[runtime]?.trim() || env[runtime] !== entries.get(argument))
      throw new Error('O contexto de implantação real não corresponde ao corte solicitado.')
  }
  const deploymentReference = JSON.stringify(Object.fromEntries(entries))
  return { deploymentReference, sha256: sha256Hex(deploymentReference) }
}
