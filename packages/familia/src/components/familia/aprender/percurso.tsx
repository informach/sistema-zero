'use client'

import {
  type CourseNextStepEntry,
  CourseNextStepResponseSchema,
} from '@sistemazero/core/learning-identity'
import { apiSend } from '@sistemazero/member-shell/lib/api'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, Pause, Star } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useId, useRef, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { SalvoComDesfazer, useSalvoComDesfazer } from '@/components/familia/estados'
import { Expansor } from '@/components/familia/expansor'
import { SairDoRanking } from '@/components/familia/learn/sair-do-ranking'
import { AVISO_RANKING_EQUIPE, AVISO_RANKING_PENDENTE } from '@/lib/adult-scoreboard'
import { dataCurta, diaCivil, diaPorExtenso, quandoFoi } from '@/lib/aprender-datas'
import {
  type ConquistaDoPercurso,
  type CursosDoPercurso,
  comIdeiaFeita,
  diasDeEstudo,
  fraseDaSemana,
  fraseDoXp,
  type LinhaOndeParei,
  linhasOndeParei,
  type PercursoDados,
  percentual,
  type RankingDoPercurso,
  type RitmoDoPercurso,
  semanaDoPercurso,
  semIdeia,
} from '@/lib/aprender-percurso'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
import { useInterativo } from '@/lib/use-interativo'

/**
 * Seu percurso (Mesa da família, lote 4, prancha Percurso): "Esta semana" em sete bolinhas, sem
 * contador que cobra, os cursos, "Onde parei" com as anotações de todos os cursos (e a ideia para
 * casa, que se marca como feita), as conquistas sóbrias e o ranking num cartão opcional, desligado
 * de saída. Recebe tudo já lido (`server/percurso.ts`); cada parte que falhou diz que falhou.
 */
export function Percurso({ dados, viewerId }: { dados: PercursoDados; viewerId: string | null }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <EstaSemana ritmo={dados.ritmo} readOnly={dados.readOnly} />
        <Cursos cursos={dados.cursos} />
      </div>
      <OndeParei anotacoes={dados.anotacoes} cursos={dados.cursos} readOnly={dados.readOnly} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Conquistas conquistas={dados.conquistas} />
        <RankingELiga ranking={dados.ranking} viewerId={viewerId} readOnly={dados.readOnly} />
      </div>
    </div>
  )
}

