import { type AgeBandsCatalog, bandNamesFrom } from '@sistemazero/core/band-authoring'
import type { SchoolClassAgeBand } from '@sistemazero/core/institutions'
import type { SchoolClassGameRoomsLog } from '@sistemazero/core/multiplayer/school-rooms'
import { formatDay } from '@/lib/escola-format'
import { logDetail, logTitle } from '@/lib/school-game-rooms'
import { reportNotice, type SchoolReport } from '@/lib/school-report'
import { EmptyCard, ErrorCard, PageHead, Tip } from '../escola-ui'
import { ReportDownloads } from './relatorios-actions'

/**
 * G12 Relatórios (gestão e coordenação), no formato da prancha Esc-Relatorio (trilhas por faixa,
 * U3): o que cada turma praticou, pelas habilidades marcadas nos itens das trilhas. A turma (com a
 * faixa), o período (o 1º trimestre, o ano todo ou outras datas), os quatro números, a tabela das
 * habilidades praticadas (a BNCC por componente e as competências socioemocionais, com quem
 * concluiu sozinho e com apoio) e as atividades do período. Prática, não nota.
 */
export const SOCIO_FILTER = 'socioemocionais'

export interface ReportsData {
  classes: { id: string; name: string; ageBand: SchoolClassAgeBand }[] | null
  classId: string | null
  from: string
  to: string
  /** Os períodos prontos (o 1º trimestre e o ano todo); `null` sem ano letivo. */
  periods: { label: string; from: string; to: string }[] | null
  /** O filtro da tabela: um componente da BNCC, `socioemocionais` ou `null` (todas). */
  filter: string | null
  report: SchoolReport | null
  /** `null` sem erro; senão a frase do que não carregou. */
  error: string | null
  /** As faixas como a autoria editou (`null`: os padrões do core). */
  bandCatalog?: AgeBandsCatalog | null
  /**
   * Multiplayer na escola: o registro das salas de jogo da turma no período (`null`: não carregou;
   * ausente sem turma).
   */
  gameRoomsLog?: SchoolClassGameRoomsLog | null
}

function href(
  data: ReportsData,
  over: { turma?: string | null; de?: string; ate?: string; filtro?: string | null },
) {
  const params = new URLSearchParams()
  const turma = over.turma === undefined ? data.classId : over.turma
  if (turma) params.set('turma', turma)
  params.set('de', over.de ?? data.from)
  params.set('ate', over.ate ?? data.to)
  const filtro = over.filtro === undefined ? data.filter : over.filtro
  if (filtro) params.set('componente', filtro)
  return `/relatorios?${params.toString()}`
}

export function RelatoriosView({ data }: { data: ReportsData }) {
  const report = data.report
  const head = (
    <PageHead
      title="Relatórios"
      subtitle="O que cada turma praticou, pelas habilidades marcadas nos itens das trilhas."
      actions={
        report && data.classId ? (
          <ReportDownloads classId={data.classId} from={data.from} to={data.to} />
        ) : null
      }
    />
  )
  if (data.classes === null)
    return (
      <>
        {head}
        <ErrorCard title="As turmas não carregaram agora." />
      </>
    )
  if (data.classes.length === 0)
    return (
      <>
        {head}
        <EmptyCard
          title="Nenhuma turma ainda"
          text="O relatório sai por turma, das atividades que a escola atribuiu. Crie as turmas e importe os alunos para começar."
          action={
            <a className="escola-btn" href="/turmas">
              Criar a primeira turma
            </a>
          }
        />
      </>
    )
  return (
    <>
      {head}
      <div className="escola-spread" style={{ alignItems: 'flex-start' }}>
        <nav className="escola-pills" aria-label="Turma">
          {data.classes.map((c) => (
            <a
              key={c.id}
              className="escola-pill"
              href={href(data, { turma: c.id })}
              aria-current={c.id === data.classId ? 'page' : undefined}
            >
              {c.id === data.classId
                ? `${c.name} · ${bandNamesFrom(data.bandCatalog).label(c.ageBand)}`
                : c.name}
            </a>
          ))}
        </nav>
        {data.periods ? (
          <nav className="escola-pills" aria-label="Período">
            {data.periods.map((period) => (
              <a
                key={period.label}
                className="escola-pill"
                href={href(data, { de: period.from, ate: period.to })}
                aria-current={
                  period.from === data.from && period.to === data.to ? 'page' : undefined
                }
              >
                {period.label}
              </a>
            ))}
          </nav>
        ) : null}
      </div>
      <details className="escola-more">
        <summary>Outro período</summary>
        <form className="escola-g4" method="get" action="/relatorios" aria-label="Outro período">
          {data.classId ? <input type="hidden" name="turma" value={data.classId} /> : null}
          <div className="escola-field">
            <label htmlFor="relatorio-de">De</label>
            <input
              id="relatorio-de"
              name="de"
              type="date"
              className="escola-input"
              defaultValue={data.from}
            />
          </div>
          <div className="escola-field">
            <label htmlFor="relatorio-ate">Até</label>
            <input
              id="relatorio-ate"
              name="ate"
              type="date"
              className="escola-input"
              defaultValue={data.to}
            />
          </div>
          <div className="escola-field" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="escola-btn">
              Ver relatório
            </button>
          </div>
        </form>
      </details>
      {data.error ? <ErrorCard title={data.error} /> : null}
      {report ? <ReportBody data={data} report={report} /> : null}
      {data.gameRoomsLog === undefined ? null : <GameRoomsLogCard log={data.gameRoomsLog} />}
    </>
  )
}

