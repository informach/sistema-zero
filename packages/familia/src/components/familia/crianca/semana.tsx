'use client'

import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type {
  LessonInvestigationLabel,
  LessonInvestigationState,
  ParentLessonInvestigations,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import type { LessonLearnerNoteKind } from '@sistemazero/core/learning/lesson-learner-notes'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { useBandNames } from '@/components/familia/band-names-provider'
import { CartaoDoJogo } from '@/components/familia/home/inicio-ilhas'
import { kidsPlayUrl, useKidsOrigin } from '@/components/familia/parents/kids-origin'
import { ChildSchoolPanel } from '@/components/familia/school/child-school-panel'
import { childBandMissingLine } from '@/lib/child-band'
import { practicedThisWeek } from '@/lib/child-week'
import { cn } from '@/lib/cn'
import { conversa } from '@/lib/conversa'
import type { CriancaPagina, JogosDaCrianca, NotaDaAula, SemanaDaCrianca } from '@/lib/crianca-data'
import { barrasDaSemana, hojeDeLimite, periodoDaSemana, proximoEnvio } from '@/lib/crianca-tempo'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
import { diaDaAnotacao, naDia } from '@/lib/inicio'
import type { ParentReportPrefsView } from '@/lib/types'
import { useInterativo } from '@/lib/use-interativo'
import { NaoDeuParaLer, Secao } from './partes'
import { PedidosDoMural } from './pedido-mural'

/**
 * A aba Semana (prancha CriancaSemana; no celular, a parte da criança de FamiliaCelular): o que a
 * criança contou e praticou, os jogos publicados e os testes do diário à esquerda; para conversar,
 * a trilha, o tempo dos 7 dias, o total e o resumo por e-mail à direita. No celular a mesma árvore
 * reordena (`max-lg:order-*` com as colunas em `contents`): o que contou e praticou vem antes do
 * tempo. Com escola, o filtro "Em casa | Na escola" troca o corpo pela parte da escola.
 */
export function SemanaAba({ pagina }: { pagina: CriancaPagina }) {
  const { crianca, escola, semana, permissoes } = pagina
  const naEscola = escola !== null && (pagina.onde === 'escola' || !permissoes.semana)
  return (
    <div className="flex flex-col gap-5">
      {escola || semana ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {escola && permissoes.semana ? (
            <nav aria-label={`Onde ${crianca.name} praticou`} className="flex flex-wrap gap-2">
              <Link
                href={childHref(crianca.id, 'semana', pagina.aluno)}
                prefetch={false}
                scroll={false}
                aria-current={naEscola ? undefined : 'page'}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                Em casa
              </Link>
              <Link
                href={childHref(crianca.id, 'semana', pagina.aluno, { onde: 'escola' })}
                prefetch={false}
                scroll={false}
                aria-current={naEscola ? 'page' : undefined}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                Na escola
              </Link>
            </nav>
          ) : (
            <span />
          )}
          {!naEscola ? (
            <span className="text-[0.85rem] text-muted-foreground">
              Últimos 7 dias · {periodoDaSemana(pagina.hoje)}
            </span>
          ) : null}
        </div>
      ) : null}
      {naEscola && escola ? (
        <ChildSchoolPanel profileId={crianca.id} name={crianca.name} school={escola} />
      ) : semana ? (
        <>
          {escola ? (
            // Os registros não guardam onde cada coisa foi feita (lote F, C3): a frase diz isso.
            <p className="-mt-2 text-[0.85rem] text-muted-foreground">
              O que aparece aqui junta o que {crianca.name} faz em casa e as aulas feitas no tablet
              da escola, no mesmo perfil.
            </p>
          ) : null}
          <Semana pagina={pagina} semana={semana} />
        </>
      ) : null}
    </div>
  )
}

