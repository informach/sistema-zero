import 'server-only'
import { createHash } from 'node:crypto'
import {
  assinaturaDoCacheDaVozDoZappy,
  isZappySpeechText,
  keyDaVozDoZappyPeloHash,
  normalizarRoteiroDoZappy,
  payloadDaSinteseDoZappy,
  roteiroDoZappy,
  ZAPPY_VOZ_FORMATO,
  ZAPPY_VOZ_MODELO,
  ZAPPY_VOZ_PADRAO,
} from '@sistemazero/core/learning/scene'
import { InMemoryRateLimiter } from '@sistemazero/core/security'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import { getEnv } from '../lib/env'
import { isPrivilegedRole } from '../lib/studio-tier'
import type { SessionUser } from '../lib/types'
import {
  semNomeDaCrianca,
  VOZ_PLATAFORMA_MAX_CARACTERES,
  VOZ_PLATAFORMA_MAX_TEXTOS,
} from '../lib/voz-zappy-plataforma'
import { textoDaSaudacao, ZappyGreetingSchema } from '../lib/zappy-greeting'
import { r2CreateObject, r2PublicObjectExists, r2PublicUrl } from '../server/r2'
import { redactZappySensitiveText } from '../server/zappy-safety'

/** A plataforma compartilha os MP3 da autoria. A resposta só contém a voz oficial do Zappy.
 * Sem um trecho, o cliente mantém a legenda e permite tentar de novo.
 *
 * ⭐⭐ CUSTO: o MP3 vai para o bucket PÚBLICO com a MESMA key da autoria (`aulas/voz/<hash>.mp3`, o
 * hash de voz + modelo + versão do perfil de pronúncia + roteiro, pelas funções do core
 * `voz-sintese.ts`). Antes de gerar, um HEAD: a frase que o admin (ou outra criança) já gerou não
 * volta ao ElevenLabs. Só a fala NOVA conta na cota (ver `limites`).
 *
 * ⚠️⚠️ PRIVACIDADE (proteção do menor): o texto vem do navegador, então nada aqui confia nele.
 * 1. O nome da criança sai ANTES de tudo (`semNomeDaCrianca`, com o nome do perfil, o primeiro nome e
 *    o nome completo da sessão): "Oi, Lia!" é gerado como "Oi!". O nome nunca vai ao ElevenLabs e o
 *    MP3 público só inclui nomes nas saudações do catálogo editorial fechado.
 * 2. Depois, a régua do tutor (`redactZappySensitiveText`: e-mail, telefone, documento, "meu nome é").
 *    Se ela mudou o texto, é o texto LIMPO que é gerado (e devolvido): o original não sai daqui.
 * 3. Nenhum log leva o texto, só a contagem e o nome do erro.
 * O botão que lê texto pessoal usa a voz do aparelho ou uma referência de narração privada.
 *
 * A sessão adulta deve ser própria. Suporte e crachá escolar recebem 403. Sem chave, 503.
 */

/** Por perfil, por dia: falas NOVAS (geradas agora). O que já existe no R2 não conta. */
const POR_PERFIL_POR_DIA = 40
/**
 * O processo inteiro (réplica única do Kids), por dia: disjuntor de custo. ~400 falas novas de até
 * 300 caracteres é o pior caso de ~120 mil caracteres num dia; na prática as falas da plataforma
 * se repetem entre as crianças e o número de gerações cai a quase zero depois dos primeiros dias.
 */
const GLOBAL_POR_DIA = 400
const DIA = 24 * 60 * 60 * 1000
/** Quantas sínteses ao mesmo tempo num pedido (o plano do ElevenLabs aceita 5; o admin usa 4). */
const CONCORRENCIA = 3
/** Teto de cada síntese, como no admin. */
const PRAZO_DA_SINTESE_MS = 20_000

export type VozPlataformaLimites = {
  pausaSinteseAte?: number
  perfil: InMemoryRateLimiter
  global: InMemoryRateLimiter
  /** A mesma key sendo gerada em outro pedido: espera aquela em vez de pagar de novo. */
  emVoo: Map<string, Promise<string | null>>
}

const LIMITES_SLOT = Symbol.for('sz.voz-zappy-plataforma.limites')

/**
 * Em `globalThis` (o Turbopack dá a cada bundle uma cópia do módulo), em memória, como a fala da
 * criança (`routes/voice.ts`). ⚠️ Zera quando o serviço reinicia: é um teto de gasto, não um
 * extrato. A narração privada guarda a cota dela no members, mas lá a reserva é de um áudio
 * PRIVADO por perfil e projeto; aqui o áudio é público e compartilhado, e uma tabela nova não se
 * paga para frases que quase sempre já existem.
 */
