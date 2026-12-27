import { isAbsolute } from 'node:path'
import { isValidKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import { z } from 'zod'
import {
  CERTIFIED_CAPACITY,
  resolveActiveCapacity,
} from '../../application/operations/capacity-policy'
import { parseJournalKeys } from '../storage/journal-cipher'

/**
 * Env do serviço Multiplayer. Fail-fast no boot. Em produção (e na staging, que também roda com
 * NODE_ENV=production) o token interno da borda é obrigatório. O banco é só `MP_DATABASE_URL`:
 * não há fallback para o banco de outro serviço.
 */
/**
 * Variável vazia, ou com o valor `pendente`, conta como ausente (a convenção do `ai`): a variável já
 * pode existir no Railway, declarada em `.railway/variables.ts`, antes do valor real (a retomada
 * fica desligada até lá).
 */
const pendingAsAbsent = <T extends z.ZodType<string>>(schema: T) =>
  z.preprocess((value) => {
    const trimmed = typeof value === 'string' ? value.trim() : value
    return trimmed === '' || (typeof trimmed === 'string' && trimmed.toLowerCase() === 'pendente')
      ? undefined
      : trimmed
  }, schema.optional())

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_ENV: z.enum(['staging', 'production']).optional(),
    PORT: z.coerce.number().int().positive().default(3019),
    HOST: z.string().min(1).default('::'),
    MP_DATABASE_URL: z.string().min(1, 'MP_DATABASE_URL é obrigatória'),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().max(50).default(10),
    INTERNAL_API_TOKEN: z.string().trim().min(16).optional(),
    /**
     * MP-59: o anel do bilhete do socket e da prova da borda (`@sistemazero/core/multiplayer/key-ring`):
     * `kid:base64` (32 bytes ou mais) ou `legado` (a chave de antes, derivada do
     * `INTERNAL_API_TOKEN`), separados por vírgula; a primeira assina e todas conferem. O MESMO
     * valor do `MULTIPLAYER_SOCKET_TICKET_KEYS` da borda. Ausente (ou `pendente`): só o `legado`.
     */
    MP_SOCKET_TICKET_KEYS: pendingAsAbsent(z.string().min(1)),
    /**
     * A base dos endereços assinados das cópias seladas dos projetos salvos (o bucket UGC do R2
     * atrás do BFF; a mesma origem do `STUDIO_GALLERY_STORAGE_BASE_URL` do Members). Sem ela, a
     * origem "projeto salvo" fica recusada. https; http só em loopback fora da produção.
     */
    MP_SAVED_PROJECT_STORAGE_BASE_URL: z.string().url().max(2048).optional(),
    /**
     * MP-22: o CPython 3.14.2 do analisador Python (o `analyzer.py` confiável do Estúdio, que só
     * devolve a árvore; nada do projeto executa). Caminho absoluto, posto pela imagem do serviço.
     * Sem ele, a sala de projeto Python é recusada (`ADAPTER_UNSUPPORTED`).
     */
    MP_PYTHON_EXECUTABLE: z
      .string()
      .trim()
      .refine(isAbsolute, 'MP_PYTHON_EXECUTABLE precisa ser um caminho absoluto')
      .optional(),
    /**
     * Mundo 3D (23/12/2026): a base do studio-runtime que monta o mapa do mundo (a foto roda o
     * código da criança, o que nunca acontece aqui) e o segredo PRÓPRIO da foto (o
     * `MULTIPLAYER_WORLD_MAP_SECRET` do Worker; nunca o token do Members). Sem os dois, a sala do
     * Mundo 3D é recusada. `pendente` conta como ausente.
     */
    MP_WORLD_MAP_RUNTIME_URL: pendingAsAbsent(z.string().url().max(2048)),
    MP_WORLD_MAP_SECRET: pendingAsAbsent(z.string().min(32)),
    /**
     * Etapa 5.1: a regra de quem abre sala. `construction` (padrão) = só a equipe, como na
     * construção; `members` = a regra do editor, perguntada ao Members pela rota privada com o
     * token próprio (`MEMBERS_MULTIPLAYER_HOSTING_TOKEN` do Members).
     */
    MP_HOSTING_POLICY: z.enum(['construction', 'members']).default('construction'),
    MP_MEMBERS_URL: z.string().url().max(2048).optional(),
    MP_MEMBERS_HOSTING_TOKEN: z.string().trim().min(32).optional(),
    /**
     * Aviso imediato (5.5c): o token que o Members e o Auth mandam em `PROFILE_REVOCATION_PATH`.
     * Sem ele, a rota do aviso não existe e as salas seguem só com a reconferência periódica.
     */
    MP_REVOCATION_TOKEN: z.string().trim().min(32).optional(),
    /**
     * Multiplayer na escola (23/12/2026): o endereço privado do serviço das escolas (a turma de agora
     * do aluno do crachá) e o token PRÓPRIO do par (o mesmo valor de `MULTIPLAYER_SCHOOL_TOKEN` do
     * `institutions`), usado nos dois sentidos. Sem os dois (ou com `pendente`), o aluno da escola
     * não joga e as rotas da equipe da escola não existem.
     */
    MP_INSTITUTIONS_URL: pendingAsAbsent(z.string().url().max(2048)),
    MP_SCHOOL_TOKEN: pendingAsAbsent(z.string().trim().min(32)),
    /**
     * Retomada (6.5, MP-23): o bucket PRIVADO do R2 dos checkpoints e do diário (separado dos
     * artefatos públicos), com a conta e a credencial do serviço. Os quatro juntos, ou nenhum: sem
     * eles, nada é durável e a sala sem dono fecha. Fora da produção, `MP_CHECKPOINT_DIR` usa um
     * diretório local.
     */
    MP_CHECKPOINT_R2_BUCKET: pendingAsAbsent(z.string().min(3).max(63)),
    R2_ACCOUNT_ID: pendingAsAbsent(z.string().min(1)),
    R2_ACCESS_KEY_ID: pendingAsAbsent(z.string().min(1)),
    R2_SECRET_ACCESS_KEY: pendingAsAbsent(z.string().min(1)),
    MP_CHECKPOINT_DIR: z.string().trim().min(1).optional(),
    /**
     * O anel de chaves do diário e dos checkpoints: `id:base64` (32 bytes) separados por vírgula;
     * a primeira cifra e as outras ainda decifram. Só do diário: nada derivado de outro segredo.
     */
    MP_JOURNAL_KEYS: pendingAsAbsent(
      z.string().refine(
        (value) => {
          try {
            parseJournalKeys(value)
            return true
          } catch {
            return false
          }
        },
        { message: 'use id:base64 de 32 bytes, separados por vírgula, sem id repetido' },
      ),
    ),
    /**
     * Várias réplicas (6.6, MP-24): o Redis da presença dos nós (o do Railway, por referência) e o
     * prefixo das chaves. Sem ele, o serviço roda como réplica única (nenhum outro nó é rota).
     */
    MP_REDIS_URL: pendingAsAbsent(z.string().regex(/^rediss?:\/\/\S+$/, 'use redis://…')),
    MP_REDIS_NAMESPACE: z
      .string()
      .regex(/^[a-z0-9_-]{1,64}$/)
      .default('mp'),
    /** O segredo da assinatura dos anúncios dos nós (32+ caracteres, só deste uso). */
    MP_NODE_REGISTRY_KEY: pendingAsAbsent(z.string().min(32)),
    /**
     * MP-59: o anel dos anúncios dos nós, no formato do `MP_SOCKET_TICKET_KEYS` (`legado` é o
     * `MP_NODE_REGISTRY_KEY`). Ausente (ou `pendente`): só o `MP_NODE_REGISTRY_KEY`.
     */
    MP_NODE_REGISTRY_KEYS: pendingAsAbsent(z.string().min(1)),
    /**
     * O endereço interno que este nó anuncia: `auto` (o único IP privado do contêiner, o da rede
     * privada do Railway) ou `http://<IP privado>:<porta>`.
     */
    MP_NODE_ADDRESS: pendingAsAbsent(z.string().min(1).max(128)),
    /** A release que este nó roda (padrão: o deploy do Railway). */
    MP_RELEASE: pendingAsAbsent(z.string().min(1).max(128)),
    RAILWAY_DEPLOYMENT_ID: z.string().trim().min(1).max(128).optional(),
    /**
     * MP-59: o commit que este contêiner roda (o Railway injeta no deploy de origem GitHub). Só o
     * SHA completo: com ele, a verificação do deploy confere o código DENTRO do contêiner
     * (`/internal/v1/node` e o `app.started`), não só o pedido de deploy. Ausente, o nó diz `null`
     * e a verificação reprova.
     */
    RAILWAY_GIT_COMMIT_SHA: z
      .string()
      .regex(/^[a-f0-9]{40}$/, 'RAILWAY_GIT_COMMIT_SHA precisa ser o SHA completo do commit')
      .optional(),
    /** Quanto as salas sem durabilidade seguem na drenagem antes de fechar (ms). */
    MP_DRAIN_GRACE_MS: z.coerce.number().int().min(0).max(600_000).default(20_000),
    /**
     * MP-54: a capacidade ativa global (salas abertas ao mesmo tempo, somando os nós). Só BAIXA o
     * teto da versão: 70% da carga certificada na MP-58, ou o provisório sem certificado (21).
     * Ausente (ou `pendente`), vale o teto.
     */
    MP_MAX_ACTIVE_ROOMS: pendingAsAbsent(z.string().regex(/^\d{1,6}$/, 'use um inteiro'))
      .transform((value) => (value === undefined ? undefined : Number(value)))
      .refine((value) => value === undefined || value >= 1, 'a capacidade precisa ser ao menos 1')
      .optional(),
    /**
     * MP-54: o orçamento mensal do Multiplayer em reais, para os alertas de 70/85/95% no painel.
     * Ausente (ou `pendente`), o painel mostra o custo sem orçamento.
     */
    MP_MONTHLY_BUDGET_BRL: pendingAsAbsent(
      z.string().regex(/^\d{1,7}(?:[.,]\d{1,2})?$/, 'use reais, como 100 ou 99,90'),
    )
      .transform((value) => (value === undefined ? undefined : Number(value.replace(',', '.'))))
      .refine((value) => value === undefined || value > 0, 'o orçamento precisa ser maior que zero')
      .optional(),
  })
  .refine(
    (env) =>
      !env.MP_REDIS_URL ||
      Boolean((env.MP_NODE_REGISTRY_KEY || env.MP_NODE_REGISTRY_KEYS) && env.MP_NODE_ADDRESS),
    {
      message:
        'O Redis dos nós exige MP_NODE_REGISTRY_KEY (ou MP_NODE_REGISTRY_KEYS) e MP_NODE_ADDRESS',
      path: ['MP_REDIS_URL'],
    },
  )
  .refine(
    (env) =>
      !env.MP_SOCKET_TICKET_KEYS ||
      isValidKeyRing(env.MP_SOCKET_TICKET_KEYS, env.INTERNAL_API_TOKEN),
    {
      message:
        'MP_SOCKET_TICKET_KEYS: kid:base64 (32 bytes ou mais) ou legado (exige INTERNAL_API_TOKEN), separados por vírgula, sem kid repetido',
      path: ['MP_SOCKET_TICKET_KEYS'],
    },
  )
  .refine(
    (env) =>
      !env.MP_NODE_REGISTRY_KEYS ||
      isValidKeyRing(env.MP_NODE_REGISTRY_KEYS, env.MP_NODE_REGISTRY_KEY),
    {
      message:
        'MP_NODE_REGISTRY_KEYS: kid:base64 (32 bytes ou mais) ou legado (exige MP_NODE_REGISTRY_KEY), separados por vírgula, sem kid repetido',
      path: ['MP_NODE_REGISTRY_KEYS'],
    },
  )
  .refine((env) => !env.MP_CHECKPOINT_R2_BUCKET || Boolean(env.MP_JOURNAL_KEYS), {
    message: 'O bucket dos checkpoints exige MP_JOURNAL_KEYS',
    path: ['MP_JOURNAL_KEYS'],
  })
  .refine(
    (env) =>
      !env.MP_CHECKPOINT_R2_BUCKET ||
      Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY),
    {
      message:
        'O bucket dos checkpoints exige R2_ACCOUNT_ID, R2_ACCESS_KEY_ID e R2_SECRET_ACCESS_KEY',
      path: ['MP_CHECKPOINT_R2_BUCKET'],
    },
  )
  .refine(
    (env) =>
      !env.MP_WORLD_MAP_RUNTIME_URL ||
      env.NODE_ENV !== 'production' ||
      env.MP_WORLD_MAP_RUNTIME_URL.startsWith('https://'),
    {
      message: 'Em produção, o studio-runtime da foto do mundo precisa ser https',
      path: ['MP_WORLD_MAP_RUNTIME_URL'],
    },
  )
  .refine((env) => env.NODE_ENV !== 'production' || !env.MP_CHECKPOINT_DIR, {
    message: 'Em produção os checkpoints ficam no R2, nunca em diretório local',
    path: ['MP_CHECKPOINT_DIR'],
  })
  .refine(
    (env) =>
      env.MP_HOSTING_POLICY !== 'members' ||
      Boolean(env.MP_MEMBERS_URL && env.MP_MEMBERS_HOSTING_TOKEN),
    {
      message: 'A regra do editor exige MP_MEMBERS_URL e MP_MEMBERS_HOSTING_TOKEN',
      path: ['MP_HOSTING_POLICY'],
    },
  )
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.INTERNAL_API_TOKEN), {
    message: 'Em produção é obrigatório: INTERNAL_API_TOKEN',
    path: ['INTERNAL_API_TOKEN'],
  })
  .superRefine((env, context) => {
    try {
      resolveActiveCapacity({
        configured: env.MP_MAX_ACTIVE_ROOMS,
        certificate: CERTIFIED_CAPACITY,
      })
    } catch (error) {
      context.addIssue({
        code: 'custom',
        path: ['MP_MAX_ACTIVE_ROOMS'],
        message: error instanceof Error ? error.message : 'capacidade inválida',
      })
    }
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.APP_ENV), {
    message: 'Em produção é obrigatório: APP_ENV',
    path: ['APP_ENV'],
  })
  /*
   * MP-59: num ambiente implantado (staging ou produção, sempre com duas réplicas ou mais), o nó só
   * sobe com o Redis dos nós e o bucket dos checkpoints. Sem o Redis, cada réplica é a única rota e
   * a sala aberta numa não é achada pela outra; sem o bucket, a drenagem de um deploy fecha a sala
   * em vez de retomá-la. As duas configurações aceitariam clientes que perdem a sala. As chaves que
   * cada um exige (registro, endereço, R2 e diário) já são conferidas acima.
   */
  .refine((env) => !env.APP_ENV || Boolean(env.MP_REDIS_URL), {
    message: 'Em staging e produção é obrigatório: MP_REDIS_URL (o registro dos nós das réplicas)',
    path: ['MP_REDIS_URL'],
  })
  .refine((env) => !env.APP_ENV || Boolean(env.MP_CHECKPOINT_R2_BUCKET), {
    message:
      'Em staging e produção é obrigatório: MP_CHECKPOINT_R2_BUCKET (a retomada das salas na drenagem)',
    path: ['MP_CHECKPOINT_R2_BUCKET'],
  })

export type Env = z.infer<typeof EnvSchema>

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = EnvSchema.safeParse(source)
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`Configuração inválida do Multiplayer: ${fields.join('; ')}`)
  }
  return parsed.data
}
