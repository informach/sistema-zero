import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { conviteDoJogo, modelosDoMural } from '@sistemazero/core/mural/triagem'
import type { ShowcaseAuthorship } from '../lib/showcase-authorship'

/** Exatamente os bytes públicos, depois da validação, sem confiar em sinais do navegador.
 * Só identidade local e instantes não interferem no jogo. Arquivos, blocos, IR, texto,
 * extensões, mídias e até campos desconhecidos entram na comparação.
 */
export function conferirModeloMural(bytes: Buffer): string {
  if (bytes.length > 512 * 1024) return 'custom'
  try {
    const { id, createdAt, updatedAt, ...game } = JSON.parse(bytes.toString('utf8'))
    if (game.assets?.length) return 'media'
    if (
      typeof id !== 'string' ||
      !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id) ||
      !Number.isSafeInteger(createdAt) ||
      !Number.isSafeInteger(updatedAt)
    )
      return 'custom'
    const model = modelosDoMural.find(([name]) => name === game.name)
    if (model && createHash('sha256').update(canonicalJson(game)).digest('hex') === model[1])
      return model[1]
  } catch {
    // Um formato inesperado nunca reduz a revisão.
  }
  return 'custom'
}

export interface EnvioMural {
  bytes: Buffer
  titulo: string
  descricao: string
  autoria?: ShowcaseAuthorship | null
  origem: unknown
  capaPadrao?: string | null
  desafio?: string | null
  livre?: boolean
}

const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex')

export async function analisarEnvio(envio: EnvioMural, form: FormData) {
  const { bytes, titulo, descricao, autoria, origem, capaPadrao, desafio } = envio
  const arquivo = form.get('cover')
  const capa =
    arquivo instanceof File && arquivo.size ? Buffer.from(await arquivo.arrayBuffer()) : null
  const modelo = conferirModeloMural(bytes)
  const kit = modelosDoMural.find(([, fingerprint]) => fingerprint === modelo)
  const texto = [titulo, descricao, autoria?.decision, autoria?.credits, autoria?.nextTest]
    .filter(Boolean)
    .join(' ')
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\uFEFF]/gu, '')
  // Contato externo é vedado nos combinados da plataforma. O responsável não pode sobrepor a recusa.
  if (
    /(?:https?:\/\/|www\.|discord\.gg\/|wa\.me\/|t\.me\/|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?55[ .-]?)?\(?\d{2}\)?[ .-]?9?\d{4}[ .-]?\d{4}\b)/iu.test(
      texto,
    )
  )
    return null
  const versao = hash(
    canonicalJson(
      JSON.parse(
        JSON.stringify({
          jogo: hash(bytes),
          titulo,
          descricao,
          autoria,
          origem,
          desafio,
          capa: capa ? hash(capa) : (capaPadrao ?? null),
          usarPadrao: form.get('useDefaultCover') === '1',
          comoNovo: form.get('asNewPost') === '1',
        }),
      ),
    ),
  )
  const automatico =
    envio.livre &&
    kit &&
    kit[0] === titulo &&
    descricao === conviteDoJogo &&
    !autoria &&
    !capa &&
    !capaPadrao &&
    (!Array.isArray(origem) || !origem.length)
  const detalhes = [
    kit ? 'Modelo oficial conferido.' : 'Confira o jogo com a criança antes de decidir.',
    modelo === 'media' ? 'O jogo contém mídia própria.' : '',
    capa ? 'Há uma capa enviada.' : '',
    autoria ? 'Há créditos ou comentários de autoria.' : '',
    'A autorização vale só para esta versão.',
  ]
    .filter(Boolean)
    .join(' ')
  return {
    revisao: {
      versao,
      texto: descricao,
      detalhes,
      ...(form.get('fromGallery') === '1' ? { galeria: true } : {}),
    },
    modelo: automatico ? modelo : undefined,
  }
}
