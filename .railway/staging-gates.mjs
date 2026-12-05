/**
 * Serviços do staging com portão: a definição mora em `staging-services/`, mas só entra na IaC
 * quando a variável com o id do serviço existe. Antes disso o serviço não existe no Railway, e
 * declarar o serviço faria o `railway config plan` pedir a criação (`resource.create`), que o gate
 * do deploy recusa.
 *
 * Régua única, sem dependências (o `node` do runner a importa antes do `bun install`):
 * - `railway.ts` declara o serviço só com o portão aberto;
 * - `scripts/ci/railway-config.mjs` confere a variável e a repassa à CLI;
 * - `scripts/ci/staging-native-autodeploy-guard.mjs` exige o id quando o serviço está na IaC.
 *
 * O CI recebe a variável de repositório (`RAILWAY_ESCOLA_SERVICE_ID`) como `ESCOLA_SERVICE_ID`.
 * Para conferir à mão: `ESCOLA_SERVICE_ID=<id> railway config plan`.
 */
const serviceIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/

export const STAGING_GATED_SERVICES = Object.freeze({
  // App Escola (A1 do Sistema Zero Escola, 05/12/2026).
  escola: Object.freeze({
    env: 'ESCOLA_SERVICE_ID',
    repositoryVariable: 'RAILWAY_ESCOLA_SERVICE_ID',
  }),
})

/**
 * `sempre` (serviço sem portão), `ativo` (o id está na variável) ou `inativo` (variável ausente ou
 * vazia). Valor que não é id de serviço recusa: configuração errada não vira serviço fora da IaC.
 */
export function stagingGateState(name, env, gates = STAGING_GATED_SERVICES) {
  if (!Object.hasOwn(gates, name)) return 'sempre'
  const gate = gates[name]
  const value = env?.[gate.env]
  if (value === undefined || value === '') return 'inativo'
  if (typeof value !== 'string' || !serviceIdPattern.test(value))
    throw new Error(`${gate.repositoryVariable} não é um id de serviço do Railway`)
  return 'ativo'
}

/** Os serviços de `staging-services/` que a IaC declara com este ambiente. */
export function declaredStagingServices(names, env, gates = STAGING_GATED_SERVICES) {
  return names.filter((name) => stagingGateState(name, env, gates) !== 'inativo')
}
