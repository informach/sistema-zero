import {
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronDown,
  CircleCheckBig,
  Info,
  MessageCircle,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { Ficha } from './habilidades'

const formato = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})
export const dia = (iso: string) => formato.format(new Date(iso))
export function Numeros({ itens }: { itens: [number, string, string][] }) {
  return (
    <dl className="my-3 grid gap-2 @md:grid-cols-3">
      {itens.map(([valor, um, varios]) => (
        <div
          key={um}
          className="flex flex-row-reverse items-center justify-end gap-3 rounded-xl bg-(--sz-familia-page) px-3 py-2.5 @md:flex-col-reverse @md:items-start @md:justify-end @md:gap-1"
        >
          <dt className="text-[0.8rem] font-bold leading-tight text-muted-foreground">
            {valor === 1 ? um : varios}
          </dt>
          <dd className="text-xl font-black leading-tight text-(--sz-familia-dark) @md:text-2xl">
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}
function Grupo({
  titulo,
  dados,
  children,
}: {
  titulo: string
  dados: [string, number][]
  children?: ReactNode
}) {
  return (
    <section className="pb-4 text-[0.86rem]">
      <h5 className="font-extrabold text-(--sz-familia-dark)">{titulo}</h5>
      <dl>
        {dados.map(([rotulo, n]) => (
          <div key={rotulo} className="flex justify-between gap-4 border-border border-b py-2">
            <dt>{rotulo}</dt>
            <dd className="font-black tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
      {children ? <p className="mt-2 text-muted-foreground">{children}</p> : null}
    </section>
  )
}
function Extra({
  titulo,
  icone,
  children,
}: {
  titulo: string
  icone: ReactNode
  children: ReactNode
}) {
  return (
    <details className="group border-border border-t first:border-t-0">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-[0.9rem] font-extrabold hover:text-(--sz-familia-part-aprender) [&::-webkit-details-marker]:hidden">
        {icone}
        {titulo}
        <ChevronDown size={18} className="ml-auto shrink-0 group-open:rotate-180" />
      </summary>
      {children}
    </details>
  )
}
export function EmCasa({
  children,
  titulo = 'Para experimentar em casa',
}: {
  children: ReactNode
  titulo?: string
}) {
  return (
    <section className="my-4 flex items-start gap-3 rounded-2xl bg-(--sz-familia-part-aprender-surface) p-4 text-[0.92rem] text-(--sz-familia-dark)">
      <MessageCircle
        aria-hidden
        size={22}
        className="mt-0.5 shrink-0 text-(--sz-familia-part-aprender)"
      />
      <div>
        <h4 className="mb-1 font-black">{titulo}</h4>
        {children}
      </div>
    </section>
  )
}
export function Pratica({ item, nome }: { item: Ficha; nome: string }) {
  const { area, titulo, explicacao, casa, aula, bncc, s } = item
  const n = s.independentItems
  const pergunta = casa.endsWith('?') ? casa.lastIndexOf('. ') : -1
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.78rem]">
        <span className="font-black tracking-wider text-(--sz-familia-part-aprender) uppercase">
          {area}
        </span>
        {s.lastActivityAt ? (
          <span className="flex items-center gap-1.5 font-bold text-muted-foreground">
            <CalendarDays size={16} aria-hidden />
            Última resposta em {dia(s.lastActivityAt)}
          </span>
        ) : null}
      </div>
      <h3 className="sz-h2 mt-2 mb-2">{titulo}</h3>
      {aula ? <p className="mb-2 text-sm font-bold text-muted-foreground">{aula}</p> : null}
      <p className="text-muted-foreground">{explicacao}</p>
      <h4 className="sz-h3 mt-5 border-border border-t pt-5">Como foi a prática de {nome}</h4>
      {/* Habilidades marcadas apenas na questão não recebem contagem de tentativas da atividade. */}
      <Numeros
        itens={
          s.startedAttempts > 0
            ? [
                [s.startedAttempts, 'tentativa iniciada', 'tentativas iniciadas'],
                [s.completedAttempts, 'tentativa concluída', 'tentativas concluídas'],
                [s.answeredItems, 'questão respondida', 'questões respondidas'],
              ]
            : [
                [s.answeredItems, 'questão respondida', 'questões respondidas'],
                [s.submittedResponses, 'resposta enviada', 'respostas enviadas'],
                [s.recordedExplanations, 'justificativa', 'justificativas'],
              ]
        }
      />
      {n > 0 ? (
        <p className="flex items-start gap-2 text-[0.9rem]">
          <CircleCheckBig
            aria-hidden
            size={20}
            className="mt-0.5 shrink-0 text-(--sz-familia-part-comunidade)"
          />
          Na prática individual, {nome} acertou {n === 1 ? 'uma questão' : `${n} questões`} na
          primeira resposta, sem usar pista de solução.
        </p>
      ) : (
        <p className="flex gap-2 text-sm text-muted-foreground">
          <Info aria-hidden size={18} className="mt-0.5 shrink-0" />
          {s.answeredItems
            ? 'Esses registros mostram a participação. Ainda não há acertos na primeira resposta sem pista em questões de prática individual.'
            : 'Ainda não há respostas disponíveis para esta habilidade.'}
        </p>
      )}
      <EmCasa>
        {pergunta < 0 ? (
          <p>{casa}</p>
        ) : (
          <>
            <p>{casa.slice(0, pergunta + 1)}</p>
            <p className="mt-1 font-extrabold">“{casa.slice(pergunta + 2)}”</p>
          </>
        )}
      </EmCasa>
      <div>
        <Extra titulo="Ver todos os registros" icone={<ChartNoAxesColumn size={18} aria-hidden />}>
          {s.startedAttempts > 0 ? (
            <Grupo
              titulo="Participação nas atividades"
              dados={[
                ['Tentativas iniciadas', s.startedAttempts],
                ['Tentativas concluídas', s.completedAttempts],
              ]}
            >
              Uma atividade pode ter várias tentativas e envolver mais de uma habilidade.
            </Grupo>
          ) : (
            <p className="mb-3 text-sm">
              Esta habilidade foi registrada nas questões. A contagem de tentativas por atividade
              não está disponível.
            </p>
          )}
          <Grupo
            titulo="Questões e respostas"
            dados={[
              ['Questões diferentes respondidas', s.answeredItems],
              ['Respostas enviadas', s.submittedResponses],
              ['Justificativas registradas', s.recordedExplanations],
            ]}
          >
            Uma questão pode receber mais de uma resposta.
          </Grupo>
          <Grupo
            titulo="Pistas e acessibilidade"
            dados={[
              ['Pistas abertas', s.openedHints],
              ['Respostas com pista de solução', s.supportedResponses],
              ['Respostas com apoio de acesso', s.accessSupportedResponses],
            ]}
          >
            Ouvir o enunciado ou usar controles adaptados ajuda a acessar a atividade. Esses
            recursos não contam como pistas de solução.
          </Grupo>
          <Grupo
            titulo="Prática individual"
            dados={[
              ['Acertos na primeira resposta sem pista', n],
              ['Tipos de problema nesses acertos', s.independentFamilies],
              ['Dias diferentes com esses acertos', s.independentDays],
            ]}
          >
            Aqui entram apenas questões de prática individual. As avaliações ficam separadas.
          </Grupo>
        </Extra>
        {bncc ? (
          <Extra titulo="Referência da BNCC" icone={<BookOpen size={18} aria-hidden />}>
            <div className="space-y-2 pb-3 text-sm">
              <p className="font-bold">
                {area} · {bncc.etapa} · {bncc.codigo}
              </p>
              <p>{bncc.texto}</p>
              <p className="text-muted-foreground">
                Base Nacional Comum Curricular, complemento de Computação, página {bncc.pagina}.
              </p>
            </div>
          </Extra>
        ) : null}
      </div>
    </>
  )
}