function Cartao({
  id,
  titulo,
  apoio,
  acao,
  className,
  children,
}: {
  id: string
  titulo: string
  apoio?: string
  acao?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn('sz-card flex min-w-0 flex-col gap-3.5 p-5 max-md:p-4', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="sz-h2">
          {titulo}
        </h2>
        {apoio ? <span className="text-[0.85rem] text-muted-foreground">{apoio}</span> : null}
        {acao}
      </div>
      {children}
    </section>
  )
}

function EstaSemana({ ritmo, readOnly }: { ritmo: Read<RitmoDoPercurso>; readOnly: boolean }) {
  return (
    <Cartao id="percurso-semana" titulo="Esta semana">
      {ritmo.state !== 'ok' ? (
        <NaoDeuParaLer>A semana e a pausa aparecem aqui quando a leitura voltar.</NaoDeuParaLer>
      ) : (
        <>
          {ritmo.value.weekDays ? <Semana weekDays={ritmo.value.weekDays} /> : null}
          <Pausa ritmo={ritmo.value} readOnly={readOnly} />
        </>
      )}
    </Cartao>
  )
}

function Semana({ weekDays }: { weekDays: readonly boolean[] }) {
  const frase = fraseDaSemana(diasDeEstudo(weekDays))
  return (
    <>
      <ol aria-label="Dias em que você estudou" className="m-0 grid list-none grid-cols-7 p-0">
        {semanaDoPercurso(weekDays).map((dia) => (
          <li key={dia.curto} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                'grid size-[2.1rem] place-items-center rounded-full',
                dia.estudou ? 'bg-(--parte-aprender) text-(--pen-cartao)' : 'bg-(--chao-2)',
              )}
            >
              {dia.estudou ? <Check className="size-[1.1rem]" aria-hidden /> : null}
            </span>
            <span className="font-extrabold text-[0.85rem] text-muted-foreground">
              <span aria-hidden>{dia.curto}</span>
              <span className="sr-only">
                {dia.nome}: {dia.estudou ? 'estudou' : 'sem estudo'}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p>
        {frase.antes}
        <b>{frase.destaque}</b>
        {frase.depois}
      </p>
    </>
  )
}

/** "Semana corrida?": programar (ou encerrar) a pausa, que guarda a sequência. */
function Pausa({ ritmo, readOnly }: { ritmo: RitmoDoPercurso; readOnly: boolean }) {
  const ids = useId()
  const router = useRouter()
  const [pausa, setPausa] = useState({
    ativa: ritmo.onVacation,
    ate: ritmo.vacationUntil,
  })
  const expansor = useRef<HTMLDetailsElement>(null)
  const pronto = useInterativo()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [aviso, setAviso] = useState<{ tom: 'ok' | 'erro'; texto: string } | null>(null)

  async function enviar(body: { from: string | null; to: string | null }) {
    setBusy(true)
    setAviso(null)
    try {
      await apiSend('/api/members/gamification/vacation', 'PUT', body)
      const hoje = diaCivil(new Date())
      setPausa(
        body.from && body.to
          ? { ativa: body.from <= hoje && hoje <= body.to, ate: body.to }
          : { ativa: false, ate: null },
      )
      setAviso({
        tom: 'ok',
        texto: body.from ? 'Pausa programada.' : 'Pausa encerrada.',
      })
      if (expansor.current) expansor.current.open = false
      router.refresh()
    } catch (error) {
      setAviso({
        tom: 'erro',
        texto:
          error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof error.message === 'string'
            ? error.message
            : 'Não deu para guardar agora. Tente de novo.',
      })
    } finally {
      setBusy(false)
    }
  }
  function programar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void enviar({ from, to })
  }

  return (
    <div className="sz-flat flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="sz-ico bg-(--card) text-(--parte-aprender)">
          <Pause aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 basis-[12rem] flex-col">
          {pausa.ativa ? (
            <>
              <b>
                {pausa.ate ? `Em pausa até ${dataCurta(`${pausa.ate}T12:00:00Z`)}` : 'Em pausa'}
              </b>
              <span className="text-[0.85rem] text-muted-foreground">
                Nada se perde enquanto isso.
              </span>
            </>
          ) : (
            <>
              <b>Semana corrida?</b>
              <span className="text-[0.85rem] text-muted-foreground">
                Programe uma pausa. Nada se perde enquanto isso.
              </span>
            </>
          )}
        </div>
        {pausa.ativa ? (
          <button
            type="button"
            className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
            disabled={!pronto || busy || readOnly}
            onClick={() => void enviar({ from: null, to: null })}
          >
            Encerrar pausa
          </button>
        ) : readOnly ? (
          <button
            type="button"
            disabled
            className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
          >
            Programar uma pausa
          </button>
        ) : (
          <Expansor
            ref={expansor}
            painel={`${ids}-form`}
            classe="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
          >
            Programar uma pausa
          </Expansor>
        )}
        {!pausa.ativa && !readOnly ? (
          <form
            id={`${ids}-form`}
            onSubmit={programar}
            className="hidden basis-full flex-wrap items-end gap-3 peer-open:flex"
          >
            <label className="flex flex-col gap-1 font-extrabold text-[0.85rem]">
              Início da pausa
              <input
                type="date"
                disabled={!pronto}
                required
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="min-h-11 rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3 font-semibold"
              />
            </label>
            <label className="flex flex-col gap-1 font-extrabold text-[0.85rem]">
              Fim da pausa
              <input
                type="date"
                disabled={!pronto}
                required
                min={from || undefined}
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="min-h-11 rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3 font-semibold"
              />
            </label>
            <button
              type="submit"
              className="sz-btn min-h-11"
              disabled={!pronto || busy || readOnly}
            >
              {pronto ? 'Programar pausa' : 'Preparando…'}
            </button>
          </form>
        ) : null}
      </div>
      {aviso ? (
        <p
          role={aviso.tom === 'erro' ? 'alert' : 'status'}
          className={cn('text-[0.85rem]', aviso.tom === 'erro' && 'text-destructive')}
        >
          {aviso.texto}
        </p>
      ) : null}
    </div>
  )
}

function Barra({ titulo, feitas, total }: { titulo: string; feitas: number; total: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9rem]">
      <span className="min-w-0 flex-1 basis-[12rem] [overflow-wrap:anywhere]">{titulo}</span>
      <span
        role="progressbar"
        aria-label={`${titulo}: ${feitas} de ${total} aulas`}
        aria-valuemin={0}
        aria-valuemax={Math.max(total, 1)}
        aria-valuenow={Math.min(feitas, Math.max(total, 1))}
        className="sz-barra sz-parte-aprender w-[6.2rem] shrink-0"
      >
        <i style={{ width: `${percentual(feitas, total)}%` }} />
      </span>
      <span className="shrink-0 text-muted-foreground">
        {feitas} de {total}
      </span>
    </div>
  )
}

