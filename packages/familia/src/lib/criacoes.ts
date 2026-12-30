import {
  GUARDIAN_CREATION_DROP_EXTENSIONS,
  GUARDIAN_CREATION_DROP_MAX_BYTES,
  GuardianCreationDownloadSchema,
  type GuardianCreationTool,
} from '@sistemazero/core/parent-controls/guardian-creations'
import {
  type GuardianGameTool,
  GuardianPensaIdeaDownloadSchema,
  GuardianStudioGameActionSchema,
  GuardianStudioGamesSchema,
  type GuardianStudioRemovedGame,
} from '@sistemazero/core/parent-controls/guardian-studio-games'

/**
 * A aba Criações da página da criança (16/12/2026): regras puras e as idas ao BFF que o navegador
 * faz (baixar, trazer arquivo). As leituras da lista e dos envios vêm prontas do servidor
 * (`server/crianca.ts`).
 */

export const CRIACOES_FERRAMENTAS: Readonly<
  Record<GuardianCreationTool, { titulo: string; apoio: string; vazio: string }>
> = Object.freeze({
  pinta: {
    titulo: 'Desenhos do Pinta',
    apoio: 'Os desenhos que estão na conta da criança, publicados ou não.',
    vazio: 'Ainda não há desenhos do Pinta na conta.',
  },
  molda: {
    titulo: 'Criações do Molda',
    apoio: 'Os modelos 3D que estão na conta da criança, publicados ou não.',
    vazio: 'Ainda não há criações do Molda na conta.',
  },
})

/** O `accept` do campo de arquivo de cada ferramenta. */
export function aceiteDaFerramenta(tool: GuardianCreationTool): string {
  return [
    ...GUARDIAN_CREATION_DROP_EXTENSIONS[tool],
    'application/json',
    'application/zip',
    'application/x-zip-compressed',
  ].join(',')
}

/** O teto do arquivo enviado, em MB, para a frase da tela. */
export function tetoEmMb(tool: GuardianCreationTool): number {
  return Math.round(GUARDIAN_CREATION_DROP_MAX_BYTES[tool] / (1024 * 1024))
}