function Semana({ pagina, semana }: { pagina: CriancaPagina; semana: SemanaDaCrianca }) {
  const { crianca, permissoes } = pagina
  const painel = semana.painel.state === 'ok' ? semana.painel.value : null
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:items-start">
      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
        {semana.pedidos ? (
          <PedidosDoMural
            className="max-lg:order-0"
            crianca={crianca}
            pedidos={semana.pedidos}
            abrir={pagina.pedido}
          />
        ) : null}
        {semana.painel.state !== 'ok' ? (
          <SemanaSemResumo
            className="max-lg:order-0"
            name={crianca.name}
            pendente={semana.painel.state === 'pendente'}
          />
        ) : null}
        <Contou className="max-lg:order-1" name={crianca.name} notas={semana.notas} />
        {painel ? (
          <Praticou className="max-lg:order-2" name={crianca.name} painel={painel} />
        ) : null}
        <Jogos className="max-lg:order-5" jogos={semana.jogos} />
        <Testes className="max-lg:order-6" name={crianca.name} testes={semana.testes} />
      </div>
      <aside className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
        <ParaConversar className="max-lg:order-3" pagina={pagina} semana={semana} />
        {painel ? (
          <Trilha
            className="max-lg:order-7"
            name={crianca.name}
            painel={painel}
            canEditDetails={permissoes.organiza}
          />
        ) : null}
        <Tempo className="max-lg:order-4" pagina={pagina} semana={semana} />
        {painel ? <NoTotal className="max-lg:order-8" painel={painel} /> : null}
        {semana.resumo ? (
          <ResumoPorEmail className="max-lg:order-9" inicial={semana.resumo} />
        ) : null}
      </aside>
    </div>
  )
}

/** O resumo que não veio: em preparação (o primeiro acesso) ou a leitura que falhou. Nunca zero. */
function SemanaSemResumo({
  name,
  pendente,
  className,
}: {
  name: string
  pendente: boolean
  className?: string
}) {
  return (
    <section
      aria-label={`A semana de ${name}`}
      className={cn('sz-card flex flex-col items-start gap-2.5 p-5', className)}
    >
      {pendente ? (
        <>
          <span className="sz-tag sz-tag-atencao">Em preparação</span>
          <p>
            <b>O acompanhamento de {name} está em preparação.</b>
          </p>
          <p className="text-[0.85rem] text-muted-foreground">
            Se o perfil é novo, abra o Kids com ele e volte aqui. O histórico continua guardado.
          </p>
        </>
      ) : (
        <NaoDeuParaLer>
          A semana de {name} não carregou. Isso não quer dizer que {name} não estudou: o que foi
          feito está guardado.
        </NaoDeuParaLer>
      )}
    </section>
  )
}

const TIPO: Record<LessonLearnerNoteKind, string> = {
  reflexao: 'O que mudou',
  previsao: 'O que esperava',
  aprendi: 'O que aprendeu',
  // O "Conte o que você aprendeu" do Inventor, em três partes.
  aprendi_sei: 'O que sabe',
  aprendi_suponho: 'O que supõe',
  aprendi_verificar: 'O que vai verificar',
}

/** Quantas anotações aparecem antes do "Ver todos": duas no celular, seis no resto. */
const NO_CELULAR = 2
const NO_COMPUTADOR = 6