/**
 * Multiplayer na escola: o registro completo das salas de jogo da turma no período (encerrar e
 * tirar, com quem fez e o motivo). Só leitura; quem encerra e tira é o professor da turma e a
 * coordenação, na aba "Salas de jogo" da turma.
 */
export function GameRoomsLogCard({ log }: { log: SchoolClassGameRoomsLog | null }) {
  return (
    <section className="escola-card" aria-labelledby="relatorio-salas-de-jogo">
      <h2 id="relatorio-salas-de-jogo">Salas de jogo encerradas pela escola</h2>
      {log === null ? (
        <p className="escola-sub">O registro das salas de jogo não carregou agora.</p>
      ) : log.entries.length === 0 ? (
        <p className="escola-sub">Nenhuma sala encerrada e nenhum aluno tirado no período.</p>
      ) : (
        log.entries.map((entry) => (
          <div className="escola-row" key={entry.id}>
            <div className="escola-grow">
              <p className="escola-b">{`${formatDay(entry.at)} · ${logTitle(entry)}`}</p>
              <p className="escola-sm escola-sub">{logDetail(entry)}</p>
            </div>
          </div>
        ))
      )}
      {log?.truncated ? (
        <p className="escola-xs escola-sub">
          O período tem mais registros. Aqui aparecem os mais recentes; escolha um período menor
          para ver os outros.
        </p>
      ) : null}
    </section>
  )
}

function Kpi({ value, label }: { value: string | number; label: string }) {
  return (
    <section className="escola-card escola-kpi-card">
      <span className="escola-kpi">{value}</span>
      <p className="escola-sm">{label}</p>
    </section>
  )
}

