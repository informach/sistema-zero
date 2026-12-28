import { readdirSync, readFileSync } from 'node:fs'
import {
  type BuildConfig,
  type DeployConfig,
  defineRailway,
  github,
  image,
  postgres,
  project,
  redis,
  service,
  volume,
} from 'railway/iac'
import { productionSource } from './production-sources.ts'
import { declaredStagingServices, stagingGateState } from './staging-gates.mjs'
import { qualifiedStagingSource } from './staging-sources.ts'
import { preservedVariables } from './variables.ts'

const projectId = '415d5a1c-5f75-432c-8445-b395d0977ce3'
const environmentIds: Record<string, string> = {
  staging: 'f634cff6-aafb-4804-8b69-172fad4e946e',
  production: '19c212a5-85c0-493c-9630-a7a0569e8412',
}

const rootServices = new Set([
  'catalog',
  'payments',
  'api-gateway',
  'arquipelago-api',
  'auth',
  'messaging',
  'community',
  'funnel',
  'members',
  'admin',
  'community-kids',
  'live-recorder',
  'palco-gravacao',
])

const productionDomains: Record<string, Array<{ domain: string; port?: number }>> = {
  admin: [{ domain: 'admin.sistemazero.com.br' }],
  community: [{ domain: 'comunidade.sistemazero.com.br', port: 3007 }],
  'community-kids': [{ domain: 'kids.sistemazero.com.br', port: 3008 }],
  funnel: [{ domain: 'sistemazero.com.br', port: 4321 }],
  'marketing-app': [{ domain: 'marketing.sistemazero.com.br', port: 8080 }],
  'helpdesk-app': [{ domain: 'atendimento.sistemazero.com.br', port: 3014 }],
}

export default defineRailway((ctx) => {
  const environment = ctx.environment ?? ''
  if (ctx.projectId !== projectId || environmentIds[environment] !== ctx.environmentId) {
    throw new Error('Selecione staging ou production do projeto sistema-zero antes de aplicar')
  }
  const production = environment === 'production'
  const platform = production && Boolean(process.env.PRODUCTION_PLATFORM_ID)
  if (platform && process.env.PRODUCTION_PLATFORM_ID !== 'b17a9c56-af5d-47d6-b931-b68270c9fd16')
    throw new Error('Plataforma de produção desconhecida')
  // No staging, preserve a instância anterior durante a atualização das rotas
  // privadas e dê tempo às requisições em andamento antes de encerrar o processo.
  const familyRollout = new Set([
    'api-gateway',
    'auth',
    'members',
    'funnel',
    'community',
    'community-kids',
  ])
  const recorderVolume = volume('live-recorder-volume', {
    region: 'us-west2',
    sizeMB: 50000,
    allowOnlineResize: true,
    alerts: { usage: { '80': {}, '95': {}, '100': {} } },
  })
  // A pasta de ativação contém também o palco, que permanece exclusivo de staging.
  const stagingDirectory = new URL('./staging-services/', import.meta.url)
  const directories = [
    new URL('./services/', import.meta.url),
    ...(production && !platform ? [] : [stagingDirectory]),
  ]
  const apps = directories
    .flatMap((directory) => {
      const names = readdirSync(directory)
        .filter((file) => file.endsWith('.json'))
        .sort()
        .map((file) => file.slice(0, -5))
      // Serviço do staging com portão (o app Escola) só é declarado com o id na variável
      // (`staging-gates.mjs`): antes de o serviço existir no Railway, declarar pediria a criação.
      const declared =
        directory === stagingDirectory
          ? platform
            ? names.filter((name) => ['institutions', 'ai', 'escola', 'multiplayer'].includes(name))
            : declaredStagingServices(names, process.env)
          : names
      return declared.map((name) => ({ name, directory }))
    })
    .map(({ name, directory }) => {
      const config = JSON.parse(readFileSync(new URL(`${name}.json`, directory), 'utf8')) as {
        build: BuildConfig
        deploy: DeployConfig
        /** Réplicas na região (padrão 1). O Multiplayer (6.6) roda duas, com drenagem. */
        replicas?: number
      }
      return service(name, {
        // Native off can remove branch; preserve the qualified literal source.
        source: production
          ? productionSource(name)
          : (qualifiedStagingSource(name) ??
            github('informach/sistema-zero', {
              ...(rootServices.has(name) ? { rootDirectory: '/' } : {}),
              branch: 'staging',
            })),
        build: config.build,
        deploy:
          !production && familyRollout.has(name)
            ? { ...config.deploy, overlapSeconds: 30, drainingSeconds: 60 }
            : config.deploy,
        replicas: { 'us-west2': config.replicas ?? 1 },
        domains: production ? productionDomains[name] : undefined,
        // As variáveis dos portões abertos entram junto (`staging-gates.mjs`): a `ESCOLA_URL` do
        // institutions só existe no painel depois da ativação do `escola`.
        env: preservedVariables(environment, name, process.env, platform),
        ...(name === 'live-recorder'
          ? { volumeMounts: { '/data/live-recorder': recorderVolume } }
          : {}),
      })
    })

  // Recursos já existentes. Não há criação, troca de imagem ou mudança de volume.
  const database = postgres('Postgres', { region: 'us-west2' })
  database.networking = { privateNetworkEndpoint: 'postgres' }
  const volumeConfig = {
    alerts: { usage: { '80': {}, '95': {}, '100': {} } },
    allowOnlineResize: true,
    region: 'us-west2',
    sizeMB: 50000,
  }
  const postgresVolume = volume('postgres-volume', volumeConfig)
  const evolutionVolume = volume('evolution-api-volume', volumeConfig)
  const evolution = service('evolution-api', {
    source: image('evoapicloud/evolution-api:v2.3.7'),
    replicas: { 'us-west2': 1 },
    volumeMounts: { '/evolution/instances': evolutionVolume },
    env: preservedVariables(environment, 'evolution-api'),
  })

  // Etapa 6.6 (MP-24): o Redis da presença dos nós do Multiplayer, só no staging e só com o portão
  // do serviço aberto (criado no painel na ativação, antes da variável de repositório). É auxiliar:
  // perdido, os nós se anunciam de novo; nada de posse, slot ou resultado mora nele.
  const multiplayerRedis =
    platform || (!production && stagingGateState('multiplayer', process.env) === 'ativo')
      ? [redis('redis-multiplayer', { region: 'us-west2' })]
      : []

  return project('sistema-zero', {
    resources: [
      ...apps,
      database,
      evolution,
      postgresVolume,
      evolutionVolume,
      recorderVolume,
      ...multiplayerRedis,
    ],
  })
})