function Cursos({ cursos }: { cursos: Read<CursosDoPercurso> }) {
  return (
    <Cartao id="percurso-cursos" titulo="Cursos">
      {cursos.state !== 'ok' ? (
        <NaoDeuParaLer />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="sz-flat flex flex-col p-4">
              <span className="font-black text-[1.9rem] leading-tight">
                {cursos.value.concluidos}
              </span>
              <span className="text-[0.85rem] text-muted-foreground">
                {cursos.value.concluidos === 1 ? 'concluído' : 'concluídos'}
              </span>
            </div>
            <div className="sz-flat flex flex-col p-4">
              <span className="font-black text-[1.9rem] leading-tight">
                {cursos.value.emAndamento.length}
              </span>
              <span className="text-[0.85rem] text-muted-foreground">em andamento</span>
            </div>
          </div>
          {cursos.value.emAndamento.slice(0, 4).map((curso) => (
            <Barra
              key={curso.slug}
              titulo={curso.titulo}
              feitas={curso.feitas}
              total={curso.total}
            />
          ))}
          {cursos.value.semCursosParaResponsaveis ? (
            <p className="text-[0.85rem] text-muted-foreground">
              Os cursos para responsáveis não carregaram agora e ficaram fora destes números.
            </p>
          ) : null}
          <Link
            href={FAMILIA_ROUTES.certificados}
            prefetch={false}
            className="-my-3 inline-block self-start py-3 font-bold text-(--link) text-[0.9rem] hover:underline"
          >
            Ver certificados
          </Link>
        </>
      )}
    </Cartao>
  )
}

const PONTO: Record<LinhaOndeParei['tipo'], string> = {
  onde_parei: 'bg-(--parte-conta)',
  ideia: 'bg-(--parte-familia)',
  sem_anotacao: 'bg-(--parte-comunidade)',
}

