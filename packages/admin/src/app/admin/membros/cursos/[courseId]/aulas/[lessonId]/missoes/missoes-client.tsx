'use client'

import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { CourseBandMarkingsView } from '@sistemazero/core/band-authoring'
import { programaDe } from '@sistemazero/member-shell/components/simulador/programas'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Ladrilho } from '@sistemazero/ui/kids'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { ArrowLeft, Check, Copy, Play } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Fragment,
  lazy,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { CARTAO, ConferirMissao } from '@/components/editor/missao-do-computador'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  carregarMissoes,
  type FiltroDeMissoes,
  filtrarMissoes,
  MATERIAS_DAS_MISSOES,
  type MissaoDoComputador,
  nivelDaMissao,
  nomeDaFaixa,
} from '@/lib/missoes-do-computador'
import type { CourseTreeView } from '@/lib/types'

const ABAS = { testar: 'Testar', conferir: 'Conferir', usar: 'Usar na aula' } as const
type Aba = keyof typeof ABAS
const ehFaixa = (v: string | null | undefined): v is AgeBand => AGE_BANDS.includes(v as AgeBand)
/** O palco com os jogos só viaja quando a equipe testa. */
const TestarMissao = lazy(() => import('@/components/editor/testar-missao'))
const programasDa = (faixa: AgeBand, m: MissaoDoComputador) =>
  (m.interaction.config.apps as Parameters<typeof programaDe>[1][]).map((app) =>
    programaDe(faixa, app),
  )

/**
 * As missões do computador para levar a uma aula. A missão e a aba ficam no endereço, para o Voltar
 * do navegador; a aula aberta não muda.
 */
export function MissoesClient({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const pedido = useSearchParams()
  const [curso, setCurso] = useState<CourseTreeView | null>(null)
  const [faixaDoCurso, setFaixaDoCurso] = useState<AgeBand | null>(null)
  const [filtro, filtrar] = useState<FiltroDeMissoes>({ busca: '', materia: '', programa: '' })
  const [carga, guardar] = useState<{
    faixa: AgeBand
    missoes: MissaoDoComputador[] | null
  } | null>(null)

  useEffect(() => {
    const parar = new AbortController()
    const { signal } = parar
    void Promise.allSettled([
      apiGet<CourseTreeView>(`/api/members/courses/${courseId}`, { signal }),
      apiGet<CourseBandMarkingsView>(`/api/members/courses/${courseId}/band-markings`, { signal }),
    ]).then(([arvore, marcas]) => {
      if (signal.aborted) return
      if (arvore.status === 'fulfilled') setCurso(arvore.value)
      const { ageBand, primaryArea } =
        marcas.status === 'fulfilled' ? marcas.value : { ageBand: null, primaryArea: null }
      setFaixaDoCurso(ageBand ?? 'construtor')
      const materia = primaryArea?.includes('financeira') ? 'financas' : primaryArea
      if (materia && materia in MATERIAS_DAS_MISSOES)
        filtrar((f) => ({ ...f, materia: materia as FiltroDeMissoes['materia'] }))
    })
    return () => parar.abort()
  }, [courseId])

  const naUrl = pedido?.get('faixa')
  const faixa = ehFaixa(naUrl) ? naUrl : faixaDoCurso
  const [tentativa, tentar] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `tentativa` é o "Tentar de novo".
  useEffect(() => {
    if (!faixa) return
    let vale = true
    guardar(null)
    carregarMissoes(faixa)
      .then((missoes) => vale && guardar({ faixa, missoes }))
      .catch(() => vale && guardar({ faixa, missoes: null }))
    return () => {
      vale = false
    }
  }, [faixa, tentativa])

  const ir = (mudanca: { faixa?: AgeBand; missao?: string; aba?: Aba }) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ faixa, ...mudanca })) if (v) p.set(k, v)
    window.history.pushState(null, '', `?${p}`)
    window.scrollTo(0, 0)
  }
  const missoes = carga?.missoes
  const aberta = missoes?.find((m) => m.id === pedido?.get('missao'))
  const naAba = pedido?.get('aba')
  const pronta = !!aberta?.conferencia?.pronta
  const aba: Aba =
    naAba === 'conferir' || (naAba === 'usar' && pronta)
      ? naAba
      : aberta?.conferencia
        ? 'testar'
        : 'conferir'
  const aula = curso?.modules.flatMap((m) => m.lessons).find((l) => l.id === lessonId)
  const resumo =
    aberta && faixa
      ? [
          nomeDaFaixa(faixa),
          MATERIAS_DAS_MISSOES[aberta.materia],
          new Intl.ListFormat('pt-BR').format(programasDa(faixa, aberta).map((p) => p.nome)),
        ].join(' · ')
      : ''

  return (
    <div className="flex flex-col gap-5">
      <div className="space-y-1">
        <Trilha
          passos={[
            ['Cursos', '/admin/membros/cursos'],
            [curso?.title ?? 'Curso', `/admin/membros/cursos/${courseId}`],
            [aula?.title ?? 'Aula', `/admin/membros/cursos/${courseId}/aulas/${lessonId}`],
          ]}
        />
        <AdminHeader
          community={false}
          title={aberta?.nome ?? 'Missões do computador'}
          description={
            aberta
              ? `${resumo}${aba === 'testar' ? '. Esta prévia não altera o progresso do aluno.' : ''}`
              : 'Escolha uma missão, teste como a criança vai ver e leve para a aula. A aula aberta fica como está.'
          }
          action={
            aberta ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="h-11 px-4" onClick={() => ir({})}>
                  <ArrowLeft /> Voltar às missões
                </Button>
                {aba === 'conferir' && pronta ? (
                  <Button
                    className="h-11 px-4"
                    onClick={() => ir({ missao: aberta.id, aba: 'usar' })}
                  >
                    Usar na aula
                  </Button>
                ) : null}
              </div>
            ) : null
          }
        />
      </div>
      {aberta && faixa ? (
        <>
          <nav aria-label="A missão" className="flex flex-wrap gap-1 border-b border-border">
            {(Object.keys(ABAS) as Aba[])
              .filter((a) => a === 'conferir' || (a === 'usar' ? pronta : aberta.conferencia))
              .map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-current={a === aba ? 'page' : undefined}
                  onClick={() => ir({ missao: aberta.id, aba: a })}
                  className={cn(
                    '-mb-px min-h-11 border-b-[3px] px-3.5 text-[15px] font-bold transition-colors',
                    a === aba
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {ABAS[a]}
                </button>
              ))}
          </nav>
          {aba === 'usar' ? (
            <UsarNaAula key={aberta.id} missao={aberta} />
          ) : aba === 'testar' && aberta.conferencia ? (
            <Suspense fallback={<p role="status">Abrindo a prévia…</p>}>
              <TestarMissao
                key={aberta.id}
                conferencia={aberta.conferencia}
                prompt={aberta.interaction.prompt}
                hints={aberta.interaction.hints}
              />
            </Suspense>
          ) : (
            <ConferirMissao conferencia={aberta.conferencia} hints={aberta.interaction.hints} />
          )}
        </>
      ) : (
        <Escolher
          faixa={faixa}
          missoes={missoes}
          filtro={filtro}
          onFiltro={filtrar}
          onFaixa={(f) => {
            filtrar({ ...filtro, programa: '' })
            ir({ faixa: f })
          }}
          onTestar={(m) => ir({ missao: m.id, aba: 'testar' })}
          onTentar={() => tentar(tentativa + 1)}
        />
      )}
    </div>
  )
}

