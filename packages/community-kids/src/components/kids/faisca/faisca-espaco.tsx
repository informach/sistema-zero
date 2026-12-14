import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { BedDouble, Star, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { estrelasAcesas } from '@/lib/faisca-stars'
import { KidsMascot } from '../mascot'
import { corDa, FaiscaBotao, FaiscaEstrelas } from './faisca-parts'

/** Os cursos das trilhas da criança, uma vez cada (as estrelas e os adesivos saem daqui). */
export function cursosDasTrilhas(view: LearnerTracksView | null) {
  if (!view) return []
  const vistos = new Set<string>()
  return [...view.official, ...view.free, ...view.review]
    .flatMap((track) => track.items)
    .filter((item) => {
      if (item.kind !== 'course' || vistos.has(item.id)) return false
      vistos.add(item.id)
      return true
    })
}

const CORES_DOS_ADESIVOS = ['#6d3bf5', '#e8a317', '#1b5cf3', '#0b7a54', '#c8246f', '#0e7c86']

/**
 * O topo do Meu espaço da Faísca (proposta visual de 11/12/2026, prancha P8): o avatar, o nome,
 * as estrelas acesas nos cursos, os atalhos do personagem e do quarto e os adesivos (um por curso
 * concluído). Os vazios mostram quantos ainda dá para ganhar.
 *
 * Marco C (C6, pedido da dona): o avatar é um CÍRCULO (não mais o arco cortado pela borda), com
 * fundo claro, a borda e o relevo da faixa, centrado na vertical com o que está à direita; e o
 * cabeçalho junta o que o cartão de baixo repetia: o selo da faixa embaixo do nome (`selos`), as
 * estrelas com o aviso do ranking à direita (`ranking`) e o "Editar perfil" na fileira dos três
 * botões brancos de mesma largura (`editar`).
 */
export function FaiscaEspacoTopo({
  nome,
  fotoDoAvatar,
  trilhas,
  selos,
  ranking,
  editar,
}: {
  nome: string
  fotoDoAvatar: string | null
  trilhas: LearnerTracksView | null
  /** O selo da faixa (embaixo do nome). */
  selos?: ReactNode
  /** O aviso do ranking (à direita, embaixo das estrelas). */
  ranking?: ReactNode
  /** O "Editar perfil", no desenho dos outros botões. */
  editar?: ReactNode
}) {
  const cursos = cursosDasTrilhas(trilhas)
  const estrelas = estrelasAcesas(
    cursos.map((curso) => ({
      concluidas: curso.lessons?.done ?? 0,
      total: curso.lessons?.total ?? 0,
    })),
  )
  const feitos = cursos.filter((curso) => curso.done)
  const vagos = Math.max(0, Math.min(6, cursos.length) - feitos.length)
  return (
    <>
      <section
        aria-label={`O espaço de ${nome}`}
        className="fx-hero grid items-center gap-8 p-8"
        style={corDa('espaco')}
      >
        <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
          <span
            data-avatar-do-espaco
            className="relative grid size-40 shrink-0 place-items-center overflow-hidden rounded-full bg-[#ffe3b3] shadow-[0_0_0_6px_#fff,0_8px_0_6px_var(--fx-degrau)]"
          >
            {fotoDoAvatar ? (
              <img
                src={fotoDoAvatar}
                alt=""
                width={160}
                height={160}
                className="size-full object-cover"
              />
            ) : (
              <KidsMascot expression="happy" className="size-32" />
            )}
          </span>
          <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-4">
            <h2 className="sz-display fx-sombra break-words text-6xl">{nome}</h2>
            {selos ? <div className="flex flex-wrap items-center gap-2">{selos}</div> : null}
          </div>
          <div
            data-estrelas-do-espaco
            className="flex min-w-0 flex-1 basis-80 flex-col items-stretch gap-3 lg:max-w-md"
          >
            <span className="flex flex-wrap items-center justify-center gap-4 rounded-full bg-white/20 px-6 py-3">
              <FaiscaEstrelas acesas={Math.min(3, estrelas)} className="size-10" />
              <span className="font-black text-2xl">
                {estrelas === 1 ? '1 estrela acesa' : `${estrelas} estrelas acesas`}
              </span>
            </span>
            {ranking ? (
              <div className="flex justify-center [&>*]:min-h-11 [&>*]:w-full [&>*]:justify-center [&>*]:px-5 [&>*]:text-base">
                {ranking}
              </div>
            ) : null}
          </div>
        </div>
        <div data-botoes-do-espaco className="grid gap-4 sm:grid-cols-3">
          <FaiscaBotao
            href="/meu-avatar"
            branco
            icone={<UserRound className="size-7" aria-hidden />}
          >
            Meu personagem
          </FaiscaBotao>
          <FaiscaBotao href="/quarto" branco icone={<BedDouble className="size-7" aria-hidden />}>
            Meu quarto
          </FaiscaBotao>
          {editar}
        </div>
      </section>
      {cursos.length ? (
        <section aria-labelledby="faisca-adesivos" className="kids-carta flex flex-col gap-6 p-7">
          <h2 id="faisca-adesivos" className="sz-display text-4xl">
            Meus adesivos
          </h2>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-6 p-0">
            {feitos.map((curso, index) => (
              <li key={curso.id} className="flex flex-col items-center gap-8 text-center">
                <span
                  className="grid size-28 -rotate-6 place-items-center rounded-full text-white shadow-[0_0_0_7px_#fff,0_0_0_9px_var(--sz-line),0_9px_0_9px_var(--sz-card-step)]"
                  style={{ background: CORES_DOS_ADESIVOS[index % CORES_DOS_ADESIVOS.length] }}
                >
                  <Star className="size-14" fill="currentColor" aria-hidden />
                </span>
                <span className="font-black text-lg leading-tight">{curso.title}</span>
              </li>
            ))}
            {Array.from({ length: vagos }, (_, index) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: os vagos não têm identidade
                key={`vago-${index}`}
                aria-hidden
                className="flex flex-col items-center"
              >
                <span className="grid size-28 place-items-center rounded-full border-[5px] border-[#c9d3e3] border-dashed bg-[#eef2f8] text-[#aebbd0]">
                  <Star className="size-12" aria-hidden />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}
