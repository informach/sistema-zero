'use client'

import { FamilyProfileAllocationPageSchema } from '@sistemazero/core/profile-admission'
import { FamilyProfileCreationDirectorySchema } from '@sistemazero/core/profile-admission/families'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChildAvatar } from '@/components/familia/child-tone'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { readTrialSource } from '@/components/familia/home/trial-source'
import { apiGet } from '@/lib/api'
import { type CriancaDaFamilia, type VagaDaCrianca, vagasDaCrianca } from '@/lib/compras'

type Linhas = { kind: 'lendo' } | { kind: 'falhou' } | { kind: 'ok'; linhas: VagaDaCrianca[] }

const dia = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' })

type Allocation = ReturnType<typeof FamilyProfileAllocationPageSchema.parse>['allocations'][number]

const statusDe = (error: unknown) =>
  error && typeof error === 'object' && 'status' in error ? Number(error.status) : 0

async function familias(signal: AbortSignal): Promise<string[]> {
  const ids: string[] = []
  let cursor: string | null = null
  const vistos = new Set<string>()
  do {
    const query = new URLSearchParams({ limit: '50' })
    if (cursor) query.set('cursor', cursor)
    const page = FamilyProfileCreationDirectorySchema.parse(
      await apiGet<unknown>(`/api/familia/familias/criacao?${query}`, undefined, { signal }),
    )
    for (const family of page.families) ids.push(family.familyId)
    cursor = page.page.nextCursor
    if (cursor && vistos.has(cursor)) throw new Error('O diretório de famílias não avançou.')
    if (cursor) vistos.add(cursor)
  } while (cursor)
  return ids
}

/** As vagas de uma criança numa família; fora dela (403/404), nenhuma. */
async function vagas(familyId: string, profileId: string, signal: AbortSignal) {
  const rows: Allocation[] = []
  const vistos = new Set<string>()
  let cursor: string | null = null
  try {
    do {
      const query = new URLSearchParams({ profileId, limit: '50', ...(cursor ? { cursor } : {}) })
      const page = FamilyProfileAllocationPageSchema.parse(
        await apiGet<unknown>(`/api/familia/familias/${familyId}/vagas?${query}`, undefined, {
          signal,
        }),
      )
      if (page.familyId !== familyId || page.profileId !== profileId)
        throw new Error('Resposta inconsistente.')
      rows.push(...page.allocations)
      cursor = page.page.nextCursor
      if (cursor && vistos.has(cursor)) throw new Error('A consulta não avançou.')
      if (cursor) vistos.add(cursor)
    } while (cursor)
  } catch (error) {
    const status = statusDe(error)
    if (status === 403 || status === 404) return []
    throw error
  }
  return rows
}

/**
 * "De onde vem a vaga de cada criança" (Mesa da família, lote 6, prancha `Compras`): para cada
 * criança da família, a fonte de cada vaga (compra da família, escola, bolsa…) e "Desde" (o
 * `startsAt` da vaga, quando o Members manda; sem ele, a coluna fica vazia, nunca inventada). A
 * leitura que falha diz "Não deu para ler agora", nunca "sem vaga".
 */
export function OrigemDasVagas({ criancas }: { criancas: readonly CriancaDaFamilia[] }) {
  const [estado, setEstado] = useState<Linhas>({ kind: 'lendo' })
  const atual = useRef<AbortController | null>(null)
  const ler = useCallback(async () => {
    atual.current?.abort()
    const controller = new AbortController()
    atual.current = controller
    const { signal } = controller
    setEstado({ kind: 'lendo' })
    try {
      const [ids, trialId] = await Promise.all([familias(signal), readTrialSource(signal)])
      const linhas = await Promise.all(
        criancas.map(async (crianca) => {
          const rows = (
            await Promise.all(ids.map((familyId) => vagas(familyId, crianca.profileId, signal)))
          ).flat()
          return {
            profileId: crianca.profileId,
            nome: crianca.nome,
            vagas: vagasDaCrianca(rows, trialId),
          }
        }),
      )
      if (!signal.aborted) setEstado({ kind: 'ok', linhas })
    } catch {
      if (!signal.aborted) setEstado({ kind: 'falhou' })
    }
  }, [criancas])
  useEffect(() => {
    void ler()
    return () => atual.current?.abort()
  }, [ler])

  if (criancas.length === 0) return null
  return (
    <section
      aria-labelledby="compras-vagas"
      className="sz-card flex flex-col gap-3.5 p-6 max-md:p-5"
    >
      <h2 id="compras-vagas" className="sz-h3">
        De onde vem a vaga de cada criança
      </h2>
      {estado.kind === 'lendo' ? <p aria-live="polite">Lendo as vagas…</p> : null}
      {estado.kind === 'falhou' ? (
        <FalhaParcial parte="as vagas" onTentar={() => void ler()} />
      ) : null}
      {estado.kind === 'ok' ? (
        <>
          <table className="sz-tabela max-sm:[&_td]:px-1 max-sm:[&_th]:px-1">
            <thead>
              <tr>
                <th scope="col">Criança</th>
                <th scope="col">De onde vem</th>
                <th scope="col">Desde</th>
              </tr>
            </thead>
            <tbody>
              {estado.linhas.flatMap((linha) =>
                (linha.vagas.length ? linha.vagas : [null]).map((vaga, index) => (
                  <tr
                    key={`${linha.profileId}-${vaga ? `${vaga.origem}|${vaga.desde}` : 'nenhuma'}`}
                  >
                    <td>
                      {/* A mesma criança em cada linha dela: com vaga da família e da escola, a
                      segunda linha diz de quem é e que é a segunda vaga. */}
                      <span className="flex items-center gap-2.5">
                        <ChildAvatar
                          name={linha.nome}
                          band={null}
                          size="sm"
                          className="max-sm:hidden"
                        />
                        <span className="flex min-w-0 flex-col">
                          <b className="wrap-anywhere">{linha.nome}</b>
                          {index > 0 ? (
                            <span className="text-[0.85rem] text-muted-foreground">
                              {index + 1}ª vaga
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </td>
                    <td>
                      {vaga ? vaga.origem : 'Sem vaga agora'}
                      {!vaga || vaga.origem === '7 dias gratuitos' ? (
                        <Link
                          className="sz-link block min-h-11 pt-2"
                          prefetch={false}
                          href={`/minha-familia/crianca/${encodeURIComponent(linha.profileId)}/acessos`}
                        >
                          Conferir vagas de {linha.nome}
                        </Link>
                      ) : null}
                    </td>
                    <td>{vaga?.desde ? dia.format(new Date(vaga.desde)) : ''}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
          <p className="text-[0.85rem] text-muted-foreground">
            Se uma criança também tiver vaga pela escola, as duas aparecem aqui, sem cobrar duas
            vezes.
          </p>
        </>
      ) : null}
    </section>
  )
}