function Trilha({ passos }: { passos: readonly (readonly [string, string])[] }) {
  return (
    <nav aria-label="Onde estou" className="text-sm font-medium text-muted-foreground">
      {passos.map(([nome, href], i) => (
        <Fragment key={href}>
          {i ? <span aria-hidden> › </span> : null}
          <Link href={href} className="hover:text-foreground hover:underline">
            {nome}
          </Link>
        </Fragment>
      ))}
    </nav>
  )
}

function Escolher({
  faixa,
  missoes,
  filtro,
  onFiltro,
  onFaixa,
  onTestar,
  onTentar,
}: {
  faixa: AgeBand | null
  /** `undefined` enquanto abre; `null` quando não abriu. */
  missoes: MissaoDoComputador[] | null | undefined
  filtro: FiltroDeMissoes
  onFiltro: (filtro: FiltroDeMissoes) => void
  onFaixa: (faixa: AgeBand) => void
  onTestar: (missao: MissaoDoComputador) => void
  onTentar: () => void
}) {
  const adiado = useDeferredValue(filtro)
  const achadas = useMemo(() => filtrarMissoes(missoes ?? [], adiado), [missoes, adiado])
  const programas = useMemo(() => {
    if (!faixa) return []
    const usados = new Map(
      (missoes ?? []).flatMap((m) => programasDa(faixa, m).map((p) => [p.id, p.nome] as const)),
    )
    return [...usados].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
  }, [missoes, faixa])
  return (
    <>
      <section className={cn(CARTAO, 'space-y-4')} aria-label="Procurar uma missão">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Faixa</legend>
          {AGE_BANDS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={f === faixa}
              onClick={() => onFaixa(f)}
              className={cn(
                'min-h-11 rounded-xl border px-4 text-sm font-bold transition-colors',
                f === faixa
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-card hover:bg-muted',
              )}
            >
              {nomeDaFaixa(f)}
            </button>
          ))}
        </fieldset>
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr_1fr]">
          <Field label="Buscar" htmlFor="missoes-busca">
            <Input
              id="missoes-busca"
              type="search"
              className="h-11"
              placeholder="Nome ou pedido da missão"
              value={filtro.busca}
              onChange={(e) => onFiltro({ ...filtro, busca: e.target.value })}
            />
          </Field>
          <Field label="Matéria" htmlFor="missoes-materia">
            <Select
              id="missoes-materia"
              className="h-11"
              value={filtro.materia}
              onChange={(e) =>
                onFiltro({ ...filtro, materia: e.target.value as FiltroDeMissoes['materia'] })
              }
            >
              <option value="">Todas as matérias</option>
              {Object.entries(MATERIAS_DAS_MISSOES).map(([id, nome]) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Programa" htmlFor="missoes-programa">
            <Select
              id="missoes-programa"
              className="h-11"
              value={filtro.programa}
              onChange={(e) => onFiltro({ ...filtro, programa: e.target.value })}
            >
              <option value="">Todos os programas</option>
              {programas.map(([id, nome]) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </section>
      {missoes === null ? (
        <div role="alert" className={cn(CARTAO, 'space-y-3')}>
          <p>As missões não abriram. Confira a internet e tente de novo.</p>
          <Button className="h-11 px-4" onClick={onTentar}>
            Tentar de novo
          </Button>
        </div>
      ) : (
        <p role="status" className="text-sm font-semibold text-muted-foreground">
          {!missoes
            ? 'Abrindo as missões…'
            : achadas.length
              ? `${achadas.length} ${achadas.length === 1 ? 'missão' : 'missões'}`
              : 'Nenhuma missão assim nesta faixa. Mude a busca, a matéria ou o programa.'}
        </p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {faixa &&
          achadas.map((m) => (
            <li key={m.id} className={cn(CARTAO, 'flex flex-col gap-2.5')}>
              <div className="flex flex-wrap gap-1.5">
                {programasDa(faixa, m).map((p) => (
                  <Ladrilho key={p.id} icone={p.icone} cor={p.cor} />
                ))}
              </div>
              <h2 className="font-display text-lg font-bold leading-tight">{m.nome}</h2>
              <p className="line-clamp-3 text-sm text-muted-foreground">{m.interaction.prompt}</p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-1 text-xs font-semibold">
                <span className="rounded-full bg-muted px-2.5 py-1">{nivelDaMissao(m)}</span>
                {m.conferencia ? (
                  <span className="rounded-full bg-muted px-2.5 py-1">
                    {m.conferencia.regras.length}{' '}
                    {m.conferencia.regras.length === 1 ? 'regra' : 'regras'}
                  </span>
                ) : null}
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1',
                    m.conferencia?.pronta
                      ? 'bg-(--kz-guardado-suave) text-success-foreground'
                      : 'bg-warning-tint text-warning',
                  )}
                >
                  {m.conferencia?.pronta ? 'Conferida' : 'Revisar'}
                </span>
              </div>
              <Button
                variant="outline"
                className="h-11 w-full text-[15px] font-bold"
                aria-label={`Testar ${m.nome}`}
                onClick={() => onTestar(m)}
              >
                <Play /> Testar
              </Button>
            </li>
          ))}
      </ul>
    </>
  )
}

function UsarNaAula({ missao }: { missao: MissaoDoComputador }) {
  const codigo = useMemo(() => JSON.stringify(missao.interaction, null, 2), [missao])
  const caixa = useRef<HTMLTextAreaElement>(null)
  const [recado, avisar] = useState<'copiada' | 'escolhida' | null>(null)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo)
      avisar('copiada')
    } catch {
      caixa.current?.focus()
      caixa.current?.select()
      avisar('escolhida')
    }
  }
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_2fr]">
      <section className={CARTAO}>
        <h2 className="mb-2 font-display text-lg font-bold">Três passos</h2>
        <ol className="list-decimal space-y-2.5 pl-6">
          <li>Copie a interação desta página.</li>
          <li>Cole no campo interaction da rodada nova, no manifesto da aula.</li>
          <li>Troque o identificador, ajuste o pedido e os dados e importe o manifesto.</li>
        </ol>
      </section>
      <section className={cn(CARTAO, 'min-w-0 space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Interação da missão</h2>
          <Button className="h-11 px-4" onClick={copiar}>
            <Copy /> Copiar interação
          </Button>
        </div>
        <textarea
          ref={caixa}
          readOnly
          rows={16}
          spellCheck={false}
          aria-label="Interação da missão"
          value={codigo}
          className="w-full resize-y rounded-xl bg-menu p-4 font-mono text-[13px] leading-relaxed text-white"
        />
        <p role="status" className="flex items-center gap-2 font-semibold text-success-foreground">
          {recado === 'copiada' ? (
            <>
              <Check className="size-4" /> Interação copiada. Cole no campo interaction do
              manifesto.
            </>
          ) : recado ? (
            'Texto escolhido. Use o copiar do seu aparelho.'
          ) : null}
        </p>
      </section>
    </div>
  )
}
