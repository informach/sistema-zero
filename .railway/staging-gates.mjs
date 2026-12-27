/**
 * Serviços do staging com portão: a definição mora em `staging-services/`, mas só entra na IaC
 * quando a variável com o id do serviço existe. Antes disso o serviço não existe no Railway, e
 * declarar o serviço faria o `railway config plan` pedir a criação (`resource.create`), que o gate
 * do deploy recusa.
 *
 * O portão também leva as variáveis que OUTROS serviços só têm com este (`variables`): o nome entra
 * na lista do serviço só com o portão aberto. Na CLI 5.62.1 (`src/iac/change_set.rs`), o
 * `preserve()` de um nome que o painel não tem não muda o plano, mas um nome que o painel tem e a IaC
 * não declara vira `variable.delete` (destrutivo, o gate recusa). Por isso a variável é criada no
 * painel na mesma ativação do serviço, antes da variável de repositório.
 *
 * Régua única, sem dependências (o `node` do runner a importa antes do `bun install`):
 * - `railway.ts` declara o serviço só com o portão aberto, e `variables.ts` as variáveis dele;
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
    // Revisão da A2: o link do convite da equipe (`<ESCOLA_URL>/convite/instituicao`) é o domínio
    // do serviço `escola`, que só existe depois da ativação.
    variables: Object.freeze({ institutions: Object.freeze(['ESCOLA_URL']) }),
  }),
  // Serviço Multiplayer (salas das partidas, lote 6.1, 07/12/2026). Lote 6.3 (MP-20): a borda no
  // api-gateway ganha o endereço do serviço, o token interno (o `INTERNAL_API_TOKEN` do serviço,
  // por referência no painel) e as origens https exatas que podem abrir o socket. Criar as três
  // no painel do api-gateway na ativação, antes da variável de repositório. Etapa 6.4: o
  // `MULTIPLAYER_SOCKET_URL` (a URL pública do api-gateway) no community-kids e no community.
  // Etapa 6.6: com o portão aberto, o `railway.ts` também declara o Redis `redis-multiplayer` (a
  // presença dos nós) e o serviço passa a duas réplicas com drenagem.
  multiplayer: Object.freeze({
    env: 'MULTIPLAYER_SERVICE_ID',
    repositoryVariable: 'RAILWAY_MULTIPLAYER_SERVICE_ID',
    variables: Object.freeze({
      // MP-59: `MULTIPLAYER_SOCKET_TICKET_KEYS`, o anel com `kid` do bilhete do socket (o mesmo
      // valor do `MP_SOCKET_TICKET_KEYS` do serviço). Opcional: ausente, vale a chave de antes.
      'api-gateway': Object.freeze([
        'MULTIPLAYER_INTERNAL_TOKEN',
        'MULTIPLAYER_SOCKET_ORIGINS',
        'MULTIPLAYER_SOCKET_TICKET_KEYS',
        'MULTIPLAYER_URL',
      ]),
      // Etapa 6.4: o endereço público da borda onde o navegador abre o socket da sala online do
      // laboratório, nos apps que hospedam o Estúdio (Kids e Família, o serviço `community`).
      'community-kids': Object.freeze(['MULTIPLAYER_SOCKET_URL']),
      community: Object.freeze(['MULTIPLAYER_SOCKET_URL']),
    }),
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

/** O portão que leva esta variável deste serviço, ou `undefined` (a variável não tem portão). */
export function stagingVariableGate(service, variable, gates = STAGING_GATED_SERVICES) {
  return Object.keys(gates).find((name) => gates[name].variables?.[service]?.includes(variable))
}

/** As variáveis que o serviço ganha dos portões abertos (o `institutions` ganha a `ESCOLA_URL`). */
export function gatedStagingVariables(service, env, gates = STAGING_GATED_SERVICES) {
  return Object.keys(gates).flatMap((name) =>
    stagingGateState(name, env, gates) === 'ativo'
      ? [...(gates[name].variables?.[service] ?? [])]
      : [],
  )
}
