import {
  SPONSORED_GUEST_ANIMALS,
  SPONSORED_GUEST_COLORS,
  SPONSORED_GUEST_NUMBER_MAX,
  SPONSORED_GUEST_NUMBER_MIN,
  type SponsoredGuestAnimal,
  type SponsoredGuestColor,
  sponsoredGuestNickname,
} from '@sistemazero/core/family-identity/sponsored-play'
import { GuardianAdmissionsSchema } from '@sistemazero/core/multiplayer/invitation'

/**
 * O Multiplayer na área do responsável (telas aprovadas em 22/12/2026, canvas "Multiplayer:
 * convites, outra família e convidados"): os endereços do BFF (5.3b e 5.4), as frases e as regras
 * puras das telas. Tudo isso só aparece com `MULTIPLAYER_FAMILY_CONTROLS=on` (lido no servidor).
 */

const BASE = '/api/multiplayer/responsavel'

export const MULTIPLAYER_RESPONSAVEL_ROTAS = {
  pedidosDaCrianca: (profileId: string) =>
    `${BASE}/criancas/${encodeURIComponent(profileId)}/pedidos`,
  amigosDaCrianca: (profileId: string) =>
    `${BASE}/criancas/${encodeURIComponent(profileId)}/confianca`,
  decidir: (requestId: string, decisao: 'aprovar' | 'recusar') =>
    `${BASE}/pedidos/${encodeURIComponent(requestId)}/${decisao}`,
  desfazerAmigo: (linkId: string) => `${BASE}/confianca/${encodeURIComponent(linkId)}/desfazer`,
  convidados: `${BASE}/convidados`,
  convidado: (guestId: string) => `${BASE}/convidados/${encodeURIComponent(guestId)}`,
  codigoDoConvidado: (guestId: string) =>
    `${BASE}/convidados/${encodeURIComponent(guestId)}/codigo`,
} as const

const FUSO = 'America/Sao_Paulo'

/** "14h32", no fuso de São Paulo. */
export function horaCurta(iso: string): string {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const hora = partes.find((parte) => parte.type === 'hour')?.value ?? '00'
  const minuto = partes.find((parte) => parte.type === 'minute')?.value ?? '00'
  return `${hora}h${minuto}`
}

/** "AAAA-MM-DD" do dia civil de São Paulo. */
function diaCivil(value: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(value)
}

/** "22 de dezembro", no fuso de São Paulo. */
export function diaPorExtenso(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    day: 'numeric',
    month: 'long',
  }).format(new Date(iso))
}

/** "Criado hoje." ou "Criado em 18 de dezembro." */
export function quandoFoiCriado(iso: string, agora: Date = new Date()): string {
  return diaCivil(new Date(iso)) === diaCivil(agora)
    ? 'Criado hoje.'
    : `Criado em ${diaPorExtenso(iso)}.`
}

/** "até as 14h32" (hoje) ou "até as 14h32 de 23 de dezembro". */
export function ateQuando(iso: string, agora: Date = new Date()): string {
  const hora = horaCurta(iso)
  return diaCivil(new Date(iso)) === diaCivil(agora)
    ? `até as ${hora}`
    : `até as ${hora} de ${diaPorExtenso(iso)}`
}

export type PedidoDeJogo = ReturnType<typeof lerPedidosDeJogo>[number]

/** Os pedidos da criança que esperam o responsável; fora do contrato (ou de outra criança), nada. */
export function lerPedidosDeJogo(profileId: string, body: unknown) {
  const parsed = GuardianAdmissionsSchema.safeParse(body)
  if (!parsed.success) return []
  return parsed.data.requests.filter(
    (request) => request.profileId.toLowerCase() === profileId.toLowerCase(),
  )
}

/** "É uma criança de outra família." (o público da sala de quem chamou). */
export function quemChamou(audience: 'kids' | 'adult'): string {
  return audience === 'adult' ? 'É um adulto de outra família.' : 'É uma criança de outra família.'
}

/**
 * O texto do cartão "Convidados para jogar": com uma criança, o nome dela; com mais, "dos seus
 * filhos"; sem perfil de criança, nada de filho.
 */
export function textoDosConvidados(nomes: readonly string[]): string {
  const quem =
    nomes.length === 0
      ? 'Alguém que não tem conta no Sistema Zero pode jogar como convidado.'
      : nomes.length === 1
        ? `Alguém que não tem conta no Sistema Zero pode jogar com ${nomes[0]} como convidado.`
        : 'Um amigo dos seus filhos que não tem conta no Sistema Zero pode jogar com eles como convidado.'
  return `${quem} O convidado tem só um apelido, entra nas salas de jogo para as quais for chamado e não vê cursos, o Estúdio nem as criações de ninguém. Você cria até 3 convidados.`
}

/** A cor na forma que concorda com o bicho ("Roxa" com Raposa, "Roxo" com Panda). */
export function rotuloDaCor(color: SponsoredGuestColor, animal: SponsoredGuestAnimal | null) {
  const cor = SPONSORED_GUEST_COLORS.find((item) => item.id === color)
  const bicho = SPONSORED_GUEST_ANIMALS.find((item) => item.id === animal)
  if (!cor) return ''
  return cor[bicho?.gender ?? 'f']
}

/**
 * Um número de 1 a 99 que não repete um apelido da conta. Com as 99 combinações tomadas (não
 * acontece com 3 convidados), devolve `null`.
 */
export function sortearNumero(
  animal: SponsoredGuestAnimal,
  color: SponsoredGuestColor,
  existentes: readonly string[],
  aleatorio: () => number = Math.random,
): number | null {
  const tomados = new Set(existentes)
  const livres: number[] = []
  for (let n = SPONSORED_GUEST_NUMBER_MIN; n <= SPONSORED_GUEST_NUMBER_MAX; n++)
    if (!tomados.has(sponsoredGuestNickname({ animal, color, number: n }))) livres.push(n)
  if (!livres.length) return null
  const indice = Math.min(livres.length - 1, Math.floor(aleatorio() * livres.length))
  return livres[indice] ?? null
}

/** A frase curta de uma recusa do BFF (a do serviço quando é curta e para a família). */
export async function fraseDaRecusa(response: Response, padrao: string): Promise<string> {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: unknown }
  } | null
  const message = body?.error?.message
  if (typeof message === 'string' && message.length > 0 && message.length <= 160) return message
  return padrao
}
