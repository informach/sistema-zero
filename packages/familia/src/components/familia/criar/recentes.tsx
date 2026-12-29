'use client'

import Link from 'next/link'
import { useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { FalhaParcial, Vazio } from '@/components/familia/estados'
import {
  COM_CRIACOES,
  FERRAMENTA,
  type FerramentaComCriacoes,
  type ItemCriado,
  mudouEm,
  recentesDoFiltro,
} from '@/lib/criar'

type Filtro = FerramentaComCriacoes | 'todas'

/**
 * "Recentes" (prancha Criar): Nome, Ferramenta, Mudou em e "Abrir" (decisão da dona: sem a coluna
 * Situação nem o menu de ações), com os filtros Todas / Pensa / Pinta / Molda / Estúdio / Sonora. As
 * criações chegam juntas do servidor; o filtro só escolhe as linhas. No celular a ferramenta e a
 * data descem para baixo do nome.
 */
export function Recentes({
  itens,
  acesso,
  falharam,
  agora,
}: {
  acesso: import('@/lib/criar').CriarDados['acesso']
  itens: readonly ItemCriado[]
  /** As ferramentas cuja leitura falhou (nunca contam como "nada criado"). */
  falharam: readonly FerramentaComCriacoes[]
  /** O relógio do servidor (ISO), para o "Hoje"/"Ontem" ser o mesmo nos dois lados. */
  agora: string
}) {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const now = new Date(agora)
  const todasFalharam = falharam.length === COM_CRIACOES.length
  const linhas = recentesDoFiltro(itens, filtro)
  const filtroFalhou = filtro !== 'todas' && falharam.includes(filtro)
  const opcoes: { key: Filtro; label: string }[] = [
    { key: 'todas', label: 'Todas' },
    ...COM_CRIACOES.map((ferramenta) => ({ key: ferramenta.key, label: ferramenta.nome })),
  ]
  return (
    <section
      aria-labelledby="recentes"
      className="sz-card flex min-w-0 flex-col gap-2 px-5.5 py-5 max-md:px-4 max-md:py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="recentes" className="sz-h2">
          Recentes
        </h2>
        {todasFalharam ? null : (
          <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-2">
            {opcoes.map((opcao) => (
              <button
                key={opcao.key}
                type="button"
                aria-pressed={filtro === opcao.key}
                onClick={() => setFiltro(opcao.key)}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                {opcao.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {todasFalharam ? (
        <NaoDeuParaLer className="py-2">As suas criações continuam guardadas.</NaoDeuParaLer>
      ) : filtroFalhou ? (
        <NaoDeuParaLer className="py-2">
          O que você criou no {FERRAMENTA[filtro as FerramentaComCriacoes].nome} continua guardado.
        </NaoDeuParaLer>
      ) : linhas.length === 0 ? (
        <Vazio
          nivel="p"
          className="py-3"
          titulo={
            filtro === 'todas' ? 'Nada criado ainda.' : `Nada no ${FERRAMENTA[filtro].nome} ainda.`
          }
          texto="As criações que você salvar na conta aparecem aqui."
        />
      ) : (
        <table className="sz-tabela">
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col" className="max-sm:hidden">
                Ferramenta
              </th>
              <th scope="col" className="max-sm:hidden">
                Mudou em
              </th>
              <th scope="col">
                <span className="sr-only">Abrir</span>
              </th>
            </tr>
          </thead>
          <tbody className="text-[0.95rem]">
            {linhas.map((item) => {
              const ferramenta = FERRAMENTA[item.ferramenta]
              const quando = mudouEm(item.mudouEm, now)
              return (
                <tr key={`${item.ferramenta}:${item.id}`}>
                  <td className="[overflow-wrap:anywhere]">
                    <b>{item.nome}</b>
                    <span className="block text-[0.85rem] text-muted-foreground sm:hidden">
                      {ferramenta.nome} · {quando}
                    </span>
                  </td>
                  <td className="max-sm:hidden">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="size-2.5 shrink-0 rounded-[3px]"
                        style={{ backgroundColor: ferramenta.cor }}
                      />
                      {ferramenta.nome}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                    {quando}
                  </td>
                  <td className="w-px text-right">
                    {acesso[item.ferramenta].kind === 'aberta' ? (
                      <Link
                        href={item.href}
                        prefetch={false}
                        aria-label={`Abrir ${item.nome}`}
                        className="sz-btn-quiet min-h-11 px-3 text-[0.9rem]"
                      >
                        Abrir
                      </Link>
                    ) : (
                      <span className="text-[0.85rem] text-muted-foreground">
                        {acesso[item.ferramenta].kind === 'fechada' ? 'Sem acesso' : 'Em consulta'}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {!todasFalharam && falharam.length && !filtroFalhou && filtro === 'todas' ? (
        <FalhaParcial className="mt-1">
          Falta o que você criou no {falharam.map((key) => FERRAMENTA[key].nome).join(', no ')}.
        </FalhaParcial>
      ) : null}
    </section>
  )
}
