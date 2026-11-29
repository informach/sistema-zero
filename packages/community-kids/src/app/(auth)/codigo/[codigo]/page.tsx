import { normalizeInstitutionCode } from '@sistemazero/core/institutions'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { codeEnrollmentHref } from '@/lib/codigo-inscricao'
import { readInstitutionCode } from '@/server/institution-enrollments'
import { getSession } from '@/server/session'
import { CodigoPublico } from './codigo-publico'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Inscrição pelo código',
  robots: { index: false, follow: false },
}

/**
 * A conta da inscrição pelo código (29/11/2026, Famílias e Escolas, lote 14; seções 2.2 e 7.4 do
 * contrato). Pública, fora de `/pais`: quem já tem conta entra pelo login do responsável (com o
 * `next` da inscrição); quem não tem cria aqui. O responsável já logado vai direto à inscrição. A
 * criança logada neste navegador só lê o recado para chamar um adulto, e o código nem é consultado.
 */
export default async function CodigoContaPage({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params
  const code = normalizeInstitutionCode(codigo)
  const session = await getSession()
  if (session?.kids?.kind === 'student') return <CodigoPublico view={{ kind: 'student', code }} />
  if (code && session?.kids?.kind === 'parent') redirect(codeEnrollmentHref(code))
  if (!code) return <CodigoPublico view={{ kind: 'not-found' }} />
  if (code !== codigo) redirect(`/codigo/${encodeURIComponent(code)}`)
  const read = await readInstitutionCode(code)
  return <CodigoPublico view={read.kind === 'ok' ? { kind: 'code', code: read.code } : read} />
}
