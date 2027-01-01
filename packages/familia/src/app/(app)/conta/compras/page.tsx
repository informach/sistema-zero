import { resolveProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import Link from 'next/link'
import { Suspense } from 'react'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { ComprasView } from '@/components/familia/account/compras/compras-view'
import type { HistoricoDeCursos } from '@/components/familia/account/compras/cursos-comprados'
import {
  ChildrenSchoolAccessAfterRead,
  SchoolIfSomethingChangesAfterRead,
} from '@/components/familia/school/children-school-access'
import type { CriancaDaFamilia, CriancasNoPlano } from '@/lib/compras'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readOrderId } from '@/lib/family-subscribe'
import { canViewParentArea } from '@/lib/parent-view-session'
import { pacoteLotado, textoDasVagas } from '@/lib/vagas-do-pacote'
import { readOwnCheckout } from '@/server/own-checkout'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { readChildrenSchoolAccessReadonly } from '@/server/school-routes'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { lerPacoteDaFamilia, type lerVagasDoPacote } from '@/server/vagas-do-pacote'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Compras e assinatura' }

/**
 * Compras e assinatura (Mesa da família, lote 6, prancha `Compras`). A página só lê o que é do
 * servidor (as crianças da família, o teto do plano, quem paga e a escola) e monta `ComprasView`;
 * a assinatura, as vagas, as extras, o crédito, as bolsas e o histórico são lidos no navegador
 * pelas rotas do BFF de sempre. `?pedido=` retoma a criança extra pedida.
 */
export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  // As partes da família são da conta adulta própria com a sessão regular do Família; o servidor
  // confere de novo e recusa suporte, perfil e Kids.
  const session = await getSession()
  const contaPropria =
    session && !session.act && !session.kids && !session.activeProfile && session.regularSessionId
      ? session.id
      : null
  // Lote D1 (F6 do canvas): a fonte Escola de cada filho, POR PERFIL (a vaga lida no Members). A
  // leitura começa aqui e NÃO é esperada: as duas seções a esperam dentro do Suspense.
  const schoolAccess = readChildrenSchoolAccessReadonly(session).catch(() => null)
  const pacote = contaPropria ? lerPacoteDaFamilia(session, 'compras') : null
  const vagas = pacote?.then((p) => p.vagas)
  const plano = pacote?.then(async (dados) => {
    const ate = dados.paidPackageUntil
    if (ate && Date.parse(ate) > Date.now()) return 'active' as const
    const planoAtual = await shell.familyPlans.readFamilyPlan().catch(() => null)
    // Sem as vagas, uma matrícula vazia não exclui um pacote vigente.
    if (!planoAtual || (planoAtual.state === 'none' && ate === undefined)) return 'unknown' as const
    return planoAtual.state
  })
  const [familia, buyer, compras] = await Promise.all([
    criancasDaFamilia(session).catch(() => null),
    contaPropria ? readOwnCheckout().catch(() => null) : null,
    contaPropria
      ? shell.gateway
          .gatewayFetchReadonly<Pick<HistoricoDeCursos, 'items'>>(
            '/members/my-purchases/previous-courses',
            { timeoutMs: 4000 },
          )
          .catch(() => null)
      : null,
  ])
  return (
    <ComprasView
      cursosAnteriores={
        contaPropria && compras?.status === 200 && Array.isArray(compras.body?.items)
          ? compras.body.items
          : undefined
      }
      plano={plano}
      contaPropria={contaPropria}
      lotacao={vagas?.then((v) => (v?.kind === 'pacote' ? pacoteLotado(v) : undefined))}
      vagas={
        vagas ? (
          <Suspense fallback={null}>
            <VagasDoPacote read={vagas} />
          </Suspense>
        ) : null
      }
      criancas={familia?.criancas ?? null}
      filhos={familia?.filhos ?? []}
      initialPayer={buyer?.initialPayer ?? null}
      pedidoDaExtra={contaPropria ? readOrderId(params.pedido) : null}
      escola={
        <Suspense fallback={null}>
          <ChildrenSchoolAccessAfterRead read={schoolAccess} />
        </Suspense>
      }
      escolaDepois={
        <Suspense fallback={null}>
          <SchoolIfSomethingChangesAfterRead read={schoolAccess} />
        </Suspense>
      }
    />
  )
}

/**
 * As crianças da família (o diretório do responsável) e o teto do plano: "2 de 2" e os nomes no
 * destaque, e as linhas de "De onde vem a vaga". Sem o diretório, `null` (as duas partes somem).
 */
async function criancasDaFamilia(
  session: Awaited<ReturnType<typeof getSession>>,
): Promise<{ criancas: CriancasNoPlano | null; filhos: CriancaDaFamilia[] } | null> {
  if (!session || !canViewParentArea(session)) return null
  const [directory, allowanceRes] = await Promise.all([
    readParentLearnerDirectory(),
    shell.members?.getProfileAllowanceReadonly().catch(() => null) ?? null,
  ])
  if (directory.kind !== 'ok') return null
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const filhos: CriancaDaFamilia[] = [
    ...legacy.map((profile) => ({ profileId: profile.id, nome: profile.name })),
    ...guarded.map((profile) => ({ profileId: profile.profileId, nome: profile.label })),
  ]
  const nomes = filhos.map((filho) => filho.nome)
  if (!allowanceRes) return { criancas: null, filhos }
  const allowance = resolveProfileAllowance({
    status: allowanceRes.status,
    maxProfiles: allowanceRes.body?.maxProfiles,
  })
  const usadas = filhos.length
  const criancas: CriancasNoPlano =
    allowance.kind === 'limited'
      ? { usadas, limite: allowance.maxProfiles, nomes }
      : allowance.kind === 'none'
        ? { usadas, limite: 0, nomes }
        : { usadas, limite: null, nomes }
  return { criancas, filhos }
}

async function VagasDoPacote({ read }: { read: ReturnType<typeof lerVagasDoPacote> }) {
  const vagas = await read
  if (vagas?.kind !== 'pacote') return null
  return (
    <section aria-labelledby="vagas-pacote" className="sz-card flex flex-col gap-3 p-6 max-md:p-5">
      <h2 id="vagas-pacote" className="sz-h3">
        Pacote da família
      </h2>
      <p>
        {textoDasVagas(vagas)}{' '}
        {vagas.fim ? (
          <>
            Acesso até{' '}
            {new Date(vagas.fim).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.
          </>
        ) : null}
      </p>
      <Link
        href={FAMILIA_ROUTES.minhaFamilia}
        prefetch={false}
        className="sz-link inline-flex min-h-11 items-center self-start"
      >
        Ir para Minha família
      </Link>
    </section>
  )
}