function ReportBody({ data, report }: { data: ReportsData; report: SchoolReport }) {
  const notice = reportNotice(report)
  const components = [...new Set(report.refs.map((ref) => ref.component))]
  const refs =
    data.filter === null
      ? report.refs
      : data.filter === SOCIO_FILTER
        ? []
        : report.refs.filter((ref) => ref.component === data.filter)
  const socio = data.filter === null || data.filter === SOCIO_FILTER ? report.socio : []
  return (
    <>
      <p className="escola-sm escola-sub">
        {report.className} · de {formatDay(report.from)} a {formatDay(report.to)}
      </p>
      {notice ? (
        <Tip tone="wait">
          <b>{notice}</b> Escolha um período menor para ver as outras.
        </Tip>
      ) : null}
      <div className="escola-g4">
        <Kpi value={report.activities.length} label="itens atribuídos à turma" />
        <Kpi value={report.refs.length} label="habilidades da BNCC praticadas" />
        <Kpi
          value={`${report.concluded} de ${report.students}`}
          label="alunos com pelo menos um item concluído"
        />
        <Kpi
          value={report.challengeStudents ?? '—'}
          label={
            report.challengeStudents === null
              ? 'os desafios não carregaram agora'
              : 'alunos que fizeram desafio'
          }
        />
      </div>
      <section className="escola-card" aria-labelledby="relatorio-habilidades">
        <div className="escola-spread">
          <h2 id="relatorio-habilidades">Habilidades praticadas</h2>
          {components.length || report.socio.length ? (
            <nav className="escola-pills" aria-label="Filtrar as habilidades">
              <a
                className="escola-pill"
                href={href(data, { filtro: null })}
                aria-current={data.filter === null ? 'page' : undefined}
              >
                Todas
              </a>
              {components.map((component) => (
                <a
                  key={component}
                  className="escola-pill"
                  href={href(data, { filtro: component })}
                  aria-current={data.filter === component ? 'page' : undefined}
                >
                  {component}
                </a>
              ))}
              {report.socio.length ? (
                <a
                  className="escola-pill"
                  href={href(data, { filtro: SOCIO_FILTER })}
                  aria-current={data.filter === SOCIO_FILTER ? 'page' : undefined}
                >
                  Socioemocionais
                </a>
              ) : null}
            </nav>
          ) : null}
        </div>
        {report.refsUnavailable ? (
          <p className="escola-sub">
            As habilidades marcadas não carregaram agora. Recarregue em instantes.
          </p>
        ) : refs.length === 0 && socio.length === 0 ? (
          <p className="escola-sub">
            {report.activities.length
              ? 'Os itens atribuídos no período ainda não têm habilidade marcada.'
              : 'Nenhum item atribuído no período. Troque o período ou a turma.'}
          </p>
        ) : (
          <div className="escola-scroll">
            <table className="escola-table">
              <thead>
                <tr>
                  <th scope="col">Código</th>
                  <th scope="col">Habilidade</th>
                  <th scope="col">Itens</th>
                  <th scope="col">Concluíram sozinhos</th>
                  <th scope="col">Com apoio</th>
                </tr>
              </thead>
              <tbody>
                {refs.map((ref) => (
                  <tr key={ref.code}>
                    <td className="escola-b">{ref.code}</td>
                    <td style={{ minWidth: 260 }}>{ref.text || ref.component}</td>
                    <td>{ref.items}</td>
                    <td>{ref.alone}</td>
                    <td>{ref.withSupport}</td>
                  </tr>
                ))}
                {socio.map((item) => (
                  <tr key={item.skill}>
                    <td className="escola-b">Socioemocional</td>
                    <td>{item.label}</td>
                    <td>{item.items}</td>
                    <td colSpan={2}>registrado como prática, sem nota</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="escola-xs escola-sub">
          Mostra prática, não nota. "Sozinhos" e "com apoio" vêm do registro de cada atividade e
          aula. Um jogo concluído pode trabalhar só parte de uma habilidade.
        </p>
      </section>
      <section className="escola-card" aria-labelledby="relatorio-uso">
        <h2 id="relatorio-uso">Atividades da escola no período</h2>
        {report.activities.length === 0 ? (
          <p className="escola-sub">Nenhuma atividade atribuída no período.</p>
        ) : (
          <div className="escola-scroll">
            <table className="escola-table">
              <thead>
                <tr>
                  <th scope="col">Atividade</th>
                  <th scope="col">Atribuída em</th>
                  <th scope="col">Receberam</th>
                  <th scope="col">Com registro</th>
                </tr>
              </thead>
              <tbody>
                {report.activities.map((activity) => (
                  <tr key={activity.id}>
                    <td className="escola-b">{activity.label}</td>
                    <td>{activity.openedAt ? formatDay(activity.openedAt) : ''}</td>
                    <td>{activity.received}</td>
                    <td>{activity.unread ? 'Sem leitura agora' : activity.withRecord}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="escola-xs escola-sub">
          Conta só o que foi feito nas atividades da escola. O que o aluno faz em casa fica com a
          família.
        </p>
      </section>
    </>
  )
}
