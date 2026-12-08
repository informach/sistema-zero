/**
 * Virada, lote V7a: o trabalhador dos bytes da importação das criações, uma passada por vez, a
 * partir do computador do operador. Roda pelo `railway ssh` (scripts/cursos/lib/railway.ts) dentro
 * do contêiner do app que já tem o R2 das criações (community-kids, ou community), que fala com o
 * Members só pela rede privada (a rota privada dos bytes, fora do gateway público).
 *
 *   bun scripts/criacoes/copiar-bytes.ts --ambiente staging --confirmar COPIAR-BYTES
 *     [--servico community-kids|community] [--lote 50] [--paginas 200]
 *
 * O endereço privado e o token interno do Members saem da CLI do Railway (as variáveis do serviço
 * members) e vão só na entrada do ssh, nunca impressos. A saída são contagens.
 */
import { join } from 'node:path'
import { AMBIENTES, type Ambiente, noServico, variaveis } from '../cursos/lib/railway'

export const COPIAR_BYTES_CONFIRMATION = 'COPIAR-BYTES'
const SERVICES = ['community-kids', 'community'] as const
type Service = (typeof SERVICES)[number]

export interface CopiaBytesArgs {
  ambiente: Ambiente
  servico: Service
  limit: number
  maxPages: number
}

export function parseCopiaBytesArgs(argv: readonly string[]): CopiaBytesArgs {
  const value = (flag: string) => {
    const index = argv.indexOf(flag)
    return index >= 0 ? argv[index + 1] : undefined
  }
  const ambiente = value('--ambiente')
  if (ambiente !== 'staging' && ambiente !== 'production')
    throw new Error('Use --ambiente staging ou --ambiente production. Nada foi feito.')
  if (value('--confirmar') !== COPIAR_BYTES_CONFIRMATION)
    throw new Error(`Confirme com --confirmar ${COPIAR_BYTES_CONFIRMATION}. Nada foi feito.`)
  const servico = value('--servico') ?? 'community-kids'
  if (!SERVICES.includes(servico as Service))
    throw new Error('Use --servico community-kids ou --servico community. Nada foi feito.')
  const count = (flag: string, fallback: number, max: number) => {
    const raw = value(flag)
    if (raw === undefined) return fallback
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 1 || n > max)
      throw new Error(`${flag} vai de 1 a ${max}. Nada foi feito.`)
    return n
  }
  return {
    ambiente,
    servico: servico as Service,
    limit: count('--lote', 50, 200),
    maxPages: count('--paginas', 200, 1000),
  }
}

/** O pedido do trabalhador, com o endereço privado e o token do Members (só na memória). */
export function pedidoDaCopia(args: CopiaBytesArgs, members: Record<string, string>) {
  const domain = members.RAILWAY_PRIVATE_DOMAIN ?? '',
    port = members.PORT ?? '3004',
    token = members.INTERNAL_API_TOKEN ?? ''
  if (!/^[a-z0-9-]+\.railway\.internal$/.test(domain))
    throw new Error('O Members não tem endereço privado (RAILWAY_PRIVATE_DOMAIN). Nada foi feito.')
  if (!/^\d{2,5}$/.test(port)) throw new Error('A porta do Members é inválida. Nada foi feito.')
  if (token.length < 16) throw new Error('O token interno do Members faltou. Nada foi feito.')
  return {
    environmentId: AMBIENTES[args.ambiente],
    service: args.servico,
    membersUrl: `http://${domain}:${port}`,
    token,
    limit: args.limit,
    maxPages: args.maxPages,
  }
}

async function empacotar() {
  const built = await Bun.build({
    entrypoints: [
      join(import.meta.dir, '../../packages/member-shell/scripts/remote/criacoes-copia-bytes.ts'),
    ],
    target: 'node',
    format: 'esm',
    conditions: ['react-server'],
  })
  const [output] = built.outputs
  if (!built.success || !output)
    throw new Error(`O pacote do trabalhador não montou: ${built.logs.map(String).join('\n')}`)
  return output.text()
}

if (import.meta.main) {
  const args = parseCopiaBytesArgs(process.argv.slice(2))
  const pedido = pedidoDaCopia(args, variaveis(args.ambiente, 'members'))
  const resultado = await noServico<Record<string, number | boolean>>(
    args.ambiente,
    args.servico,
    await empacotar(),
    pedido,
  )
  console.log(JSON.stringify(resultado, null, 2))
}