function limitesCompartilhados(): VozPlataformaLimites {
  const g = globalThis as unknown as Record<symbol, VozPlataformaLimites | undefined>
  g[LIMITES_SLOT] ??= {
    perfil: new InMemoryRateLimiter(POR_PERFIL_POR_DIA, DIA),
    global: new InMemoryRateLimiter(GLOBAL_POR_DIA, DIA),
    emVoo: new Map(),
  }
  return g[LIMITES_SLOT]
}

export interface VozPlataformaArmazenamento {
  existe: (key: string) => Promise<boolean>
  /** Cria o MP3 (sem sobrescrever) e devolve a URL pública. */
  criar: (key: string, mp3: Uint8Array) => Promise<string>
  url: (key: string) => string
}

const armazenamentoR2: VozPlataformaArmazenamento = {
  existe: r2PublicObjectExists,
  async criar(key, mp3) {
    // Criação atômica: se outro pedido (ou o admin) gravou no meio, vale o que já está lá.
    const criado = await r2CreateObject({ key, body: mp3, contentType: 'audio/mpeg' })
    return criado?.url ?? r2PublicUrl(key)
  },
  url: r2PublicUrl,
}

async function sintetizarNoElevenLabs(
  roteiro: string,
  cfg: { apiKey: string; voiceId: string },
): Promise<Uint8Array> {
  const resposta = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(cfg.voiceId)}?output_format=${ZAPPY_VOZ_FORMATO}`,
    {
      method: 'POST',
      headers: { 'xi-api-key': cfg.apiKey, 'content-type': 'application/json' },
      body: JSON.stringify(payloadDaSinteseDoZappy(roteiro, ZAPPY_VOZ_MODELO)),
      signal: AbortSignal.timeout(PRAZO_DA_SINTESE_MS),
    },
  )
  // Só o status: o corpo do provedor pode repetir o texto.
  if (!resposta.ok) throw new Error(`VOICE_PROVIDER_${resposta.status}`)
  const bytes = new Uint8Array(await resposta.arrayBuffer())
  if (bytes.length < 100 || bytes.length > 4 * 1024 * 1024) throw new Error('VOICE_SIZE')
  return bytes
}

const Corpo = z.strictObject({
  // O teto do schema só limita o corpo; o teto do que vale gerar é `VOZ_PLATAFORMA_MAX_CARACTERES`.
  textos: z
    .array(z.union([z.string().max(4000), ZappyGreetingSchema]))
    .min(1)
    .max(VOZ_PLATAFORMA_MAX_TEXTOS),
})

const responder = (status: number, body: unknown) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const falhar = (status: number, message: string) =>
  responder(status, { error: { code: 'VOICE_UNAVAILABLE', message } })

/** No Família, a própria conta. No Kids, criança no perfil dela ou equipe. Nunca o suporte nem o crachá. */
function podeOuvir(user: SessionUser, audience: 'adult' | 'kids'): boolean {
  if (user.status !== 'active') return false
  if (user.act || isReadonlyImpersonation(user)) return false
  if (audience === 'adult') return !user.kids && !user.activeProfile
  if (user.kids) return user.kids.kind === 'student' && Boolean(user.activeProfile)
  return isPrivilegedRole(user.role)
}

/** Os nomes que nunca vão ao ElevenLabs: o do perfil, o primeiro nome e o nome completo. */
function nomesDaSessao(user: SessionUser): string[] {
  const perfil = user.activeProfile?.name ?? ''
  return [
    perfil,
    perfil.split(/\s+/)[0] ?? '',
    `${user.firstName} ${user.lastName}`,
    user.firstName,
  ]
}

/** O roteiro que pode ir ao ElevenLabs, ou `null` quando o texto não deve ganhar voz. */
function roteiroLimpo(texto: string, nomes: readonly string[]): string | null {
  const semNome = semNomeDaCrianca(texto, nomes)
  const { text } = redactZappySensitiveText(semNome)
  // `roteiroDoZappy` aplica o perfil de pronúncia (X → "xis"), como o player faz para procurar o
  // MP3 no dicionário; reaplicar num roteiro já pronto não muda nada.
  const roteiro = normalizarRoteiroDoZappy(roteiroDoZappy(text))
  if (!roteiro || !isZappySpeechText(roteiro)) return null
  if (roteiro.length > VOZ_PLATAFORMA_MAX_CARACTERES) return null
  return roteiro
}

async function emPool<T>(itens: readonly T[], limite: number, fazer: (item: T) => Promise<void>) {
  let proximo = 0
  const trabalhar = async () => {
    while (proximo < itens.length) {
      const item = itens[proximo++] as T
      await fazer(item)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, trabalhar))
}

export function createVozZappyPlataformaRoutes({
  session,
  audience = 'kids',
  armazenamento = armazenamentoR2,
  sintetizar = sintetizarNoElevenLabs,
  limites = limitesCompartilhados,
}: {
  session: { getSession: () => Promise<SessionUser | null> }
  audience?: 'kids' | 'adult'
  armazenamento?: VozPlataformaArmazenamento
  sintetizar?: (roteiro: string, cfg: { apiKey: string; voiceId: string }) => Promise<Uint8Array>
  limites?: () => VozPlataformaLimites
}) {
  return {
    vozZappyFalas: {
      async POST(req: Request) {
        const user = await session.getSession()
        if (!user) return falhar(401, 'Sessão expirada.')
        if (!podeOuvir(user, audience))
          return falhar(403, 'A voz do Zappy não está disponível nesta sessão.')
        const env = getEnv()
        if (!env.ELEVENLABS_API_KEY)
          return falhar(503, 'A voz do Zappy está descansando. Tente ouvir de novo em instantes.')
        const parsed = Corpo.safeParse(await req.json().catch(() => null))
        if (!parsed.success) return falhar(400, 'Escolha o que o Zappy vai falar.')

        const cfg = {
          apiKey: env.ELEVENLABS_API_KEY,
          voiceId: ZAPPY_VOZ_PADRAO,
        }
        const nomes = nomesDaSessao(user)
        const roteiros = parsed.data.textos.map((texto) =>
          typeof texto === 'string'
            ? roteiroLimpo(texto, nomes)
            : normalizarRoteiroDoZappy(roteiroDoZappy(textoDaSaudacao(texto))),
        )
        // A mesma fala repetida no pedido é resolvida uma vez só.
        const porKey = new Map<string, string>()
        const keys = roteiros.map((roteiro) => {
          if (!roteiro) return null
          const hash = createHash('sha256')
            .update(
              assinaturaDoCacheDaVozDoZappy({
                voiceId: cfg.voiceId,
                model: ZAPPY_VOZ_MODELO,
                roteiro,
              }),
            )
            .digest('hex')
          const key = keyDaVozDoZappyPeloHash(hash)
          porKey.set(key, roteiro)
          return key
        })

        const box = limites()
        const urls = new Map<string, string | null>()
        let geradas = 0
        let reaproveitadas = 0
        let recusadas = 0
        let falhas = 0
        try {
          await emPool([...porKey], CONCORRENCIA, async ([key, roteiro]) => {
            if (await armazenamento.existe(key)) {
              urls.set(key, armazenamento.url(key))
              reaproveitadas += 1
              return
            }
            const emAndamento = box.emVoo.get(key)
            if (emAndamento) {
              urls.set(key, await emAndamento)
              return
            }
            // Uma recusa do provedor não deve consumir a cota de cada criança da réplica.
            // Os arquivos prontos e os pedidos em andamento continuam acessíveis acima.
            if ((box.pausaSinteseAte ?? 0) > Date.now()) {
              urls.set(key, null)
              return
            }
            // ⚠️ `check` CONSOME: do mais estreito para o mais largo, e só para a fala NOVA. A
            // recusa do perfil não gasta a cota global de todas as crianças.
            if (!box.perfil.check(user.id).allowed || !box.global.check('all').allowed) {
              urls.set(key, null)
              recusadas += 1
              return
            }
            const tarefa = (async () => {
              try {
                const mp3 = await sintetizar(roteiro, cfg)
                const url = await armazenamento.criar(key, mp3)
                geradas += 1
                return url
              } catch (erro) {
                falhas += 1
                if (
                  process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' &&
                  erro instanceof Error &&
                  erro.message === 'VOICE_PROVIDER_401'
                ) {
                  box.pausaSinteseAte = Date.now() + 60_000
                }
                // O nome do erro e o motivo nosso; nunca o texto, a chave nem o corpo do provedor.
                console.error('[voz-zappy-plataforma] fala não gerada', {
                  name: erro instanceof Error ? erro.name : typeof erro,
                  reason:
                    erro instanceof Error && erro.message.startsWith('VOICE_')
                      ? erro.message
                      : null,
                })
                return null
              } finally {
                box.emVoo.delete(key)
              }
            })()
            box.emVoo.set(key, tarefa)
            urls.set(key, await tarefa)
          })
        } catch (erro) {
          // O R2 fora do ar (o HEAD lançou): sem saber se a fala existe, nada é gerado.
          console.error('[voz-zappy-plataforma] armazenamento indisponível', {
            name: erro instanceof Error ? erro.name : typeof erro,
          })
          return falhar(503, 'A voz do Zappy está descansando. Tente ouvir de novo em instantes.')
        }
        if (geradas || recusadas || falhas)
          console.info('[voz-zappy-plataforma] pedido', {
            textos: keys.length,
            geradas,
            reaproveitadas,
            recusadas,
            falhas,
          })
        return responder(200, { audios: keys.map((key) => (key ? (urls.get(key) ?? null) : null)) })
      },
    },
  }
}