function Contou({
  name,
  notas,
  className,
}: {
  name: string
  notas: Read<NotaDaAula[]>
  className?: string
}) {
  const [todas, setTodas] = useState(false)
  if (notas.state === 'ok' && notas.value.length === 0) return null
  const now = new Date()
  const itens = notas.state === 'ok' ? notas.value : []
  return (
    <Secao
      id="contou-nas-aulas"
      titulo="O que contou nas aulas"
      apoio={`O que ${name} escreveu, falou ou desenhou, do jeito que contou.`}
      className={className}
    >
      {notas.state !== 'ok' ? (
        <NaoDeuParaLer />
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {itens.map((nota, index) => (
            <li
              key={`${nota.lessonId}:${nota.kind}:${nota.sectionTitle ?? ''}`}
              className={cn(
                'flex flex-wrap items-start gap-4 border-border border-t py-4 first:border-t-0 first:pt-1',
                !todas && index >= NO_CELULAR && 'max-md:hidden',
                !todas && index >= NO_COMPUTADOR && 'hidden',
              )}
            >
              <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
                <div className="flex flex-wrap gap-2">
                  <span className="sz-tag sz-tag-parte">{TIPO[nota.kind]}</span>
                  {nota.spoken ? <span className="sz-tag sz-tag-marinho">falado</span> : null}
                </div>
                {nota.text ? (
                  <p className="text-[1.06rem] [overflow-wrap:anywhere]">“{nota.text}”</p>
                ) : (
                  <p className="text-[1.06rem]">Desenhou na aula.</p>
                )}
                <span className="text-[0.85rem] text-muted-foreground">
                  {[
                    `Aula “${nota.lessonTitle}”`,
                    nota.courseTitle,
                    diaDaAnotacao(nota.updatedAt, now),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              {nota.drawing ? (
                <img
                  src={nota.drawing.url}
                  alt={`Desenho de ${name} · ${nota.lessonTitle}`}
                  width={nota.drawing.width}
                  height={nota.drawing.height}
                  loading="lazy"
                  className="h-[5.5rem] w-[7.8rem] shrink-0 rounded-xl bg-(--parte-suave) object-contain"
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {!todas && itens.length > NO_CELULAR ? (
        <button
          type="button"
          onClick={() => setTodas(true)}
          className={cn(
            'sz-btn-quiet self-start px-0',
            itens.length <= NO_COMPUTADOR && 'md:hidden',
          )}
        >
          Ver os {itens.length} registros
        </button>
      ) : null}
    </Secao>
  )
}

function Praticou({
  name,
  painel,
  className,
}: {
  name: string
  painel: ParentDashboard
  className?: string
}) {
  const praticou = practicedThisWeek(painel)
  return (
    <Secao
      id="praticou"
      titulo="Praticou nesta semana"
      apoio={
        praticou.length
          ? `Veja as habilidades que ${name} praticou nas atividades. Este registro não mede o quanto sabe.`
          : 'O registro mostra o que a criança praticou nas atividades e não mede o quanto sabe.'
      }
      className={className}
    >
      {praticou.length ? (
        <div className="flex flex-col">
          {praticou.map((item, index) => (
            <details
              key={item.skill}
              open={index === 0}
              className="group border-border border-t first:border-t-0"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 font-extrabold [&::-webkit-details-marker]:hidden">
                <span>{item.title}</span>
                <span className="sz-tag sz-tag-parte">{item.times}</span>
              </summary>
              <p className="pb-3 text-[0.85rem] text-muted-foreground">
                Conta como registro: {item.records}
              </p>
            </details>
          ))}
        </div>
      ) : (
        <p className="text-[0.85rem] text-muted-foreground">
          Nenhuma habilidade marcada nesta semana.
        </p>
      )}
      {painel.limits.skills ? (
        <p className="text-[0.85rem] text-muted-foreground">
          Esta lista mostra um recorte dos registros de prática.
        </p>
      ) : null}
    </Secao>
  )
}

type Jogo = JogosDaCrianca['games'][number]

function Jogos({ jogos, className }: { jogos: Read<JogosDaCrianca>; className?: string }) {
  const kidsOrigin = useKidsOrigin()
  if (jogos.state === 'ok' && !jogos.value.games.length && jogos.value.state === 'available')
    return null
  const now = new Date()
  return (
    <Secao id="jogos-publicados" titulo="Jogos publicados nesta semana" className={className}>
      {jogos.state !== 'ok' ? (
        <NaoDeuParaLer />
      ) : (
        <>
          {jogos.value.state === 'classification_pending' ? (
            <p className="text-[0.85rem] text-muted-foreground">
              Parte do histórico ainda precisa de conferência. Os jogos confirmados aparecem aqui.
            </p>
          ) : null}
          <ul className="m-0 flex list-none flex-col p-0">
            {jogos.value.games.map((jogo: Jogo) => {
              const playUrl = jogo.playId ? kidsPlayUrl(kidsOrigin, jogo.playId) : null
              const quando = naDia(jogo.publishedAt, now)
              return (
                <li
                  key={jogo.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-border border-t py-3 first:border-t-0 first:pt-0"
                >
                  <span className="sz-ico">
                    <Gamepad2 aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-1 basis-48 flex-col">
                    <b className="[overflow-wrap:anywhere]">{jogo.title}</b>
                    {quando ? (
                      <span className="text-[0.85rem] text-muted-foreground">
                        Publicado {quando}
                      </span>
                    ) : null}
                  </div>
                  {playUrl ? (
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={playUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
                      >
                        Jogar
                        <span className="sr-only"> {jogo.title} (abre o Kids em outra aba)</span>
                      </a>
                      <CartaoDoJogo
                        title={jogo.title}
                        playUrl={playUrl}
                        className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem] gap-2"
                      />
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Secao>
  )
}

const ROTULO: Record<LessonInvestigationLabel, string> = {
  sei: 'Sei',
  suponho: 'Suponho',
  'vou-verificar': 'Vou verificar',
}

const ESTADO: Record<LessonInvestigationState, { texto: string; classe: string }> = {
  aberta: { texto: 'Ainda vai testar', classe: 'sz-tag-azul' },
  confirmada: { texto: 'Se confirmou', classe: 'sz-tag-ok' },
  'ainda-nao': { texto: 'Ainda não se confirmou', classe: 'sz-tag-atencao' },
}

type Teste = ParentLessonInvestigations['investigations'][number]

function Testes({
  name,
  testes,
  className,
}: {
  name: string
  testes: Read<readonly Teste[]>
  className?: string
}) {
  if (testes.state === 'ok' && testes.value.length === 0) return null
  return (
    <Secao
      id="testes-do-diario"
      titulo="Testes do diário"
      apoio={`Quando algo não funcionava, o que ${name} achou e o que aconteceu.`}
      className={className}
    >
      {testes.state !== 'ok' ? (
        <NaoDeuParaLer />
      ) : (
        <>
          <table className="sz-tabela max-md:hidden">
            <thead>
              <tr>
                <th scope="col">O que falhava</th>
                <th scope="col">Hipótese</th>
                <th scope="col">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {testes.value.map((teste) => (
                <tr key={`${teste.lessonId}:${teste.updatedAt}:${teste.caso}`}>
                  <td className="[overflow-wrap:anywhere]">{teste.caso}</td>
                  <td className="[overflow-wrap:anywhere]">
                    <span className="sz-tag sz-tag-marinho mr-1.5">{ROTULO[teste.rotulo]}</span>
                    {teste.hipotese}
                  </td>
                  <td>
                    <span className={cn('sz-tag', ESTADO[teste.estado].classe)}>
                      {ESTADO[teste.estado].texto}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* No celular a tabela vira lista: três colunas não cabem em 390 px. */}
          <ul className="m-0 flex list-none flex-col p-0 md:hidden">
            {testes.value.map((teste) => (
              <li
                key={`${teste.lessonId}:${teste.updatedAt}:${teste.caso}`}
                className="flex flex-col gap-1.5 border-border border-t py-3 first:border-t-0 first:pt-0"
              >
                <b className="[overflow-wrap:anywhere]">{teste.caso}</b>
                <p className="text-[0.85rem] [overflow-wrap:anywhere]">
                  <span className="sz-tag sz-tag-marinho mr-1.5">{ROTULO[teste.rotulo]}</span>
                  {teste.hipotese}
                </p>
                <span className={cn('sz-tag self-start', ESTADO[teste.estado].classe)}>
                  {ESTADO[teste.estado].texto}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Secao>
  )
}

/** As perguntas de quando há jogo publicado na semana (prancha CriancaSemana). */
const SOBRE_O_JOGO = [
  'Que ideia você quis colocar neste jogo?',
  'O que precisou testar ou mudar para funcionar?',
  'O que gostaria de experimentar na próxima versão?',
] as const

function ParaConversar({
  pagina,
  semana,
  className,
}: {
  pagina: CriancaPagina
  semana: SemanaDaCrianca
  className?: string
}) {
  const painel = semana.painel.state === 'ok' ? semana.painel.value : null
  const especifica = conversa(
    pagina.crianca.name,
    semana.notas.state === 'ok'
      ? semana.notas.value.filter(
          (nota): nota is NotaDaAula & { text: string } => nota.text !== null,
        )
      : null,
    painel?.skills.highlight ?? null,
  )
  const publicou = semana.jogos.state === 'ok' && semana.jogos.value.games.length > 0
  const perguntas = [
    ...(especifica ? [maiuscula(especifica.pergunta)] : []),
    ...(publicou ? SOBRE_O_JOGO : []),
  ]
  if (!perguntas.length) {
    if (!painel) return null
    perguntas.push(
      'Se você pudesse inventar uma atividade para a gente fazer junto, como ela seria?',
    )
  }
  return (
    <section
      aria-labelledby="para-conversar"
      className={cn('sz-cartao-parte sz-parte-familia flex flex-col gap-2.5 p-5', className)}
    >
      <h3 id="para-conversar" className="sz-h3 text-(--parte)">
        Para conversar
      </h3>
      {especifica ? (
        <span className="text-[0.85rem] text-muted-foreground">{especifica.origem}</span>
      ) : null}
      <p className="text-[0.9rem]">
        Escolha uma pergunta e dê tempo para {pagina.crianca.name} explicar, desenhar ou mostrar
        como pensou.
      </p>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {perguntas.map((pergunta) => (
          <li key={pergunta} className="font-bold [overflow-wrap:anywhere]">
            {pergunta}
          </li>
        ))}
      </ul>
      <Link
        href="/criar?ideia=juntos"
        prefetch={false}
        className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
      >
        Experimentar uma ideia juntos
      </Link>
      {pagina.permissoes.organiza && !pagina.crianca.pendente ? (
        <Link
          href={FAMILIA_ROUTES.bibliotecas}
          prefetch={false}
          className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
        >
          Escolher uma atividade em Aprender
        </Link>
      ) : null}
    </section>
  )
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1)
}

function Trilha({
  name,
  painel,
  canEditDetails,
  className,
}: {
  name: string
  painel: ParentDashboard
  canEditDetails: boolean
  className?: string
}) {
  const names = useBandNames()
  const band = painel.band.band
  const tracks = painel.tracks
  return (
    <section
      aria-labelledby="trilha-da-crianca"
      className={cn('sz-card flex flex-col gap-2.5 p-5', className)}
    >
      <h3 id="trilha-da-crianca" className="sz-h3">
        Trilha de {name}
      </h3>
      {band === null ? (
        <p className="text-[0.85rem] text-muted-foreground">
          {childBandMissingLine(name, painel.band, { canEditDetails })}
        </p>
      ) : tracks.state === 'unavailable' ? (
        <>
          <span className="font-extrabold text-(--parte) text-[0.85rem]">
            Faixa {names.label(band)}
          </span>
          <NaoDeuParaLer />
        </>
      ) : (
        <>
          <span className="font-extrabold text-(--parte) text-[0.85rem]">
            Faixa {names.label(band)}
          </span>
          {tracks.items.length === 0 ? (
            <p className="text-[0.85rem] text-muted-foreground">
              A faixa {names.label(band)} ainda não tem trilha publicada.
            </p>
          ) : null}
          {tracks.items.map((track) => {
            const percent = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0
            return (
              <div key={track.id} className="flex flex-col gap-1.5">
                {tracks.items.length > 1 ? <b className="text-[0.85rem]">{track.name}</b> : null}
                <div
                  className="sz-barra"
                  role="progressbar"
                  aria-label={`${track.name}: ${track.done} de ${track.total}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                >
                  <i style={{ width: `${percent}%` }} />
                </div>
                <p className="text-[0.85rem]">
                  {track.done} de {track.total}
                  {track.next ? (
                    <>
                      {' · agora: '}
                      <b>{track.next}</b>
                    </>
                  ) : (
                    ' · completa'
                  )}
                </p>
              </div>
            )
          })}
          {tracks.challenges ? (
            <p className="text-[0.85rem] text-muted-foreground">
              Desafio da faixa {names.label(tracks.challenges.band)}:{' '}
              {tracks.challenges.done > 0
                ? `${tracks.challenges.done} de ${tracks.challenges.total} feitos.`
                : 'ainda não começou.'}{' '}
              É opcional.
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}

function Tempo({
  pagina,
  semana,
  className,
}: {
  pagina: CriancaPagina
  semana: SemanaDaCrianca
  className?: string
}) {
  const { crianca } = pagina
  const limite = semana.limite
  const mudar = pagina.permissoes.decide ? (
    <Link
      href={childHref(crianca.id, 'limites', pagina.aluno)}
      prefetch={false}
      className="font-bold text-(--link) hover:underline"
    >
      {limite?.state === 'ok' && limite.value === null ? 'Definir um limite' : 'Mudar o limite'}
    </Link>
  ) : null
  if (semana.uso.state !== 'ok')
    return (
      <section
        aria-labelledby="tempo-na-semana"
        className={cn('sz-card flex flex-col gap-2.5 p-5', className)}
      >
        <h3 id="tempo-na-semana" className="sz-h3">
          Tempo nesta semana
        </h3>
        <NaoDeuParaLer>O limite continua valendo.</NaoDeuParaLer>
      </section>
    )
  const uso = semana.uso.value
  const barras = barrasDaSemana(uso.days, pagina.hoje)
  const hoje = hojeDeLimite(uso, limite?.state === 'ok' ? limite.value : null)
  return (
    <section
      aria-labelledby="tempo-na-semana"
      className={cn('sz-card flex flex-col gap-2.5 p-5', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="tempo-na-semana" className="sz-h3">
          Tempo nesta semana
        </h3>
        <span className="text-[0.85rem] text-muted-foreground">{uso.activeDays} de 7 dias</span>
      </div>
      <figure className="m-0 flex flex-col gap-1.5">
        <div aria-hidden className="flex h-24 items-end gap-1.5">
          {barras.map((barra) => (
            <i
              key={barra.dia}
              style={{ height: `${Math.round(barra.altura * 100)}%` }}
              className={cn(
                'block flex-1 rounded-[0.3rem]',
                barra.hoje
                  ? 'bg-(--parte)'
                  : 'bg-[color-mix(in_oklab,var(--parte)_35%,var(--card))]',
              )}
            />
          ))}
        </div>
        <div
          aria-hidden
          className="flex justify-between gap-1.5 text-[0.85rem] text-muted-foreground"
        >
          {barras.map((barra) => (
            <span key={barra.dia} className="flex-1 text-center">
              {barra.rotulo}
            </span>
          ))}
        </div>
        <figcaption className="sr-only">
          {`Tempo de uso de ${crianca.name} nos últimos 7 dias: ${barras
            .map((barra) => `${barra.rotulo}, ${Math.round(barra.segundos / 60)} min`)
            .join('; ')}.`}
        </figcaption>
      </figure>
      <p className="text-[0.85rem] text-muted-foreground">
        {hoje}. {limite?.state === 'falhou' ? 'O limite não carregou. ' : null}
        {mudar}
      </p>
    </section>
  )
}

function NoTotal({ painel, className }: { painel: ParentDashboard; className?: string }) {
  const linhas: [string, number][] = [
    ['Cursos concluídos', painel.counts.coursesCompleted],
    ['Em andamento', painel.counts.coursesInProgress],
    ['Entregas', painel.counts.submissions],
    ['Medalhas', painel.counts.badges],
  ]
  return (
    <section
      aria-labelledby="no-total"
      className={cn('sz-card flex flex-col gap-2 p-5', className)}
    >
      <h3 id="no-total" className="sz-h3">
        No total
      </h3>
      <dl className="m-0 flex flex-col gap-1.5">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex justify-between gap-3 text-[0.85rem]">
            <dt className="text-muted-foreground">{rotulo}</dt>
            <dd className="m-0 font-extrabold tabular-nums">{valor.toLocaleString('pt-BR')}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * O resumo da semana por e-mail (opt-out da conta), na leitura do servidor. Grava ao tocar; se não
 * gravar, volta ao que era.
 */
export function ResumoPorEmail({
  inicial,
  className,
}: {
  inicial: Read<ParentReportPrefsView>
  className?: string
}) {
  const pronto = useInterativo()
  const [prefs, setPrefs] = useState(inicial.state === 'ok' ? inicial.value : null)
  const [saving, setSaving] = useState(false)
  if (inicial.state !== 'ok' || !prefs) return null
  const on = !prefs.disabled
  async function toggle(receive: boolean) {
    setSaving(true)
    try {
      const res = await fetch('/api/familia/report-prefs', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ disabled: !receive }),
      })
      if (!res.ok) throw new Error('save failed')
      setPrefs((await res.json()) as ParentReportPrefsView)
    } catch {
      toast.error('Não foi possível salvar. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }
  const envio = on ? proximoEnvio(prefs.nextSendAt) : null
  return (
    <section
      aria-label="Resumo da semana por e-mail"
      className={cn('sz-card flex items-center justify-between gap-3 p-5', className)}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <b>Resumo da semana por e-mail</b>
        <span className="text-[0.85rem] text-muted-foreground">
          {on
            ? (envio ?? 'Ligado: como foi a semana das crianças, para você.')
            : 'Desligado: você não recebe o resumo.'}
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Receber o resumo da semana por e-mail"
        disabled={!pronto || saving}
        onClick={() => void toggle(!on)}
        className="sz-switch before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] disabled:cursor-wait disabled:opacity-60"
      />
    </section>
  )
}
