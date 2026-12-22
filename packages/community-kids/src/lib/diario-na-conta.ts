import {
  type LessonInvestigationInput,
  type RecentLessonInvestigations,
  RecentLessonInvestigationsSchema,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import { type ApiError, apiGet, apiSend } from './api'
import { type EntradaDoDiario, lerDiario } from './diario-de-testes'

/** Grava um teste na conta (troca nos testes). */
export type EnviarTeste = (endereco: string, corpo: LessonInvestigationInput) => Promise<unknown>
/** Lê os testes recentes da conta (troca nos testes). */
export type LerRecentes = () => Promise<unknown>

/**
 * O diário de testes do Inventor na CONTA (ela decidiu, 11/12/2026). O aparelho continua sendo
 * onde a investigação da aula escreve primeiro (a tela não espera a rede); depois cada entrada
 * nova ou mudada sobe para a conta. Na primeira abertura, o que já estava no aparelho sobe também.
 * - O id na conta é derivado do id do aparelho e do perfil (o mesmo teste sobe sempre com o mesmo
 *   id: repetir a subida não duplica).
 * - `sz:diario:<perfil>:na-conta` guarda, por entrada, o `quando` que a conta já confirmou.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O id do teste na conta: o SHA-256 do perfil e do id do aparelho, no formato de um UUID. */
export async function idNaConta(perfil: string, idDoAparelho: string): Promise<string> {
  const dados = new TextEncoder().encode(`sz-diario:${perfil}:${idDoAparelho}`)
  const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', dados))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  const variante = ((Number.parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variante}${hex.slice(18, 20)}-${hex.slice(20, 32)}`
}

/** A aula e a parte do teste, lidas do id do aparelho (`<aula>:<parte|aula>:<hora>`). */
export function aulaDoTeste(
  idDoAparelho: string,
): { lessonId: string; sectionId: string | null } | null {
  const [aula, parte] = idDoAparelho.split(':')
  if (!aula || !UUID.test(aula)) return null
  return {
    lessonId: aula.toLowerCase(),
    sectionId: parte && UUID.test(parte) ? parte.toLowerCase() : null,
  }
}

const chaveDaConta = (perfil: string) => `sz:diario:${perfil}:na-conta`

function lerConfirmadas(perfil: string): Record<string, string> {
  try {
    const bruto = JSON.parse(window.localStorage.getItem(chaveDaConta(perfil)) ?? '{}')
    return bruto && typeof bruto === 'object' && !Array.isArray(bruto) ? bruto : {}
  } catch {
    return {}
  }
}

/** As entradas do aparelho que a conta ainda não confirmou (novas ou mudadas). */
export function pendentesDoAparelho(perfil: string): EntradaDoDiario[] {
  const confirmadas = lerConfirmadas(perfil)
  return lerDiario(window.localStorage, `sz:diario:${perfil}`).filter(
    (entrada) => confirmadas[entrada.id] !== entrada.quando && entrada.hipotese.trim() !== '',
  )
}

function corpo(entrada: EntradaDoDiario, sectionId: string | null): LessonInvestigationInput {
  return {
    sectionId,
    caso: entrada.caso,
    esperava: entrada.esperava,
    hipotese: entrada.hipotese.trim(),
    rotulo: entrada.rotulo,
    mudanca: entrada.mudanca,
    resultado: entrada.resultado,
    estado: entrada.estado,
    spoken: false,
    ...(Number.isNaN(Date.parse(entrada.quando))
      ? {}
      : { createdAt: new Date(entrada.quando).toISOString() }),
  }
}

let emAndamento: Promise<'ok' | 'falhou'> | null = null

/**
 * Sobe para a conta as entradas pendentes deste aparelho. Uma rodada por vez; falha de rede ou do
 * servidor para e fica para a próxima vez; recusa de forma (a aula sumiu) não volta a tentar.
 */
export function sincronizarDiario(
  perfil: string | null,
  enviar: EnviarTeste = (endereco, corpo) =>
    apiSend(endereco, 'PUT', corpo, { 'x-sz-viewer': perfil ?? '' }),
): Promise<'ok' | 'falhou'> {
  if (!perfil) return Promise.resolve('ok')
  // Um resultado pode chegar enquanto a hipótese aberta ainda está subindo.
  // Releia os pendentes após o envio anterior, inclusive se o perfil mudou.
  if (emAndamento) return emAndamento.then(() => sincronizarDiario(perfil, enviar))
  emAndamento = (async () => {
    const confirmadas = lerConfirmadas(perfil)
    for (const entrada of pendentesDoAparelho(perfil)) {
      const aula = aulaDoTeste(entrada.id)
      if (!aula) {
        confirmadas[entrada.id] = entrada.quando
        continue
      }
      let status = 200
      try {
        await enviar(
          `/api/members/lessons/${aula.lessonId}/investigations/${await idNaConta(perfil, entrada.id)}`,
          corpo(entrada, aula.sectionId),
        )
      } catch (erro) {
        const conhecido = erro as Partial<ApiError> | null
        status = typeof conhecido?.status === 'number' ? conhecido.status : 0
      }
      if (status === 0 || status >= 500 || status === 401 || status === 429) return 'falhou'
      // 200 guardou; 400/403/404 é recusa que não muda tentando de novo.
      confirmadas[entrada.id] = entrada.quando
      try {
        window.localStorage.setItem(chaveDaConta(perfil), JSON.stringify(confirmadas))
      } catch {}
    }
    try {
      window.localStorage.setItem(chaveDaConta(perfil), JSON.stringify(confirmadas))
    } catch {}
    return 'ok'
  })().finally(() => {
    emAndamento = null
  })
  return emAndamento
}

/** Os testes recentes da conta (Início e Meu espaço); `null` quando a leitura falha. */
export async function lerRecentesDaConta(
  perfil: string,
  ler: LerRecentes = () =>
    apiGet('/api/members/learner-investigations/recent', { 'x-sz-viewer': perfil }),
): Promise<RecentLessonInvestigations | null> {
  try {
    const lido = RecentLessonInvestigationsSchema.safeParse(await ler())
    return lido.success ? lido.data : null
  } catch {
    return null
  }
}

/** Um teste da conta no formato do diário da tela (o mesmo que o aparelho usa). */
export function entradaDaConta(
  teste: RecentLessonInvestigations['investigations'][number],
): EntradaDoDiario {
  return {
    id: `${teste.lessonId}:${teste.sectionId ?? 'aula'}:${teste.id}`,
    quando: teste.updatedAt,
    onde: teste.lessonTitle.slice(0, 280),
    ...(teste.courseSlug
      ? {
          href: `/cursos/${encodeURIComponent(teste.courseSlug)}/aulas/${encodeURIComponent(teste.lessonId)}`,
        }
      : {}),
    caso: teste.caso,
    esperava: teste.esperava,
    hipotese: teste.hipotese,
    rotulo: teste.rotulo,
    mudanca: teste.mudanca,
    resultado: teste.resultado,
    estado: teste.estado,
  }
}

/**
 * O diário que a tela mostra: os testes da conta mais os do aparelho que ainda não subiram, das
 * mais novas às mais velhas. Sem a conta, o do aparelho.
 */
export async function diarioDaCrianca(
  perfil: string,
  rede: { enviar?: EnviarTeste; ler?: LerRecentes } = {},
): Promise<{
  diario: EntradaDoDiario[]
  totais: { testes: number; confirmadas: number } | null
}> {
  await sincronizarDiario(perfil, rede.enviar)
  const conta = await lerRecentesDaConta(perfil, rede.ler)
  if (!conta) return { diario: lerDiario(window.localStorage, `sz:diario:${perfil}`), totais: null }
  const pendentes = pendentesDoAparelho(perfil)
  const diario = [...pendentes, ...conta.investigations.map(entradaDaConta)].sort((a, b) =>
    b.quando.localeCompare(a.quando),
  )
  return {
    diario,
    totais: {
      testes: conta.totals.testes + pendentes.filter((item) => item.estado !== 'aberta').length,
      confirmadas:
        conta.totals.confirmadas + pendentes.filter((item) => item.estado === 'confirmada').length,
    },
  }
}