/** "1,2 MB", "820 KB". */
export function tamanhoDoArquivo(bytes: number): string {
  if (bytes >= 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** "Mudou em 15 de dez." (dia de São Paulo). */
export function mudouEm(iso: string, agora = new Date()): string {
  const data = new Date(iso)
  const mesmoAno =
    data.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' }) ===
    agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' })
  return `Mudou em ${data.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: 'numeric',
    month: 'short',
    ...(mesmoAno ? {} : { year: 'numeric' }),
  })}`
}

/** O nome do arquivo baixado: o nome da criação sem caracteres que o sistema recusa. */
export function nomeDoArquivo(nome: string, extensao: string): string {
  const base =
    nome
      .normalize('NFC')
      // biome-ignore lint/suspicious/noControlCharactersInRegex: tira os caracteres de controle.
      .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
      .trim()
      .slice(0, 80) || 'criacao'
  return `${base}${extensao}`
}

/** A extensão do arquivo cru de cada ferramenta. */
export const EXTENSAO_DO_ARQUIVO: Readonly<Record<GuardianCreationTool, string>> = Object.freeze({
  pinta: '.pinta.json',
  molda: '.molda.json',
})

async function gunzip(bytes: ArrayBuffer): Promise<string> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

export class CriacaoIndisponivelError extends Error {}

/**
 * Baixa o documento da criação: pede o link curto ao BFF, lê o arquivo do bucket e descomprime.
 * Devolve o texto do documento (o `.pinta.json` do Pinta, o JSON do Molda).
 */
export async function baixarDocumento(
  fetcher: (input: string, init?: RequestInit) => Promise<Response>,
  profileId: string,
  tool: GuardianCreationTool,
  creationId: string,
  download: (input: string, init?: RequestInit) => Promise<Response> = (input, init) =>
    fetch(input, init),
): Promise<{ nome: string; texto: string; revisao: number }> {
  const response = await fetcher(
    `/api/familia/children/${encodeURIComponent(profileId)}/creations/${tool}/${encodeURIComponent(creationId)}/download`,
    { cache: 'no-store' },
  )
  if (!response.ok) {
    const code = ((await response.json().catch(() => null)) as { error?: { code?: string } } | null)
      ?.error?.code
    throw new CriacaoIndisponivelError(
      code === 'GUARDIAN_CREATION_UNSUPPORTED'
        ? 'Esta criação ainda não pode ser baixada por aqui.'
        : response.status === 404
          ? 'Esta criação não está mais na conta da criança.'
          : 'Não deu para baixar agora. Tente de novo.',
    )
  }
  const parsed = GuardianCreationDownloadSchema.safeParse(await response.json().catch(() => null))
  if (!parsed.success)
    throw new CriacaoIndisponivelError('Não deu para baixar agora. Tente de novo.')
  const file = await download(parsed.data.url, { cache: 'no-store', credentials: 'omit' })
  if (!file.ok) throw new CriacaoIndisponivelError('Não deu para baixar agora. Tente de novo.')
  return {
    nome: parsed.data.name,
    texto: await gunzip(await file.arrayBuffer()),
    revisao: parsed.data.formatVersion,
  }
}

/** Entrega um arquivo ao navegador (o "salvar como" de sempre). */
export function salvarNoAparelho(conteudo: Blob | string, nome: string) {
  const url = typeof conteudo === 'string' ? conteudo : URL.createObjectURL(conteudo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  if (typeof conteudo !== 'string') setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

/** A frase da recusa do envio, pelo código que o BFF devolveu. */
export function fraseDoEnvio(status: number, body: unknown): string {
  const erro = (body as { error?: { code?: string; message?: string } } | null)?.error
  if (erro?.code === 'PARENT_REAUTH_REQUIRED')
    return 'Por segurança, confirme que é você e mande de novo.'
  if (
    erro?.message &&
    [
      'GUARDIAN_CREATION_FILE_TYPE',
      'PAYLOAD_TOO_LARGE',
      'GUARDIAN_CREATION_DROPS_FULL',
      'FORBIDDEN',
    ].includes(erro.code ?? '')
  )
    return erro.message
  if (status === 401) return 'Entre de novo na área dos responsáveis.'
  return 'Não deu para mandar o arquivo agora. Tente de novo.'
}

/** "17 de janeiro" (dia de São Paulo; o ano só quando não é o de agora). */
function diaCurto(iso: string, agora = new Date()): string {
  const data = new Date(iso)
  const mesmoAno =
    data.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' }) ===
    agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' })
  return data.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: 'numeric',
    month: 'long',
    ...(mesmoAno ? {} : { year: 'numeric' }),
  })
}

/** "Tirado em 18 de dezembro. Pode voltar até 17 de janeiro de 2027." */
export function prazoDoJogoTirado(removedAt: string, expiresAt: string, agora = new Date()) {
  return `Tirado em ${diaCurto(removedAt, agora)}. Pode voltar até ${diaCurto(expiresAt, agora)}.`
}

function pastaDaGaleria(profileId: string, ferramenta: GuardianGameTool) {
  const pasta = {
    studio: 'studio-games',
    pinta: 'pinta-drawings',
    molda: 'molda-models',
    pensa: 'pensa-ideas',
    sonora: 'sonora-songs',
  }[ferramenta]
  return `/api/familia/children/${encodeURIComponent(profileId)}/${pasta}`
}

export async function relerGaleria(
  fetcher: (input: string, init?: RequestInit) => Promise<Response>,
  profileId: string,
  ferramenta: GuardianGameTool,
  signal: AbortSignal,
) {
  const r = await fetcher(pastaDaGaleria(profileId, ferramenta), { cache: 'no-store', signal })
  if (!r.ok) return null
  const parsed = GuardianStudioGamesSchema.safeParse(await r.json())
  return parsed.success && parsed.data.profileId === profileId ? parsed.data : null
}

export async function acaoDoJogo(
  fetcher: (input: string, init?: RequestInit) => Promise<Response>,
  profileId: string,
  gameId: string,
  acao:
    | { tipo: 'tirar' }
    | { tipo: 'trazer' }
    | { tipo: 'nome'; nome: string }
    | { tipo: 'desistir' },
  /** O Pinta, o Molda e o Pensa (19/12/2026) usam as mesmas ações, no endereço deles. */
  ferramenta: 'studio' | 'pinta' | 'molda' | 'pensa' | 'sonora' = 'studio',
): Promise<{ ok: true; removed?: GuardianStudioRemovedGame } | { ok: false; frase: string }> {
  const base = `${pastaDaGaleria(profileId, ferramenta)}/${encodeURIComponent(gameId)}`
  const rota = acao.tipo === 'tirar' ? 'remove' : acao.tipo === 'trazer' ? 'restore' : 'name'
  const response = await fetcher(`${base}/${rota}`, {
    method: rota !== 'name' ? 'POST' : acao.tipo === 'nome' ? 'PUT' : 'DELETE',
    cache: 'no-store',
    ...(acao.tipo === 'nome'
      ? {
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: acao.nome }),
        }
      : {}),
  }).catch(() => null)
  if (response?.ok && acao.tipo === 'tirar') {
    const parsed = GuardianStudioGameActionSchema.safeParse(await response.json().catch(() => null))
    if (parsed.success && parsed.data.id === gameId && parsed.data.removed?.id === gameId)
      return { ok: true, removed: parsed.data.removed }
    return {
      ok: false,
      frase: 'Não foi possível confirmar a retirada. Atualize a página para conferir.',
    }
  }
  if (response?.ok) return { ok: true }
  const erro = (
    (await response?.json().catch(() => null)) as {
      error?: { code?: string; message?: string }
    } | null
  )?.error
  if (
    erro?.message &&
    [
      'STUDIO_GAME_NAME_INVALID',
      'STUDIO_GAME_MARK_NOT_FOUND',
      'GUARDIAN_CREATION_NOT_FOUND',
      'FORBIDDEN',
    ].includes(erro.code ?? '')
  )
    return { ok: false, frase: erro.message }
  if (response?.status === 401)
    return { ok: false, frase: 'Entre de novo na área dos responsáveis.' }
  return { ok: false, frase: 'Não deu para fazer isso agora. Tente de novo.' }
}

/**
 * Baixa uma ideia do Pensa (19/12/2026): o BFF devolve o quadro e o nome do arquivo
 * (`GuardianPensaIdeaDownloadSchema`); o conteúdo é o `.pensa.json` que o "Abrir cópia" do Pensa lê.
 */
export async function baixarIdeia(
  fetcher: (input: string, init?: RequestInit) => Promise<Response>,
  profileId: string,
  ideiaId: string,
): Promise<{ ok: true; nome: string; texto: string } | { ok: false; frase: string }> {
  const frase = 'Não deu para baixar a ideia agora. Tente de novo.'
  try {
    const response = await fetcher(
      `/api/familia/children/${encodeURIComponent(profileId)}/pensa-ideas/${encodeURIComponent(ideiaId)}/download`,
      { cache: 'no-store' },
    )
    if (!response.ok) return { ok: false, frase }
    const parsed = GuardianPensaIdeaDownloadSchema.safeParse(await response.json())
    if (!parsed.success || parsed.data.id !== ideiaId) return { ok: false, frase }
    return {
      ok: true,
      nome: parsed.data.fileName,
      texto: JSON.stringify(parsed.data.document, null, 2),
    }
  } catch {
    return { ok: false, frase }
  }
}