function OndeParei({
  anotacoes,
  cursos,
  readOnly,
}: {
  anotacoes: Read<readonly CourseNextStepEntry[]>
  cursos: Read<CursosDoPercurso>
  readOnly: boolean
}) {
  const pronto = useInterativo()
  const [lista, setLista] = useState(anotacoes.state === 'ok' ? anotacoes.value : null)
  const [busy, setBusy] = useState<string | null>(null)
  const [aviso, setAviso] = useState<{ tom: 'ok' | 'erro'; texto: string } | null>(null)
  const linhas = lista
    ? linhasOndeParei(lista, cursos.state === 'ok' ? cursos.value.emAndamento : [])
    : null
  const primeiraContinuar = linhas?.find((linha) => linha.tipo === 'onde_parei')?.chave
  const salvo = useSalvoComDesfazer()
  // O Desfazer chama a versão de agora, não a do momento do aviso.
  const marcarAgora = useRef<typeof marcar>(async () => false)
  marcarAgora.current = marcar

  /** Marca ou desmarca a ideia; `desfazendo` grava a volta sem outro aviso. */
  async function marcar(cursoSlug: string, feita: boolean, desfazendo = false): Promise<boolean> {
    setBusy(cursoSlug)
    setAviso(null)
    const response = await fetch(
      `/api/members/courses/${encodeURIComponent(cursoSlug)}/next-step/idea`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ done: feita }),
      },
    ).catch(() => null)
    const body = (await response?.json().catch(() => null)) as unknown
    if (response?.ok) {
      const parsed = CourseNextStepResponseSchema.safeParse(body)
      const doneAt =
        parsed.success && parsed.data.nextStep
          ? (parsed.data.nextStep.doneAt ?? null)
          : feita
            ? new Date().toISOString()
            : null
      setLista((atual) => (atual ? comIdeiaFeita(atual, cursoSlug, doneAt) : atual))
      setBusy(null)
      if (!desfazendo) {
        salvo.mostrar({
          mensagem: feita ? 'Ideia marcada como feita.' : 'Ideia de volta à lista.',
          desfazer: () => marcarAgora.current(cursoSlug, !feita, true),
        })
      }
      return true
    } else if (
      response?.status === 404 &&
      (body as { error?: { code?: string } } | null)?.error?.code === 'COURSE_IDEA_NOT_FOUND'
    ) {
      setLista((atual) => (atual ? semIdeia(atual, cursoSlug) : atual))
      setAviso({ tom: 'ok', texto: 'Esta ideia já tinha sido apagada na aula.' })
    } else setAviso({ tom: 'erro', texto: 'Não deu para guardar agora. Tente de novo.' })
    setBusy(null)
    return false
  }

  return (
    <Cartao
      id="percurso-onde-parei"
      titulo="Onde parei"
      apoio="Releia suas anotações e volte à aula quando quiser"
    >
      {!linhas ? (
        <NaoDeuParaLer>As anotações continuam guardadas.</NaoDeuParaLer>
      ) : linhas.length === 0 ? (
        <p className="text-muted-foreground">
          Nenhuma anotação ainda. Na aula, use “Parar e anotar onde parei” para retomar daqui.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {linhas.map((linha) => (
            <li
              key={linha.chave}
              className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-border border-b py-3 last:border-b-0"
            >
              <span aria-hidden className={cn('size-3 shrink-0 rounded-full', PONTO[linha.tipo])} />
              <div className="flex min-w-0 flex-1 basis-[16rem] flex-col gap-0.5">
                {linha.tipo === 'sem_anotacao' ? (
                  <>
                    <p className="text-muted-foreground">
                      Sem anotação. Você fez {linha.feitas} de {linha.total}{' '}
                      {linha.total === 1 ? 'aula' : 'aulas'}.
                    </p>
                    <span className="text-[0.85rem] text-muted-foreground">{linha.curso}</span>
                  </>
                ) : (
                  <>
                    <p
                      className={cn(
                        '[overflow-wrap:anywhere]',
                        linha.feitaEm && 'text-muted-foreground',
                      )}
                    >
                      {linha.tipo === 'ideia' ? (
                        <span className="sz-tag sz-parte-familia sz-tag-parte mr-1.5">
                          Ideia para casa
                        </span>
                      ) : null}
                      “{linha.texto}”
                    </p>
                    <span className="text-[0.85rem] text-muted-foreground">
                      {[
                        linha.curso,
                        linha.aula !== null ? `aula ${linha.aula}` : null,
                        linha.tipo === 'onde_parei' ? quandoFoi(linha.quando) : null,
                        linha.feitaEm ? `feita em ${diaPorExtenso(linha.feitaEm)}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </>
                )}
              </div>
              {linha.tipo === 'ideia' ? (
                <button
                  type="button"
                  className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem]"
                  disabled={!pronto || busy !== null || readOnly}
                  aria-label={
                    linha.feitaEm
                      ? `Desfazer: ideia de ${linha.curso}`
                      : `Marcar como feita: ideia de ${linha.curso}`
                  }
                  onClick={() => void marcar(linha.cursoSlug, !linha.feitaEm)}
                >
                  {linha.feitaEm ? 'Desfazer' : 'Marcar como feita'}
                </button>
              ) : (
                <Link
                  href={linha.href}
                  prefetch={false}
                  aria-label={`Continuar ${linha.curso}`}
                  className={cn(
                    'sz-btn-sm min-h-11 text-[0.85rem]',
                    linha.chave === primeiraContinuar ? 'sz-btn' : 'sz-btn-outline',
                  )}
                >
                  Continuar
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
      <SalvoComDesfazer controle={salvo} />
      {aviso ? (
        <p
          role={aviso.tom === 'erro' ? 'alert' : 'status'}
          className={cn('text-[0.85rem]', aviso.tom === 'erro' && 'text-destructive')}
        >
          {aviso.texto}
        </p>
      ) : null}
    </Cartao>
  )
}

function Conquistas({ conquistas }: { conquistas: Read<readonly ConquistaDoPercurso[]> }) {
  return (
    <Cartao id="percurso-conquistas" titulo="Conquistas">
      {conquistas.state !== 'ok' ? (
        <NaoDeuParaLer />
      ) : conquistas.value.length === 0 ? (
        <p className="text-muted-foreground">
          Aqui você poderá rever as conquistas que desbloquear ao estudar.
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-3 p-0">
          {conquistas.value.map((conquista) => (
            <li
              key={conquista.slug}
              className={cn(
                'flex min-w-0 flex-col items-start gap-2 rounded-[14px] p-4',
                conquista.em ? 'bg-(--chao-2)' : 'border border-(--linha-forte) border-dashed',
              )}
            >
              <span
                className={cn(
                  'sz-ico',
                  conquista.em
                    ? 'bg-(--estrela) text-(--parte-conta)'
                    : 'bg-(--chao-2) text-muted-foreground',
                )}
              >
                <Star aria-hidden />
              </span>
              <b
                className={cn(
                  'text-[0.9rem] [overflow-wrap:anywhere]',
                  !conquista.em && 'text-muted-foreground',
                )}
              >
                {conquista.titulo}
              </b>
              <span className="text-[0.85rem] text-muted-foreground">
                {conquista.em ? diaPorExtenso(conquista.em) : 'Ainda não'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  )
}

function RankingELiga({
  ranking,
  viewerId,
  readOnly,
}: {
  ranking: Read<RankingDoPercurso>
  viewerId: string | null
  readOnly: boolean
}) {
  const dados = ranking.state === 'ok' ? ranking.value : null
  return (
    <Cartao
      id="percurso-ranking"
      titulo="Ranking e liga"
      acao={dados?.equipe ? null : <span className="sz-tag">Opcional</span>}
    >
      {dados?.equipe ? (
        <p className="text-[0.9rem] text-muted-foreground">{AVISO_RANKING_EQUIPE}</p>
      ) : dados?.foraDoPlano ? (
        <p className="text-[0.9rem] text-muted-foreground">
          Seu plano não inclui o ranking e a liga. Os seus cursos e conquistas continuam aqui.
        </p>
      ) : (
        <>
          <p className="text-[0.9rem] text-muted-foreground">
            Participar é opcional. O ranking soma a experiência do mês e a liga recomeça toda
            semana. Só aparece para os outros quem escolhe entrar.
          </p>
          {viewerId ? (
            <SairDoRanking viewerId={viewerId} variante="linha" readOnly={readOnly} />
          ) : null}
          {dados && 'pendente' in dados ? (
            <p role="status" className="text-[0.9rem] text-muted-foreground">
              {AVISO_RANKING_PENDENTE}
            </p>
          ) : dados ? (
            <p className="text-[0.9rem] text-muted-foreground">
              {fraseDoXp(dados.xpDoMes)}{' '}
              <Link
                href="/ranking"
                prefetch={false}
                className="-my-3 inline-block py-3 font-bold text-(--link) hover:underline"
              >
                Ver o ranking
              </Link>
            </p>
          ) : (
            <NaoDeuParaLer>A experiência do mês não carregou.</NaoDeuParaLer>
          )}
        </>
      )}
    </Cartao>
  )
}
