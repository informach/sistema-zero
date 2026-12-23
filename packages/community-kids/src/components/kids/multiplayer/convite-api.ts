import {
  ADMISSION_REFUSAL_TEXT,
  type AdmissionRequestView,
  AdmissionRequestViewSchema,
  InvitationCodeSchema,
  InvitationResolvedSchema,
} from '@sistemazero/core/multiplayer/invitation'

/**
 * O convite da sala no navegador (MP-45 e MP-46). O link traz o código depois do `#`, que o
 * navegador não manda ao servidor nem aos registros de acesso. A página guarda o código só nesta
 * aba (`sessionStorage`) e tira o `#` do endereço logo depois de ler (assim ele também não vai para
 * relatórios de erro nem para o histórico). O código só sai no CORPO do pedido ao BFF.
 */
const GUARDADO = 'sz:convite-da-sala'

export type Buscar = (input: string, init?: RequestInit) => Promise<Response>

/** O código válido de um texto colado (o link inteiro ou só o código), ou `null`. */
export function codigoDoConvite(texto: string): string | null {
  const limpo = texto.trim()
  const depoisDoJogoDaVelha = limpo.includes('#') ? limpo.slice(limpo.lastIndexOf('#') + 1) : limpo
  let codigo = depoisDoJogoDaVelha
  try {
    codigo = decodeURIComponent(depoisDoJogoDaVelha)
  } catch {
    return null
  }
  return InvitationCodeSchema.safeParse(codigo).success ? codigo : null
}

/** Lê o código do endereço (e guarda nesta aba) ou o que já estava guardado. */
export function lerConviteDoEndereco(): string | null {
  if (typeof window === 'undefined') return null
  const doEndereco = window.location.hash ? codigoDoConvite(window.location.hash) : null
  try {
    if (doEndereco) window.sessionStorage.setItem(GUARDADO, doEndereco)
  } catch {
    // Aba privada sem armazenamento: o código fica só na memória desta página.
  }
  if (window.location.hash)
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  if (doEndereco) return doEndereco
  try {
    return codigoDoConvite(window.sessionStorage.getItem(GUARDADO) ?? '')
  } catch {
    return null
  }
}

export function guardarConvite(codigo: string): void {
  try {
    window.sessionStorage.setItem(GUARDADO, codigo)
  } catch {}
}

export function esquecerConvite(): void {
  try {
    window.sessionStorage.removeItem(GUARDADO)
  } catch {}
}

/** Por que o pedido não nasceu: cada motivo tem a sua frase na janela da recusa. */
export type RecusaDoConvite =
  | 'convite-invalido'
  | 'sem-permissao'
  | 'sala-cheia'
  | 'sem-apelido'
  | 'outra'
  | 'sem-sessao'
  | 'sessao-mudou'

/** As frases da prancha "Criança: o convite não vale mais" para os outros motivos. */
export const FRASE_DA_RECUSA: Record<
  Exclude<RecusaDoConvite, 'convite-invalido' | 'sem-sessao' | 'sessao-mudou'>,
  string
> = {
  'sem-permissao':
    'Quem cuida de você ainda não deixou entrar em salas de jogo de outras pessoas. Peça para olharem em Limites, no app Família.',
  'sala-cheia': 'Esta sala já tem quatro jogadores. Tente de novo mais tarde.',
  'sem-apelido': ADMISSION_REFUSAL_TEXT.public_nickname_required,
  outra:
    'Você não vai entrar nesta sala agora. Pode jogar sozinho ou chamar alguém da sua família.',
}

/** A frase de um motivo de recusa (o convite inválido tem a janela própria). */
export function fraseDaRecusa(motivo: RecusaDoConvite): string {
  if (motivo === 'sem-permissao' || motivo === 'sala-cheia' || motivo === 'sem-apelido')
    return FRASE_DA_RECUSA[motivo]
  return FRASE_DA_RECUSA.outra
}

async function erroDe(response: Response): Promise<RecusaDoConvite> {
  if (response.status === 401) return 'sem-sessao'
  const body = (await response.json().catch(() => null)) as {
    error?: { code?: string; reason?: string }
  } | null
  const code = body?.error?.code
  // A sessão foi renovada neste pedido (a página abriu sem a prova dela): a página recarrega.
  if (response.status === 409 && code === 'SESSION_CHANGED') return 'sessao-mudou'
  if (response.status === 404 || code === 'INVITE_INVALID' || code === 'STALE_GENERATION')
    return 'convite-invalido'
  if (code === 'PARENT_PERMISSION_REQUIRED') return 'sem-permissao'
  if (code === 'PLAYER_LIMIT') return 'sala-cheia'
  if (body?.error?.reason === 'public_nickname_required') return 'sem-apelido'
  return 'outra'
}

const corpo = (codigo: string): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ code: codigo }),
  cache: 'no-store',
})

/** Consulta o convite: só o público e até quando vale (nunca de quem é a sala). */
export async function consultarConvite(
  base: string,
  codigo: string,
  buscar: Buscar,
): Promise<{ ok: true; expiresAt: string } | { ok: false; motivo: RecusaDoConvite }> {
  try {
    const response = await buscar(`${base}/convites/consulta`, corpo(codigo))
    if (!response.ok) return { ok: false, motivo: await erroDe(response) }
    const parsed = InvitationResolvedSchema.safeParse(await response.json())
    return parsed.success
      ? { ok: true, expiresAt: parsed.data.invitation.expiresAt }
      : { ok: false, motivo: 'outra' }
  } catch {
    return { ok: false, motivo: 'outra' }
  }
}

/** Pede para entrar: o pedido nasce esperando (o responsável ou quem abriu a sala). */
export async function pedirParaEntrar(
  base: string,
  codigo: string,
  buscar: Buscar,
): Promise<
  { ok: true; pedido: AdmissionRequestView['request'] } | { ok: false; motivo: RecusaDoConvite }
> {
  try {
    const response = await buscar(`${base}/convites/pedido`, corpo(codigo))
    if (!response.ok) return { ok: false, motivo: await erroDe(response) }
    const parsed = AdmissionRequestViewSchema.safeParse(await response.json())
    return parsed.success
      ? { ok: true, pedido: parsed.data.request }
      : { ok: false, motivo: 'outra' }
  } catch {
    return { ok: false, motivo: 'outra' }
  }
}

const pad = (value: number) => String(value).padStart(2, '0')

/** "hoje às 14h10", "amanhã às 14h10" ou "24/12 às 14h10", no fuso de quem vê. */
export function ateQuando(iso: string, agora = new Date()): string {
  const at = new Date(iso)
  const hora = `${at.getHours()}h${pad(at.getMinutes())}`
  const dia = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const dias = Math.round((dia(at) - dia(agora)) / 86_400_000)
  if (dias === 0) return `hoje às ${hora}`
  if (dias === 1) return `amanhã às ${hora}`
  return `${pad(at.getDate())}/${pad(at.getMonth() + 1)} às ${hora}`
}
